const i18n = {
  en: {
    title: "Visiting Card Editor",
    language: "বাংলা",
    install: "Install",
    addText: "Add Text",
    addBnText: "Add Bengali Text",
    addEnText: "Add English Text",
    delete: "Delete",
    print: "Print / PDF",
    font: "Font",
    uploadFont: "Upload Font",
    size: "Size",
    color: "Color",
    templates: "Templates",
    fontLoaded: "Font loaded",
    fontError: "Could not load font"
  },
  bn: {
    title: "ভিজিটিং কার্ড এডিটর",
    language: "English",
    install: "ইনস্টল",
    addText: "টেক্সট যোগ করুন",
    addBnText: "বাংলা টেক্সট যোগ করুন",
    addEnText: "ইংরেজি টেক্সট যোগ করুন",
    delete: "মুছুন",
    print: "প্রিন্ট / পিডিএফ",
    font: "ফন্ট",
    uploadFont: "ফন্ট আপলোড",
    size: "সাইজ",
    color: "রং",
    templates: "টেমপ্লেট",
    fontLoaded: "ফন্ট লোড হয়েছে",
    fontError: "ফন্ট লোড করা যায়নি"
  }
};

let currentLang = localStorage.getItem("card-editor-lang") || "en";
let selectedEl = null;
let elementCount = 0;
let deferredInstallPrompt = null;

const $ = (id) => document.getElementById(id);
const card = $("card");

const fontFallbacks = {
  Inter: "sans-serif",
  "Hind Siliguri": "sans-serif",
  Arial: "sans-serif",
  "Segoe UI": "sans-serif",
  Georgia: "serif"
};

function t(key) {
  return i18n[currentLang]?.[key] || i18n.en[key] || key;
}

function applyI18n() {
  document.documentElement.lang = currentLang === "bn" ? "bn" : "en";
  document.title = t("title");

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
}

function getFontStack(family) {
  const fallback = fontFallbacks[family] || "sans-serif";
  return `'${family}', ${fallback}`;
}

function getTextEl(el) {
  return el?.querySelector(".card-text") || null;
}

function rgbToHex(rgb) {
  const match = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!match) return null;

  return (
    "#" +
    [match[1], match[2], match[3]]
      .map((value) => Number(value).toString(16).padStart(2, "0"))
      .join("")
  );
}

function addFontOption(family) {
  const select = $("fontSelect");
  const exists = [...select.options].some((option) => option.value === family);

  if (!exists) {
    const option = document.createElement("option");
    option.value = family;
    option.textContent = family;
    select.appendChild(option);
  }
}

