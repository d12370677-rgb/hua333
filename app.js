(() => {
  "use strict";

  const canvas = document.getElementById("board");
  const ctx = canvas.getContext("2d");

  // ===== State =====
  let drawing = false;
  let mode = "pen";
  let currentColor = "#000000";
  let brushSize = 4;
  let eraserSize = 10;
  let lastX = 0;
  let lastY = 0;

  // ===== Elements =====
  const swatches = document.querySelectorAll(".swatch");
  const customColor = document.getElementById("customColor");
  const brushSizeEl = document.getElementById("brushSize");
  const eraserSizeEl = document.getElementById("eraserSize");

  const penBtn = document.getElementById("penBtn");
  const eraserBtn = document.getElementById("eraserBtn");
  const clearBtn = document.getElementById("clearBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const uploadBtn = document.getElementById("uploadBtn");

  const gallery = document.getElementById("gallery");
  const clearGalleryBtn = document.getElementById("clearGalleryBtn");

  // ===== Inspiration Lottery =====
  const prompts = [
    "畫一個「今天的天氣」",
    "畫一個「你想說但沒說的話」",
    "畫一個「你現在最需要的東西」",
    "畫一個「告別」的形狀",
    "只用兩種顏色完成一張圖",
    "畫一個「會發光的物體」",
    "畫一個「只有輪廓的角色」",
    "把你的名字畫成一個符號",
    "畫一個「你想回去的地方」",
    "畫一個「聽到某首歌的感覺」",
    "畫一個「你的守護小怪獸」",
    "畫一個「今天的情緒地形圖」",
    "畫一個「不可能存在的植物」",
    "畫一個「你想給未來自己的禮物」",
    "畫一個「一個圓，延伸成故事」",
    "畫一個「你最近在逃避的事情（用抽象表達）」",
    "畫一個「很小、但很重要」",
    "畫一個「如果今天是一種顏色」"
  ];

  const drawPromptBtn = document.getElementById("drawPromptBtn");
  const rerollBtn = document.getElementById("rerollBtn");
  const goDrawBtn = document.getElementById("goDrawBtn");
  const promptLast = document.getElementById("promptLast");
  const promptStickyText = document.getElementById("promptStickyText");
  const promptTimer = document.getElementById("promptTimer");

  const promptModal = document.getElementById("promptModal");
  const promptText = document.getElementById("promptText");
  const promptGoDraw = document.getElementById("promptGoDraw");
  const promptReroll = document.getElementById("promptReroll");
  const promptClose = document.getElementById("promptClose");

  function pickPrompt() {
    const idx = Math.floor(Math.random() * prompts.length);
    return prompts[idx];
  }

  function setLastPrompt(text) {
    if (promptLast) promptLast.textContent = text;
    if (promptStickyText) promptStickyText.textContent = text;
    // Optional: persist last prompt
    try { localStorage.setItem("drawing_wall_last_prompt_v1", text); } catch {}
  }

  function loadLastPrompt() {
    try {
      const t = localStorage.getItem("drawing_wall_last_prompt_v1");
      if (t && promptLast) promptLast.textContent = t;
      if (t && promptStickyText) promptStickyText.textContent = t;
    } catch {}
  }


  // ===== Countdown Timer (for timed prompts) =====
  let timerId = null;
  let timerEndsAt = 0;

  function formatMMSS(sec){
    const s = Math.max(0, sec|0);
    const mm = String(Math.floor(s / 60)).padStart(2, "0");
    const ss = String(s % 60).padStart(2, "0");
    return mm + ":" + ss;
  }

  function renderTimer(){
    if (!promptTimer) return;
    const left = Math.max(0, Math.ceil((timerEndsAt - Date.now()) / 1000));
    promptTimer.textContent = "倒數：" + formatMMSS(left);
    promptTimer.style.display = left > 0 ? "inline-block" : "none";
    if (left <= 0) {
      stopTimer();
      // Gentle notice
      try { alert("時間到！你可以按「下載」保存，或再抽一題。"); } catch(e) {}
    }
  }

  function startTimer(seconds){
    stopTimer();
    if (!promptTimer) return;
    timerEndsAt = Date.now() + (seconds * 1000);
    promptTimer.style.display = "inline-block";
    renderTimer();
    timerId = setInterval(renderTimer, 250);
  }

  function stopTimer(){
    if (timerId) clearInterval(timerId);
    timerId = null;
    timerEndsAt = 0;
    if (promptTimer) {
      promptTimer.style.display = "none";
      promptTimer.textContent = "";
    }
  }

  function openModalWithPrompt(text) {
    if (!promptModal) return;
    promptText.textContent = text;
    promptModal.classList.add("is-open");
    promptModal.setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    if (!promptModal) return;
    promptModal.classList.remove("is-open");
    promptModal.setAttribute("aria-hidden", "true");
  }

  function drawOne() {
    const p = pickPrompt();
    setLastPrompt(p);
    openModalWithPrompt(p);
  }

  // Wire buttons (if present)
  if (drawPromptBtn) drawPromptBtn.addEventListener("click", drawOne);
  if (rerollBtn) rerollBtn.addEventListener("click", drawOne);
  if (promptReroll) promptReroll.addEventListener("click", drawOne);

  function scrollToCanvas() {
    const el = document.getElementById("drawing");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (goDrawBtn) goDrawBtn.addEventListener("click", scrollToCanvas);
  if (promptGoDraw) promptGoDraw.addEventListener("click", () => {
    closeModal();
    scrollToCanvas();
  });

  if (promptClose) promptClose.addEventListener("click", closeModal);
  if (promptModal) {
    promptModal.addEventListener("click", (e) => {
      const t = e.target;
      if (t && t.dataset && t.dataset.close) closeModal();
    });
  }

  // ===== Works toggle (Gallery section) =====
  const worksSection = document.getElementById("worksSection");
  const openWorksBtn = document.getElementById("openWorksBtn");
  const closeWorksBtn = document.getElementById("closeWorksBtn");

  function openWorks() {
    if (!worksSection) return;
    worksSection.classList.remove("is-collapsed");
    worksSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeWorks() {
    if (!worksSection) return;
    worksSection.classList.add("is-collapsed");
    scrollToCanvas();
  }

  if (openWorksBtn) openWorksBtn.addEventListener("click", openWorks);
  if (closeWorksBtn) closeWorksBtn.addEventListener("click", closeWorks);

  // Load last prompt on init
  loadLastPrompt();

  // ===== Utils =====
  function fillWhite() {
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  // 初始化白底，避免下載是透明底
  fillWhite();

  function setMode(m) { mode = m; }
  function setColor(c) { currentColor = c; mode = "pen"; }

  function getPos(evt) {
    const rect = canvas.getBoundingClientRect();
    const t = evt.touches && evt.touches[0];
    const clientX = t ? t.clientX : evt.clientX;
    const clientY = t ? t.clientY : evt.clientY;

    // 轉換成 canvas 內部座標（避免 RWD 拉伸後座標偏掉）
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function startDraw(evt) {
    drawing = true;
    const p = getPos(evt);
    lastX = p.x;
    lastY = p.y;
  }

  function endDraw() { drawing = false; }

  function draw(evt) {
    if (!drawing) return;
    evt.preventDefault();

    const p = getPos(evt);
    const x = p.x, y = p.y;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (mode === "eraser") {
      ctx.strokeStyle = "white";
      ctx.lineWidth = eraserSize;
    } else {
      ctx.strokeStyle = currentColor;
      ctx.lineWidth = brushSize;
    }

    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();

    lastX = x;
    lastY = y;
  }

  // ===== Events: Toolbar =====
  swatches.forEach(btn => {
    btn.addEventListener("click", () => setColor(btn.dataset.color));
  });

  customColor.addEventListener("change", (e) => setColor(e.target.value));
  brushSizeEl.addEventListener("change", (e) => brushSize = parseInt(e.target.value, 10));
  eraserSizeEl.addEventListener("change", (e) => eraserSize = parseInt(e.target.value, 10));

  penBtn.addEventListener("click", () => setMode("pen"));
  eraserBtn.addEventListener("click", () => setMode("eraser"));

  clearBtn.addEventListener("click", () => fillWhite());

  downloadBtn.addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = `my_drawing_${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  });

  // ===== Mouse & Touch =====
  canvas.addEventListener("mousedown", startDraw);
  canvas.addEventListener("mousemove", draw);
  window.addEventListener("mouseup", endDraw);
  canvas.addEventListener("mouseleave", endDraw);

  canvas.addEventListener("touchstart", startDraw, { passive: false });
  canvas.addEventListener("touchmove", draw, { passive: false });
  canvas.addEventListener("touchend", endDraw);

  // ===== "Upload" Gallery (localStorage demo) =====
  const LS_KEY = "drawing_wall_gallery_v1";

  function loadGallery() {
    const raw = localStorage.getItem(LS_KEY);
    try {
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveGallery(items) {
    localStorage.setItem(LS_KEY, JSON.stringify(items));
  }

  function safeId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return String(Date.now()) + "_" + String(Math.random()).slice(2);
  }

  function renderGallery() {
    const items = loadGallery();
    gallery.innerHTML = "";

    if (!items.length) {
      gallery.innerHTML = `<p class="muted" style="text-align:center; margin: 10px 0;">目前還沒有作品（本機）。上傳第一張吧。</p>`;
      return;
    }

    // 最新的顯示在最前面
    items.slice().reverse().forEach(item => {
      const card = document.createElement("div");
      card.className = "card";

      const img = document.createElement("img");
      img.src = item.dataUrl;
      img.alt = "uploaded drawing";

      const meta = document.createElement("div");
      meta.className = "card-meta";

      const time = document.createElement("span");
      time.textContent = new Date(item.createdAt).toLocaleString();

      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "刪除";
      del.addEventListener("click", () => {
        const next = loadGallery().filter(x => x.id !== item.id);
        saveGallery(next);
        renderGallery();
      });

      meta.appendChild(time);
      meta.appendChild(del);

      card.appendChild(img);
      card.appendChild(meta);
      gallery.appendChild(card);
    });
  }

  uploadBtn.addEventListener("click", () => {
    const dataUrl = canvas.toDataURL("image/png");

    // localStorage 容量有限，做基本防呆
    if (dataUrl.length > 2_000_000) {
      alert("圖片太大，這版示範用 localStorage 存，建議縮小畫布或改用後端/雲端儲存。");
      return;
    }

    const items = loadGallery();
    items.push({
      id: safeId(),
      createdAt: Date.now(),
      dataUrl
    });

    // 保留最近 30 張，避免爆容量
    const trimmed = items.slice(-30);
    saveGallery(trimmed);
    renderGallery();
  });

  clearGalleryBtn.addEventListener("click", () => {
    localStorage.removeItem(LS_KEY);
    renderGallery();
  });

  

  // ===== Public API for homepage (carousel etc.) =====
  window.DrawingWall = {
    setPrompt: (text) => setLastPrompt(text),
    startTimer: (seconds) => startTimer(seconds),
    stopTimer: () => stopTimer(),
  };

  // First render
  renderGallery();
})();
