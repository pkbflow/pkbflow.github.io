/* ==========================================================================
   PkbFlow v2 — Lightweight Vanilla JS (Zero External Libraries · Zero innerHTML)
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

  /* 2. Code Block Header + Copy Button Enhancement (Pure DOM API) */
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

    const langSpan = document.createElement("span");
    langSpan.textContent = lang;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-btn";
    copyBtn.textContent = "Copy";

    head.appendChild(langSpan);
    head.appendChild(copyBtn);

    block.parentNode.insertBefore(wrap, block);
    wrap.appendChild(head);
    wrap.appendChild(block);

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

  /* 5. Zero-Dependency Cmd+K Search (Pure DOM API, Strict Same-Origin Path Guard) */
  const modal = document.getElementById("searchModal");
  const openBtn = document.getElementById("openSearch");
  const closeBtn = document.getElementById("closeSearch");
  const input = document.getElementById("searchInput");
  const resultsEl = document.getElementById("searchResults");

  let indexCache = null;
  let matches = [];
  let selectedIdx = 0;

  function toSafeRelPath(url) {
    return typeof url === "string" && /^\/(?!\/)/.test(url) ? url : "/";
  }

  function showMessage(text) {
    resultsEl.textContent = "";
    const msg = document.createElement("div");
    msg.className = "search-empty";
    msg.textContent = text;
    resultsEl.appendChild(msg);
  }

  async function loadIndex() {
    if (indexCache) return indexCache;
    const url = toSafeRelPath(modal?.getAttribute("data-index-url") || "/index.json");
    try {
      const res = await fetch(url, { credentials: "same-origin" });
      const data = await res.json();
      indexCache = Array.isArray(data) ? data : [];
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
      : list
          .filter((item) => {
            const hay = [item.title, item.summary, item.track, ...(item.categories || []), ...(item.tags || [])]
              .join(" ")
              .toLowerCase();
            return hay.includes(term);
          })
          .slice(0, 15);

    selectedIdx = Math.min(selectedIdx, Math.max(0, matches.length - 1));

    if (!matches.length) {
      showMessage(`"${q}"에 해당하는 글이 없습니다.`);
      return;
    }

    const frag = document.createDocumentFragment();
    matches.forEach((m, i) => {
      const a = document.createElement("a");
      a.href = toSafeRelPath(m.permalink);
      a.className = i === selectedIdx ? "search-item is-selected" : "search-item";

      const strong = document.createElement("strong");
      strong.textContent = m.title || "";

      const meta = document.createElement("span");
      const cats = Array.isArray(m.categories) && m.categories.length ? m.categories.join(", ") : "Post";
      meta.textContent = `${(m.track || "tech").toUpperCase()} · ${cats} · ${m.date || ""}`;

      a.appendChild(strong);
      a.appendChild(meta);
      frag.appendChild(a);
    });

    resultsEl.textContent = "";
    resultsEl.appendChild(frag);
  }

  async function openSearch() {
    if (!modal) return;
    modal.classList.add("is-open");
    input.value = "";
    selectedIdx = 0;
    showMessage("검색 인덱스 불러오는 중...");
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
      window.location.href = toSafeRelPath(matches[selectedIdx].permalink);
    }
  });
})();
