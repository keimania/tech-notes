/**
 * ==========================================================================
 * Mobile & Desktop Technical Book Reader Engine (v3.0)
 * Author: Antigravity AI Orchestrator
 * ==========================================================================
 */

(function () {
  'use strict';

  // --- App State ---
  const state = {
    currentPartIndex: 0,
    theme: localStorage.getItem('tech_book_theme') || 'theme-light',
    fontSize: localStorage.getItem('tech_book_font_size') || 'font-md',
    bookData: window.BOOK_DATA || [],
    bookMeta: window.BOOK_METADATA || {},
    headings: [],
    searchDebounce: null,
    diagramZoom: 1,
    mermaidRenderSeq: 0,
    scrollSaveTimer: null,
    toastTimer: null,
    headingCounter: 0,
  };

  // --- DOM Elements ---
  const els = {
    body: document.body,
    progressBar: document.getElementById('progress-bar'),
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebar-backdrop'),
    sidebarNav: document.getElementById('sidebar-nav'),
    sidebarStats: document.getElementById('sidebar-stats'),
    menuBtn: document.getElementById('menu-btn'),
    closeSidebarBtn: document.getElementById('close-sidebar-btn'),
    brandWrapper: document.getElementById('brand-wrapper'),
    currentPartBadge: document.getElementById('current-part-badge'),
    currentPartTitle: document.getElementById('current-part-title'),
    chapterMetaBanner: document.getElementById('chapter-meta-banner'),
    articleContent: document.getElementById('article-content'),
    // Footer nav
    footerPrevCard: document.getElementById('footer-prev-card'),
    footerNextCard: document.getElementById('footer-next-card'),
    // Bottom Nav
    bottomNavPrev: document.getElementById('bottom-nav-prev'),
    bottomNavNext: document.getElementById('bottom-nav-next'),
    bottomNavMenu: document.getElementById('bottom-nav-menu'),
    bottomNavToc: document.getElementById('bottom-nav-toc'),
    bottomNavSearch: document.getElementById('bottom-nav-search'),
    // Header Buttons
    themeBtn: document.getElementById('theme-btn'),
    fontSizeBtn: document.getElementById('font-size-btn'),
    searchBtn: document.getElementById('search-btn'),
    tocBtn: document.getElementById('toc-btn'),
    // Desktop Right TOC & Floating controls
    desktopTocBody: document.getElementById('desktop-toc-body'),
    scrollTopBtn: document.getElementById('scroll-top-btn'),
    toast: document.getElementById('reader-toast'),
    // Search Modal
    searchModalOverlay: document.getElementById('search-modal-overlay'),
    searchModalClose: document.getElementById('search-modal-close'),
    searchModalInput: document.getElementById('search-modal-input'),
    searchModalMeta: document.getElementById('search-modal-meta'),
    searchModalResults: document.getElementById('search-modal-results'),
    sidebarSearchInput: document.getElementById('sidebar-search-input'),
    // TOC Sheet
    tocSheet: document.getElementById('toc-sheet'),
    tocSheetClose: document.getElementById('toc-sheet-close'),
    tocSheetBody: document.getElementById('toc-sheet-body'),
    // Diagram Modal
    diagramModal: document.getElementById('diagram-modal'),
    diagramModalClose: document.getElementById('diagram-modal-close'),
    diagramModalContent: document.getElementById('diagram-modal-content'),
    diagramModalStage: document.getElementById('diagram-modal-stage'),
    diagramZoomIn: document.getElementById('diagram-zoom-in'),
    diagramZoomOut: document.getElementById('diagram-zoom-out'),
    diagramZoomReset: document.getElementById('diagram-zoom-reset'),
  };

  // --- Initialize App ---
  function init() {
    applyTheme(state.theme, false);
    applyFontSize(state.fontSize, false);
    renderSidebarHeaderStats();
    renderSidebarNav();
    setupMarked();
    setupMermaid();
    bindEvents();

    // Parse initial hash (#part07 or #part07/sec-12) or restore last read part
    const parsed = parseHash(window.location.hash);
    if (parsed.partIndex !== -1) {
      state.currentPartIndex = parsed.partIndex;
      loadCurrentPart({ targetHeadingId: parsed.sectionId, pushHistory: false });
    } else {
      const savedPart = parseInt(localStorage.getItem('tech_book_last_part') || '0', 10);
      if (!Number.isNaN(savedPart) && savedPart >= 0 && savedPart < state.bookData.length) {
        state.currentPartIndex = savedPart;
      }
      loadCurrentPart({ restoreScroll: true, pushHistory: false });
    }
  }

  function parseHash(rawHash) {
    const clean = (rawHash || '').replace(/^#/, '');
    if (!clean) return { partIndex: -1, sectionId: null };
    const [partId, sectionId] = clean.split('/');
    const partIndex = state.bookData.findIndex((p) => p.id === partId);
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
    }, 1800);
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

  // --- Sidebar Navigation ---
  function renderSidebarHeaderStats() {
    if (!els.sidebarStats) return;
    const totalChars = state.bookMeta.totalChars || state.bookData.reduce((s, p) => s + (p.content?.length || 0), 0);
    const totalParts = state.bookData.length;
    const manChars = Math.round(totalChars / 10000);
    els.sidebarStats.textContent = `${totalParts}개 파트 · 약 ${manChars}만 자 · v3.0`;
  }

  function renderSidebarNav() {
    if (!els.sidebarNav) return;
    els.sidebarNav.innerHTML = state.bookData
      .map((part, index) => {
        const isActive = index === state.currentPartIndex ? 'active' : '';
        const partNum = `PART ${(index + 1).toString().padStart(2, '0')}`;
        const cleanTitle = part.title.replace(/^PART\s+\d+[\.:\s]*/i, '');
        const secCount = part.sectionCount || part.sections?.length || 0;
        const readMin = part.readingMinutes || Math.max(5, Math.round((part.content?.length || 0) / 1800));
        return `
          <div class="part-nav-item ${isActive}" data-index="${index}" role="button" tabindex="0">
            <span class="part-nav-num">${partNum}</span>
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

    // Custom Table Wrapping for Horizontal Mobile Scroll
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

    // Custom Code Blocks (Mermaid stored safely in data-mermaid-src + Syntax Highlighting)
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

    // Custom Headings with deterministic per-part Auto-IDs (H2/H3 only, synced with search)
    renderer.heading = function (text, level) {
      if (level === 2 || level === 3) {
        const id = `sec-${++state.headingCounter}`;
        return `
          <h${level} id="${id}">
            <a href="#${state.bookData[state.currentPartIndex]?.id || 'part01'}/${id}" class="heading-anchor" aria-label="섹션 링크">#</a> ${text}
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

  // --- Safe Prose-Only Preprocessors (Never Touch Line-Anchored Fenced Code Blocks) ---
  function mapOutsideCodeFences(md, transformFn) {
    const segments = md.split(/(^```[^\n]*\r?\n[\s\S]*?^```[ \t]*$)/gm);
    return segments
      .map((seg, idx) => (idx % 2 === 1 ? seg : transformFn(seg)))
      .join('');
  }

  function cleanLatexOutsideCode(md) {
    return mapOutsideCodeFences(md, (chunk) => {
      // Also preserve inline code spans (`...`)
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

  // Transform GitHub Markdown Alert Callouts (supports optional inline titles and multi-paragraph `>` blocks)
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

  // Defensive Mermaid source sanitizer (prevents syntax crashes on ; in sequenceDiagram or \n in labels)
  function sanitizeMermaidSource(src) {
    let cleaned = (src || '').trim();
    const lines = cleaned.split(/\r?\n/);
    const firstNonEmpty = lines.find((l) => l.trim() && !l.trim().startsWith('%%')) || '';
    const isSequence = firstNonEmpty.trim().startsWith('sequenceDiagram');

    const fixedLines = lines.map((line, idx) => {
      let l = line.replace(/\\n/g, '<br/>');
      if (isSequence && idx > 0 && !l.trim().startsWith('%%') && l.includes(';')) {
        // Replace trailing or inline semicolons in sequenceDiagram message text
        l = l.replace(/;\s*$/g, '').replace(/;\s+/g, ', ').replace(/;/g, ', ');
      }
      return l;
    });
    return fixedLines.join('\n');
  }

  // --- Load & Render Chapter Content ---
  function loadCurrentPart(options = {}) {
    const part = state.bookData[state.currentPartIndex];
    if (!part) return;

    const { targetHeadingId = null, restoreScroll = false, pushHistory = true } = options;

    // Reset deterministic heading ID counter
    state.headingCounter = 0;

    // Save last read part
    localStorage.setItem('tech_book_last_part', String(state.currentPartIndex));

    // Update Header
    const partNum = `PART ${(state.currentPartIndex + 1).toString().padStart(2, '0')}`;
    const cleanTitle = part.title.replace(/^PART\s+\d+[\.:\s]*/i, '');
    if (els.currentPartBadge) els.currentPartBadge.textContent = partNum;
    if (els.currentPartTitle) els.currentPartTitle.textContent = cleanTitle;

    document.title = `${partNum}. ${cleanTitle} | 소프트웨어 엔지니어링 올인원`;

    // Render Chapter Meta Banner
    if (els.chapterMetaBanner) {
      const secCount = part.sectionCount || part.sections?.length || 0;
      const charCount = (part.charCount || part.content.length).toLocaleString();
      const readMin = part.readingMinutes || Math.max(5, Math.round(part.content.length / 1800));
      els.chapterMetaBanner.innerHTML = `
        <span class="meta-pill">📚 ${partNum} / ${state.bookData.length}</span>
        <span class="meta-pill">📑 섹션 ${secCount}개</span>
        <span class="meta-pill">⏱️ 예상 읽기 약 ${readMin}분</span>
        <span class="meta-pill">✍️ ${charCount}자</span>
      `;
    }

    // Preprocess & Render Markdown
    let processedContent = cleanLatexOutsideCode(part.content);
    processedContent = transformAlertBoxes(processedContent);

    if (window.marked) {
      els.articleContent.innerHTML = marked.parse(processedContent);
    } else {
      els.articleContent.innerHTML = `<pre>${escapeHtml(processedContent)}</pre>`;
    }

    // Post Processing: Highlighting, Mermaid, TOC
    postProcessContent();

    // Update Footer Navigation
    updateFooterNav();

    // Update URL hash
    const newHash = targetHeadingId ? `#${part.id}/${targetHeadingId}` : `#${part.id}`;
    if (pushHistory) {
      window.history.pushState(null, '', newHash);
    } else {
      window.history.replaceState(null, '', newHash);
    }

    // Update Sidebar state
    updateSidebarActiveItem();

    // Scroll positioning
    if (targetHeadingId) {
      setTimeout(() => scrollToHeading(targetHeadingId, true), 60);
    } else if (restoreScroll) {
      const savedY = parseInt(localStorage.getItem(`tech_book_scroll_${part.id}`) || '0', 10);
      window.scrollTo({ top: Number.isNaN(savedY) ? 0 : savedY, behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    handleScroll();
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

  function postProcessContent() {
    // 1. Highlight.js Syntax Highlighting
    if (window.hljs) {
      els.articleContent.querySelectorAll('pre code').forEach((block) => {
        try {
          hljs.highlightElement(block);
        } catch (err) {
          // Ignore unknown language highlighting errors
        }
      });
    }

    // 2. Attach Copy Code Button Handlers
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

    // 3. Render Mermaid Diagrams independently
    renderMermaidInView(false);

    // 4. Build Mobile Sheet & Desktop Sticky In-Page TOC
    buildInPageToc();
  }

  async function renderMermaidInView(forceReRender) {
    if (!window.mermaid) return;
    const mermaidNodes = Array.from(els.articleContent.querySelectorAll('.mermaid'));
    if (mermaidNodes.length === 0) return;

    const seq = ++state.mermaidRenderSeq;

    for (let i = 0; i < mermaidNodes.length; i++) {
      if (seq !== state.mermaidRenderSeq) return; // Aborted by part switch or theme toggle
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
        console.warn(`Mermaid diagram #${i + 1} render fallback:`, err);
        node.innerHTML = `<pre class="mermaid-fallback"><code>${escapeHtml(rawSrc)}</code></pre>`;
        node.setAttribute('data-rendered', 'error');
      }
    }

    // Attach Zoom Button Handlers
    els.articleContent.querySelectorAll('.mermaid-zoom-btn').forEach((btn) => {
      btn.onclick = () => {
        const svg = btn.closest('.mermaid-wrapper').querySelector('svg');
        if (svg) {
          openDiagramModal(svg.outerHTML);
        }
      };
    });
  }

  // --- Build In-Page Table of Contents (Mobile Sheet + Desktop Right Sidebar) ---
  function buildInPageToc() {
    state.headings = [];
    const headings = els.articleContent.querySelectorAll('h2, h3');
    headings.forEach((h, index) => {
      const level = h.tagName.toLowerCase();
      const text = h.innerText.replace(/^#\s*/, '').trim();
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
        if (link.getAttribute('data-target') === activeId) {
          link.classList.add('active');
        } else {
          link.classList.remove('active');
        }
      });
    });
  }

  // --- Footer & Bottom Navigation Update ---
  function updateFooterNav() {
    const total = state.bookData.length;
    const prevIdx = state.currentPartIndex - 1;
    const nextIdx = state.currentPartIndex + 1;

    if (prevIdx >= 0) {
      const prevPart = state.bookData[prevIdx];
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
      const nextPart = state.bookData[nextIdx];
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
    if (index >= 0 && index < state.bookData.length) {
      state.currentPartIndex = index;
      loadCurrentPart({ targetHeadingId, pushHistory: true });
    }
  }

  // --- Supercharged Section-Level Full-Text Search Engine ---
  function handleSearch(query) {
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
          </div>
        </div>
      `;
      bindSearchChips();
      return;
    }

    const results = [];
    const safeRegex = new RegExp(`(${escapeRegex(q)})`, 'gi');

    state.bookData.forEach((part, partIdx) => {
      const partNum = `PART ${(partIdx + 1).toString().padStart(2, '0')}`;
      // Split part content into sections by H2/H3 outside code fences for precise navigation
      const lines = part.content.split(/\r?\n/);
      let inFence = false;
      let headingIdx = 0;
      let curSectionTitle = part.title;
      let curHeadingId = null;
      let curBuf = [];

      const flushSection = () => {
        const blockText = curBuf.join('\n');
        const lowerTitle = curSectionTitle.toLowerCase();
        const lowerBody = blockText.toLowerCase();
        const titleHit = lowerTitle.includes(q);
        const bodyHitIdx = lowerBody.indexOf(q);

        if (titleHit || bodyHitIdx !== -1) {
          let rawSnippet = '';
          if (bodyHitIdx !== -1) {
            const start = Math.max(0, bodyHitIdx - 55);
            const end = Math.min(blockText.length, bodyHitIdx + q.length + 95);
            rawSnippet = blockText.substring(start, end).replace(/\s+/g, ' ').trim();
            if (start > 0) rawSnippet = '…' + rawSnippet;
            if (end < blockText.length) rawSnippet = rawSnippet + '…';
          } else {
            rawSnippet = blockText.substring(0, 140).replace(/\s+/g, ' ').trim() + '…';
          }

          // HTML-escape snippet BEFORE wrapping matches in <mark> (prevents HTML injection/breaking)
          const escapedSnippet = escapeHtml(rawSnippet).replace(safeRegex, '<mark>$1</mark>');
          const escapedTitle = escapeHtml(curSectionTitle).replace(safeRegex, '<mark>$1</mark>');

          results.push({
            score: (titleHit ? 10 : 0) + (bodyHitIdx !== -1 ? 3 : 0),
            partIndex: partIdx,
            partNum,
            headingId: curHeadingId,
            titleHtml: escapedTitle,
            snippetHtml: escapedSnippet,
          });
        }
      };

      for (const line of lines) {
        const st = line.trim();
        if (st.startsWith('```')) {
          inFence = !inFence;
          curBuf.push(line);
          continue;
        }
        if (!inFence && /^#{2,3}\s+/.test(st)) {
          if (curBuf.length > 0) flushSection();
          headingIdx++;
          curSectionTitle = st.replace(/^#{2,3}\s+/, '').trim();
          curHeadingId = `sec-${headingIdx}`;
          curBuf = [];
        } else {
          curBuf.push(line);
        }
      }
      if (curBuf.length > 0) flushSection();
    });

    results.sort((a, b) => b.score - a.score || a.partIndex - b.partIndex);
    const topResults = results.slice(0, 40);

    if (els.searchModalMeta) {
      els.searchModalMeta.textContent =
        results.length > 0
          ? `총 ${results.length}개 섹션 일치${results.length > 40 ? ' (상위 40건 표시)' : ''}`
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
    setTimeout(() => {
      els.searchModalInput.focus();
    }, 120);
  }

  function closeSearchModal() {
    els.searchModalOverlay.classList.remove('open');
  }

  // --- TOC Bottom Sheet ---
  function openTocSheet() {
    els.tocSheet.classList.add('open');
    els.sidebarBackdrop.classList.add('active');
  }

  function closeTocSheet() {
    els.tocSheet.classList.remove('open');
    els.sidebarBackdrop.classList.remove('active');
  }

  // --- Interactive Diagram Zoom Modal ---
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
    if (els.diagramModalStage) {
      els.diagramModalStage.innerHTML = svgHtml;
    }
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
      if (winScroll > 420) {
        els.scrollTopBtn.classList.add('visible');
      } else {
        els.scrollTopBtn.classList.remove('visible');
      }
    }

    updateActiveTocLink();

    // Debounced scroll position persistence per part
    clearTimeout(state.scrollSaveTimer);
    state.scrollSaveTimer = setTimeout(() => {
      const part = state.bookData[state.currentPartIndex];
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

  // --- Bind Event Handlers ---
  function bindEvents() {
    els.menuBtn?.addEventListener('click', openSidebar);
    els.closeSidebarBtn?.addEventListener('click', closeSidebar);
    els.sidebarBackdrop?.addEventListener('click', () => {
      closeSidebar();
      closeTocSheet();
    });

    // Click brand header to scroll to top
    els.brandWrapper?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Scroll to top button
    els.scrollTopBtn?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Theme & Font
    els.themeBtn?.addEventListener('click', cycleTheme);
    els.fontSizeBtn?.addEventListener('click', cycleFontSize);

    // Search
    els.searchBtn?.addEventListener('click', openSearchModal);
    els.searchModalClose?.addEventListener('click', closeSearchModal);
    els.searchModalOverlay?.addEventListener('click', (e) => {
      if (e.target === els.searchModalOverlay) closeSearchModal();
    });

    els.searchModalInput?.addEventListener('input', (e) => {
      clearTimeout(state.searchDebounce);
      state.searchDebounce = setTimeout(() => {
        handleSearch(e.target.value);
      }, 140);
    });

    els.sidebarSearchInput?.addEventListener('focus', () => {
      closeSidebar();
      openSearchModal();
    });

    // TOC
    els.tocBtn?.addEventListener('click', openTocSheet);
    els.tocSheetClose?.addEventListener('click', closeTocSheet);

    // Diagram Modal & Zoom Controls
    els.diagramModalClose?.addEventListener('click', closeDiagramModal);
    els.diagramModal?.addEventListener('click', (e) => {
      if (e.target === els.diagramModal) closeDiagramModal();
    });
    els.diagramZoomIn?.addEventListener('click', () => setDiagramZoom(state.diagramZoom + 0.25));
    els.diagramZoomOut?.addEventListener('click', () => setDiagramZoom(state.diagramZoom - 0.25));
    els.diagramZoomReset?.addEventListener('click', () => setDiagramZoom(1));

    // Footer Navigation Cards
    els.footerPrevCard?.addEventListener('click', (e) => {
      e.preventDefault();
      navigateToPart(state.currentPartIndex - 1);
    });

    els.footerNextCard?.addEventListener('click', (e) => {
      e.preventDefault();
      navigateToPart(state.currentPartIndex + 1);
    });

    // Bottom Navigation Bar
    els.bottomNavPrev?.addEventListener('click', () => navigateToPart(state.currentPartIndex - 1));
    els.bottomNavNext?.addEventListener('click', () => navigateToPart(state.currentPartIndex + 1));
    els.bottomNavMenu?.addEventListener('click', openSidebar);
    els.bottomNavToc?.addEventListener('click', openTocSheet);
    els.bottomNavSearch?.addEventListener('click', openSearchModal);

    // Browser Back/Forward hashchange support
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

    // Scroll Progress & Spy
    window.addEventListener('scroll', handleScroll, { passive: true });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSidebar();
        closeSearchModal();
        closeTocSheet();
        closeDiagramModal();
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearchModal();
      }
    });

    // Touch Gestures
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

  // Start app when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