function applyInspector(el) {
  const textEl = getTextEl(el);
  if (!textEl) return;

  const computed = getComputedStyle(textEl);
  const family = computed.fontFamily.split(",")[0].replace(/['"]/g, "").trim();

  addFontOption(family);

  $("fontSelect").value = family;
  $("fontSize").value = parseInt(computed.fontSize, 10) || 28;
  $("textColor").value = rgbToHex(computed.color) || "#111111";
}

function select(el) {
  if (selectedEl) {
    selectedEl.classList.remove("selected");
  }

  selectedEl = el;

  if (selectedEl) {
    selectedEl.classList.add("selected");
  }

  applyInspector(el);
}

function selectTextRange(textEl) {
  const range = document.createRange();
  range.selectNodeContents(textEl);

  const selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
}

function startDrag(event, el) {
  event.preventDefault();

  const startX = event.clientX;
  const startY = event.clientY;

  const cardRect = card.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();

  const originalLeft = elRect.left - cardRect.left;
  const originalTop = elRect.top - cardRect.top;

  function move(moveEvent) {
    let left = originalLeft + (moveEvent.clientX - startX);
    let top = originalTop + (moveEvent.clientY - startY);

    left = Math.max(0, Math.min(left, card.clientWidth - el.offsetWidth));
    top = Math.max(0, Math.min(top, card.clientHeight - el.offsetHeight));

    el.style.left = `${left}px`;
    el.style.top = `${top}px`;
  }

  function up() {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
  }

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

function startResize(event, el) {
  event.preventDefault();

  const startX = event.clientX;
  const startY = event.clientY;

  const startWidth = el.offsetWidth;
  const startHeight = el.offsetHeight;

  function move(moveEvent) {
    const width = Math.max(40, startWidth + (moveEvent.clientX - startX));
    const height = Math.max(24, startHeight + (moveEvent.clientY - startY));

    el.style.width = `${width}px`;
    el.style.height = `${height}px`;
  }

  function up() {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
  }

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
}

function makeInteractive(el, textEl, handle) {
  el.addEventListener("pointerdown", (event) => {
    if (textEl.isContentEditable || event.target === handle) return;

    event.preventDefault();
    select(el);
    startDrag(event, el);
  });

  el.addEventListener("dblclick", () => {
    textEl.contentEditable = "true";
    textEl.focus();
    selectTextRange(textEl);
  });

  textEl.addEventListener("blur", () => {
    textEl.contentEditable = "false";
  });

  handle.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    event.preventDefault();
    select(el);
    startResize(event, el);
  });
}

function createTextElement(text, x = 40, y = 40, options = {}) {
  elementCount += 1;

  const el = document.createElement("div");
  el.className = "card-element";
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.width = options.width ? `${options.width}px` : "300px";

  const textEl = document.createElement("div");
  textEl.className = "card-text";
  textEl.textContent = text;
  textEl.style.fontSize = `${options.fontSize || 28}px`;

  if (options.fontFamily) {
    textEl.style.fontFamily = getFontStack(options.fontFamily);
  }

  const handle = document.createElement("div");
  handle.className = "resize-handle";

  el.append(textEl, handle);
  card.appendChild(el);

  makeInteractive(el, textEl, handle);
  select(el);

  return el;
}

function initDefaultCard() {
  createTextElement("Your Name", 40, 28, {
    fontSize: 36,
    width: 340,
    fontFamily: "Inter"
  });

  createTextElement("Designation", 40, 80, {
    fontSize: 22,
    width: 300,
    fontFamily: "Inter"
  });

  createTextElement("আপনার নাম", 40, 118, {
    fontSize: 28,
    width: 340,
    fontFamily: "Hind Siliguri"
  });

  createTextElement("পদবি", 40, 162, {
    fontSize: 20,
    width: 300,
    fontFamily: "Hind Siliguri"
  });

  createTextElement("+880 1XXX-XXXXXX | info@example.com", 40, 300, {
    fontSize: 18,
    width: 520,
    fontFamily: "Inter"
  });

  select(null);
}

function bindToolbar() {
  $("langBtn").addEventListener("click", () => {
    currentLang = currentLang === "en" ? "bn" : "en";
    localStorage.setItem("card-editor-lang", currentLang);
    applyI18n();
  });

  $("addText").addEventListener("click", () => {
    createTextElement(
      currentLang === "bn" ? "নতুন টেক্সট" : "New Text",
      50,
      50 + elementCount * 10
    );
  });

  $("addBnText").addEventListener("click", () => {
    createTextElement("বাংলা টেক্সট", 50, 80 + elementCount * 10, {
      fontFamily: "Hind Siliguri"
    });
  });

  $("addEnText").addEventListener("click", () => {
    createTextElement("English Text", 50, 110 + elementCount * 10, {
      fontFamily: "Inter"
    });
  });

  $("deleteBtn").addEventListener("click", () => {
    if (selectedEl) {
      selectedEl.remove();
      select(null);
    }
  });

  $("printBtn").addEventListener("click", () => {
    window.print();
  });

  $("fontSelect").addEventListener("change", (event) => {
    const textEl = getTextEl(selectedEl);
    if (textEl) {
      textEl.style.fontFamily = getFontStack(event.target.value);
    }
  });

  $("fontSize").addEventListener("input", (event) => {
    const textEl = getTextEl(selectedEl);
    if (textEl) {
      textEl.style.fontSize = `${event.target.value}px`;
    }
  });

  $("textColor").addEventListener("input", (event) => {
    const textEl = getTextEl(selectedEl);
    if (textEl) {
      textEl.style.color = event.target.value;
    }
  });

  $("fontUpload").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const family =
      file.name
        .replace(/\.[^/.]+$/, "")
        .replace(/[-_]+/g, " ")
        .trim() || "Custom Font";

    try {
      const buffer = await file.arrayBuffer();
      const font = new FontFace(family, buffer);

      await font.load();
      document.fonts.add(font);

      addFontOption(family);
      $("fontSelect").value = family;

      const textEl = getTextEl(selectedEl);
      if (textEl) {
        textEl.style.fontFamily = getFontStack(family);
      }

      alert(`${t("fontLoaded")}: ${family}`);
    } catch (error) {
      console.error(error);
      alert(t("fontError"));
    }

    event.target.value = "";
  });

  document.querySelectorAll(".templateBtn").forEach((button) => {
    button.addEventListener("click", () => {
      card.dataset.template = button.dataset.template;
    });
  });

  card.addEventListener("pointerdown", (event) => {
    if (event.target === card) {
      select(null);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!selectedEl) return;

    const activeTag = document.activeElement?.tagName?.toLowerCase();
    if (activeTag === "input" || activeTag === "select" || activeTag === "textarea") {
      return;
    }

    const textEl = getTextEl(selectedEl);
    if (textEl && textEl.isContentEditable) return;

    if (event.key === "Delete" || event.key === "Backspace") {
      event.preventDefault();
      selectedEl.remove();
      select(null);
    }
  });
}

function bindPWAInstall() {
  const installBtn = $("installBtn");

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    installBtn.hidden = false;
  });

  installBtn.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;

    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;

    deferredInstallPrompt = null;
    installBtn.hidden = true;
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    installBtn.hidden = true;
  });
}

function registerServiceWorker() {
  if (
    "serviceWorker" in navigator &&
    (location.protocol === "https:" || location.protocol === "http:")
  ) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(console.error);
    });
  }
}

applyI18n();
bindToolbar();
bindPWAInstall();
registerServiceWorker();
initDefaultCard();
