/* ==========================================================================
   PkbFlow v2 — Lightweight Vanilla JS (Zero External Libraries)
   Theme Toggle · Code Copy · Reading Progress · Scroll-Spy TOC · Cmd+K Search
   ========================================================================== */

(function () {
  "use strict";

  /* 1. Theme Toggle + Giscus Sync */
  const THEME_KEY = "pkbflow-theme";
  const themeBtn = document.getElementById("themeToggle");

  function syncGiscusTheme(theme) {
    const iframe = document.querySelector("iframe.giscus-frame");
    if (!iframe) return;
    iframe.contentWindow.postMessage(
      { giscus: { setConfig: { theme: theme === "dark" ? "dark" : "light" } } },
      "https://giscus.app"
    );
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (_) {}
    syncGiscusTheme(theme);
  }

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    });
  }

  /* 2. Code Block Header + Copy Button Enhancement */
  document.querySelectorAll(".prose .highlight, .prose > pre").forEach((block) => {
    if (block.closest(".code-wrap")) return;
    const codeEl = block.querySelector("code");
    if (!codeEl) return;

    const langMatch = (codeEl.className || "").match(/language-([a-zA-Z0-9_-]+)/);
    const lang = langMatch ? langMatch[1] : "text";

    const wrap = document.createElement("div");
    wrap.className = "code-wrap";

    const head = document.createElement("div");
    head.className = "code-head";
    head.innerHTML = `<span>${lang}</span><button type="button" class="copy-btn">Copy</button>`;

    block.parentNode.insertBefore(wrap, block);
    wrap.appendChild(head);
    wrap.appendChild(block);

    const copyBtn = head.querySelector(".copy-btn");
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(codeEl.innerText);
        copyBtn.textContent = "Copied!";
        copyBtn.classList.add("is-copied");
        setTimeout(() => {
          copyBtn.textContent = "Copy";
          copyBtn.classList.remove("is-copied");
        }, 1500);
      } catch (_) {
        copyBtn.textContent = "Failed";
      }
    });
  });

  /* 3. Responsive Table Wrapper */
  document.querySelectorAll(".prose table").forEach((table) => {
    if (table.parentElement.classList.contains("table-wrap")) return;
    const wrap = document.createElement("div");
    wrap.className = "table-wrap";
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
  });

  /* 4. Reading Progress & Scroll-Spy TOC */
  const progressBar = document.getElementById("readingProgress");
  const prose = document.querySelector(".prose");
  const tocLinks = Array.from(document.querySelectorAll(".toc-aside .toc-nav a"));

  if (progressBar && prose) {
    const headings = Array.from(prose.querySelectorAll("h2[id], h3[id]"));
    window.addEventListener(
      "scroll",
      () => {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(100, (window.scrollY / docH) * 100) : 0;
        progressBar.style.width = pct + "%";

        if (headings.length && tocLinks.length) {
          let currentId = headings[0].id;
          for (const h of headings) {
            if (h.getBoundingClientRect().top <= 110) currentId = h.id;
          }
          tocLinks.forEach((a) => {
            const hrefId = decodeURIComponent((a.getAttribute("href") || "").replace(/^#/, ""));
            a.classList.toggle("is-active", hrefId === currentId);
          });
        }
      },
      { passive: true }
    );
  }

  /* 5. Zero-Dependency Cmd+K Search (Loads /index.json lazily) */
  const modal = document.getElementById("searchModal");
  const openBtn = document.getElementById("openSearch");
  const closeBtn = document.getElementById("closeSearch");
  const input = document.getElementById("searchInput");
  const resultsEl = document.getElementById("searchResults");

  let indexCache = null;
  let matches = [];
  let selectedIdx = 0;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[ch]));
  }

  async function loadIndex() {
    if (indexCache) return indexCache;
    const url = modal?.getAttribute("data-index-url") || "/index.json";
    try {
      const res = await fetch(url);
      indexCache = await res.json();
    } catch (_) {
      indexCache = [];
    }
    return indexCache;
  }

  function renderResults(q) {
    const term = q.trim().toLowerCase();
    const list = indexCache || [];
    matches = !term
      ? list.slice(0, 10)
      : list.filter((item) => {
          const hay = [item.title, item.summary, item.track, ...(item.categories || []), ...(item.tags || [])]
            .join(" ")
            .toLowerCase();
          return hay.includes(term);
        }).slice(0, 15);

    selectedIdx = Math.min(selectedIdx, Math.max(0, matches.length - 1));

    if (!matches.length) {
      resultsEl.innerHTML = `<div class="search-empty">"${escapeHtml(q)}"에 해당하는 글이 없습니다.</div>`;
      return;
    }

    resultsEl.innerHTML = matches
      .map(
        (m, i) => `
        <a href="${escapeHtml(m.permalink)}" class="search-item ${i === selectedIdx ? "is-selected" : ""}">
          <strong>${escapeHtml(m.title)}</strong>
          <span>${escapeHtml((m.track || "tech").toUpperCase())} · ${escapeHtml((m.categories || []).join(", ") || "Post")} · ${escapeHtml(m.date)}</span>
        </a>`
      )
      .join("");
  }

  async function openSearch() {
    if (!modal) return;
    modal.classList.add("is-open");
    input.value = "";
    selectedIdx = 0;
    resultsEl.innerHTML = `<div class="search-empty">검색 인덱스 불러오는 중...</div>`;
    await loadIndex();
    renderResults("");
    setTimeout(() => input.focus(), 10);
  }

  function closeSearch() {
    if (modal) modal.classList.remove("is-open");
  }

  if (openBtn) openBtn.addEventListener("click", openSearch);
  if (closeBtn) closeBtn.addEventListener("click", closeSearch);
  if (modal) {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeSearch();
    });
  }
  if (input) {
    input.addEventListener("input", (e) => {
      selectedIdx = 0;
      renderResults(e.target.value);
    });
  }

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (modal?.classList.contains("is-open")) closeSearch();
      else openSearch();
      return;
    }
    if (!modal?.classList.contains("is-open")) return;
    if (e.key === "Escape") closeSearch();
    else if (e.key === "ArrowDown" && matches.length) {
      e.preventDefault();
      selectedIdx = (selectedIdx + 1) % matches.length;
      renderResults(input.value);
    } else if (e.key === "ArrowUp" && matches.length) {
      e.preventDefault();
      selectedIdx = (selectedIdx - 1 + matches.length) % matches.length;
      renderResults(input.value);
    } else if (e.key === "Enter" && matches[selectedIdx]) {
      e.preventDefault();
      window.location.href = matches[selectedIdx].permalink;
    }
  });
})();
