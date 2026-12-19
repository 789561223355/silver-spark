/* ============================================================
   一根茜草 · 交互与渲染
   - 首页：愿景板、最近手记、工作桥、关于
   - 手记页：全部手记 + 标签筛选
   - IP 形象：眼球分层跟随 + 3D 轻摆 + 场景视差
   ============================================================ */

(function () {
  "use strict";

  var S = window.SILVER || {};
  var meta = window.FLOMO_META || {};
  var baseTag = (S.flomo && S.flomo.baseTag) || meta.baseTag || "札记本";
  var allPosts = (Array.isArray(window.FLOMO_POSTS) ? window.FLOMO_POSTS : [])
    .slice()
    .sort(function (a, b) {
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
  var VISION_TEXT_KEY = "qiancao_vision_text_v1";
  var visionOverride = loadVisionOverride();
  var visionEditing = false;
  var visionDirty = false;
  var visionSaveTimer = null;
  var visionMarkdownOpen = false;
  var visionMarkdownTimer = null;

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function safeMarkdownUrl(url) {
    var value = String(url || "").trim();
    if (!value) return "";
    if (/^https?:\/\//i.test(value) || /^(mailto:|tel:)/i.test(value)) return value;
    if (/^(\/(?!\/)|#|\.{1,2}\/)/.test(value)) return value;
    return "";
  }

  function renderInlineMarkdown(value) {
    var raw = String(value == null ? "" : value);
    var tokens = [];
    function protect(html) {
      tokens.push(html);
      return "\u0000" + (tokens.length - 1) + "\u0000";
    }
    var working = raw.replace(/`([^`]+)`/g, function (_, code) {
      return protect("<code>" + esc(code) + "</code>");
    });
    working = working.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, url) {
      var safe = safeMarkdownUrl(url);
      if (!safe) return esc(label);
      var external = /^https?:\/\//i.test(safe);
      return protect(
        '<a href="' + esc(safe) + '"' +
        (external ? ' target="_blank" rel="noopener"' : "") +
        ">" + esc(label) + "</a>"
      );
    });
    working = esc(working);
    working = working.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    working = working.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    working = working.replace(/(^|[^*])\*([^*\s][^*]*?)\*/g, "$1<em>$2</em>");
    working = working.replace(/\u0000(\d+)\u0000/g, function (_, index) {
      return tokens[Number(index)] || "";
    });
    return working;
  }

  function getPath(obj, path) {
    return String(path).split(".").reduce(function (acc, key) {
      return acc == null ? undefined : acc[key];
    }, obj);
  }

  function formatDate(date) {
    return String(date || "").replace(/-/g, ".");
  }

  function tagsWithoutBase(tags) {
    return (Array.isArray(tags) ? tags : []).filter(function (tag) {
      return tag !== baseTag;
    });
  }

  /* ---------- 文本绑定 ---------- */

  function bindContent() {
    document.querySelectorAll("[data-bind]").forEach(function (el) {
      var value = getPath(S, el.dataset.bind);
      if (value !== undefined && value !== null) el.textContent = String(value);
    });
    document.querySelectorAll("[data-bind-href]").forEach(function (el) {
      var value = getPath(S, el.dataset.bindHref);
      if (value) el.setAttribute("href", value);
    });
    document.querySelectorAll("[data-bind-src]").forEach(function (el) {
      var value = getPath(S, el.dataset.bindSrc);
      if (value) el.setAttribute("src", value);
    });
  }

  /* ---------- 首页：数字小读数 ---------- */

  function renderFacts() {
    var el = document.getElementById("hero-facts");
    if (!el || !Array.isArray(S.facts)) return;
    el.innerHTML = S.facts.map(function (f) {
      return '<div class="fact"><span class="fact-label">' + esc(f.label) + '</span><span class="fact-value">' + esc(f.value) + '</span></div>';
    }).join("");
  }

  /* ---------- 首页：愿景板（原 01 / 02 合并） ---------- */

  function cleanVisionText(value) {
    return String(value == null ? "" : value)
      .replace(/\u00a0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function loadVisionOverride() {
    try {
      var raw = window.localStorage.getItem(VISION_TEXT_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object" || Array.isArray(data)) return null;
      return data;
    } catch (err) {
      return null;
    }
  }

  function writeVisionOverride(data) {
    try {
      if (data) window.localStorage.setItem(VISION_TEXT_KEY, JSON.stringify(data));
      else window.localStorage.removeItem(VISION_TEXT_KEY);
    } catch (err) {
      /* 浏览器禁用本地存储时，只保留当前页面的修改 */
    }
  }

  function getVisionView() {
    var base = S.vision || {};
    var baseGroups = Array.isArray(base.groups) ? base.groups : [];
    var saved = visionOverride;
    var savedGroups = saved && Array.isArray(saved.groups) ? saved.groups : [];
    var title = saved && typeof saved.title === "string" ? saved.title : (base.title || "");
    var intro = saved && typeof saved.intro === "string" ? saved.intro : (base.intro || "");
    var groups = baseGroups.map(function (group, i) {
      var changed = savedGroups[i] && typeof savedGroups[i] === "object" ? savedGroups[i] : {};
      var sourceItems = Array.isArray(changed.items)
        ? changed.items
        : (Array.isArray(group.items) ? group.items : []);
      return {
        index: group.index,
        tone: group.tone,
        title: typeof changed.title === "string" ? changed.title : (group.title || ""),
        subtitle: typeof changed.subtitle === "string" ? changed.subtitle : (group.subtitle || ""),
        items: sourceItems.map(function (item) {
          return cleanVisionText(item);
        }).filter(function (item) {
          return item !== "";
        })
      };
    });
    return { title: title, intro: intro, groups: groups };
  }

  function applyVisionHeader(vision) {
    var titleEl = document.querySelector('#vision [data-bind="vision.title"]');
    if (titleEl) {
      var title = vision.title || "";
      titleEl.innerHTML = renderInlineMarkdown(title);
      titleEl.setAttribute("data-md-raw", title);
    }
    var introEl = document.querySelector("#vision .vision-head-copy .section-note");
    if (introEl) {
      var intro = vision.intro || "";
      introEl.innerHTML = renderInlineMarkdown(intro);
      introEl.setAttribute("data-md-raw", intro);
    }
  }

  function buildVisionCardsHtml(groups) {
    var defaultTones = ["butter", "pink", "leaf", "lilac"];
    return groups.map(function (group, i) {
      var tone = group.tone || defaultTones[i % defaultTones.length];
      var items = Array.isArray(group.items) ? group.items : [];
      var list = items.map(function (item) {
        var warning = /闭嘴吧|少说两句/.test(String(item));
        return (
          '<li' + (warning ? ' class="is-warning"' : '') + '>' +
            '<span class="vision-item-text" data-placeholder="写一条愿景" data-md-raw="' + esc(item) + '">' +
              renderInlineMarkdown(item) +
            '</span>' +
            '<button class="vision-item-remove" type="button" aria-label="删除这一条" title="删除这一条">×</button>' +
          '</li>'
        );
      }).join("");
      return (
        '<article class="vision-card tone-' + esc(tone) + '">' +
          '<span class="tape" aria-hidden="true"></span>' +
          '<div class="vision-card-top">' +
            '<span class="vision-index">' + esc(group.index || String(i + 1).padStart(2, "0")) + '</span>' +
            '<span class="vision-star" aria-hidden="true">✦</span>' +
          '</div>' +
          '<h3 data-placeholder="写一个方向" data-md-raw="' + esc(group.title || "") + '">' +
            renderInlineMarkdown(group.title || "") +
          '</h3>' +
          '<p class="vision-subtitle" data-placeholder="写一句这一组的副标题" data-md-raw="' + esc(group.subtitle || "") + '">' +
            renderInlineMarkdown(group.subtitle || "") +
          '</p>' +
          '<ul class="vision-list">' + list + '</ul>' +
          '<button class="vision-add-item" type="button" data-vision-add-item>＋ 加一条</button>' +
        '</article>'
      );
    }).join("");
  }

  function renderVision() {
    var groupsEl = document.getElementById("vision-groups");
    if (!groupsEl) return;
    var vision = getVisionView();
    applyVisionHeader(vision);
    var groups = Array.isArray(vision.groups) ? vision.groups : [];
    if (!groups.length) {
      groupsEl.innerHTML = '<p class="empty">愿景板还空着，先留四个位置给未来。</p>';
      return;
    }
    groupsEl.innerHTML = buildVisionCardsHtml(groups);
  }

  /* ---------- 愿景文字编辑 ---------- */

  function setVisionFieldEditable(el, editable) {
    if (!el) return;
    if (editable) {
      el.setAttribute("contenteditable", "true");
      el.setAttribute("spellcheck", "false");
    } else {
      el.removeAttribute("contenteditable");
      el.removeAttribute("spellcheck");
    }
  }

  function applyVisionEditing(editing) {
    var section = document.getElementById("vision");
    if (!section) return;
    var fields = section.querySelectorAll(
      '[data-bind="vision.title"], .vision-head-copy .section-note, ' +
      "#vision-groups .vision-card h3, #vision-groups .vision-card .vision-subtitle, " +
      "#vision-groups .vision-card .vision-item-text"
    );
    Array.prototype.forEach.call(fields, function (field) {
      if (editing && field.hasAttribute("data-md-raw")) {
        field.textContent = field.getAttribute("data-md-raw");
      }
      setVisionFieldEditable(field, editing);
    });
    section.classList.toggle("is-editing", !!editing);
    var editBtn = section.querySelector("[data-vision-edit]");
    var resetBtn = section.querySelector("[data-vision-reset-text]");
    var hint = section.querySelector("[data-vision-edit-hint]");
    if (editBtn) {
      editBtn.textContent = editing ? "✓ 完成" : "✎ 编辑文字";
      editBtn.setAttribute("aria-pressed", editing ? "true" : "false");
    }
    if (resetBtn) resetBtn.hidden = !editing;
    if (hint) hint.hidden = !editing;
  }

  function collectVisionState() {
    var section = document.getElementById("vision");
    if (!section) return null;
    var baseGroups = S.vision && Array.isArray(S.vision.groups) ? S.vision.groups : [];
    var cards = section.querySelectorAll("#vision-groups .vision-card");
    var titleEl = section.querySelector('[data-bind="vision.title"]');
    var introEl = section.querySelector(".vision-head-copy .section-note");
    var groups = Array.prototype.map.call(cards, function (card, i) {
      var base = baseGroups[i] || {};
      var groupTitle = card.querySelector("h3");
      var subtitle = card.querySelector(".vision-subtitle");
      var items = Array.prototype.map.call(card.querySelectorAll(".vision-list .vision-item-text"), function (item) {
        return cleanVisionText(item.textContent);
      }).filter(function (item) {
        return item !== "";
      });
      return {
        index: base.index || "",
        tone: base.tone || "",
        title: cleanVisionText(groupTitle ? groupTitle.textContent : ""),
        subtitle: cleanVisionText(subtitle ? subtitle.textContent : ""),
        items: items
      };
    });
    return {
      title: cleanVisionText(titleEl ? titleEl.textContent : ""),
      intro: cleanVisionText(introEl ? introEl.textContent : ""),
      groups: groups
    };
  }

  function saveVisionFromDom() {
    var state = collectVisionState();
    if (!state) return;
    visionOverride = state;
    writeVisionOverride(state);
  }

  function scheduleVisionSave() {
    window.clearTimeout(visionSaveTimer);
    visionSaveTimer = window.setTimeout(function () {
      visionSaveTimer = null;
      saveVisionFromDom();
      visionDirty = false;
    }, 250);
  }

  function pruneEmptyVisionItems() {
    var section = document.getElementById("vision");
    if (!section) return 0;
    var removed = 0;
    Array.prototype.forEach.call(section.querySelectorAll("#vision-groups .vision-item-text"), function (item) {
      if (cleanVisionText(item.textContent) === "") {
        var li = item.closest("li");
        if (li) {
          li.remove();
          removed += 1;
        }
      }
    });
    return removed;
  }

  function finishVisionEditing() {
    if (!visionEditing) return;
    window.clearTimeout(visionSaveTimer);
    visionSaveTimer = null;
    var pruned = pruneEmptyVisionItems();
    if (visionDirty || pruned > 0) saveVisionFromDom();
    visionDirty = false;
    visionEditing = false;
    applyVisionEditing(false);
    renderVision();
  }

  function visionStateToMarkdown(state) {
    var lines = ["# " + (state.title || ""), ""];
    if (state.intro) {
      lines.push(state.intro, "");
    }
    (state.groups || []).forEach(function (group) {
      lines.push("## " + (group.title || ""));
      if (group.subtitle) lines.push(group.subtitle);
      var items = Array.isArray(group.items) ? group.items : [];
      if (items.length) {
        lines.push("");
        items.forEach(function (item) {
          lines.push("- " + item);
        });
      }
      lines.push("");
    });
    return lines.join("\n").replace(/\n{3,}/g, "\n\n").replace(/\s+$/, "") + "\n";
  }

  function parseVisionMarkdown(source) {
    var lines = String(source || "").replace(/\r\n?/g, "\n").split("\n");
    var state = { title: "", intro: "", groups: [] };
    var errors = [];
    var introParts = [];
    var current = null;
    var titleSeen = false;

    lines.forEach(function (line, index) {
      var trimmed = line.trim();
      if (!trimmed) return;
      var titleMatch = /^#(?:\s+(.*))?$/.exec(trimmed);
      var groupMatch = /^##(?:\s+(.*))?$/.exec(trimmed);
      var headingMatch = /^#{1,6}(?:\s|$)/.test(trimmed);

      if (titleMatch) {
        if (titleSeen) {
          errors.push("第 " + (index + 1) + " 行：只能有一个 # 标题");
        } else {
          state.title = cleanVisionText(titleMatch[1] || "");
          titleSeen = true;
        }
        current = null;
        return;
      }

      if (groupMatch) {
        current = {
          title: cleanVisionText(groupMatch[1] || ""),
          subtitleParts: [],
          items: []
        };
        state.groups.push(current);
        return;
      }

      if (headingMatch) {
        errors.push("第 " + (index + 1) + " 行：只支持 # 标题和 ## 方向");
        return;
      }

      var bullet = /^[-*+]\s+(.*)$/.exec(trimmed);
      if (bullet) {
        if (!current) {
          errors.push("第 " + (index + 1) + " 行：这条愿景前面还没有 ## 方向");
          return;
        }
        var item = cleanVisionText(bullet[1]);
        if (item) current.items.push(item);
        return;
      }

      if (current) current.subtitleParts.push(cleanVisionText(trimmed));
      else introParts.push(cleanVisionText(trimmed));
    });

    state.intro = introParts.filter(Boolean).join(" ");
    state.groups = state.groups.map(function (group) {
      return {
        index: "",
        tone: "",
        title: group.title,
        subtitle: group.subtitleParts.filter(Boolean).join(" "),
        items: group.items.filter(Boolean)
      };
    });

    if (!titleSeen) errors.push("开头需要一个 # 标题");
    if (state.groups.length !== 4) {
      errors.push("需要正好 4 个 ## 方向，现在有 " + state.groups.length + " 个");
    }
    return { state: state, errors: errors };
  }

  function renderVisionMarkdownPreview(state) {
    var previewEl = document.querySelector("[data-vision-md-preview]");
    if (!previewEl) return;
    var groups = Array.isArray(state.groups) ? state.groups : [];
    var cards = groups.length ? buildVisionCardsHtml(groups) : "";
    previewEl.innerHTML =
      '<div class="vision-md-preview-head">' +
        '<h3 class="vision-md-preview-title">' + renderInlineMarkdown(state.title || "") + '</h3>' +
        (state.intro
          ? '<p class="vision-md-preview-intro">' + renderInlineMarkdown(state.intro) + '</p>'
          : "") +
      '</div>' +
      (cards
        ? '<div class="vision-md-cards">' + cards + "</div>"
        : '<p class="vision-md-empty">还没有内容。</p>');
  }

  function initVisionMarkdownEditor() {
    var section = document.getElementById("vision");
    if (!section) return;
    var openBtn = section.querySelector("[data-vision-md-open]");
    var panel = section.querySelector("[data-vision-md-panel]");
    var input = section.querySelector("[data-vision-md-input]");
    var previewEl = section.querySelector("[data-vision-md-preview]");
    var status = section.querySelector("[data-vision-md-status]");
    var applyBtn = section.querySelector("[data-vision-md-apply]");
    var cancelBtn = section.querySelector("[data-vision-md-cancel]");
    var resetBtn = section.querySelector("[data-vision-md-reset]");
    if (!openBtn || !panel || !input || !applyBtn || !cancelBtn) return;

    function setStatus(message, isError) {
      if (!status) return;
      status.textContent = message;
      status.classList.toggle("is-error", !!isError);
    }

    function updatePreview() {
      var parsed = parseVisionMarkdown(input.value);
      renderVisionMarkdownPreview(parsed.state);
      if (parsed.errors.length) {
        setStatus(parsed.errors.join("；"), true);
        applyBtn.disabled = true;
      } else {
        setStatus("解析正常，点「应用到愿景板」保存。", false);
        applyBtn.disabled = false;
      }
      return parsed;
    }

    function schedulePreview() {
      window.clearTimeout(visionMarkdownTimer);
      visionMarkdownTimer = window.setTimeout(function () {
        visionMarkdownTimer = null;
        updatePreview();
      }, 140);
    }

    function close() {
      window.clearTimeout(visionMarkdownTimer);
      visionMarkdownTimer = null;
      panel.hidden = true;
      section.classList.remove("is-md-editing");
      visionMarkdownOpen = false;
      openBtn.setAttribute("aria-expanded", "false");
      if (previewEl) previewEl.innerHTML = "";
      openBtn.focus();
    }

    function open() {
      if (visionMarkdownOpen) return;
      if (visionEditing) finishVisionEditing();
      visionMarkdownOpen = true;
      panel.hidden = false;
      section.classList.add("is-md-editing");
      openBtn.setAttribute("aria-expanded", "true");
      input.value = visionStateToMarkdown(getVisionView());
      updatePreview();
      try {
        input.focus({ preventScroll: true });
        input.setSelectionRange(0, 0);
      } catch (err) {
        input.focus();
      }
      input.scrollTop = 0;
      panel.scrollIntoView({ block: "start" });
    }

    function apply() {
      var parsed = parseVisionMarkdown(input.value);
      if (parsed.errors.length) {
        updatePreview();
        input.focus();
        return;
      }
      var view = getVisionView();
      parsed.state.groups.forEach(function (group, i) {
        var base = view.groups[i] || {};
        group.index = base.index || String(i + 1).padStart(2, "0");
        group.tone = base.tone || "";
      });
      visionOverride = parsed.state;
      visionDirty = false;
      writeVisionOverride(parsed.state);
      close();
      renderVision();
    }

    openBtn.addEventListener("click", open);
    cancelBtn.addEventListener("click", close);
    applyBtn.addEventListener("click", apply);
    input.addEventListener("input", schedulePreview);
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        var confirmed = window.confirm("恢复默认文字？你改过的标题、说明和每条愿景都会被替换。");
        if (!confirmed) return;
        window.clearTimeout(visionMarkdownTimer);
        visionMarkdownTimer = null;
        visionOverride = null;
        visionDirty = false;
        writeVisionOverride(null);
        close();
        renderVision();
      });
    }

    panel.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        apply();
      }
    });
  }

  function initVisionEditor() {
    var section = document.getElementById("vision");
    if (!section) return;
    var editBtn = section.querySelector("[data-vision-edit]");
    var resetBtn = section.querySelector("[data-vision-reset-text]");

    if (editBtn) {
      editBtn.addEventListener("click", function () {
        if (visionEditing) {
          finishVisionEditing();
        } else {
          visionEditing = true;
          visionDirty = false;
          applyVisionEditing(true);
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        var confirmed = window.confirm("恢复默认文字？你改过的标题、说明和每条愿景都会被替换。");
        if (!confirmed) return;
        window.clearTimeout(visionSaveTimer);
        visionSaveTimer = null;
        visionOverride = null;
        visionDirty = false;
        writeVisionOverride(null);
        renderVision();
        if (visionEditing) applyVisionEditing(true);
      });
    }

    section.addEventListener("input", function (event) {
      if (!visionEditing) return;
      var target = event.target;
      if (target && target.classList && target.classList.contains("vision-item-text")) {
        var li = target.closest("li");
        if (li) {
          var warning = /闭嘴吧|少说两句/.test(target.textContent || "");
          li.classList.toggle("is-warning", warning);
        }
      }
      visionDirty = true;
      scheduleVisionSave();
    });

    section.addEventListener("click", function (event) {
      if (!visionEditing) return;
      var target = event.target;
      if (!target || !target.closest) return;
      var addBtn = target.closest("[data-vision-add-item]");
      if (addBtn) {
        var card = addBtn.closest(".vision-card");
        var list = card ? card.querySelector(".vision-list") : null;
        if (!list) return;
        var li = document.createElement("li");
        var itemText = document.createElement("span");
        itemText.className = "vision-item-text";
        itemText.setAttribute("data-placeholder", "写一条愿景");
        itemText.setAttribute("contenteditable", "true");
        itemText.setAttribute("spellcheck", "false");
        var removeItemBtn = document.createElement("button");
        removeItemBtn.type = "button";
        removeItemBtn.className = "vision-item-remove";
        removeItemBtn.setAttribute("aria-label", "删除这一条");
        removeItemBtn.setAttribute("title", "删除这一条");
        removeItemBtn.textContent = "×";
        li.appendChild(itemText);
        li.appendChild(removeItemBtn);
        list.appendChild(li);
        visionDirty = true;
        scheduleVisionSave();
        itemText.focus();
        return;
      }
      var removeTarget = target.closest(".vision-item-remove");
      if (removeTarget) {
        var item = removeTarget.closest("li");
        if (!item) return;
        item.remove();
        visionDirty = true;
        scheduleVisionSave();
      }
    });

    section.addEventListener("keydown", function (event) {
      if (!visionEditing) return;
      var target = event.target;
      if (event.key === "Enter" && target && target.isContentEditable) {
        event.preventDefault();
      } else if (event.key === "Escape") {
        event.preventDefault();
        finishVisionEditing();
      }
    });

    section.addEventListener("paste", function (event) {
      if (!visionEditing) return;
      var target = event.target;
      if (!target || !target.isContentEditable) return;
      var text = event.clipboardData ? event.clipboardData.getData("text/plain") : "";
      event.preventDefault();
      text = text.replace(/\s+/g, " ").trim();
      if (!text) return;
      if (document.execCommand) {
        document.execCommand("insertText", false, text);
      }
      visionDirty = true;
      scheduleVisionSave();
    });

    window.addEventListener("beforeunload", function () {
      if (visionEditing && visionDirty) {
        window.clearTimeout(visionSaveTimer);
        saveVisionFromDom();
      }
    });
  }

  /* ---------- 手记卡片 ---------- */

  function noteCard(post, index) {
    var tones = ["pink", "leaf", "sky", "mint", "butter", "lilac"];
    var tone = tones[index % tones.length];
    var tags = tagsWithoutBase(post.tags);
    var images = Array.isArray(post.images)
      ? '<div class="note-images">' + post.images.map(function (src) {
          return (
            '<a class="note-image-link" href="' + esc(src) + '" target="_blank" rel="noopener" aria-label="查看手记配图原图" title="查看原图">' +
              '<img src="' + esc(src) + '" alt="" loading="lazy" />' +
            '</a>'
          );
        }).join("") + '</div>'
      : "";
    return (
      '<article class="note-card tone-' + tone + '">' +
        '<div class="note-top">' +
          '<span class="note-date">' + esc(formatDate(post.date)) + '</span>' +
          '<span class="note-stamp">FLOMO</span>' +
        '</div>' +
        images +
        '<p class="note-text">' + esc(post.text || "").replace(/\n/g, "<br>") + '</p>' +
        '<div class="note-tags">' +
          tags.map(function (tag) {
            return '<span class="note-tag">#' + esc(tag) + '</span>';
          }).join("") +
        '</div>' +
      '</article>'
    );
  }

  /* ---------- 首页：最近手记 ---------- */

  function renderNotesPreview() {
    var preview = document.getElementById("notes-preview");
    if (!preview) return;
    preview.innerHTML = allPosts.length
      ? allPosts.slice(0, 3).map(noteCard).join("")
      : '<p class="empty">还没有手记。去 flomo 打上 #' + esc(baseTag) + ' 标签吧。</p>';
  }

  /* ---------- 手记页：筛选与列表 ---------- */

  function renderNotesPage() {
    var feed = document.getElementById("notes-feed");
    if (!feed) return;
    var filtersEl = document.getElementById("notes-filters");
    var countEl = document.getElementById("notes-count");
    var syncMeta = document.getElementById("sync-meta");
    var activeTag = "全部";

    var counts = new Map();
    allPosts.forEach(function (post) {
      tagsWithoutBase(post.tags).forEach(function (tag) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      });
    });
    var tags = Array.from(counts.keys()).sort(function (a, b) {
      return counts.get(b) - counts.get(a) || a.localeCompare(b, "zh");
    });

    function drawFilters() {
      if (!filtersEl) return;
      var buttons = ["全部"].concat(tags);
      filtersEl.innerHTML = buttons.map(function (tag) {
        var active = tag === activeTag;
        var count = tag === "全部" ? allPosts.length : counts.get(tag) || 0;
        return (
          '<button type="button" class="filter-btn' + (active ? " active" : "") + '" ' +
          'data-tag="' + esc(tag) + '" aria-pressed="' + (active ? "true" : "false") + '">' +
          (tag === "全部" ? "全部" : "#" + esc(tag)) +
          '<span class="filter-count">' + count + '</span>' +
          '</button>'
        );
      }).join("");
      filtersEl.querySelectorAll(".filter-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          activeTag = btn.dataset.tag;
          drawFilters();
          drawFeed();
        });
      });
    }

    function drawFeed() {
      var list = allPosts.filter(function (post) {
        return activeTag === "全部" || tagsWithoutBase(post.tags).indexOf(activeTag) !== -1;
      });
      feed.innerHTML = list.length
        ? list.map(noteCard).join("")
        : '<p class="empty">这个标签下还没有手记。</p>';
      if (countEl) countEl.textContent = list.length + " / " + allPosts.length + " 篇";
    }

    if (syncMeta) {
      if (meta.demo) {
        syncMeta.textContent = "示例手记 · 连接 flomo 后会自动更新";
      } else {
        syncMeta.textContent = "来自 flomo" + (meta.updatedAt ? " · 更新于 " + formatDate(meta.updatedAt) : "");
      }
    }

    drawFilters();
    drawFeed();
  }

  /* ---------- 关于我：喜欢的东西 + 联系方式 ---------- */

  function renderAbout() {
    var loves = document.getElementById("loves");
    if (loves && Array.isArray(S.about && S.about.loves)) {
      loves.innerHTML = S.about.loves.map(function (x) {
        return '<span class="love-chip">' + esc(x) + '</span>';
      }).join("");
    }
    var linksEl = document.getElementById("contact-links");
    if (linksEl && Array.isArray(S.about && S.about.links)) {
      linksEl.innerHTML = S.about.links.map(function (link) {
        var inner = '<span class="contact-label">' + esc(link.label || "") + '</span><span class="contact-value">' + esc(link.value || "") + '</span>';
        return link.url
          ? '<a class="contact-link" href="' + esc(link.url) + '">' + inner + '</a>'
          : '<span class="contact-link is-static">' + inner + '</span>';
      }).join("");
    }
  }

  /* ---------- IP 小茜：眼球跟随 + 3D 轻摆 + 场景视差 ---------- */

  function initMascotMotion() {
    var mascot = document.getElementById("mascot");
    if (!mascot) return;
    var stage = mascot.querySelector(".mascot-stage");
    if (!stage) return;
    var eyeShift = mascot.querySelector("#mascot-eye-shift");
    var heroArt = mascot.closest(".hero-art");
    var halo = heroArt ? heroArt.querySelector(".halo") : null;
    var ground = heroArt ? heroArt.querySelector(".mascot-ground") : null;
    var floatItems = heroArt ? Array.prototype.slice.call(heroArt.querySelectorAll(".float-sticker, .float-flower")) : [];
    var sparkles = heroArt ? Array.prototype.slice.call(heroArt.querySelectorAll(".sparkle")) : [];
    var sprigA = heroArt ? heroArt.querySelector(".sprig-a img") : null;
    var sprigB = heroArt ? heroArt.querySelector(".sprig-b img") : null;
    var sprigFront = heroArt ? heroArt.querySelector(".sprig-front img") : null;
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var target = { x: 0, y: 0 };
    var current = { x: 0, y: 0 };

    function aim(clientX, clientY) {
      var rect = mascot.getBoundingClientRect();
      var centerX = rect.left + rect.width / 2;
      var centerY = rect.top + rect.height * 0.44;
      var dx = clientX - centerX;
      var dy = clientY - centerY;
      var distance = Math.hypot(dx, dy) || 1;
      var reach = Math.min(1, distance / Math.max(190, rect.width * 0.85));
      target.x = (dx / distance) * reach;
      target.y = (dy / distance) * reach;
    }

    document.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      aim(event.clientX, event.clientY);
    }, { passive: true });

    document.documentElement.addEventListener("pointerleave", function () {
      target.x = 0;
      target.y = 0;
    });

    function paint() {
      var x = current.x;
      var y = current.y;

      stage.style.transform =
        "perspective(760px) rotateY(" + (x * 5.2).toFixed(2) + "deg) rotateX(" +
        (-y * 3.5).toFixed(2) + "deg) translate3d(" +
        (x * 6.5).toFixed(2) + "px, " + (y * 4.2).toFixed(2) + "px, 0)";

      if (eyeShift) {
        eyeShift.setAttribute(
          "transform",
          "translate(" + (x * 7).toFixed(2) + " " + (y * 3.2).toFixed(2) + ")"
        );
      }

      var lightX = 64 + x * 28;
      var lightY = 30 + y * 22;
      stage.style.setProperty("--light-x", lightX.toFixed(1) + "%");
      stage.style.setProperty("--light-y", lightY.toFixed(1) + "%");
      stage.style.setProperty("--shade-x", (100 - lightX).toFixed(1) + "%");
      stage.style.setProperty("--shade-y", (100 - lightY).toFixed(1) + "%");

      if (halo) {
        halo.style.transform =
          "translate3d(" + (-x * 10).toFixed(2) + "px, " + (-y * 6).toFixed(2) + "px, 0)";
      }
      if (ground) {
        ground.style.transform =
          "translateX(-50%) translate3d(" + (x * 8).toFixed(2) + "px, " + (y * 3).toFixed(2) + "px, 0)";
      }
      floatItems.forEach(function (el, i) {
        var k = (i % 2 === 0 ? 1 : -1) * (4 + i * 1.6);
        el.style.setProperty("--par-x", (x * k).toFixed(2) + "px");
        el.style.setProperty("--par-y", (y * k * 0.6).toFixed(2) + "px");
      });
      sparkles.forEach(function (el, i) {
        var k = (i % 2 === 0 ? -1 : 1) * 5;
        el.style.translate = (x * k).toFixed(2) + "px " + (y * k * 0.6).toFixed(2) + "px";
      });
      if (sprigA) sprigA.style.translate = (-x * 5).toFixed(2) + "px " + (-y * 3).toFixed(2) + "px";
      if (sprigB) sprigB.style.translate = (x * 4).toFixed(2) + "px " + (y * 2.5).toFixed(2) + "px";
      if (sprigFront) sprigFront.style.translate = (-x * 10).toFixed(2) + "px " + (-y * 6).toFixed(2) + "px";
    }

    if (reduce) {
      paint();
      return;
    }

    function loop() {
      current.x += (target.x - current.x) * 0.12;
      current.y += (target.y - current.y) * 0.12;
      paint();
      window.requestAnimationFrame(loop);
    }
    window.requestAnimationFrame(loop);
  }

  /* ---------- 首页：可以拖、可以点的小贴纸 ---------- */

  function initPlayfulStickers() {
    var heroArt = document.querySelector(".hero-art");
    if (!heroArt) return;
    var items = heroArt.querySelectorAll(".float-sticker, .float-flower");
    Array.prototype.forEach.call(items, function (el) {
      var drag = null;

      el.addEventListener("dragstart", function (event) {
        event.preventDefault();
      });

      el.addEventListener("pointerdown", function (event) {
        if (event.button !== undefined && event.button !== 0) return;
        if (drag) return;
        var artRect = heroArt.getBoundingClientRect();
        var rect = el.getBoundingClientRect();
        drag = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          baseX: parseFloat(el.dataset.dragX || "0") || 0,
          baseY: parseFloat(el.dataset.dragY || "0") || 0,
          minDx: artRect.left - rect.left,
          maxDx: artRect.right - rect.right,
          minDy: artRect.top - rect.top,
          maxDy: artRect.bottom - rect.bottom,
          moved: false
        };
        try {
          el.setPointerCapture(event.pointerId);
        } catch (err) {
          /* pointer capture 不支持时仍可正常使用鼠标拖动 */
        }
        el.classList.add("is-dragging");
        event.preventDefault();
      });

      el.addEventListener("pointermove", function (event) {
        if (!drag || event.pointerId !== drag.pointerId) return;
        var dx = event.clientX - drag.startX;
        var dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) > 4) drag.moved = true;
        if (!drag.moved) return;
        dx = Math.max(drag.minDx, Math.min(drag.maxDx, dx));
        dy = Math.max(drag.minDy, Math.min(drag.maxDy, dy));
        var nextX = drag.baseX + dx;
        var nextY = drag.baseY + dy;
        el.dataset.dragX = nextX.toFixed(2);
        el.dataset.dragY = nextY.toFixed(2);
        el.style.setProperty("--drag-x", nextX.toFixed(2) + "px");
        el.style.setProperty("--drag-y", nextY.toFixed(2) + "px");
      });

      function finish(event) {
        if (!drag || (event && event.pointerId !== drag.pointerId)) return;
        var moved = drag.moved;
        var pointerId = drag.pointerId;
        drag = null;
        if (el.hasPointerCapture && el.hasPointerCapture(pointerId)) {
          try {
            el.releasePointerCapture(pointerId);
          } catch (err) {
            /* 忽略释放失败 */
          }
        }
        el.classList.remove("is-dragging");
        if (!moved && event && event.type !== "pointercancel") {
          el.classList.remove("is-popping");
          void el.offsetWidth;
          el.classList.add("is-popping");
          window.setTimeout(function () {
            el.classList.remove("is-popping");
          }, 520);
        }
      }

      el.addEventListener("pointerup", finish);
      el.addEventListener("pointercancel", finish);
    });
  }

  /* ---------- 首页：愿景板旁的小茜，点一下换句话 ---------- */

  function initGuideChat() {
    var guide = document.querySelector(".vision-guide");
    if (!guide) return;
    var bubble = guide.querySelector(".guide-bubble");
    if (!bubble) return;
    var lines = [
      "看看我的四块蓝图",
      "今天也在收集闪光",
      "慢慢来，也会发芽",
      "先把喜欢的贴上来",
      "愿望在排队，别急"
    ];
    var index = 0;
    var timer = null;
    guide.addEventListener("click", function () {
      index = (index + 1) % lines.length;
      bubble.textContent = lines[index];
      bubble.classList.remove("is-talking");
      void bubble.offsetWidth;
      bubble.classList.add("is-talking");
      window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        bubble.classList.remove("is-talking");
      }, 520);
    });
  }

  /* ---------- 启动 ---------- */

  bindContent();
  renderFacts();
  renderVision();
  renderNotesPreview();
  renderNotesPage();
  renderAbout();
  initVisionEditor();
  initVisionMarkdownEditor();
  initGuideChat();
  initPlayfulStickers();
  initMascotMotion();
})();
