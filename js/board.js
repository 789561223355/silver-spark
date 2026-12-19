/* ============================================================
   一根茜草 · 愿景板图片洞洞板
   - 原 01 我的梦 / 02 愿景的图片洞洞板已合并为一块
   - 默认图来自参考文件里的 01 / 02 图片
   - 支持上传、替换、删除、拖拽排版
   - 改动保存在当前浏览器 localStorage（不会影响其他访客）
   ============================================================ */

(function () {
  "use strict";

  var STORAGE_KEY = "qiancao_pegboards_v1";
  var MAX_EDGE = 1000;
  var MAX_FILE_BYTES = 20 * 1024 * 1024;
  var BASE_HINT = "拖动照片排版 · 点照片替换 · 改动只保存在当前浏览器";
  var TAPE_COLORS = ["#d9f2c4", "#ffe6a3", "#ffd6ec", "#cfe8ff", "#e4d9ff"];

  var DEFAULT_ITEMS = {
    vision: [
      {
        id: "dream-desk",
        src: "assets/board/dream-desk.webp",
        alt: "暖光书桌 · 通透秩序",
        x: 3,
        y: 4,
        w: 30,
        rot: -4.5,
        z: 1,
        tape: "#d9f2c4"
      },
      {
        id: "dream-gallery",
        src: "assets/board/dream-gallery.webp",
        alt: "极简展厅 · 聚光标杆",
        x: 35,
        y: 24,
        w: 28,
        rot: 3.2,
        z: 2,
        tape: "#ffe6a3"
      },
      {
        id: "vision-room",
        src: "assets/board/vision-room.webp",
        alt: "柔和光影 · 契合自我的空间",
        x: 67,
        y: 5,
        w: 28,
        rot: 3,
        z: 3,
        tape: "#ffd6ec"
      },
      {
        id: "vision-dancer",
        src: "assets/board/vision-dancer.webp",
        alt: "舞者剪影 · 行止舒展",
        x: 58,
        y: 46,
        w: 27,
        rot: -4,
        z: 4,
        tape: "#cfe8ff"
      }
    ]
  };

  var state = null;
  var boards = {};
  var pendingReplace = { vision: null };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function uid() {
    return "img-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  function toNumber(value, fallback) {
    var num = Number(value);
    return isFinite(num) ? num : fallback;
  }

  function normalizeItem(raw) {
    if (!raw || typeof raw !== "object") return null;
    var src = typeof raw.src === "string" ? raw.src : "";
    if (!src) return null;
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : uid(),
      src: src,
      alt: typeof raw.alt === "string" && raw.alt ? raw.alt : "洞洞板照片",
      x: toNumber(raw.x, 6),
      y: toNumber(raw.y, 8),
      w: Math.max(15, Math.min(60, toNumber(raw.w, 32))),
      rot: toNumber(raw.rot, 0),
      z: toNumber(raw.z, 1),
      tape: typeof raw.tape === "string" && raw.tape ? raw.tape : TAPE_COLORS[0]
    };
  }

  function loadState() {
    var fallback = clone(DEFAULT_ITEMS);
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return fallback;

      // 兼容合并前保存的两块洞洞板：把 dream 和 vision 的图片合到一块。
      var visionItems = Array.isArray(parsed.vision)
        ? parsed.vision.map(normalizeItem).filter(Boolean)
        : null;
      var dreamItems = Array.isArray(parsed.dream)
        ? parsed.dream.map(normalizeItem).filter(Boolean)
        : null;

      if (visionItems && dreamItems) return { vision: visionItems.concat(dreamItems) };
      if (visionItems) return { vision: visionItems };
      if (dreamItems) return { vision: dreamItems };
      return fallback;
    } catch (err) {
      console.warn("读取洞洞板缓存失败：", err);
      return fallback;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error("保存洞洞板失败：", err);
      return false;
    }
  }

  function showStatus(key, message, duration) {
    var info = boards[key];
    if (!info || !info.hint) return;
    info.hint.textContent = message;
    if (info.timer) window.clearTimeout(info.timer);
    info.timer = window.setTimeout(function () {
      info.hint.textContent = BASE_HINT;
    }, duration || 2600);
  }

  function saveWithStatus(key, successMessage) {
    var ok = saveState();
    if (ok) {
      showStatus(key, successMessage || "已保存到当前浏览器");
    } else {
      showStatus(key, "保存失败：浏览器存储空间不足，换一张小一点的图片试试", 5000);
    }
    return ok;
  }

  function boardInfo(key) {
    var boardEl = document.getElementById("board-" + key);
    if (!boardEl) return null;
    var moduleEl = boardEl.closest("[data-board-module]");
    if (!moduleEl) return null;
    return {
      key: key,
      boardEl: boardEl,
      moduleEl: moduleEl,
      hint: moduleEl.querySelector("[data-board-hint]"),
      input: moduleEl.querySelector('[data-board-file="' + key + '"]'),
      addBtn: moduleEl.querySelector('[data-board-add="' + key + '"]'),
      resetBtn: moduleEl.querySelector('[data-board-reset="' + key + '"]'),
      timer: null
    };
  }

  function maxZ(items) {
    return items.reduce(function (max, item) {
      return Math.max(max, toNumber(item.z, 0));
    }, 0);
  }

  function clampPosition(boardEl, photo, item) {
    var boardRect = boardEl.getBoundingClientRect();
    var photoRect = photo.getBoundingClientRect();
    if (!boardRect.width || !boardRect.height) return;
    var maxX = Math.max(0, 100 - (photoRect.width / boardRect.width) * 100);
    var maxY = Math.max(0, 100 - (photoRect.height / boardRect.height) * 100);
    item.x = Math.max(0, Math.min(maxX, toNumber(item.x, 0)));
    item.y = Math.max(0, Math.min(maxY, toNumber(item.y, 0)));
    photo.style.left = item.x + "%";
    photo.style.top = item.y + "%";
  }

  function clampBoard(key) {
    var info = boards[key];
    if (!info) return;
    info.boardEl.querySelectorAll(".board-photo").forEach(function (photo) {
      if (photo._boardItem) clampPosition(info.boardEl, photo, photo._boardItem);
    });
  }

  function renderBoard(key) {
    var info = boards[key];
    if (!info) return;
    var items = state[key] || [];
    info.boardEl.innerHTML = "";

    if (!items.length) {
      var empty = document.createElement("p");
      empty.className = "board-empty";
      empty.textContent = "这块洞洞板还空着，点上方「上传图片」放一张进来。";
      info.boardEl.appendChild(empty);
      return;
    }

    items.forEach(function (item) {
      info.boardEl.appendChild(createPhoto(key, item));
    });

    window.requestAnimationFrame(function () {
      clampBoard(key);
    });
  }

  function createPhoto(key, item) {
    var info = boards[key];
    var photo = document.createElement("div");
    photo.className = "board-photo";
    photo.dataset.id = item.id;
    photo.tabIndex = 0;
    photo.setAttribute("role", "group");
    photo.setAttribute("aria-label", "图片：" + item.alt + "，可拖动排版，点击替换");
    photo.title = item.alt;
    photo.style.left = item.x + "%";
    photo.style.top = item.y + "%";
    photo.style.width = item.w + "%";
    photo.style.transform = "rotate(" + item.rot + "deg)";
    photo.style.zIndex = item.z;
    photo.style.setProperty("--board-tape", item.tape || TAPE_COLORS[0]);
    photo._boardItem = item;

    var img = document.createElement("img");
    img.src = item.src;
    img.alt = item.alt;
    img.draggable = false;
    img.decoding = "async";
    photo.appendChild(img);

    var removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "board-photo-remove";
    removeBtn.setAttribute("aria-label", "移除图片：" + item.alt);
    removeBtn.textContent = "×";
    removeBtn.addEventListener("pointerdown", function (event) {
      event.stopPropagation();
    });
    removeBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      removeItem(key, item.id);
    });
    photo.appendChild(removeBtn);

    var suppressClick = false;
    var drag = null;

    photo.addEventListener("pointerdown", function (event) {
      if (event.button !== undefined && event.button !== 0) return;
      if (event.target.closest(".board-photo-remove")) return;
      suppressClick = false;
      var boardRect = info.boardEl.getBoundingClientRect();
      var photoRect = photo.getBoundingClientRect();
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        itemX: toNumber(item.x, 0),
        itemY: toNumber(item.y, 0),
        boardRect: boardRect,
        maxX: Math.max(0, 100 - (photoRect.width / boardRect.width) * 100),
        maxY: Math.max(0, 100 - (photoRect.height / boardRect.height) * 100),
        moved: false,
        z: null
      };
      try {
        photo.setPointerCapture(event.pointerId);
      } catch (err) {
        /* 某些浏览器不支持 pointer capture 时退化为普通 pointermove */
      }
      photo.focus({ preventScroll: true });
    });

    photo.addEventListener("pointermove", function (event) {
      if (!drag || event.pointerId !== drag.pointerId) return;
      var dx = event.clientX - drag.startX;
      var dy = event.clientY - drag.startY;

      if (!drag.moved && Math.hypot(dx, dy) > 4) {
        drag.moved = true;
        drag.z = maxZ(state[key]) + 1;
        item.z = drag.z;
        photo.style.zIndex = item.z;
        photo.classList.add("is-dragging");
      }
      if (!drag.moved) return;

      var x = drag.itemX + (dx / drag.boardRect.width) * 100;
      var y = drag.itemY + (dy / drag.boardRect.height) * 100;
      item.x = Math.max(0, Math.min(drag.maxX, x));
      item.y = Math.max(0, Math.min(drag.maxY, y));
      photo.style.left = item.x + "%";
      photo.style.top = item.y + "%";
    });

    function finishDrag(event) {
      if (!drag) return;
      if (event && event.pointerId !== drag.pointerId) return;
      if (drag.moved) {
        saveWithStatus(key, "已保存到当前浏览器");
        suppressClick = true;
      }
      photo.classList.remove("is-dragging");
      if (photo.hasPointerCapture && photo.hasPointerCapture(drag.pointerId)) {
        photo.releasePointerCapture(drag.pointerId);
      }
      drag = null;
    }

    photo.addEventListener("pointerup", finishDrag);
    photo.addEventListener("pointercancel", finishDrag);

    photo.addEventListener("click", function (event) {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      event.preventDefault();
      triggerReplace(key, item.id);
    });

    photo.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        triggerReplace(key, item.id);
        return;
      }

      var step = event.shiftKey ? 5 : 1;
      var dx = 0;
      var dy = 0;
      if (event.key === "ArrowLeft") dx = -step;
      if (event.key === "ArrowRight") dx = step;
      if (event.key === "ArrowUp") dy = -step;
      if (event.key === "ArrowDown") dy = step;
      if (!dx && !dy) return;

      event.preventDefault();
      var boardRect = info.boardEl.getBoundingClientRect();
      var photoRect = photo.getBoundingClientRect();
      var maxX = Math.max(0, 100 - (photoRect.width / boardRect.width) * 100);
      var maxY = Math.max(0, 100 - (photoRect.height / boardRect.height) * 100);
      item.x = Math.max(0, Math.min(maxX, toNumber(item.x, 0) + dx));
      item.y = Math.max(0, Math.min(maxY, toNumber(item.y, 0) + dy));
      item.z = maxZ(state[key]) + 1;
      photo.style.left = item.x + "%";
      photo.style.top = item.y + "%";
      photo.style.zIndex = item.z;
      saveWithStatus(key, "已保存到当前浏览器");
    });

    return photo;
  }

  function removeItem(key, id) {
    state[key] = (state[key] || []).filter(function (item) {
      return item.id !== id;
    });
    saveWithStatus(key, "已移除这张图片");
    renderBoard(key);
  }

  function resetBoard(key) {
    var confirmed = window.confirm("恢复默认图片和排版？你上传的图片会从这块洞洞板移除。");
    if (!confirmed) return;
    state[key] = clone(DEFAULT_ITEMS[key]);
    saveWithStatus(key, "已恢复默认图片和排版");
    renderBoard(key);
  }

  function triggerReplace(key, id) {
    var info = boards[key];
    if (!info || !info.input) return;
    pendingReplace[key] = id;
    info.input.value = "";
    info.input.click();
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () {
        reject(new Error("无法读取图片"));
      };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () {
          reject(new Error("无法识别图片"));
        };
        img.onload = function () {
          var scale = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
          var width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
          var height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
          var canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          var ctx = canvas.getContext("2d");
          ctx.fillStyle = "#fffdf7";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          var dataUrl = canvas.toDataURL("image/webp", 0.82);
          if (dataUrl.indexOf("data:image/webp") !== 0) {
            dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function altFromFile(file) {
    var name = (file && file.name) || "上传的图片";
    name = name.replace(/\.[^.]+$/, "");
    return name.slice(0, 80) || "上传的图片";
  }

  function addUploadedItem(key, src, alt) {
    var items = state[key];
    var count = items.length;
    var max = maxZ(items);
    items.push({
      id: uid(),
      src: src,
      alt: alt,
      x: 6 + ((count * 17) % 46),
      y: 10 + ((count * 13) % 40),
      w: 30 + (count % 3) * 2,
      rot: (count % 2 === 0 ? 1 : -1) * (2 + (count % 3)),
      z: max + 1,
      tape: TAPE_COLORS[count % TAPE_COLORS.length]
    });
  }

  function handleFiles(key, files, replaceId) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;

    var valid = list.filter(function (file) {
      return !file.type || file.type.indexOf("image/") === 0;
    });
    if (!valid.length) {
      showStatus(key, "请选择图片文件");
      return;
    }
    if (replaceId) valid = valid.slice(0, 1);

    var oversized = valid.filter(function (file) {
      return file.size > MAX_FILE_BYTES;
    });
    if (oversized.length) {
      showStatus(key, "有图片超过 20MB，换一张小一点的吧", 4200);
      return;
    }

    showStatus(key, "正在处理图片…", 60000);

    Promise.all(valid.map(function (file) {
      return compressImage(file).then(function (src) {
        return { src: src, alt: altFromFile(file) };
      });
    })).then(function (results) {
      if (replaceId) {
        var target = (state[key] || []).find(function (item) {
          return item.id === replaceId;
        });
        if (!target) {
          showStatus(key, "这张图片已经被移除了");
          return;
        }
        target.src = results[0].src;
        target.alt = results[0].alt;
      } else {
        results.forEach(function (result) {
          addUploadedItem(key, result.src, result.alt);
        });
      }
      saveWithStatus(key, "已保存到当前浏览器");
      renderBoard(key);
    }).catch(function (err) {
      console.warn("图片处理失败：", err);
      showStatus(key, "图片处理失败，换一张试试", 4200);
    });
  }

  function bindUpload(key) {
    var info = boards[key];
    if (!info) return;
    if (info.hint) {
      info.hint.setAttribute("role", "status");
      info.hint.setAttribute("aria-live", "polite");
    }
    if (info.addBtn) {
      info.addBtn.addEventListener("click", function () {
        pendingReplace[key] = null;
        info.input.value = "";
        info.input.click();
      });
    }
    if (info.resetBtn) {
      info.resetBtn.addEventListener("click", function () {
        resetBoard(key);
      });
    }
    if (info.input) {
      info.input.addEventListener("change", function () {
        var files = info.input.files ? Array.prototype.slice.call(info.input.files) : [];
        info.input.value = "";
        var replaceId = pendingReplace[key];
        pendingReplace[key] = null;
        handleFiles(key, files, replaceId);
      });
    }
  }

  function bindResize() {
    var timer = null;
    window.addEventListener("resize", function () {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        ["vision"].forEach(function (key) {
          clampBoard(key);
        });
      }, 160);
    });
  }

  function init() {
    state = loadState();
    ["vision"].forEach(function (key) {
      var info = boardInfo(key);
      if (!info) return;
      boards[key] = info;
      bindUpload(key);
      renderBoard(key);
    });
    bindResize();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
