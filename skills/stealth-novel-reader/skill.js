let pageSize = parseInt(localStorage.getItem("kuro_page_size") || "300", 10);
let fontSize = parseInt(localStorage.getItem("kuro_font_size") || "15", 10);
let textAlpha = parseFloat(localStorage.getItem("kuro_text_alpha") || "0.85");
let textColor = localStorage.getItem("kuro_text_color") || "#333333";
let rawBuffer = null;
let bookText = "";
let bookName = "";
let offset = 0;
let encoding = "utf-8";
let chapters = [];

const readerEl = document.getElementById("reader");
const textEl = document.getElementById("text");
const progressEl = document.getElementById("progress");
const encodingBtn = document.getElementById("encodingBtn");
const stealthBtn = document.getElementById("stealthBtn");
const pageSizeSelect = document.getElementById("pageSizeSelect");
const colorSelect = document.getElementById("colorSelect");
const opacityRange = document.getElementById("opacityRange");
const tocPanel = document.getElementById("tocPanel");
const tocList = document.getElementById("tocList");
const tocSearch = document.getElementById("tocSearch");
const tocBtn = document.getElementById("tocBtn");

textEl.style.fontSize = fontSize + "px";
textEl.style.color = textColor;
textEl.style.opacity = textAlpha;
pageSizeSelect.value = String(pageSize);
colorSelect.value = textColor;
opacityRange.value = String(textAlpha);

function parseChapters() {
  chapters = [];
  const regex = /^[ \t ]*((?:第[零一二三四五六七八九十百千万两0-9]{1,8}[章节回卷部篇集]|楔子|序章|序言|引言|尾声|番外|Chapter\s*\d+)[^\n]{0,40})$/gim;
  let match;
  while ((match = regex.exec(bookText)) !== null) {
    chapters.push({ title: match[1].trim(), index: match.index });
  }
  tocBtn.textContent = chapters.length ? `目录(${chapters.length})` : "目录";
}

function renderToc(keyword = "") {
  tocList.innerHTML = "";
  if (!bookText) {
    tocList.innerHTML = '<div class="toc-empty">请先点击左下角导入 TXT 小说</div>';
    return;
  }
  if (!chapters.length) {
    tocList.innerHTML = '<div class="toc-empty">未识别到标准章节标题，可点击底部百分比直接跳转</div>';
    return;
  }

  const kw = keyword.trim().toLowerCase();
  let currentIdx = -1;
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (offset >= chapters[i].index) {
      currentIdx = i;
      break;
    }
  }

  const frag = document.createDocumentFragment();
  let currentEl = null;
  let count = 0;

  chapters.forEach((ch, idx) => {
    if (kw && !ch.title.toLowerCase().includes(kw)) return;
    const div = document.createElement("div");
    div.className = "toc-item" + (idx === currentIdx ? " current" : "");
    div.textContent = ch.title;
    div.addEventListener("click", () => {
      offset = ch.index;
      render();
      tocPanel.classList.remove("open");
    });
    if (idx === currentIdx) currentEl = div;
    frag.appendChild(div);
    count++;
  });

  if (count === 0) {
    tocList.innerHTML = '<div class="toc-empty">没有找到匹配的章节</div>';
  } else {
    tocList.appendChild(frag);
    if (currentEl && !kw) {
      setTimeout(() => currentEl.scrollIntoView({ block: "center" }), 0);
    }
  }
}

function render() {
  if (!bookText) return;
  offset = Math.max(0, Math.min(offset, Math.max(0, bookText.length - 1)));
  textEl.textContent = bookText.slice(offset, offset + pageSize);
  textEl.scrollTop = 0;
  const pct = ((offset / Math.max(1, bookText.length)) * 100).toFixed(1);
  progressEl.textContent = `${pct}%`;
  if (bookName) {
    localStorage.setItem("kuro_novel_pos_" + bookName, offset);
  }
}

