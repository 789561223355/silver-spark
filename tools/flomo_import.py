#!/usr/bin/env python3
"""
把 flomo 官方 HTML 导出（zip 或 html）转换成网站的 js/flomo.js。

用法示例：
  python tools/flomo_import.py --input _flomo/你的导出.zip
  python tools/flomo_import.py --input _flomo/导出.html --tag 札记本
  python tools/flomo_import.py --input _flomo/按标签导出.zip --all

规则：
  - 默认只保留包含 "#<tag>"（或 "#<tag>/子标签"）的 memo；
  - 支持 .zip（flomo 官方导出）与 .html；
  - 自动复制导出包里的本地图片到 assets/flomo/；
  - 生成的 js/flomo.js 会被首页和手记页读取。
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import posixpath
import re
import sys
import zipfile
from pathlib import Path
from urllib.parse import unquote, urlparse

from lxml import html as lhtml

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_OUT = ROOT / "js" / "flomo.js"
DEFAULT_INBOX = ROOT / "_flomo"
ASSET_DIR = ROOT / "assets" / "flomo"

TAG_RE = re.compile(r"#[0-9A-Za-z_\u4e00-\u9fff\-/]+")
DATE_RE = re.compile(r"(\d{4}-\d{2}-\d{2})")
BLOCK_TAGS = {
    "p", "div", "li", "ul", "ol", "h1", "h2", "h3", "h4", "h5", "h6",
    "blockquote", "tr", "table", "section", "article", "header", "footer",
}
IMAGE_EXTS = {
    "jpg", "jpeg", "png", "gif", "webp", "bmp", "avif", "heic",
}


def class_has(el, name: str) -> bool:
    return name in (el.get("class") or "").split()


def find_first_memo_child(memo, class_name: str):
    for el in memo.iter():
        if el is not memo and class_has(el, class_name):
            return el
    return None


def node_text(node) -> str:
    """把 flomo 的 HTML 内容转成保留段落的大致纯文本。"""
    if node is None:
        return ""
    parts = []

    def walk(el):
        if not isinstance(el.tag, str):
            return
        tag = el.tag.lower()
        if tag in ("script", "style"):
            return
        if el.text:
            parts.append(el.text)
        for child in el:
            ctag = child.tag.lower() if isinstance(child.tag, str) else ""
            if ctag == "br":
                parts.append("\n")
            elif ctag == "img":
                pass
            else:
                if ctag in BLOCK_TAGS:
                    parts.append("\n")
                walk(child)
                if ctag in BLOCK_TAGS:
                    parts.append("\n")
            if child.tail:
                parts.append(child.tail)

    walk(node)
    text = "".join(parts).replace("\xa0", " ")
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n[ \t]+", "\n", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def extract_tags(text: str):
    tags = []
    seen = set()
    for m in TAG_RE.findall(text or ""):
        tag = m.lstrip("#")
        if tag and tag not in seen:
            seen.add(tag)
            tags.append(tag)
    return tags


def strip_tags(text: str) -> str:
    cleaned = TAG_RE.sub("", text or "")
    cleaned = re.sub(r"[ \t]{2,}", " ", cleaned)
    cleaned = re.sub(r"[ \t]+\n", "\n", cleaned)
    cleaned = re.sub(r"\n[ \t]+", "\n", cleaned)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def tag_matches(tags, base_tag: str) -> bool:
    base = (base_tag or "").lstrip("#").lower()
    if not base:
        return True
    for tag in tags:
        t = tag.lower()
        if t == base or t.startswith(base + "/"):
            return True
    return False


def guess_ext(data: bytes, src: str) -> str:
    suffix = Path(urlparse(src).path).suffix.lower().lstrip(".")
    if suffix in IMAGE_EXTS:
        return "." + suffix
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith(b"GIF87a") or data.startswith(b"GIF89a"):
        return ".gif"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return ".webp"
    return ".jpg"


class InputBundle:
    """读取 zip 或 html，并提供图片内容查找。"""

    def __init__(self, path: Path):
        self.path = path
        self.zip = None
        self.zip_names = []
        self.html_member = None
        self.html_bytes = b""

        if path.suffix.lower() == ".zip":
            self.zip = zipfile.ZipFile(path)
            self.zip_names = self.zip.namelist()
            html_names = [n for n in self.zip_names if n.lower().endswith((".html", ".htm"))]
            # 优先选择真正包含 memo 的页面
            chosen = None
            for name in sorted(html_names, key=lambda n: len(self.zip.read(n)), reverse=True):
                data = self.zip.read(name)
                if b"class=\"memo\"" in data or b"class='memo'" in data:
                    chosen = name
                    break
            if chosen is None and html_names:
                chosen = max(html_names, key=lambda n: len(self.zip.read(n)))
            if chosen is None:
                raise ValueError("zip 里没有找到 HTML 文件")
            self.html_member = chosen
            self.html_bytes = self.zip.read(chosen)
        else:
            self.html_bytes = path.read_bytes()
            self.html_member = path.name

    def read_image(self, src: str):
        """返回 (bytes, ext) 或 None。"""
        if not src or src.startswith("data:"):
            return None
        if src.startswith(("http://", "https://")):
            return None
        clean = unquote(src.split("?", 1)[0]).replace("\\", "/").lstrip("./")

        if self.zip is not None:
            base = posixpath.dirname(self.html_member or "")
            candidates = [
                posixpath.normpath(posixpath.join(base, clean)),
                posixpath.normpath(clean),
            ]
            for cand in candidates:
                if cand in self.zip_names:
                    data = self.zip.read(cand)
                    return data, guess_ext(data, cand)
            # 兜底：按 basename 模糊匹配
            base_name = posixpath.basename(clean)
            for name in self.zip_names:
                if posixpath.basename(name) == base_name:
                    data = self.zip.read(name)
                    return data, guess_ext(data, name)
            return None

        base_dir = self.path.parent
        candidates = [base_dir / clean]
        # 有些导出里的 src 已经带了 file/ 前缀
        for cand in candidates:
            if cand.is_file():
                data = cand.read_bytes()
                return data, guess_ext(data, cand.name)
        # 兜底：按 basename 在导出目录里找
        base_name = Path(clean).name
        for cand in base_dir.rglob(base_name):
            if cand.is_file():
                data = cand.read_bytes()
                return data, guess_ext(data, cand.name)
        return None

    def close(self):
        if self.zip is not None:
            self.zip.close()


def decode_html(data: bytes) -> str:
    if data.startswith(b"\xef\xbb\xbf"):
        data = data[3:]
    for enc in ("utf-8", "gb18030", "gbk", "big5", "latin-1"):
        try:
            return data.decode(enc)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", "replace")


def memo_items(path: Path):
    bundle = InputBundle(path)
    doc = lhtml.fromstring(decode_html(bundle.html_bytes))
    memos = doc.xpath(
        "//*[contains(concat(' ', normalize-space(@class), ' '), ' memo ')]"
    )
    return bundle, memos


def parse_memo(memo):
    time_el = find_first_memo_child(memo, "time")
    content_el = find_first_memo_child(memo, "content")
    files_el = find_first_memo_child(memo, "files")

    time_text = node_text(time_el)
    raw_text = node_text(content_el)
    if files_el is not None:
        files_text = node_text(files_el)
        if files_text:
            raw_text = (raw_text + "\n" + files_text).strip()

    tags = extract_tags(raw_text)
    text = strip_tags(raw_text)

    images = []
    for holder in (content_el, files_el):
        if holder is None:
            continue
        for img in holder.xpath(".//img"):
            src = (img.get("src") or "").strip()
            if src and src not in images:
                images.append(src)

    date_match = DATE_RE.search(time_text or "")
    date = date_match.group(1) if date_match else ""
    return {
        "time": time_text,
        "date": date,
        "tags": tags,
        "text": text,
        "image_srcs": images,
    }


def choose_input(cli_input):
    if cli_input:
        return Path(cli_input)
    if not DEFAULT_INBOX.exists():
        return None
    files = []
    for suffix in ("*.zip", "*.html", "*.htm"):
        files.extend(DEFAULT_INBOX.glob(suffix))
    files = [f for f in files if f.is_file()]
    if not files:
        return None
    return max(files, key=lambda p: p.stat().st_mtime)


def write_output(posts, tag, out_path: Path, updated_at: str):
    meta = {
        "baseTag": tag,
        "updatedAt": updated_at,
        "demo": False,
        "count": len(posts),
    }
    body = (
        "/* ============================================================\n"
        "   本文件由 tools/flomo_import.py 生成，请勿手改。\n"
        "   数据源：flomo 官方 HTML 导出。\n"
        "   ============================================================ */\n\n"
        "window.FLOMO_META = " + json.dumps(meta, ensure_ascii=False, indent=2) + ";\n\n"
        "window.FLOMO_POSTS = " + json.dumps(posts, ensure_ascii=False, indent=2) + ";\n"
    )
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(body, encoding="utf-8")


def main(argv=None):
    parser = argparse.ArgumentParser(description="flomo 标签同步 → js/flomo.js")
    parser.add_argument("-i", "--input", help="flomo 导出的 .zip 或 .html 路径")
    parser.add_argument("-t", "--tag", default="札记本", help="公开标签，默认：札记本")
    parser.add_argument("-o", "--out", default=str(DEFAULT_OUT), help="输出 js 文件路径")
    parser.add_argument("--limit", type=int, default=200, help="最多保留多少条，默认 200")
    parser.add_argument(
        "--all",
        action="store_true",
        help="不按标签过滤（适应已经按标签导出的文件）",
    )
    parser.add_argument("--allow-empty", action="store_true", help="没有匹配时也写入空结果")
    parser.add_argument("--dry-run", action="store_true", help="只统计，不写文件、不复制图片")

    args = parser.parse_args(argv)
    input_path = choose_input(args.input)
    if input_path is None:
        print(
            "找不到 flomo 导出文件。\n"
            "请把 flomo 网页版导出的 .zip（或 .html）放到 _flomo/ 目录，"
            "或者用 --input 指定路径。",
            file=sys.stderr,
        )
        return 2
    if not input_path.exists():
        print(f"输入文件不存在：{input_path}", file=sys.stderr)
        return 2

    bundle, memos = memo_items(input_path)

    selected = []
    scanned = 0
    for memo in memos:
        scanned += 1
        item = parse_memo(memo)
        if not item["text"] and not item["image_srcs"]:
            continue
        if not args.all and not tag_matches(item["tags"], args.tag):
            continue
        selected.append(item)

    # 按时间倒序（没有时间的排后面）
    selected.sort(key=lambda x: x.get("time") or "", reverse=True)
    if args.limit and args.limit > 0:
        selected = selected[: args.limit]

    if not selected and not args.allow_empty:
        print(
            f"没有找到包含 #{args.tag.lstrip('#')} 标签的 memo（共扫描 {scanned} 条）。\n"
            "已中止，原 js/flomo.js 没有被修改。\n"
            "如果是按标签导出的文件，可以加 --all；或检查标签名。",
            file=sys.stderr,
        )
        bundle.close()
        return 2

    if args.dry_run:
        print(
            f"[dry-run] 扫描 {scanned} 条，命中 {len(selected)} 条，"
            f"将输出 {len(selected)} 条。"
        )
        bundle.close()
        return 0

    posts = []
    copied = 0
    skipped_images = 0
    for item in selected:
        images = []
        for src in item["image_srcs"]:
            if src.startswith(("http://", "https://")):
                images.append(src)
                continue
            got = bundle.read_image(src)
            if not got:
                skipped_images += 1
                continue
            data, ext = got
            digest = hashlib.sha1(data).hexdigest()[:12]
            name = digest + ext
            dest = ASSET_DIR / name
            if not dest.exists():
                ASSET_DIR.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(data)
                copied += 1
            images.append("assets/flomo/" + name)

        post = {
            "id": "f-" + hashlib.sha1(
                (item["time"] + item["text"] + "|".join(item["tags"])).encode("utf-8")
            ).hexdigest()[:10],
            "date": item["date"],
            "tags": item["tags"],
            "text": item["text"],
        }
        if images:
            post["images"] = images
        posts.append(post)

    write_output(posts, args.tag.lstrip("#"), Path(args.out), dt.date.today().isoformat())
    print(
        f"完成：扫描 {scanned} 条，命中 {len(selected)} 条，已写入 {len(posts)} 条 → {args.out}\n"
        f"复制新图片 {copied} 张，缺失图片 {skipped_images} 张。\n"
        f"接下来刷新 notes.html 即可；部署时再 git add / commit / push。"
    )

    bundle.close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
