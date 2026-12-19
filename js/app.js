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

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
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

  function renderVision() {
    var groupsEl = document.getElementById("vision-groups");
    if (!groupsEl) return;
    var vision = S.vision || {};
    var groups = Array.isArray(vision.groups) ? vision.groups : [];
    if (!groups.length) {
      groupsEl.innerHTML = '<p class="empty">愿景板还空着，先留四个位置给未来。</p>';
      return;
    }
    var defaultTones = ["butter", "pink", "leaf", "lilac"];
    groupsEl.innerHTML = groups.map(function (group, i) {
      var tone = group.tone || defaultTones[i % defaultTones.length];
      var items = Array.isArray(group.items) ? group.items : [];
      var list = items.map(function (item) {
        var warning = /闭嘴吧|少说两句/.test(String(item));
        return '<li' + (warning ? ' class="is-warning"' : '') + '>' + esc(item) + '</li>';
      }).join("");
      return (
        '<article class="vision-card tone-' + esc(tone) + '">' +
          '<span class="tape" aria-hidden="true"></span>' +
          '<div class="vision-card-top">' +
            '<span class="vision-index">' + esc(group.index || String(i + 1).padStart(2, "0")) + '</span>' +
            '<span class="vision-star" aria-hidden="true">✦</span>' +
          '</div>' +
          '<h3>' + esc(group.title || "") + '</h3>' +
          (group.subtitle ? '<p class="vision-subtitle">' + esc(group.subtitle) + '</p>' : '') +
          '<ul class="vision-list">' + list + '</ul>' +
        '</article>'
      );
    }).join("");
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
  initGuideChat();
  initPlayfulStickers();
  initMascotMotion();
})();