function decodeText() {
  if (!rawBuffer) return;
  const decoder = new TextDecoder(encoding);
  bookText = decoder.decode(rawBuffer).replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n");
  parseChapters();
  render();
}

document.getElementById("fileInput").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  bookName = file.name;
  offset = parseInt(localStorage.getItem("kuro_novel_pos_" + bookName) || "0", 10);
  const fr = new FileReader();
  fr.onload = () => { rawBuffer = fr.result; decodeText(); };
  fr.readAsArrayBuffer(file);
});

tocBtn.addEventListener("click", () => {
  const isOpen = tocPanel.classList.toggle("open");
  if (isOpen) {
    tocSearch.value = "";
    renderToc();
    tocSearch.focus();
  }
});

document.getElementById("tocClose").addEventListener("click", () => {
  tocPanel.classList.remove("open");
});

tocSearch.addEventListener("input", (e) => renderToc(e.target.value));

progressEl.addEventListener("click", () => {
  if (!bookText) return;
  const val = prompt("请输入要跳转的进度百分比（0 ~ 100）：", ((offset / bookText.length) * 100).toFixed(1));
  if (val === null) return;
  const num = parseFloat(val);
  if (!isNaN(num) && num >= 0 && num <= 100) {
    offset = Math.floor((num / 100) * bookText.length);
    render();
  }
});

encodingBtn.addEventListener("click", () => {
  encoding = encoding === "utf-8" ? "gbk" : "utf-8";
  encodingBtn.textContent = encoding.toUpperCase();
  decodeText();
});

document.getElementById("fontUp").addEventListener("click", () => {
  fontSize = Math.min(28, fontSize + 1);
  textEl.style.fontSize = fontSize + "px";
  localStorage.setItem("kuro_font_size", fontSize);
});

document.getElementById("fontDown").addEventListener("click", () => {
  fontSize = Math.max(11, fontSize - 1);
  textEl.style.fontSize = fontSize + "px";
  localStorage.setItem("kuro_font_size", fontSize);
});

colorSelect.addEventListener("change", (e) => {
  textColor = e.target.value;
  textEl.style.color = textColor;
  localStorage.setItem("kuro_text_color", textColor);
});

pageSizeSelect.addEventListener("change", (e) => {
  pageSize = parseInt(e.target.value, 10);
  localStorage.setItem("kuro_page_size", pageSize);
  render();
});

opacityRange.addEventListener("input", (e) => {
  textAlpha = parseFloat(e.target.value);
  textEl.style.opacity = textAlpha;
  localStorage.setItem("kuro_text_alpha", textAlpha);
});

stealthBtn.addEventListener("click", () => {
  const on = readerEl.classList.toggle("auto-hide");
  stealthBtn.textContent = on ? "移开隐身: 开" : "移开隐身: 关";
  stealthBtn.classList.toggle("active", on);
});

function nextPage() { if (offset + pageSize < bookText.length) { offset += pageSize; render(); } }
function prevPage() { offset = Math.max(0, offset - pageSize); render(); }

document.getElementById("nextBtn").addEventListener("click", nextPage);
document.getElementById("prevBtn").addEventListener("click", prevPage);

textEl.addEventListener("wheel", (e) => {
  const atTop = textEl.scrollTop === 0;
  const atBottom = Math.ceil(textEl.scrollTop + textEl.clientHeight) >= textEl.scrollHeight;
  if (e.deltaY > 0 && atBottom) { e.preventDefault(); nextPage(); }
  else if (e.deltaY < 0 && atTop) { e.preventDefault(); prevPage(); }
}, { passive: false });

window.addEventListener("keydown", (e) => {
  if (document.activeElement === tocSearch) return;
  if (e.key === "Escape") {
    if (tocPanel.classList.contains("open")) tocPanel.classList.remove("open");
    else readerEl.classList.toggle("boss-hidden");
  } else if (e.key === "ArrowRight") {
    nextPage();
  } else if (e.key === "ArrowLeft") {
    prevPage();
  }
});