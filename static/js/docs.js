/* Local documentation interactions. No analytics or remote search service. */
(() => {
  "use strict";

  const normalize = (value) => String(value || "")
    .normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

  function prepareRecord(record) {
    const fields = {
      title: normalize(record.title),
      id: normalize(record.id),
      aliases: normalize((record.aliases || []).join(" ")),
      category: normalize([record.type, record.category, record.kind, record.severity].join(" ")),
      summary: normalize(record.summary),
      headings: normalize((record.headings || []).map((heading) => heading.title).join(" ")),
      text: normalize(record.text),
    };
    return { ...record, _fields: fields, _all: Object.values(fields).join(" ") };
  }

  function rankRecords(records, query, limit = 18) {
    const phrase = normalize(String(query).slice(0, 180));
    if (!phrase) {
      return records.filter((record) => record.priority > 0)
        .sort((a, b) => b.priority - a.priority).slice(0, 8)
        .map((record) => ({ record, score: record.priority }));
    }
    const tokens = phrase.split(/\s+/).slice(0, 12);
    const compact = phrase.replaceAll(" ", "");
    const matches = [];
    for (const record of records) {
      const f = record._fields || prepareRecord(record)._fields;
      const all = record._all || Object.values(f).join(" ");
      const compactID = f.id.replaceAll(" ", "");
      const compactTitle = f.title.replaceAll(" ", "");
      const compactMatch = compact.length >= 3 && (compactID.includes(compact) || compactTitle.includes(compact));
      if (!tokens.every((token) => all.includes(token)) && !compactMatch) continue;
      let score = 0;
      if (f.id === phrase || compactID === compact) score += 360;
      if (f.title === phrase || compactTitle === compact) score += 300;
      if ((record.aliases || []).some((alias) => normalize(alias) === phrase)) score += 320;
      if (f.title.startsWith(phrase)) score += 110;
      if (f.id.startsWith(phrase)) score += 120;
      if (f.title.includes(phrase)) score += 70;
      if (f.summary.includes(phrase)) score += 25;
      if ((record.headings || []).some((heading) => normalize(heading.title) === phrase)) score += 160;
      if ((record.headings || []).some((heading) => normalize(heading.title).startsWith(phrase))) score += 40;
      if (f.headings.includes(phrase)) score += 55;
      if (f.text.includes(phrase)) score += 10;
      for (const token of tokens) {
        if (f.id.includes(token)) score += 55;
        if (f.title.includes(token)) score += 45;
        if (f.aliases.includes(token)) score += 40;
        if (f.category.includes(token)) score += 22;
        if (f.summary.includes(token)) score += 14;
        if (f.headings.includes(token)) score += 8;
        if (f.text.includes(token)) score += 2;
      }
      if (record.type === "Guide") score += 3;
      matches.push({ record, score });
    }
    return matches.sort((a, b) => b.score - a.score || a.record.title.localeCompare(b.record.title)).slice(0, limit);
  }

  // Persist directory state per history entry, not globally across visits.
  function restoreFilterState(saved, allowed, pageSize, cardCount) {
    if (!saved || typeof saved.query !== "string") return null;
    return {
      query: saved.query,
      selected: allowed.includes(saved.selected) ? saved.selected : "all",
      limit: Number.isFinite(pageSize)
        ? Math.max(pageSize, Math.min(cardCount, Number.isSafeInteger(saved.limit) ? saved.limit : pageSize))
        : Infinity,
    };
  }

  // The same search and state validation can be checked with Node against the built index.
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { normalize, prepareRecord, rankRecords, restoreFilterState };
  }
  if (typeof document === "undefined") return;

  const one = (selector, scope = document) => scope.querySelector(selector);
  const all = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let closeNavigation = () => {};

  function revealHash(hash, scrollIfOpened = false) {
    if (!hash || hash === "#") return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch (_) { return; }
    const target = document.getElementById(id);
    if (!target) return;
    let parent = target.closest("details");
    let opened = false;
    while (parent) {
      if (!parent.open) { parent.open = true; opened = true; }
      parent = parent.parentElement?.closest("details");
    }
    if (scrollIfOpened && opened) {
      requestAnimationFrame(() => target.scrollIntoView({ block: "start", behavior: "auto" }));
    }
  }

  function setupAnchors() {
    document.addEventListener("click", (event) => {
      const link = event.target.closest("a[href]");
      if (!link) return;
      let url;
      try { url = new URL(link.href, location.href); } catch (_) { return; }
      if (url.origin === location.origin && url.pathname === location.pathname && url.hash) {
        revealHash(url.hash);
      }
    });
    window.addEventListener("hashchange", () => revealHash(location.hash, true));
    revealHash(location.hash, true);
    all("[data-reference-toggle]").forEach((button) => {
      const details = one("[data-reference]");
      if (!details) return;
      const sync = () => button.setAttribute("aria-expanded", String(details.open));
      details.addEventListener("toggle", sync);
      sync();
      button.addEventListener("click", () => {
        details.open = button.matches("a[href]") || !details.open;
        sync();
      });
    });
  }

  function setupNavigation() {
    const sidebar = document.getElementById("docs-sidebar");
    const buttons = all("[data-nav-toggle]");
    if (!sidebar || !buttons.length) return;
    const mobile = window.matchMedia("(max-width: 820px)");
    const backdrop = one("[data-nav-backdrop]");
    let trigger = buttons[0];
    function showCurrentPage() {
      const current = one("a[aria-current='page']", sidebar);
      if (!current || (mobile.matches && !document.body.classList.contains("docs-nav-open"))) return;
      const item = current.getBoundingClientRect();
      const rail = sidebar.getBoundingClientRect();
      if (item.bottom > rail.bottom - 24) {
        sidebar.scrollTop += item.bottom - rail.bottom + 24;
      } else if (item.top < rail.top + 24) {
        sidebar.scrollTop -= rail.top + 24 - item.top;
      }
    }
    requestAnimationFrame(showCurrentPage);
    function setOpen(open, restoreFocus = true) {
      const next = open && mobile.matches;
      document.body.classList.toggle("docs-nav-open", next);
      buttons.forEach((button) => {
        button.setAttribute("aria-expanded", String(next));
        button.setAttribute("aria-label", next ? "Close navigation" : "Open navigation");
      });
      if (backdrop) backdrop.hidden = !next;
      if (next) {
        requestAnimationFrame(() => {
          if (!document.body.classList.contains("docs-nav-open")) return;
          showCurrentPage();
          (one("a[aria-current='page']", sidebar) || one("a, button, summary", sidebar))?.focus({ preventScroll: true });
        });
      } else if (restoreFocus) trigger?.focus({ preventScroll: true });
    }
    closeNavigation = (restoreFocus = false) => setOpen(false, restoreFocus);
    buttons.forEach((button) => button.addEventListener("click", () => {
      trigger = button;
      setOpen(!document.body.classList.contains("docs-nav-open"));
    }));
    backdrop?.addEventListener("click", () => setOpen(false));
    sidebar.addEventListener("click", (event) => {
      if (event.target.closest("a[href]") && document.body.classList.contains("docs-nav-open")) setOpen(false, false);
    });
    document.addEventListener("keydown", (event) => {
      if (!document.body.classList.contains("docs-nav-open")) return;
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); }
      if (event.key === "Tab") {
        const focusable = [...buttons, ...all("a[href], button, summary, input, [tabindex='0']", sidebar)]
          .filter((element) => element.getClientRects().length && !element.disabled);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    });
    mobile.addEventListener("change", () => { if (!mobile.matches) { setOpen(false, false); showCurrentPage(); } });
  }

  function makeSnippet(record, query) {
    const text = String(record.text || record.summary || "").replace(/\s+/g, " ");
    const words = normalize(query).split(" ").filter((word) => word.length > 2);
    let position = -1;
    for (const word of words) {
      const found = text.toLowerCase().indexOf(word);
      if (found >= 0 && (position < 0 || found < position)) position = found;
    }
    if (position < 100) return String(record.summary || text).slice(0, 180);
    let start = Math.max(0, position - 55);
    const boundary = text.indexOf(" ", start);
    if (boundary > start && boundary < position) start = boundary + 1;
    return `${start ? "…" : ""}${text.slice(start, start + 180).trim()}${start + 180 < text.length ? "…" : ""}`;
  }

  function targetFor(record, query) {
    const phrase = normalize(query);
    if (!phrase || normalize(record.title).includes(phrase) || normalize(record.id) === phrase) return { url: record.url };
    const heading = (record.headings || []).find((item) => normalize(item.title) === phrase)
      || (record.headings || []).find((item) => phrase.length > 4 && normalize(item.title).includes(phrase));
    return heading ? { url: `${record.url}#${heading.id}`, heading: heading.title } : { url: record.url };
  }

  function setupSearch() {
    const dialog = one("[data-search-dialog]");
    if (!dialog) return;
    const input = one("[data-search-input]", dialog);
    const results = one("[data-search-results]", dialog);
    const status = one("[data-search-status]", dialog);
    if (!input || !results) return;
    const opens = all("[data-search-open]");
    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    all("[data-search-shortcut]").forEach((label) => { label.textContent = isMac ? "⌘ K" : "Ctrl K"; });
    if (!results.id) results.id = "docs-search-results";
    results.setAttribute("role", "listbox");
    results.setAttribute("aria-label", "Search results");
    input.maxLength = 180;
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", results.id);
    input.setAttribute("aria-expanded", "true");
    input.setAttribute("autocomplete", "off");
    if (status) status.setAttribute("aria-live", "polite");
    let records = null;
    let loading = null;
    let selected = -1;
    let links = [];
    let previousFocus = null;
    let timer = null;
    let renderedQuery = "";

    function note(message) { if (status) status.textContent = message; }
    function setSelection(index, scroll = false) {
      selected = links.length ? Math.max(0, Math.min(index, links.length - 1)) : -1;
      links.forEach((link, i) => {
        link.classList.toggle("is-selected", i === selected);
        link.setAttribute("aria-selected", String(i === selected));
      });
      if (selected >= 0) {
        input.setAttribute("aria-activedescendant", links[selected].id);
        if (scroll) links[selected].scrollIntoView({ block: "nearest", behavior: "auto" });
      } else input.removeAttribute("aria-activedescendant");
    }
    function render() {
      if (!records) return;
      const query = input.value.trim();
      renderedQuery = query;
      const matches = rankRecords(records, query);
      results.replaceChildren();
      links = [];
      if (!matches.length) {
        const empty = document.createElement("p");
        empty.className = "docs-search-empty";
        empty.textContent = "No matching pages. Try a rule name, advisory ID, or a shorter phrase.";
        results.append(empty);
        setSelection(-1);
        note("No results");
        return;
      }
      matches.forEach(({ record }, index) => {
        const target = targetFor(record, query);
        const link = document.createElement("a");
        link.href = target.url;
        link.id = `docs-search-result-${index}`;
        link.className = "docs-search-result";
        link.setAttribute("role", "option");
        const top = document.createElement("div");
        top.className = "docs-search-result-heading";
        const title = document.createElement("span");
        title.className = "docs-search-title";
        title.textContent = record.title;
        const meta = document.createElement("span");
        meta.className = "docs-search-meta";
        meta.textContent = [record.type, record.category].filter(Boolean).join(" · ");
        top.append(title, meta);
        const snippet = document.createElement("p");
        snippet.className = "docs-search-snippet";
        snippet.textContent = target.heading ? `${target.heading} — ${makeSnippet(record, query)}` : makeSnippet(record, query);
        link.append(top, snippet);
        link.addEventListener("mouseenter", () => setSelection(index));
        link.addEventListener("focus", () => setSelection(index));
        link.addEventListener("click", () => close(false));
        results.append(link);
        links.push(link);
      });
      setSelection(0);
      note(query ? `${matches.length}${matches.length === 18 ? "+" : ""} matching pages` : "Start with a guide, or search all documentation");
    }
    async function loadIndex() {
      if (records) return;
      if (!loading) {
        note("Loading documentation…");
        results.setAttribute("aria-busy", "true");
        loading = (async () => {
          const url = dialog.dataset.searchIndex;
          if (!url) throw new Error("Search index is not configured");
          const response = await fetch(url, { credentials: "same-origin" });
          if (!response.ok) throw new Error("Search index could not be loaded");
          const payload = await response.json();
          const entries = Array.isArray(payload) ? payload : payload.records;
          if (!Array.isArray(entries)) throw new Error("Search index has an invalid format");
          records = entries.filter((entry) => entry.title && entry.url).map(prepareRecord);
        })().finally(() => { loading = null; results.removeAttribute("aria-busy"); });
      }
      await loading;
    }
    async function open() {
      if (dialog.open) { input.focus(); return; }
      previousFocus = document.activeElement;
      closeNavigation(false);
      document.body.classList.add("docs-search-open");
      if (typeof dialog.showModal === "function") dialog.showModal();
      else { dialog.setAttribute("open", ""); dialog.setAttribute("aria-modal", "true"); }
      input.focus({ preventScroll: true });
      input.select();
      try { await loadIndex(); if (dialog.open) render(); }
      catch (_) {
        results.replaceChildren();
        links = [];
        setSelection(-1);
        note("Search could not load. Close and reopen to retry, or use the navigation.");
      }
    }
    function close(restoreFocus = true) {
      if (typeof dialog.close === "function") dialog.close();
      else dialog.removeAttribute("open");
      document.body.classList.remove("docs-search-open");
      if (restoreFocus) previousFocus?.focus({ preventScroll: true });
    }
    opens.forEach((button) => button.addEventListener("click", open));
    all("[data-search-close]", dialog).forEach((button) => button.addEventListener("click", () => close()));
    all("[data-search-clear]", dialog).forEach((button) => button.addEventListener("click", () => { input.value = ""; render(); input.focus(); }));
    dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
    dialog.addEventListener("close", () => document.body.classList.remove("docs-search-open"));
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) close();
    });
    input.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(render, 90); });
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setSelection(selected + (event.key === "ArrowDown" ? 1 : -1), true);
        input.focus({ preventScroll: true });
      } else if (event.key === "Enter" && document.activeElement === input) {
        event.preventDefault();
        clearTimeout(timer);
        if (input.value.trim() !== renderedQuery) render();
        links[selected]?.click();
      } else if (event.key === "Escape") {
        event.preventDefault(); close();
      } else if (event.key === "Tab" && typeof dialog.showModal !== "function") {
        const focusable = all("input, button, a[href]", dialog).filter((element) => element.getClientRects().length);
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    });
    document.addEventListener("keydown", (event) => {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.open) close(); else open();
      }
    });
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try { await navigator.clipboard.writeText(text); return true; } catch (_) { /* Use the selectable fallback. */ }
    }
    const previousFocus = document.activeElement;
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch (_) { copied = false; }
    field.remove();
    previousFocus?.focus({ preventScroll: true });
    return copied;
  }

  function setupCopy() {
    const toast = one("[data-docs-toast]");
    let toastTimer;
    function announce(message) {
      if (!toast) return;
      clearTimeout(toastTimer);
      toast.textContent = message;
      toast.hidden = false;
      toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
    }
    let example = 0;
    all(".docs-article pre").forEach((pre) => {
      if (pre.matches(".mermaid") || pre.closest(".mermaid, .docs-code-wrap")) return;
      const code = one("code", pre) || pre;
      const language = code.dataset.lang || [...code.classList].find((name) => name.startsWith("language-"))?.slice(9) || "text";
      const host = pre.parentElement?.classList.contains("highlight") ? pre.parentElement : pre;
      const wrapper = document.createElement("div");
      wrapper.className = "docs-code-wrap";
      const toolbar = document.createElement("div");
      toolbar.className = "docs-code-toolbar";
      const label = document.createElement("span");
      label.className = "docs-code-label";
      if (language === "yaml" && pre.closest(".docs-lesson") && example < 2) {
        const problem = example++ === 0;
        wrapper.classList.add(problem ? "docs-example--problem" : "docs-example--comparison");
        label.textContent = problem ? "Problem example · YAML" : "Comparison example · YAML";
      } else label.textContent = language === "bash" || language === "sh" ? "Shell" : language.toUpperCase();
      const button = document.createElement("button");
      button.type = "button";
      button.className = "docs-copy-button";
      button.textContent = "Copy";
      button.setAttribute("aria-label", `Copy ${language} code`);
      button.addEventListener("click", async () => {
        const copied = await copyText(code.textContent);
        button.textContent = copied ? "Copied" : "Copy failed";
        button.classList.toggle("is-copied", copied);
        button.setAttribute("aria-label", copied ? "Code copied" : "Copy failed; select the code to copy it manually");
        announce(copied ? "Code copied to clipboard." : "Copy failed. Select the code and copy it manually.");
        setTimeout(() => {
          button.textContent = "Copy";
          button.classList.remove("is-copied");
          button.setAttribute("aria-label", `Copy ${language} code`);
        }, 2200);
      });
      toolbar.append(label, button);
      host.before(wrapper);
      wrapper.append(toolbar, host);
    });
    all("[data-copy-page]").forEach((button) => {
      const original = [...button.childNodes].map((node) => node.cloneNode(true));
      let resetTimer;
      button.addEventListener("click", async () => {
        const copied = await copyText(location.href);
        button.textContent = copied ? "Link copied" : "Copy failed";
        announce(copied ? "Page link copied to clipboard." : "Copy failed. Copy the page URL from your address bar.");
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => { button.replaceChildren(...original.map((node) => node.cloneNode(true))); }, 2200);
      });
    });
  }

  function setupFilter(prefix, dimension) {
    const input = one(`[data-${prefix}-filter]`);
    const cards = all(`[data-${prefix}-card]`);
    if (!input || !cards.length) return;
    const buttons = all(`button[data-${prefix}-${dimension}]`);
    const count = one(`[data-${prefix}-count]`);
    const empty = one(`[data-${prefix}-empty]`);
    const more = one(`[data-${prefix}-more]`);
    const groups = all(`[data-${prefix}-group]`);
    const groupLinks = all(".docs-topic-links a[href^='#']");
    const key = `${prefix}${dimension[0].toUpperCase()}${dimension.slice(1)}`;
    const pageSize = prefix === "case" && more ? 12 : Infinity;
    let limit = pageSize;
    let matches = [];
    let selected = buttons.find((button) => button.getAttribute("aria-pressed") === "true")?.dataset[key] || "all";
    const terms = new Map(cards.map((card) => [card, normalize(card.dataset[`${prefix}Search`] || card.textContent)]));
    function update() {
      const tokens = normalize(input.value).split(" ").filter(Boolean);
      matches = cards.filter((card) => (selected === "all" || card.dataset[key] === selected)
        && tokens.every((token) => terms.get(card).includes(token)));
      const visible = new Set(matches.slice(0, limit));
      cards.forEach((card) => { card.hidden = !visible.has(card); });
      groups.forEach((group) => {
        group.hidden = !one(`[data-${prefix}-card]:not([hidden])`, group);
        groupLinks.filter((link) => link.hash.slice(1) === group.id).forEach((link) => { link.hidden = group.hidden; });
      });
      buttons.forEach((button) => {
        const active = button.dataset[key] === selected;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      if (count) {
        const filtered = tokens.length || selected !== "all";
        count.textContent = prefix === "case"
          ? `${visible.size} of ${matches.length}${filtered ? " matching" : ""} cases`
          : `${matches.length} of ${cards.length} rules`;
        count.setAttribute("aria-live", "polite");
      }
      if (empty) empty.hidden = matches.length !== 0;
      if (more) {
        more.hidden = visible.size >= matches.length;
        more.textContent = `Show ${Math.min(pageSize, matches.length - visible.size)} more cases ↓`;
      }
    }
    const stateKey = "sisakulintDocsFilters";
    const allowed = ["all", ...buttons.map((button) => button.dataset[key])];
    function saveState() {
      try {
        const existing = history.state || {};
        history.replaceState({
          ...existing,
          [stateKey]: {
            ...existing[stateKey],
            [prefix]: { query: input.value, selected, limit: Number.isFinite(limit) ? limit : null },
          },
        }, "");
      } catch (_) { /* Filtering still works when history storage is unavailable. */ }
    }
    function restore() {
      const saved = restoreFilterState(history.state?.[stateKey]?.[prefix], allowed, pageSize, cards.length);
      if (saved) {
        input.value = saved.query;
        selected = saved.selected;
        limit = saved.limit;
      }
      update();
    }
    function restoreAfterNavigation() {
      // Form values can be restored after pageshow/popstate. Reconcile afterward.
      setTimeout(restore, 0);
    }
    window.addEventListener("pageshow", restoreAfterNavigation);
    window.addEventListener("popstate", restoreAfterNavigation);
    function reset() { limit = pageSize; update(); saveState(); }
    input.addEventListener("input", reset);
    buttons.forEach((button) => button.addEventListener("click", () => { selected = button.dataset[key]; reset(); }));
    more?.addEventListener("click", () => {
      const firstNewCard = matches[limit];
      limit += pageSize;
      update();
      saveState();
      firstNewCard?.focus({ preventScroll: true });
      firstNewCard?.scrollIntoView({ block: "nearest", behavior: "auto" });
    });
    all(`[data-${prefix}-clear]`).forEach((button) => button.addEventListener("click", () => {
      selected = "all"; input.value = ""; reset(); input.focus();
    }));
    restore();
  }

  function setupPrinting() {
    let saved = null;
    window.addEventListener("beforeprint", () => {
      if (saved) return;
      saved = all(".docs-article details").map((element) => ({ element, open: element.open }));
      saved.forEach(({ element }) => { element.open = true; });
    });
    window.addEventListener("afterprint", () => {
      if (!saved) return;
      saved.forEach(({ element, open }) => { element.open = open; });
      saved = null;
    });
  }

  function setupReading() {
    const article = one(".docs-article");
    const progress = one("[data-reading-progress]");
    if (!article) return;
    const targetMap = new Map();
    all("#TableOfContents a[href*='#'], #MobileTableOfContents a[href*='#']").forEach((link) => {
      let hash;
      try { hash = decodeURIComponent(new URL(link.href, location.href).hash.slice(1)); } catch (_) { return; }
      const heading = document.getElementById(hash);
      if (!heading) return;
      if (!targetMap.has(hash)) targetMap.set(hash, { links: [], heading });
      targetMap.get(hash).links.push(link);
    });
    const targets = [...targetMap.values()];
    let active = null;
    function setActive(item) {
      if (!item || active === item) return;
      if (active) active.links.forEach((link) => {
        link.classList.remove("is-active");
        link.removeAttribute("aria-current");
      });
      active = item;
      item.links.forEach((link) => {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "location");
      });
    }
    function nearestHeading() {
      const visible = targets.filter((item) => item.heading.getClientRects().length);
      const before = visible.filter((item) => item.heading.getBoundingClientRect().top <= 150);
      setActive(before.at(-1) || visible[0]);
    }
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(nearestHeading, { rootMargin: "-96px 0px -65% 0px", threshold: 0 });
      targets.forEach(({ heading }) => observer.observe(heading));
    }
    targets.forEach((item) => item.links.forEach((link) => link.addEventListener("click", () => setActive(item))));
    let frame = false;
    function updateProgress() {
      frame = false;
      const rect = article.getBoundingClientRect();
      const total = Math.max(1, rect.height - (window.innerHeight - 110));
      const fraction = Math.max(0, Math.min(1, (110 - rect.top) / total));
      if (progress) {
        progress.style.transform = `scaleX(${fraction})`;
        progress.setAttribute("aria-valuenow", String(Math.round(fraction * 100)));
      }
      if (!("IntersectionObserver" in window)) nearestHeading();
    }
    const schedule = () => { if (!frame) { frame = true; requestAnimationFrame(updateProgress); } };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(article);
    article.addEventListener("toggle", () => { schedule(); nearestHeading(); }, true);
    nearestHeading();
    updateProgress();
  }

  function init() {
    setupAnchors();
    setupNavigation();
    setupSearch();
    setupCopy();
    setupFilter("rule", "kind");
    setupFilter("case", "collection");
    setupReading();
    setupPrinting();
    // Native anchors retain their normal behavior; only reveal hidden ancestors.
    if (reducedMotion.matches) document.documentElement.classList.add("docs-reduced-motion");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
