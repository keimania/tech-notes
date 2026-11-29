/**
 * ==========================================================================
 * Mobile & Desktop Technical Book Reader Engine (v4.0)
 * - Lazy Per-Part JSON Chunk Loading (15x faster mobile First Paint)
 * - Automatic file:// fallback to book-data.js
 * - Study Mastery Tracker + Section Bookmarks + Print-to-PDF
 * - Isolated Mermaid 11 Rendering + Theme Sync + Zoom Controls
 * ==========================================================================
 */

(function () {
  'use strict';

  function readJsonStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  // --- App State ---
  const state = {
    currentPartIndex: 0,
    theme: localStorage.getItem('tech_book_theme') || 'theme-light',
    fontSize: localStorage.getItem('tech_book_font_size') || 'font-md',
    manifest: window.BOOK_MANIFEST || window.BOOK_DATA || [],
    bookMeta: window.BOOK_METADATA || {},
    partCache: {},
    searchIndex: null,
    searchIndexPromise: null,
    fallbackBundlePromise: null,
    completedParts: new Set(readJsonStorage('tech_book_completed', [])),
    bookmarks: readJsonStorage('tech_book_bookmarks', []),
    headings: [],
    searchDebounce: null,
    diagramZoom: 1,
    mermaidRenderSeq: 0,
    loadSeq: 0,
    scrollSaveTimer: null,
    toastTimer: null,
    headingCounter: 0,
  };

  // Seed cache if monolithic book-data.js was already loaded
  if (Array.isArray(window.BOOK_DATA)) {
    window.BOOK_DATA.forEach((p) => {
      if (p && p.id && p.content) state.partCache[p.id] = p;
    });
  }

  // --- DOM Elements ---
  const els = {
    body: document.body,
    progressBar: document.getElementById('progress-bar'),
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    sidebarNav: document.getElementById('sidebar-nav'),
    sidebarBookmarks: document.getElementById('sidebar-bookmarks'),
    sidebarStats: document.getElementById('sidebar-stats'),
    tabParts: document.getElementById('tab-parts'),
    tabBookmarks: document.getElementById('tab-bookmarks'),
    bookmarkCount: document.getElementById('bookmark-count'),
    studyProgressLabel: document.getElementById('study-progress-label'),
    studyProgressFill: document.getElementById('study-progress-fill'),
    menuBtn: document.getElementById('menu-btn'),
    closeSidebarBtn: document.getElementById('close-sidebar-btn'),
    brandWrapper: document.getElementById('brand-wrapper'),
    currentPartBadge: document.getElementById('current-part-badge'),
    currentPartTitle: document.getElementById('current-part-title'),
    chapterMetaBanner: document.getElementById('chapter-meta-banner'),
    articleContent: document.getElementById('article-content'),
    completePartBtn: document.getElementById('complete-part-btn'),
    completePartIcon: document.getElementById('complete-part-icon'),
    completePartText: document.getElementById('complete-part-text'),
    footerPrevCard: document.getElementById('footer-prev-card'),
    footerNextCard: document.getElementById('footer-next-card'),
    bottomNavPrev: document.getElementById('bottom-nav-prev'),
    bottomNavNext: document.getElementById('bottom-nav-next'),
    bottomNavMenu: document.getElementById('bottom-nav-menu'),
    bottomNavToc: document.getElementById('bottom-nav-toc'),
    bottomNavSearch: document.getElementById('bottom-nav-search'),
    themeBtn: document.getElementById('theme-btn'),
    fontSizeBtn: document.getElementById('font-size-btn'),
    searchBtn: document.getElementById('search-btn'),
    tocBtn: document.getElementById('toc-btn'),
    printBtn: document.getElementById('print-btn'),
    desktopTocBody: document.getElementById('desktop-toc-body'),
    scrollTopBtn: document.getElementById('scroll-top-btn'),
    toast: document.getElementById('reader-toast'),
    searchModalOverlay: document.getElementById('search-modal-overlay'),
    searchModalClose: document.getElementById('search-modal-close'),
    searchModalInput: document.getElementById('search-modal-input'),
    searchModalMeta: document.getElementById('search-modal-meta'),
    searchModalResults: document.getElementById('search-modal-results'),
    sidebarSearchInput: document.getElementById('sidebar-search-input'),
    tocSheet: document.getElementById('toc-sheet'),
    tocSheetClose: document.getElementById('toc-sheet-close'),
    tocSheetBody: document.getElementById('toc-sheet-body'),
    diagramModal: document.getElementById('diagram-modal'),
    diagramModalClose: document.getElementById('diagram-modal-close'),
    diagramModalContent: document.getElementById('diagram-modal-content'),
    diagramModalStage: document.getElementById('diagram-modal-stage'),
    diagramZoomIn: document.getElementById('diagram-zoom-in'),
    diagramZoomOut: document.getElementById('diagram-zoom-out'),
    diagramZoomReset: document.getElementById('diagram-zoom-reset'),
  };

  // --- Data Loader (Chunked JSON over HTTP + file:// Fallback) ---
  function loadFallbackBundle() {
    if (window.BOOK_DATA && Array.isArray(window.BOOK_DATA)) {
      window.BOOK_DATA.forEach((p) => {
        if (p && p.id && p.content) state.partCache[p.id] = p;
      });
      if (!state.manifest.length) state.manifest = window.BOOK_DATA;
      return Promise.resolve(window.BOOK_DATA);
    }
    if (state.fallbackBundlePromise) return state.fallbackBundlePromise;
    state.fallbackBundlePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'book-data.js';
      script.onload = () => {
        if (Array.isArray(window.BOOK_DATA)) {
          window.BOOK_DATA.forEach((p) => {
            if (p && p.id && p.content) state.partCache[p.id] = p;
          });
          if (!state.manifest.length) state.manifest = window.BOOK_DATA;
          resolve(window.BOOK_DATA);
        } else {
          reject(new Error('BOOK_DATA missing'));
        }
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
    return state.fallbackBundlePromise;
  }

  async function fetchPartData(partId) {
    if (state.partCache[partId]) return state.partCache[partId];

    // On local file:// protocol, skip fetch CORS failure and use book-data.js
    if (window.location.protocol === 'file:') {
      await loadFallbackBundle();
      return state.partCache[partId];
    }

    try {
      const resp = await fetch(`data/${partId}.json`);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const partObj = await resp.json();
      state.partCache[partId] = partObj;
      return partObj;
    } catch (err) {
      console.warn(`Chunk fetch failed for ${partId}, falling back to book-data.js:`, err);
      await loadFallbackBundle();
      return state.partCache[partId];
    }
  }

  function prefetchAdjacentParts(index) {
    const targets = [index + 1, index - 1].filter((i) => i >= 0 && i < state.manifest.length);
    const runner = () => {
      targets.forEach((i) => {
        const pid = state.manifest[i]?.id;
        if (pid && !state.partCache[pid] && window.location.protocol !== 'file:') {
          fetchPartData(pid).catch(() => {});
        }
      });
    };
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(runner, { timeout: 2500 });
    } else {
      setTimeout(runner, 900);
    }
  }

  async function ensureSearchIndex() {
    if (state.searchIndex) return state.searchIndex;
    if (state.searchIndexPromise) return state.searchIndexPromise;

    state.searchIndexPromise = (async () => {
      if (window.location.protocol !== 'file:') {
        try {
          const resp = await fetch('data/search-index.json');
          if (resp.ok) {
            state.searchIndex = await resp.json();
            return state.searchIndex;
          }
        } catch (err) {
          console.warn('search-index.json fetch failed, building from fallback:', err);
        }
      }
      await loadFallbackBundle();
      // Build search index client-side from BOOK_DATA fallback
      const chunks = [];
      (window.BOOK_DATA || []).forEach((part, partIdx) => {
        const lines = part.content.split(/\r?\n/);
        let inFence = false;
        let headingIdx = 0;
        let curTitle = part.title;
        let curHid = '';
        let buf = [];
        const flush = () => {
          const txt = buf.join(' ').replace(/\s+/g, ' ').trim();
          if (txt || curTitle) chunks.push({ p: partIdx, id: part.id, h: curHid, t: curTitle, b: txt });
        };
        for (const ln of lines) {
          const st = ln.trim();
          if (st.startsWith('```')) {
            inFence = !inFence;
            buf.push(ln);
            continue;
          }
          if (!inFence && /^#{2,3}\s+/.test(st)) {
            if (buf.length) flush();
            headingIdx++;
            curTitle = st.replace(/^#{2,3}\s+/, '').trim();
            curHid = `sec-${headingIdx}`;
            buf = [];
          } else {
            buf.push(ln);
          }
        }
        if (buf.length) flush();
      });
      state.searchIndex = chunks;
      return state.searchIndex;
    })();

    return state.searchIndexPromise;
  }

  // --- Initialize App ---
  async function init() {
    if (!state.manifest.length) {
      try {
        await loadFallbackBundle();
      } catch (_) {}
    }

    applyTheme(state.theme, false);
    applyFontSize(state.fontSize, false);
    renderSidebarHeaderStats();
    updateStudyProgressUI();
    renderSidebarNav();
    renderBookmarksList();
    setupMarked();
    setupMermaid();
    bindEvents();

    const parsed = parseHash(window.location.hash);
    if (parsed.partIndex !== -1) {
      state.currentPartIndex = parsed.partIndex;
      await loadCurrentPart({ targetHeadingId: parsed.sectionId, pushHistory: false });
    } else {
      const savedPart = parseInt(localStorage.getItem('tech_book_last_part') || '0', 10);
      if (!Number.isNaN(savedPart) && savedPart >= 0 && savedPart < state.manifest.length) {
        state.currentPartIndex = savedPart;
      }
      await loadCurrentPart({ restoreScroll: true, pushHistory: false });
    }
  }

  function parseHash(rawHash) {
    const clean = (rawHash || '').replace(/^#/, '');
    if (!clean) return { partIndex: -1, sectionId: null };
    const [partId, sectionId] = clean.split('/');
    const partIndex = state.manifest.findIndex((p) => p.id === partId);
    return { partIndex, sectionId: sectionId || null };
  }

  // --- Toast Feedback ---
  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('show');
    }, 1900);
  }

  // --- Theme & Font Settings ---
  function applyTheme(theme, notify) {
    els.body.classList.remove('theme-light', 'theme-dark', 'theme-sepia');
    els.body.classList.add(theme);
    state.theme = theme;
    localStorage.setItem('tech_book_theme', theme);

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        'content',
        theme === 'theme-dark' ? '#0b0f19' : theme === 'theme-sepia' ? '#f6efe2' : '#2563eb'
      );
    }

    setupMermaid();

    if (notify) {
      const labels = {
        'theme-light': '☀️ 라이트 모드',
        'theme-sepia': '📖 세피아 모드 (눈 보호)',
        'theme-dark': '🌙 다크 모드',
      };
      showToast(labels[theme] || theme);
    }
  }

  function cycleTheme() {
    const themes = ['theme-light', 'theme-sepia', 'theme-dark'];
    const nextIdx = (themes.indexOf(state.theme) + 1) % themes.length;
    applyTheme(themes[nextIdx], true);
    renderMermaidInView(true);
  }

  function applyFontSize(size, notify) {
    els.body.classList.remove('font-sm', 'font-md', 'font-lg', 'font-xl');
    els.body.classList.add(size);
    state.fontSize = size;
    localStorage.setItem('tech_book_font_size', size);

    if (notify) {
      const labels = {
        'font-sm': '글자 크기: 작게 (14.5px)',
        'font-md': '글자 크기: 보통 (16px)',
        'font-lg': '글자 크기: 크게 (18px)',
        'font-xl': '글자 크기: 아주 크게 (20px)',
      };
      showToast(labels[size] || size);
    }
  }

  function cycleFontSize() {
    const sizes = ['font-sm', 'font-md', 'font-lg', 'font-xl'];
    const nextIdx = (sizes.indexOf(state.fontSize) + 1) % sizes.length;
    applyFontSize(sizes[nextIdx], true);
  }

  // --- Study Progress & Bookmarks ---
  function updateStudyProgressUI() {
    const total = state.manifest.length || 10;
    const done = state.completedParts.size;
    const pct = Math.round((done / total) * 100);
    if (els.studyProgressLabel) {
      els.studyProgressLabel.textContent = `${done} / ${total} 파트 완료 (${pct}%)`;
    }
    if (els.studyProgressFill) {
      els.studyProgressFill.style.width = `${pct}%`;
    }
    updateCompletePartButton();
  }

  function updateCompletePartButton() {
    const part = state.manifest[state.currentPartIndex];
    if (!part || !els.completePartBtn) return;
    const isDone = state.completedParts.has(part.id);
    els.completePartBtn.classList.toggle('completed', isDone);
    if (els.completePartIcon) els.completePartIcon.textContent = isDone ? '✅' : '☐';
    if (els.completePartText) {
      els.completePartText.textContent = isDone ? '이 파트 학습 완료됨 (클릭하여 해제)' : '이 파트 학습 완료로 표시하기';
    }
  }

  function toggleCurrentPartComplete() {
    const part = state.manifest[state.currentPartIndex];
    if (!part) return;
    if (state.completedParts.has(part.id)) {
      state.completedParts.delete(part.id);
      showToast('학습 완료 표시를 해제했습니다.');
    } else {
      state.completedParts.add(part.id);
      showToast(`🎉 ${part.title.split('.')[0]} 학습 완료!`);
    }
    localStorage.setItem('tech_book_completed', JSON.stringify(Array.from(state.completedParts)));
    updateStudyProgressUI();
    renderSidebarNav();
  }

  function isBookmarked(partId, headingId) {
    return state.bookmarks.some((b) => b.partId === partId && b.headingId === headingId);
  }

  function toggleBookmark(partId, partIndex, headingId, headingTitle) {
    const existingIdx = state.bookmarks.findIndex((b) => b.partId === partId && b.headingId === headingId);
    let added = false;
    if (existingIdx !== -1) {
      state.bookmarks.splice(existingIdx, 1);
      showToast('북마크가 삭제되었습니다.');
    } else {
      state.bookmarks.unshift({
        partId,
        partIndex,
        partNum: `PART ${String(partIndex + 1).padStart(2, '0')}`,
        headingId,
        title: headingTitle,
      });
      added = true;
      showToast('🔖 북마크에 저장되었습니다.');
    }
    localStorage.setItem('tech_book_bookmarks', JSON.stringify(state.bookmarks));
    renderBookmarksList();
    return added;
  }

  function renderBookmarksList() {
    if (els.bookmarkCount) els.bookmarkCount.textContent = String(state.bookmarks.length);
    if (!els.sidebarBookmarks) return;

    if (state.bookmarks.length === 0) {
      els.sidebarBookmarks.innerHTML = `
        <div class="bookmark-empty">
          <p>저장된 북마크가 없습니다.</p>
          <p style="font-size:0.78rem; margin-top:6px;">본문의 각 소제목 옆 <strong>☆</strong> 아이콘을 눌러 중요한 주제를 저장해 보세요.</p>
        </div>
      `;
      return;
    }

    els.sidebarBookmarks.innerHTML = state.bookmarks
      .map(
        (b, idx) => `
        <div class="bookmark-item" data-part="${b.partIndex}" data-heading="${b.headingId}">
          <div class="bookmark-item-main">
            <span class="part-nav-num">${escapeHtml(b.partNum)}</span>
            <span class="part-nav-title">${escapeHtml(b.title)}</span>
          </div>
          <button type="button" class="bookmark-del-btn" data-del="${idx}" aria-label="북마크 삭제" title="삭제">✕</button>
        </div>
      `
      )
      .join('');

    els.sidebarBookmarks.querySelectorAll('.bookmark-item').forEach((item) => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.bookmark-del-btn')) return;
        const pIdx = parseInt(item.getAttribute('data-part'), 10);
        const hId = item.getAttribute('data-heading');
        closeSidebar();
        if (pIdx === state.currentPartIndex && hId) {
          scrollToHeading(hId, true);
        } else {
          navigateToPart(pIdx, hId);
        }
      });
    });

    els.sidebarBookmarks.querySelectorAll('.bookmark-del-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const delIdx = parseInt(btn.getAttribute('data-del'), 10);
        const removed = state.bookmarks.splice(delIdx, 1)[0];
        localStorage.setItem('tech_book_bookmarks', JSON.stringify(state.bookmarks));
        renderBookmarksList();
        if (removed && removed.partIndex === state.currentPartIndex) {
          const domBtn = els.articleContent.querySelector(`.heading-bookmark-btn[data-hid="${removed.headingId}"]`);
          if (domBtn) {
            domBtn.classList.remove('saved');
            domBtn.textContent = '☆';
          }
        }
      });
    });
  }

  // --- Sidebar Navigation ---
  function renderSidebarHeaderStats() {
    if (!els.sidebarStats) return;
    const totalChars = state.bookMeta.totalChars || state.manifest.reduce((s, p) => s + (p.charCount || p.content?.length || 0), 0);
    const totalParts = state.manifest.length;
    const manChars = Math.round(totalChars / 10000);
    const ver = state.bookMeta.version || '4.0';
    els.sidebarStats.textContent = `${totalParts}개 파트 · 약 ${manChars}만 자 · v${ver}`;
  }

  function renderSidebarNav() {
    if (!els.sidebarNav) return;
    els.sidebarNav.innerHTML = state.manifest
      .map((part, index) => {
        const isActive = index === state.currentPartIndex ? 'active' : '';
        const isDone = state.completedParts.has(part.id);
        const partNum = `PART ${(index + 1).toString().padStart(2, '0')}`;
        const cleanTitle = part.title.replace(/^PART\s+\d+[\.:\s]*/i, '');
        const secCount = part.sectionCount || part.sections?.length || 0;
        const readMin = part.readingMinutes || Math.max(5, Math.round((part.charCount || part.content?.length || 0) / 1800));
        return `
          <div class="part-nav-item ${isActive} ${isDone ? 'is-done' : ''}" data-index="${index}" role="button" tabindex="0">
            <div class="part-nav-top">
              <span class="part-nav-num">${partNum}</span>
              ${isDone ? '<span class="part-done-badge" title="학습 완료">✓ 완료</span>' : ''}
            </div>
            <span class="part-nav-title">${escapeHtml(cleanTitle)}</span>
            <span class="part-nav-meta">섹션 ${secCount}개 · 약 ${readMin}분</span>
          </div>
        `;
      })
      .join('');

    els.sidebarNav.querySelectorAll('.part-nav-item').forEach((item) => {
      const activate = () => {
        const idx = parseInt(item.getAttribute('data-index'), 10);
        navigateToPart(idx);
        closeSidebar();
      };
      item.addEventListener('click', activate);
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });
  }

  function updateSidebarActiveItem() {
    if (!els.sidebarNav) return;
    els.sidebarNav.querySelectorAll('.part-nav-item').forEach((item, index) => {
      if (index === state.currentPartIndex) {
        item.classList.add('active');
        item.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        item.classList.remove('active');
      }
    });
  }

  function switchSidebarTab(tab) {
    const isParts = tab === 'parts';
    els.tabParts?.classList.toggle('active', isParts);
    els.tabParts?.setAttribute('aria-selected', String(isParts));
    els.tabBookmarks?.classList.toggle('active', !isParts);
    els.tabBookmarks?.setAttribute('aria-selected', String(!isParts));
    if (els.sidebarNav) els.sidebarNav.style.display = isParts ? 'block' : 'none';
    if (els.sidebarBookmarks) els.sidebarBookmarks.style.display = isParts ? 'none' : 'block';
  }

  function openSidebar() {
    els.sidebar.classList.add('open');
    els.sidebarBackdrop.classList.add('active');
  }

  function closeSidebar() {
    els.sidebar.classList.remove('open');
    els.sidebarBackdrop.classList.remove('active');
  }

  // --- Markdown Parser Configuration ---
  function setupMarked() {
    if (!window.marked) return;

    const renderer = new marked.Renderer();

    renderer.table = function (header, body) {
      return `
        <div class="table-wrapper">
          <table>
            <thead>${header}</thead>
            <tbody>${body}</tbody>
          </table>
        </div>
      `;
    };

    renderer.code = function (code, lang) {
      const cleanLang = (lang || '').trim().toLowerCase();
      if (cleanLang === 'mermaid') {
        const encoded = encodeURIComponent(code);
        return `
          <div class="mermaid-wrapper">
            <button type="button" class="mermaid-zoom-btn" title="다이어그램 크게 보기">🔍 크게 보기</button>
            <div class="mermaid" data-mermaid-src="${encoded}"><div class="spinner" style="margin:24px auto;"></div></div>
          </div>
        `;
      }

      const displayLang = cleanLang ? cleanLang.toUpperCase() : 'CODE';
      const escapedCode = escapeHtml(code);
      return `
        <div class="code-block-container">
          <div class="code-header">
            <span>${escapeHtml(displayLang)}</span>
            <button type="button" class="copy-btn">📋 복사</button>
          </div>
          <pre><code class="language-${escapeHtml(cleanLang)}">${escapedCode}</code></pre>
        </div>
      `;
    };

    // Deterministic H2/H3 IDs synced 1:1 with search-index.json + Bookmark star on H2
    renderer.heading = function (text, level) {
      if (level === 2 || level === 3) {
        const id = `sec-${++state.headingCounter}`;
        const partId = state.manifest[state.currentPartIndex]?.id || 'part01';
        const bmBtn =
          level === 2
            ? `<button type="button" class="heading-bookmark-btn ${isBookmarked(partId, id) ? 'saved' : ''}" data-hid="${id}" title="이 섹션 북마크" aria-label="이 섹션 북마크">${isBookmarked(partId, id) ? '★' : '☆'}</button>`
            : '';
        return `
          <h${level} id="${id}">
            <a href="#${partId}/${id}" class="heading-anchor" aria-label="섹션 링크">#</a>
            <span class="heading-text">${text}</span>
            ${bmBtn}
          </h${level}>
        `;
      }
      return `<h${level}>${text}</h${level}>`;
    };

    marked.setOptions({
      renderer: renderer,
      gfm: true,
      breaks: false,
      headerIds: false,
    });
  }

  function setupMermaid() {
    if (!window.mermaid) return;
    mermaid.initialize({
      startOnLoad: false,
      theme: state.theme === 'theme-dark' ? 'dark' : 'neutral',
      securityLevel: 'loose',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Pretendard", "Noto Sans KR", sans-serif',
      flowchart: { htmlLabels: true, useMaxWidth: true },
      sequence: { useMaxWidth: true },
    });
  }

  // --- Safe Prose-Only Preprocessors (Line-Anchored Fenced Code Blocks Protected) ---
  function mapOutsideCodeFences(md, transformFn) {
    const segments = md.split(/(^```[^\n]*\r?\n[\s\S]*?^```[ \t]*$)/gm);
    return segments
      .map((seg, idx) => (idx % 2 === 1 ? seg : transformFn(seg)))
      .join('');
  }

  function cleanLatexOutsideCode(md) {
    return mapOutsideCodeFences(md, (chunk) => {
      const parts = chunk.split(/(`[^`\n]+`)/g);
      return parts
        .map((p, idx) => {
          if (idx % 2 === 1) return p;
          return p
            .replace(/\$(?:\\rightarrow|\\to)\$/g, '→')
            .replace(/\\rightarrow\b/g, '→')
            .replace(/\\to\b/g, '→')
            .replace(/\\leftarrow\b/g, '←')
            .replace(/\\gets\b/g, '←')
            .replace(/\\leftrightarrow\b/g, '↔')
            .replace(/\$\\times\$/g, '×')
            .replace(/\\times\b/g, '×')
            .replace(/\$\\approx\$/g, '≈')
            .replace(/\\approx\b/g, '≈')
            .replace(/\$\\le\$/g, '≤')
            .replace(/\\le\b/g, '≤')
            .replace(/\$\\ge\$/g, '≥')
            .replace(/\\ge\b/g, '≥')
            .replace(/\$\\neq\$/g, '≠')
            .replace(/\\neq\b/g, '≠')
            .replace(/\$\\sim\$/g, '~')
            .replace(/\\sim\b/g, '~')
            .replace(/\$\\mu\s*s\$/g, 'μs')
            .replace(/\$\\mu\$/g, 'μ')
            .replace(/\\mu\s*s\b/g, 'μs')
            .replace(/\\dots|\\ldots/g, '...')
            .replace(/\$([A-Za-z0-9_+\-/*=(). ]+)\$/g, '$1');
        })
        .join('');
    });
  }

  function transformAlertBoxes(md) {
    const alertTypes = {
      NOTE: { class: 'alert-note', icon: 'ℹ️', title: '참고 (Note)' },
      TIP: { class: 'alert-tip', icon: '💡', title: '실전 팁 (Tip)' },
      IMPORTANT: { class: 'alert-important', icon: '📌', title: '핵심 지침 (Important)' },
      WARNING: { class: 'alert-warning', icon: '⚠️', title: '주의사항 (Warning)' },
      CAUTION: { class: 'alert-caution', icon: '🚨', title: '경고 (Caution)' },
    };

    return mapOutsideCodeFences(md, (chunk) => {
      const lines = chunk.split(/\r?\n/);
      const out = [];
      let i = 0;
      while (i < lines.length) {
        const headerMatch = lines[i].match(/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i);
        if (headerMatch) {
          const typeKey = headerMatch[1].toUpperCase();
          const customTitle = headerMatch[2].trim();
          const cfg = alertTypes[typeKey] || alertTypes.NOTE;
          const bodyLines = [];
          i++;
          while (i < lines.length && /^>/.test(lines[i])) {
            bodyLines.push(lines[i].replace(/^>\s?/, ''));
            i++;
          }
          const savedCounter = state.headingCounter;
          const renderedBody = window.marked ? marked.parse(bodyLines.join('\n').trim()) : escapeHtml(bodyLines.join('\n'));
          state.headingCounter = savedCounter;
          const titleText = customTitle ? `${cfg.icon} ${escapeHtml(customTitle)}` : `${cfg.icon} ${cfg.title}`;
          out.push(
            `<div class="alert-box ${cfg.class}"><div class="alert-title">${titleText}</div><div class="alert-body">${renderedBody}</div></div>`
          );
        } else {
          out.push(lines[i]);
          i++;
        }
      }
      return out.join('\n');
    });
  }

  function sanitizeMermaidSource(src) {
    let cleaned = (src || '').trim();
    const lines = cleaned.split(/\r?\n/);
    const firstNonEmpty = lines.find((l) => l.trim() && !l.trim().startsWith('%%')) || '';
    const isSequence = firstNonEmpty.trim().startsWith('sequenceDiagram');

    return lines
      .map((line, idx) => {
        let l = line.replace(/\\n/g, '<br/>');
        if (isSequence && idx > 0 && !l.trim().startsWith('%%') && l.includes(';')) {
          l = l.replace(/;\s*$/g, '').replace(/;\s+/g, ', ').replace(/;/g, ', ');
        }
        return l;
      })
      .join('\n');
  }

  // --- Load & Render Chapter Content (Async Lazy-Chunked) ---
  async function loadCurrentPart(options = {}) {
    const metaPart = state.manifest[state.currentPartIndex];
    if (!metaPart) return;

    const { targetHeadingId = null, restoreScroll = false, pushHistory = true } = options;
    const myLoadSeq = ++state.loadSeq;

    localStorage.setItem('tech_book_last_part', String(state.currentPartIndex));

    const partNum = `PART ${(state.currentPartIndex + 1).toString().padStart(2, '0')}`;
    const cleanTitle = metaPart.title.replace(/^PART\s+\d+[\.:\s]*/i, '');
    if (els.currentPartBadge) els.currentPartBadge.textContent = partNum;
    if (els.currentPartTitle) els.currentPartTitle.textContent = cleanTitle;
    document.title = `${partNum}. ${cleanTitle} | 소프트웨어 엔지니어링 올인원`;

    if (els.chapterMetaBanner) {
      const secCount = metaPart.sectionCount || metaPart.sections?.length || 0;
      const charCount = (metaPart.charCount || 0).toLocaleString();
      const readMin = metaPart.readingMinutes || 15;
      els.chapterMetaBanner.innerHTML = `
        <span class="meta-pill">📚 ${partNum} / ${state.manifest.length}</span>
        <span class="meta-pill">📑 섹션 ${secCount}개</span>
        <span class="meta-pill">⏱️ 예상 읽기 약 ${readMin}분</span>
        ${charCount !== '0' ? `<span class="meta-pill">✍️ ${charCount}자</span>` : ''}
      `;
    }

    updateSidebarActiveItem();
    updateFooterNav();
    updateCompletePartButton();

    // Show spinner only if chunk isn't already cached
    if (!state.partCache[metaPart.id]) {
      els.articleContent.innerHTML = '<div class="spinner"></div>';
    }

    const part = await fetchPartData(metaPart.id);
    if (myLoadSeq !== state.loadSeq || !part) return;

    state.headingCounter = 0;

    let processedContent = cleanLatexOutsideCode(part.content);
    processedContent = transformAlertBoxes(processedContent);

    if (window.marked) {
      els.articleContent.innerHTML = marked.parse(processedContent);
    } else {
      els.articleContent.innerHTML = `<pre>${escapeHtml(processedContent)}</pre>`;
    }

    postProcessContent(metaPart.id);

    const newHash = targetHeadingId ? `#${metaPart.id}/${targetHeadingId}` : `#${metaPart.id}`;
    if (pushHistory) {
      window.history.pushState(null, '', newHash);
    } else {
      window.history.replaceState(null, '', newHash);
    }

    if (targetHeadingId) {
      setTimeout(() => scrollToHeading(targetHeadingId, true), 60);
    } else if (restoreScroll) {
      const savedY = parseInt(localStorage.getItem(`tech_book_scroll_${metaPart.id}`) || '0', 10);
      window.scrollTo({ top: Number.isNaN(savedY) ? 0 : savedY, behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    handleScroll();

    // Silently prefetch adjacent chapters for zero-latency chapter turns
    prefetchAdjacentParts(state.currentPartIndex);
  }

  function scrollToHeading(id, flash) {
    const targetEl = document.getElementById(id);
    if (!targetEl) return;
    targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (flash) {
      targetEl.classList.remove('search-target-flash');
      void targetEl.offsetWidth;
      targetEl.classList.add('search-target-flash');
    }
  }

  function postProcessContent(partId) {
    // 1. Highlight.js
    if (window.hljs) {
      els.articleContent.querySelectorAll('pre code').forEach((block) => {
        try {
          hljs.highlightElement(block);
        } catch (_) {}
      });
    }

    // 2. Copy Code Buttons
    els.articleContent.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const code = btn.closest('.code-block-container').querySelector('code').innerText;
        navigator.clipboard.writeText(code).then(() => {
          btn.textContent = '✅ 복사됨!';
          btn.classList.add('copied');
          setTimeout(() => {
            btn.textContent = '📋 복사';
            btn.classList.remove('copied');
          }, 2000);
        });
      });
    });

    // 3. Heading Bookmark Buttons
    els.articleContent.querySelectorAll('.heading-bookmark-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const hid = btn.getAttribute('data-hid');
        const headingEl = btn.closest('h2');
        const textSpan = headingEl?.querySelector('.heading-text');
        const title = (textSpan ? textSpan.innerText : headingEl?.innerText || '').trim();
        const added = toggleBookmark(partId, state.currentPartIndex, hid, title);
        btn.classList.toggle('saved', added);
        btn.textContent = added ? '★' : '☆';
      });
    });

    // 4. Isolated Mermaid Rendering
    renderMermaidInView(false);

    // 5. Build In-Page TOC
    buildInPageToc();
  }

  async function renderMermaidInView(forceReRender) {
    if (!window.mermaid) return;
    const mermaidNodes = Array.from(els.articleContent.querySelectorAll('.mermaid'));
    if (mermaidNodes.length === 0) return;

    const seq = ++state.mermaidRenderSeq;

    for (let i = 0; i < mermaidNodes.length; i++) {
      if (seq !== state.mermaidRenderSeq) return;
      const node = mermaidNodes[i];
      const encoded = node.getAttribute('data-mermaid-src');
      if (!encoded) continue;
      if (!forceReRender && node.getAttribute('data-rendered') === 'true') continue;

      const rawSrc = decodeURIComponent(encoded);
      const safeSrc = sanitizeMermaidSource(rawSrc);
      const renderId = `mmd-${seq}-${i}-${Date.now()}`;

      try {
        const { svg } = await mermaid.render(renderId, safeSrc);
        if (seq !== state.mermaidRenderSeq) return;
        node.innerHTML = svg;
        node.setAttribute('data-rendered', 'true');
      } catch (err) {
        console.warn(`Mermaid diagram #${i + 1} fallback:`, err);
        node.innerHTML = `<pre class="mermaid-fallback"><code>${escapeHtml(rawSrc)}</code></pre>`;
        node.setAttribute('data-rendered', 'error');
      }
    }

    els.articleContent.querySelectorAll('.mermaid-zoom-btn').forEach((btn) => {
      btn.onclick = () => {
        const svg = btn.closest('.mermaid-wrapper').querySelector('svg');
        if (svg) openDiagramModal(svg.outerHTML);
      };
    });
  }

  // --- Build In-Page Table of Contents ---
  function buildInPageToc() {
    state.headings = [];
    const headings = els.articleContent.querySelectorAll('h2, h3');
    headings.forEach((h, index) => {
      const level = h.tagName.toLowerCase();
      const textSpan = h.querySelector('.heading-text');
      const text = (textSpan ? textSpan.innerText : h.innerText.replace(/^#\s*/, '')).trim();
      const id = h.id || `heading-${index}`;
      h.id = id;
      state.headings.push({ id, text, level, el: h });
    });

    const html =
      state.headings.length === 0
        ? '<p style="color:var(--text-muted); text-align:center; padding: 12px;">목차 항목이 없습니다.</p>'
        : state.headings
            .map(
              (h) => `
              <a href="#${h.id}" data-target="${h.id}" class="toc-link ${h.level}">
                ${h.level === 'h3' ? '└ ' : ''}${escapeHtml(h.text)}
              </a>
            `
            )
            .join('');

    if (els.tocSheetBody) {
      els.tocSheetBody.innerHTML = html;
      els.tocSheetBody.querySelectorAll('.toc-link').forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          closeTocSheet();
          scrollToHeading(link.getAttribute('data-target'), false);
        });
      });
    }

    if (els.desktopTocBody) {
      els.desktopTocBody.innerHTML = html;
      els.desktopTocBody.querySelectorAll('.toc-link').forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          scrollToHeading(link.getAttribute('data-target'), false);
        });
      });
    }

    updateActiveTocLink();
  }

  function updateActiveTocLink() {
    if (!state.headings.length) return;
    const scrollPos = window.scrollY + 110;
    let activeId = state.headings[0].id;
    for (let i = 0; i < state.headings.length; i++) {
      if (state.headings[i].el.offsetTop <= scrollPos) {
        activeId = state.headings[i].id;
      } else {
        break;
      }
    }

    [els.desktopTocBody, els.tocSheetBody].forEach((container) => {
      if (!container) return;
      container.querySelectorAll('.toc-link').forEach((link) => {
        link.classList.toggle('active', link.getAttribute('data-target') === activeId);
      });
    });
  }

  // --- Footer & Bottom Navigation ---
  function updateFooterNav() {
    const total = state.manifest.length;
    const prevIdx = state.currentPartIndex - 1;
    const nextIdx = state.currentPartIndex + 1;

    if (prevIdx >= 0) {
      const prevPart = state.manifest[prevIdx];
      const prevTitle = prevPart.title.replace(/^PART\s+\d+[\.:\s]*/i, '');
      if (els.footerPrevCard) {
        els.footerPrevCard.style.display = 'flex';
        els.footerPrevCard.querySelector('.footer-nav-label').textContent = `◀ PART ${String(prevIdx + 1).padStart(2, '0')}`;
        els.footerPrevCard.querySelector('.footer-nav-title').textContent = prevTitle;
      }
      if (els.bottomNavPrev) {
        els.bottomNavPrev.style.opacity = '1';
        els.bottomNavPrev.disabled = false;
      }
    } else {
      if (els.footerPrevCard) els.footerPrevCard.style.display = 'none';
      if (els.bottomNavPrev) {
        els.bottomNavPrev.style.opacity = '0.35';
        els.bottomNavPrev.disabled = true;
      }
    }

    if (nextIdx < total) {
      const nextPart = state.manifest[nextIdx];
      const nextTitle = nextPart.title.replace(/^PART\s+\d+[\.:\s]*/i, '');
      if (els.footerNextCard) {
        els.footerNextCard.style.display = 'flex';
        els.footerNextCard.querySelector('.footer-nav-label').textContent = `PART ${String(nextIdx + 1).padStart(2, '0')} ▶`;
        els.footerNextCard.querySelector('.footer-nav-title').textContent = nextTitle;
      }
      if (els.bottomNavNext) {
        els.bottomNavNext.style.opacity = '1';
        els.bottomNavNext.disabled = false;
      }
    } else {
      if (els.footerNextCard) els.footerNextCard.style.display = 'none';
      if (els.bottomNavNext) {
        els.bottomNavNext.style.opacity = '0.35';
        els.bottomNavNext.disabled = true;
      }
    }
  }

  function navigateToPart(index, targetHeadingId = null) {
    if (index >= 0 && index < state.manifest.length) {
      state.currentPartIndex = index;
      loadCurrentPart({ targetHeadingId, pushHistory: true });
    }
  }

  // --- Supercharged Lazy-Indexed Section-Level Full-Text Search ---
  async function handleSearch(query) {
    const q = query.trim().toLowerCase();
    if (!q) {
      if (els.searchModalMeta) els.searchModalMeta.textContent = '';
      els.searchModalResults.innerHTML = `
        <div class="search-empty-state">
          <p>검색어를 입력하시면 10개 파트 전체 섹션에서 즉시 찾아 해당 문단으로 이동해 드립니다.</p>
          <div class="search-suggestions">
            <button type="button" class="search-chip" data-q="트랜잭션">트랜잭션</button>
            <button type="button" class="search-chip" data-q="Redis">Redis</button>
            <button type="button" class="search-chip" data-q="Kubernetes">Kubernetes</button>
            <button type="button" class="search-chip" data-q="RAG">RAG</button>
            <button type="button" class="search-chip" data-q="TLS 1.3">TLS 1.3</button>
            <button type="button" class="search-chip" data-q="SOLID">SOLID</button>
            <button type="button" class="search-chip" data-q="eBPF">eBPF</button>
            <button type="button" class="search-chip" data-q="MCP">MCP</button>
          </div>
        </div>
      `;
      bindSearchChips();
      return;
    }

    if (!state.searchIndex) {
      if (els.searchModalMeta) els.searchModalMeta.textContent = '검색 인덱스 로딩 중...';
      await ensureSearchIndex();
    }

    const indexData = state.searchIndex || [];
    const safeRegex = new RegExp(`(${escapeRegex(q)})`, 'gi');
    const results = [];

    for (let i = 0; i < indexData.length; i++) {
      const item = indexData[i];
      const lowerTitle = item.t.toLowerCase();
      const lowerBody = item.b.toLowerCase();
      const titleHit = lowerTitle.includes(q);
      const bodyHitIdx = lowerBody.indexOf(q);

      if (titleHit || bodyHitIdx !== -1) {
        let rawSnippet = '';
        if (bodyHitIdx !== -1) {
          const start = Math.max(0, bodyHitIdx - 55);
          const end = Math.min(item.b.length, bodyHitIdx + q.length + 95);
          rawSnippet = item.b.substring(start, end).trim();
          if (start > 0) rawSnippet = '…' + rawSnippet;
          if (end < item.b.length) rawSnippet = rawSnippet + '…';
        } else {
          rawSnippet = item.b.substring(0, 140).trim() + '…';
        }

        results.push({
          score: (titleHit ? 10 : 0) + (bodyHitIdx !== -1 ? 3 : 0),
          partIndex: item.p,
          partNum: `PART ${String(item.p + 1).padStart(2, '0')}`,
          headingId: item.h || null,
          titleHtml: escapeHtml(item.t).replace(safeRegex, '<mark>$1</mark>'),
          snippetHtml: escapeHtml(rawSnippet).replace(safeRegex, '<mark>$1</mark>'),
        });
      }
    }

    results.sort((a, b) => b.score - a.score || a.partIndex - b.partIndex);
    const topResults = results.slice(0, 45);

    if (els.searchModalMeta) {
      els.searchModalMeta.textContent =
        results.length > 0
          ? `총 ${results.length}개 섹션 일치${results.length > 45 ? ' (상위 45건 표시)' : ''}`
          : '검색 결과 없음';
    }

    if (topResults.length === 0) {
      els.searchModalResults.innerHTML = `
        <div class="search-empty-state">
          <p>'<strong>${escapeHtml(q)}</strong>'에 대한 검색 결과가 없습니다.</p>
        </div>
      `;
      return;
    }

    els.searchModalResults.innerHTML = topResults
      .map(
        (r) => `
        <div class="search-result-item" data-index="${r.partIndex}" data-heading="${r.headingId || ''}">
          <span class="search-res-part">${r.partNum}</span>
          <div class="search-res-title">${r.titleHtml}</div>
          <div class="search-res-snippet">${r.snippetHtml}</div>
        </div>
      `
      )
      .join('');

    els.searchModalResults.querySelectorAll('.search-result-item').forEach((item) => {
      item.addEventListener('click', () => {
        const idx = parseInt(item.getAttribute('data-index'), 10);
        const headingId = item.getAttribute('data-heading') || null;
        closeSearchModal();
        if (idx === state.currentPartIndex && headingId) {
          scrollToHeading(headingId, true);
        } else {
          navigateToPart(idx, headingId);
        }
      });
    });
  }

  function bindSearchChips() {
    els.searchModalResults?.querySelectorAll('.search-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const q = chip.getAttribute('data-q') || '';
        els.searchModalInput.value = q;
        handleSearch(q);
      });
    });
  }

  function openSearchModal() {
    els.searchModalOverlay.classList.add('open');
    bindSearchChips();
    ensureSearchIndex().catch(() => {});
    setTimeout(() => {
      els.searchModalInput.focus();
    }, 120);
  }

  function closeSearchModal() {
    els.searchModalOverlay.classList.remove('open');
  }

  // --- TOC Sheet & Diagram Zoom Modal ---
  function openTocSheet() {
    els.tocSheet.classList.add('open');
    els.sidebarBackdrop.classList.add('active');
  }

  function closeTocSheet() {
    els.tocSheet.classList.remove('open');
    els.sidebarBackdrop.classList.remove('active');
  }

  function setDiagramZoom(scale) {
    state.diagramZoom = Math.min(3, Math.max(0.5, scale));
    if (els.diagramModalStage) {
      els.diagramModalStage.style.transform = `scale(${state.diagramZoom})`;
    }
    if (els.diagramZoomReset) {
      els.diagramZoomReset.textContent = `${Math.round(state.diagramZoom * 100)}%`;
    }
  }

  function openDiagramModal(svgHtml) {
    if (els.diagramModalStage) els.diagramModalStage.innerHTML = svgHtml;
    setDiagramZoom(1);
    els.diagramModal.classList.add('open');
  }

  function closeDiagramModal() {
    els.diagramModal.classList.remove('open');
  }

  // --- Scroll Progress, Scroll-to-Top, Scroll-Spy & Reading Resume ---
  function handleScroll() {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = height > 0 ? Math.min(100, Math.max(0, (winScroll / height) * 100)) : 0;

    if (els.progressBar) {
      els.progressBar.style.width = scrolled + '%';
      els.progressBar.setAttribute('aria-valuenow', String(Math.round(scrolled)));
    }

    if (els.scrollTopBtn) {
      els.scrollTopBtn.classList.toggle('visible', winScroll > 420);
    }

    updateActiveTocLink();

    clearTimeout(state.scrollSaveTimer);
    state.scrollSaveTimer = setTimeout(() => {
      const part = state.manifest[state.currentPartIndex];
      if (part) {
        localStorage.setItem(`tech_book_scroll_${part.id}`, String(Math.round(winScroll)));
      }
    }, 300);
  }

  // --- Mobile Touch Swipe Gesture Navigation ---
  function setupTouchGestures() {
    let startX = 0;
    let startY = 0;

    document.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        startX = e.changedTouches[0].screenX;
        startY = e.changedTouches[0].screenY;
      },
      { passive: true }
    );

    document.addEventListener(
      'touchend',
      (e) => {
        if (e.changedTouches.length !== 1) return;
        const diffX = e.changedTouches[0].screenX - startX;
        const diffY = e.changedTouches[0].screenY - startY;

        if (Math.abs(diffY) > Math.abs(diffX) * 0.8) return;
        if (
          e.target.closest(
            '.code-block-container, .table-wrapper, .mermaid-wrapper, .sidebar, .modal-overlay, .diagram-modal, .toc-sheet'
          )
        ) {
          return;
        }

        if (diffX < -100) {
          navigateToPart(state.currentPartIndex + 1);
        } else if (diffX > 100) {
          if (state.currentPartIndex > 0) {
            navigateToPart(state.currentPartIndex - 1);
          } else {
            openSidebar();
          }
        }
      },
      { passive: true }
    );
  }

  // --- Event Binding ---
  function bindEvents() {
    els.menuBtn?.addEventListener('click', openSidebar);
    els.closeSidebarBtn?.addEventListener('click', closeSidebar);
    els.sidebarBackdrop?.addEventListener('click', () => {
      closeSidebar();
      closeTocSheet();
    });

    els.tabParts?.addEventListener('click', () => switchSidebarTab('parts'));
    els.tabBookmarks?.addEventListener('click', () => switchSidebarTab('bookmarks'));

    els.completePartBtn?.addEventListener('click', toggleCurrentPartComplete);

    els.brandWrapper?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    els.scrollTopBtn?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    els.themeBtn?.addEventListener('click', cycleTheme);
    els.fontSizeBtn?.addEventListener('click', cycleFontSize);
    els.printBtn?.addEventListener('click', () => window.print());

    els.searchBtn?.addEventListener('click', openSearchModal);
    els.searchModalClose?.addEventListener('click', closeSearchModal);
    els.searchModalOverlay?.addEventListener('click', (e) => {
      if (e.target === els.searchModalOverlay) closeSearchModal();
    });

    els.searchModalInput?.addEventListener('input', (e) => {
      clearTimeout(state.searchDebounce);
      state.searchDebounce = setTimeout(() => {
        handleSearch(e.target.value);
      }, 130);
    });

    els.sidebarSearchInput?.addEventListener('focus', () => {
      closeSidebar();
      openSearchModal();
    });

    els.tocBtn?.addEventListener('click', openTocSheet);
    els.tocSheetClose?.addEventListener('click', closeTocSheet);

    els.diagramModalClose?.addEventListener('click', closeDiagramModal);
    els.diagramModal?.addEventListener('click', (e) => {
      if (e.target === els.diagramModal) closeDiagramModal();
    });
    els.diagramZoomIn?.addEventListener('click', () => setDiagramZoom(state.diagramZoom + 0.25));
    els.diagramZoomOut?.addEventListener('click', () => setDiagramZoom(state.diagramZoom - 0.25));
    els.diagramZoomReset?.addEventListener('click', () => setDiagramZoom(1));

    els.footerPrevCard?.addEventListener('click', (e) => {
      e.preventDefault();
      navigateToPart(state.currentPartIndex - 1);
    });

    els.footerNextCard?.addEventListener('click', (e) => {
      e.preventDefault();
      navigateToPart(state.currentPartIndex + 1);
    });

    els.bottomNavPrev?.addEventListener('click', () => navigateToPart(state.currentPartIndex - 1));
    els.bottomNavNext?.addEventListener('click', () => navigateToPart(state.currentPartIndex + 1));
    els.bottomNavMenu?.addEventListener('click', openSidebar);
    els.bottomNavToc?.addEventListener('click', openTocSheet);
    els.bottomNavSearch?.addEventListener('click', openSearchModal);

    window.addEventListener('hashchange', () => {
      const parsed = parseHash(window.location.hash);
      if (parsed.partIndex !== -1) {
        if (parsed.partIndex !== state.currentPartIndex) {
          state.currentPartIndex = parsed.partIndex;
          loadCurrentPart({ targetHeadingId: parsed.sectionId, pushHistory: false });
        } else if (parsed.sectionId) {
          scrollToHeading(parsed.sectionId, false);
        }
      }
    });

    window.addEventListener('scroll', handleScroll, { passive: true });

    document.addEventListener('keydown', (e) => {
      const inInput = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName || '');
      if (e.key === 'Escape') {
        closeSidebar();
        closeSearchModal();
        closeTocSheet();
        closeDiagramModal();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearchModal();
        return;
      }
      if (inInput) return;
      if (e.key === '/') {
        e.preventDefault();
        openSearchModal();
      } else if (e.key === 't' || e.key === 'T') {
        cycleTheme();
      } else if (e.key === 'ArrowLeft' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        navigateToPart(state.currentPartIndex - 1);
      } else if (e.key === 'ArrowRight' && !e.altKey && !e.ctrlKey && !e.metaKey) {
        navigateToPart(state.currentPartIndex + 1);
      }
    });

    setupTouchGestures();
  }

  // --- Utilities ---
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
