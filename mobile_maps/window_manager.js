/**
 * window_manager.js
 * ============================================================================
 * Universal GIS Menu Window Manager & Bottom Taskbar (Mobile Touch + Desktop)
 * Makes every map menu, HUD, layer control, sidebar, toolbar, comparator,
 * and dossier:
 *   1. Moveable (smooth touch & mouse drag via injected `.wm-titlebar`, clamped to screen)
 *   2. Collapsible & Expandable (`[−]` / `[+]` body collapse + `[⤢]` maximize toggle)
 *   3. Minimizable to a Unified Bottom Taskbar (`[_]`), with 1-tap restore,
 *      `[Min All]`, `[Reset]`, and a collapsible `[🧰]` taskbar pill.
 * ============================================================================
 */
(function initUniversalWindowManager() {
  if (window.__gisWindowManagerLoaded) return;
  window.__gisWindowManagerLoaded = true;

  let topZ = 2400;
  const managedWindows = new Map(); // id -> state

  const style = document.createElement("style");
  style.textContent = `
    .wm-managed {
      transition: box-shadow 0.15s ease;
    }
    .wm-undocked {
      position: fixed !important;
      right: auto !important;
      bottom: auto !important;
      transform: none !important;
      margin: 0 !important;
    }
    .wm-minimized {
      display: none !important;
    }
    .wm-collapsed > *:not(.wm-titlebar) {
      display: none !important;
    }
    .wm-collapsed {
      height: auto !important;
      min-height: 0 !important;
      max-height: none !important;
      padding-bottom: 0 !important;
      overflow: hidden !important;
    }
    .wm-maximized {
      position: fixed !important;
      left: 3vw !important;
      top: 14px !important;
      right: auto !important;
      bottom: auto !important;
      transform: none !important;
      width: min(94vw, 720px) !important;
      max-width: 94vw !important;
      height: calc(100vh - 76px) !important;
      max-height: calc(100vh - 76px) !important;
      overflow-y: auto !important;
    }
    .wm-titlebar {
      display: flex !important;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      background: linear-gradient(90deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.96));
      color: #38bdf8;
      padding: 5px 8px;
      border-bottom: 1px solid rgba(56, 189, 248, 0.3);
      border-radius: 7px 7px 0 0;
      cursor: grab;
      user-select: none;
      -webkit-user-select: none;
      touch-action: none;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11.5px;
      font-weight: 700;
      min-width: 155px;
      flex-shrink: 0;
    }
    .wm-titlebar:active { cursor: grabbing; }
    .wm-collapsed .wm-titlebar {
      border-bottom: none;
      border-radius: 7px;
    }
    .wm-title-left {
      display: flex;
      align-items: center;
      gap: 5px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .wm-grip {
      color: #64748b;
      font-size: 13px;
      line-height: 1;
    }
    .wm-btns {
      display: flex;
      align-items: center;
      gap: 3px;
      flex-shrink: 0;
    }
    .wm-btn {
      background: rgba(15, 23, 42, 0.9);
      color: #cbd5e1;
      border: 1px solid rgba(100, 116, 139, 0.5);
      border-radius: 4px;
      width: 22px;
      height: 20px;
      padding: 0;
      font-size: 11px;
      font-weight: 800;
      line-height: 1;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .wm-btn:hover { background: #0284c7; color: #fff; border-color: #38bdf8; }
    .wm-btn-min:hover { background: #d97706; color: #fff; border-color: #fbbf24; }

    /* Promoted Leaflet Layer Control Window */
    .wm-layers-window {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 2350;
      background: rgba(15, 23, 42, 0.94) !important;
      color: #f1f5f9 !important;
      border: 1px solid rgba(56, 189, 248, 0.4) !important;
      border-radius: 9px !important;
      box-shadow: 0 6px 22px rgba(0,0,0,0.5) !important;
      max-width: min(88vw, 310px);
    }
    .wm-layers-window .leaflet-control-layers-toggle { display: none !important; }
    .wm-layers-window .leaflet-control-layers-list {
      display: block !important;
      padding: 8px 11px !important;
      max-height: 46vh;
      overflow-y: auto;
      font-size: 12px;
      color: #e2e8f0;
    }
    .wm-layers-window label { color: #e2e8f0 !important; margin-bottom: 3px; }
    .wm-layers-window .leaflet-control-layers-separator { border-top-color: rgba(100,116,139,0.4) !important; }

    /* Unified Bottom Taskbar */
    #gis-window-taskbar {
      position: fixed;
      bottom: 6px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 4000;
      max-width: 98vw;
      background: rgba(9, 14, 26, 0.94);
      border: 1px solid rgba(56, 189, 248, 0.45);
      border-radius: 12px;
      padding: 5px 8px;
      display: flex;
      align-items: center;
      gap: 5px;
      box-shadow: 0 8px 28px rgba(0,0,0,0.65);
      backdrop-filter: blur(8px);
      font-family: system-ui, -apple-system, sans-serif;
      overflow-x: auto;
      scrollbar-width: thin;
    }
    #gis-window-taskbar.tb-shrunk .tb-items-wrap { display: none !important; }
    .tb-items-wrap {
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .tb-btn {
      background: rgba(30, 41, 59, 0.9);
      color: #e2e8f0;
      border: 1px solid rgba(71, 85, 105, 0.7);
      border-radius: 8px;
      padding: 5px 9px;
      font-size: 11.2px;
      font-weight: 700;
      white-space: nowrap;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 5px;
      transition: all 0.12s ease;
    }
    .tb-btn.is-open {
      border-color: rgba(56, 189, 248, 0.75);
      background: rgba(14, 116, 144, 0.32);
      color: #f8fafc;
    }
    .tb-btn.is-min {
      border-color: rgba(245, 158, 11, 0.55);
      background: rgba(15, 23, 42, 0.85);
      color: #94a3b8;
    }
    .tb-dot {
      width: 7px; height: 7px; border-radius: 50%; display: inline-block;
    }
    .tb-btn.is-open .tb-dot { background: #22d3ee; box-shadow: 0 0 6px #22d3ee; }
    .tb-btn.is-min .tb-dot { background: #f59e0b; }
    .tb-util {
      background: rgba(15, 23, 42, 0.95);
      color: #38bdf8;
      border: 1px solid rgba(56, 189, 248, 0.35);
      border-radius: 7px;
      padding: 5px 8px;
      font-size: 11px;
      font-weight: 800;
      white-space: nowrap;
      cursor: pointer;
    }
    .tb-util:hover { background: #0284c7; color: #fff; }
  `;
  document.head.appendChild(style);

  // Create Bottom Taskbar (with 1-Tap Cross-Map Switcher + Offline PWA Registration)
  const inSubdir = /\/(mobile_maps|pittstown_15mi_scans|washington_15mi_scans)\//i.test(location.pathname.replace(/\\/g, "/"));
  const rootPfx = inSubdir ? "../" : "./";
  const mobPfx = inSubdir ? "./" : "mobile_maps/";

  // Inject PWA Manifest & Register Offline Service Worker automatically across all maps
  if (!document.querySelector('link[rel="manifest"]')) {
    const mf = document.createElement("link");
    mf.rel = "manifest";
    mf.href = `${rootPfx}manifest.json`;
    document.head.appendChild(mf);
  }
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register(`${rootPfx}sw.js`).catch(() => {});
  }

  // Auto-inject Universal 11-Scan Multi-Sensor Deck (`all_11_scans_overlay_hub.js`) onto every Leaflet map
  if (!window.__all11ScansHubLoaded) {
    const s11Script = document.createElement("script");
    s11Script.src = `${mobPfx}all_11_scans_overlay_hub.js`;
    document.head.appendChild(s11Script);
  }

  const mapCatalog = [
    ["washington_15mi_merged_map.html", "📍 Washington 15-Mi", `${mobPfx}washington_15mi_merged_map.html`],
    ["pittstown_15mi_merged_map.html", "📍 Pittstown 15-Mi", `${mobPfx}pittstown_15mi_merged_map.html`],
    ["NW_NJ_Subterranean_Shafts_Mines_Caverns_Map.html", "⛏️ Subterranean Mines & Caves", `${rootPfx}NW_NJ_Subterranean_Shafts_Mines_Caverns_Map.html`],
    ["SAO_100Mile_Merged_Master_Interactive_GIS_Map.html", "🌐 100-Mi Master (292)", `${rootPfx}SAO_100Mile_Merged_Master_Interactive_GIS_Map.html`],
    ["SAO_100Mile_New_Locations_Interactive_GIS_Map.html", "🆕 100-Mi New (168)", `${rootPfx}SAO_100Mile_New_Locations_Interactive_GIS_Map.html`],
    ["index.html", "🧭 25-Mi Sector 1", `${rootPfx}index.html`],
    ["SAO_Interactive_Vision_Survey_GIS_Map.html", "👁️ Vision Survey GIS", `${rootPfx}SAO_Interactive_Vision_Survey_GIS_Map.html`],
    ["SAO_Location_Report_Viewer.html", "📋 Report Viewer", `${rootPfx}SAO_Location_Report_Viewer.html`],
    ["SAO_Storefront_Preview_GIS_Map.html", "🏪 Storefront GIS", `${rootPfx}SAO_Storefront_Preview_GIS_Map.html`],
    ["Tenth_Slack_Tide_Cardinal_Map.html", "🌊 Tenth Slack Tide (Lore)", `${rootPfx}Tenth_Slack_Tide_Cardinal_Map.html`]
  ];
  const curFile = (location.pathname.split("/").pop() || "index.html").toLowerCase();

  const taskbar = document.createElement("div");
  taskbar.id = "gis-window-taskbar";
  taskbar.innerHTML = `
    <button id="tb-toggle-pill" class="tb-util" title="Collapse / Expand Taskbar">🧰 Menus ▾</button>
    <select id="tb-map-switcher" class="tb-util" title="1-Tap Switch Between All Live GIS Maps" style="max-width:150px;">
      ${mapCatalog.map(([fn, lbl, href]) => `<option value="${href}" ${curFile === fn.toLowerCase() ? "selected" : ""}>${lbl}</option>`).join("")}
    </select>
    <div class="tb-items-wrap" id="tb-items"></div>
    <div class="tb-items-wrap" style="border-left:1px solid #334155; padding-left:5px;">
      <button id="tb-min-all" class="tb-util" title="Minimize all menus for 100% full-screen map">⬇ Min All</button>
      <button id="tb-reset-all" class="tb-util" title="Restore & reset menu positions">↺ Reset</button>
    </div>
  `;
  document.body.appendChild(taskbar);

  document.getElementById("tb-map-switcher").addEventListener("change", (e) => {
    if (e.target.value) location.href = e.target.value;
  });

  // Make the Taskbar itself draggable via its `🧰 Menus` handle if user wants to move it!
  makeElementDraggable(taskbar, document.getElementById("tb-toggle-pill"), true);

  document.getElementById("tb-toggle-pill").addEventListener("click", (e) => {
    if (taskbar.dataset.justDragged === "1") {
      taskbar.dataset.justDragged = "0";
      return;
    }
    taskbar.classList.toggle("tb-shrunk");
    const shrunk = taskbar.classList.contains("tb-shrunk");
    e.currentTarget.textContent = shrunk ? `🧰 Menus (${managedWindows.size}) ▴` : "🧰 Menus ▾";
  });

  document.getElementById("tb-min-all").addEventListener("click", () => {
    managedWindows.forEach((st) => setMinimized(st.id, true));
    refreshLeafletSize();
  });

  document.getElementById("tb-reset-all").addEventListener("click", () => {
    managedWindows.forEach((st) => {
      st.el.classList.remove("wm-minimized", "wm-collapsed", "wm-maximized", "wm-undocked");
      ["position", "left", "top", "right", "bottom", "width", "height", "max-height", "transform", "display"].forEach((p) => {
        st.el.style.removeProperty(p);
      });
      if (st.id === "info-panel" || (st.id === "xray-toolbar" && window.innerWidth <= 768)) {
        st.el.style.bottom = "52px";
      }
      if (st.id === "quick-map-dock" || st.id === "map-dock-bar") {
        st.el.style.bottom = "50px";
      }
      st.minimized = false;
      st.collapsed = false;
      st.maximized = false;
      updateWindowButtons(st);
    });
    taskbar.style.left = "50%";
    taskbar.style.top = "";
    taskbar.style.bottom = "6px";
    taskbar.style.transform = "translateX(-50%)";
    renderTaskbar();
    refreshLeafletSize();
  });

  function refreshLeafletSize() {
    setTimeout(() => {
      if (window.map && typeof window.map.invalidateSize === "function") {
        window.map.invalidateSize();
      }
    }, 120);
  }

  function makeElementDraggable(el, handle, isTaskbar = false) {
    let dragging = false;
    let moved = false;
    let startX = 0, startY = 0, origLeft = 0, origTop = 0;

    function onStart(clientX, clientY, target) {
      if (!isTaskbar && target && target.closest(".wm-btns")) return false;
      const rect = el.getBoundingClientRect();
      dragging = true;
      moved = false;
      startX = clientX;
      startY = clientY;
      origLeft = rect.left;
      origTop = rect.top;

      if (!isTaskbar) {
        topZ += 1;
        el.style.setProperty("z-index", String(topZ), "important");
        if (!el.classList.contains("wm-undocked") && !el.classList.contains("wm-maximized")) {
          // Lock current width slightly so flex children don't stretch to 100vw when fixed
          if (rect.width > 0 && rect.width < window.innerWidth * 0.96) {
            el.style.setProperty("width", rect.width + "px", "important");
          } else if (rect.width >= window.innerWidth * 0.96) {
            el.style.setProperty("width", Math.min(window.innerWidth - 16, 520) + "px", "important");
          }
          if (rect.height >= window.innerHeight * 0.9) {
            el.style.setProperty("height", "auto", "important");
            el.style.setProperty("max-height", "72vh", "important");
          }
          el.classList.add("wm-undocked");
          el.style.setProperty("position", "fixed", "important");
          el.style.setProperty("right", "auto", "important");
          el.style.setProperty("bottom", "auto", "important");
          el.style.setProperty("transform", "none", "important");
          el.style.setProperty("left", origLeft + "px", "important");
          el.style.setProperty("top", origTop + "px", "important");
          const mb = document.getElementById("map-backdrop");
          if (mb) mb.classList.add("hidden");
          const db = document.getElementById("drawer-backdrop");
          if (db) db.classList.remove("active");
          refreshLeafletSize();
        }
      }
      return true;
    }

    function onMove(clientX, clientY) {
      if (!dragging) return;
      const dx = clientX - startX;
      const dy = clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      if (!moved) return;

      if (el.classList.contains("wm-maximized")) {
        el.classList.remove("wm-maximized");
        el.classList.add("wm-undocked");
      }

      const rect = el.getBoundingClientRect();
      const maxX = Math.max(20, window.innerWidth - Math.min(rect.width, 120));
      const maxY = Math.max(20, window.innerHeight - 44);
      const nextX = Math.min(maxX, Math.max(-Math.max(0, rect.width - 100), origLeft + dx));
      const nextY = Math.min(maxY, Math.max(0, origTop + dy));

      if (isTaskbar) {
        el.style.transform = "none";
        el.style.bottom = "auto";
        el.style.left = nextX + "px";
        el.style.top = nextY + "px";
      } else {
        el.style.setProperty("position", "fixed", "important");
        el.style.setProperty("right", "auto", "important");
        el.style.setProperty("bottom", "auto", "important");
        el.style.setProperty("transform", "none", "important");
        el.style.setProperty("left", nextX + "px", "important");
        el.style.setProperty("top", nextY + "px", "important");
      }
    }

    function onEnd() {
      if (dragging && moved && isTaskbar) {
        el.dataset.justDragged = "1";
      }
      dragging = false;
    }

    handle.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      if (onStart(e.clientX, e.clientY, e.target)) {
        e.stopPropagation();
      }
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      onMove(e.clientX, e.clientY);
    });
    window.addEventListener("mouseup", onEnd);

    handle.addEventListener("touchstart", (e) => {
      if (!e.touches || !e.touches[0]) return;
      if (onStart(e.touches[0].clientX, e.touches[0].clientY, e.target)) {
        e.stopPropagation();
      }
    }, { passive: true });

    window.addEventListener("touchmove", (e) => {
      if (!dragging || !e.touches || !e.touches[0]) return;
      e.preventDefault();
      onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });

    window.addEventListener("touchend", onEnd);
  }

  function isOffcanvasClosed(st) {
    const el = st.el;
    if (el.classList.contains("wm-undocked") || el.classList.contains("wm-maximized")) return false;
    if (st.id === "xray-drawer" && !el.classList.contains("open")) return true;
    if (el.classList.contains("offcanvas-drawer") && !el.classList.contains("open")) return true;
    if (st.id === "left-sidebar") {
      if (window.innerWidth < 1024 && !el.classList.contains("drawer-open")) return true;
      if (window.innerWidth >= 1024 && el.classList.contains("sidebar-collapsed")) return true;
    }
    if (st.id === "right-dossier") {
      if (window.innerWidth < 1024 && !el.classList.contains("sheet-open")) return true;
      if (window.innerWidth >= 1024 && el.classList.contains("dossier-collapsed")) return true;
    }
    return false;
  }

  function isEffectivelyHidden(st) {
    if (st.minimized || st.el.classList.contains("wm-minimized")) return true;
    if (isOffcanvasClosed(st)) return true;
    const cs = window.getComputedStyle(st.el);
    return cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0";
  }

  function updateWindowButtons(st) {
    if (!st.btnCollapse || !st.btnMax) return;
    st.btnCollapse.textContent = st.collapsed ? "+" : "−";
    st.btnCollapse.title = st.collapsed ? "Expand Menu Content" : "Collapse Menu to Title Bar";
    st.btnMax.textContent = st.maximized ? "⤡" : "⤢";
    st.btnMax.title = st.maximized ? "Restore Window Size" : "Expand / Maximize Window";
  }

  function setMinimized(id, minVal) {
    const st = managedWindows.get(id);
    if (!st) return;
    st.minimized = minVal;
    const el = st.el;
    if (minVal) {
      el.classList.add("wm-minimized");
      el.style.setProperty("display", "none", "important");
      if (id === "xray-drawer" || el.classList.contains("offcanvas-drawer")) {
        el.classList.remove("open");
      }
      if (id === "left-sidebar") {
        el.classList.remove("drawer-open");
        if (window.innerWidth >= 1024) el.classList.add("sidebar-collapsed");
      }
      if (id === "right-dossier") {
        el.classList.remove("sheet-open");
        if (window.innerWidth >= 1024) el.classList.add("dossier-collapsed");
      }
      const mb = document.getElementById("map-backdrop");
      if (mb) mb.classList.add("hidden");
      const db = document.getElementById("drawer-backdrop");
      if (db) db.classList.remove("active");
    } else {
      el.classList.remove("wm-minimized");
      el.style.removeProperty("display");
      if (id === "xray-drawer" || el.classList.contains("offcanvas-drawer")) {
        el.classList.add("open");
      }
      if (id === "left-sidebar") {
        if (window.innerWidth < 1024) el.classList.add("drawer-open");
        else el.classList.remove("sidebar-collapsed");
      }
      if (id === "right-dossier") {
        if (window.innerWidth < 1024) el.classList.add("sheet-open");
        else el.classList.remove("dossier-collapsed");
      }
      // If still hidden via responsive media query (e.g. `#desktop-comparator` on <1024px), undock as floating panel
      const cs = window.getComputedStyle(el);
      if (cs.display === "none") {
        el.style.setProperty("display", "flex", "important");
        el.classList.add("wm-undocked");
        el.style.setProperty("position", "fixed", "important");
        el.style.setProperty("left", "10px", "important");
        el.style.setProperty("top", "58px", "important");
        el.style.setProperty("width", Math.min(window.innerWidth - 20, 420) + "px", "important");
      }
      topZ += 1;
      el.style.setProperty("z-index", String(topZ), "important");
    }
    renderTaskbar();
    refreshLeafletSize();
  }

  function toggleCollapse(id) {
    const st = managedWindows.get(id);
    if (!st) return;
    st.collapsed = !st.collapsed;
    if (st.collapsed) {
      st.maximized = false;
      st.el.classList.remove("wm-maximized");
      st.el.classList.add("wm-collapsed");
    } else {
      st.el.classList.remove("wm-collapsed");
    }
    updateWindowButtons(st);
    refreshLeafletSize();
  }

  function toggleMaximize(id) {
    const st = managedWindows.get(id);
    if (!st) return;
    st.maximized = !st.maximized;
    if (st.maximized) {
      st.collapsed = false;
      st.el.classList.remove("wm-collapsed");
      st.el.classList.add("wm-maximized");
      topZ += 1;
      st.el.style.zIndex = String(topZ);
    } else {
      st.el.classList.remove("wm-maximized");
    }
    updateWindowButtons(st);
    refreshLeafletSize();
  }

  function renderTaskbar() {
    const wrap = document.getElementById("tb-items");
    if (!wrap) return;
    wrap.innerHTML = "";
    managedWindows.forEach((st) => {
      const hiddenNow = isEffectivelyHidden(st);
      const b = document.createElement("button");
      b.className = `tb-btn ${hiddenNow ? "is-min" : "is-open"}`;
      b.innerHTML = `<span class="tb-dot"></span><span>${st.label}</span>`;
      b.title = hiddenNow ? `Restore ${st.label}` : `Minimize ${st.label} to Taskbar`;
      b.addEventListener("click", () => {
        const currentlyHidden = isEffectivelyHidden(st);
        setMinimized(st.id, !currentlyHidden);
      });
      wrap.appendChild(b);
    });
    const pill = document.getElementById("tb-toggle-pill");
    if (pill && taskbar.classList.contains("tb-shrunk")) {
      pill.textContent = `🧰 Menus (${managedWindows.size}) ▴`;
    }
  }

  function registerWindow(id, el, label, opts = {}) {
    if (!el || managedWindows.has(id)) return;
    el.classList.add("wm-managed");

    // Isolate map clicks/scrolls so interacting with floating menus never pans/clicks map behind them
    if (window.L && window.L.DomEvent) {
      window.L.DomEvent.disableClickPropagation(el);
      window.L.DomEvent.disableScrollPropagation(el);
    }

    const titlebar = document.createElement("div");
    titlebar.className = "wm-titlebar";
    titlebar.innerHTML = `
      <div class="wm-title-left">
        <span class="wm-grip">⠿</span>
        <span>${label}</span>
      </div>
      <div class="wm-btns">
        <button type="button" class="wm-btn wm-btn-col" title="Collapse / Expand Menu">−</button>
        <button type="button" class="wm-btn wm-btn-max" title="Expand / Maximize Window">⤢</button>
        <button type="button" class="wm-btn wm-btn-min" title="Minimize to Taskbar">_</button>
      </div>
    `;
    el.insertBefore(titlebar, el.firstChild);

    const st = {
      id,
      el,
      label,
      titlebar,
      collapsed: !!opts.startCollapsed,
      minimized: !!opts.startMinimized,
      maximized: false,
      btnCollapse: titlebar.querySelector(".wm-btn-col"),
      btnMax: titlebar.querySelector(".wm-btn-max"),
      btnMin: titlebar.querySelector(".wm-btn-min"),
    };

    if (st.collapsed) el.classList.add("wm-collapsed");
    if (st.minimized) el.classList.add("wm-minimized");

    st.btnCollapse.addEventListener("click", (e) => { e.stopPropagation(); toggleCollapse(id); });
    st.btnMax.addEventListener("click", (e) => { e.stopPropagation(); toggleMaximize(id); });
    st.btnMin.addEventListener("click", (e) => { e.stopPropagation(); setMinimized(id, true); });

    // Double-tap / double-click titlebar to collapse/expand quickly
    titlebar.addEventListener("dblclick", () => toggleCollapse(id));

    makeElementDraggable(el, titlebar, false);
    updateWindowButtons(st);
    managedWindows.set(id, st);

    // Watch external class changes (e.g. clicking a house opens `#xray-drawer.open` or `selectSite` opens `#right-dossier`)
    const obs = new MutationObserver(() => {
      const externallyOpened =
        ((id === "xray-drawer" || el.classList.contains("offcanvas-drawer")) && el.classList.contains("open")) ||
        (id === "left-sidebar" && (el.classList.contains("drawer-open") || (window.innerWidth >= 1024 && !el.classList.contains("sidebar-collapsed")))) ||
        (id === "right-dossier" && (el.classList.contains("sheet-open") || (window.innerWidth >= 1024 && !el.classList.contains("dossier-collapsed"))));
      if (externallyOpened && st.minimized) {
        st.minimized = false;
        el.classList.remove("wm-minimized");
        el.style.removeProperty("display");
      }
      renderTaskbar();
    });
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });

    renderTaskbar();
  }

  function scanAndAttachMenus() {
    // 1. 15-Mile Maps: `.info-panel` & `.leaflet-control-layers`
    const infoPanel = document.querySelector(".info-panel");
    if (infoPanel && !managedWindows.has("info-panel")) {
      // Shift default bottom slightly above taskbar
      infoPanel.style.bottom = "52px";
      registerWindow("info-panel", infoPanel, "📊 Sliders & Telemetry");
    }

    const lyrCtrl = document.querySelector(".leaflet-control-layers");
    if (lyrCtrl && !managedWindows.has("leaflet-layers")) {
      // Promote out of rigid Leaflet corner into a real floating window on body
      document.body.appendChild(lyrCtrl);
      lyrCtrl.classList.add("wm-layers-window", "leaflet-control-layers-expanded");
      const onMobile = window.innerWidth <= 768;
      registerWindow("leaflet-layers", lyrCtrl, "🗺️ Layers & Overlays", { startCollapsed: onMobile });
    }

    // 2. X-Ray Inspector Toolbar & AI Dossier Drawer
    const xrayTb = document.getElementById("xray-toolbar");
    if (xrayTb && !managedWindows.has("xray-toolbar")) {
      if (window.innerWidth <= 768) xrayTb.style.bottom = "52px";
      registerWindow("xray-toolbar", xrayTb, "🔍 X-Ray Controls");
    }

    const xrayDr = document.getElementById("xray-drawer");
    if (xrayDr && !managedWindows.has("xray-drawer")) {
      registerWindow("xray-drawer", xrayDr, "🛰️ AI X-Ray Dossier");
    }

    const xrayKeys = document.getElementById("xray-keys-menu");
    if (xrayKeys && !managedWindows.has("xray-keys-menu")) {
      registerWindow("xray-keys-menu", xrayKeys, "🔑 Free API Keys");
    }

    // 3. 100-Mile Master & New_Locations Maps
    const mobHdr = document.getElementById("mobile-header");
    const deskHdr = document.getElementById("desktop-header");
    if (mobHdr && window.innerWidth < 1024 && !managedWindows.has("mobile-header")) {
      registerWindow("mobile-header", mobHdr, "🧭 Top Header");
    }
    if (deskHdr && window.innerWidth >= 1024 && !managedWindows.has("desktop-header")) {
      registerWindow("desktop-header", deskHdr, "🧭 Master Header");
    }
    const compBar = document.getElementById("desktop-comparator");
    if (compBar && !managedWindows.has("desktop-comparator")) {
      registerWindow("desktop-comparator", compBar, "⚖️ Swipe Comparator");
    }
    const qDock = document.getElementById("quick-map-dock");
    if (qDock && !managedWindows.has("quick-map-dock")) {
      qDock.style.bottom = "50px";
      registerWindow("quick-map-dock", qDock, "⚡ Quick Dock");
    }
    const leftSb = document.getElementById("left-sidebar");
    if (leftSb && !managedWindows.has("left-sidebar")) {
      registerWindow("left-sidebar", leftSb, "📍 Sites & Filters");
    }
    const rightDos = document.getElementById("right-dossier");
    if (rightDos && !managedWindows.has("right-dossier")) {
      registerWindow("right-dossier", rightDos, "📂 Target Dossier");
    }

    // 4. 25-Mile Sector 1 (`index.html` & `sector1_25mile_interactive_map.html`)
    const s1Dock = document.getElementById("map-dock-bar");
    if (s1Dock && !managedWindows.has("map-dock-bar")) {
      s1Dock.style.bottom = "50px";
      registerWindow("map-dock-bar", s1Dock, "⚡ Quick Dock");
    }
    const hudHdr = document.getElementById("hud-header");
    if (hudHdr && !managedWindows.has("hud-header")) {
      registerWindow("hud-header", hudHdr, "🧭 Sector 1 HUD");
    }
    const hudSearch = document.getElementById("hud-search");
    if (hudSearch && !managedWindows.has("hud-search")) {
      registerWindow("hud-search", hudSearch, "🔎 Address Search");
    }
    const hudPanel = document.getElementById("hud-panel");
    if (hudPanel && !managedWindows.has("hud-panel")) {
      registerWindow("hud-panel", hudPanel, "🗺️ Basemaps & Layers");
    }

    // 5. Vision Survey, Storefront & Report Viewers (`#topAppHeader`, `#leftSidebar`)
    const topAppHdr = document.getElementById("topAppHeader");
    if (topAppHdr && !managedWindows.has("topAppHeader")) {
      registerWindow("topAppHeader", topAppHdr, "🧭 Master Toolbar");
    }
    const visionSb = document.getElementById("leftSidebar");
    if (visionSb && !managedWindows.has("leftSidebar")) {
      registerWindow("leftSidebar", visionSb, "📍 Sites & Plates");
    }

    // 6. Universal 11-Scan Multi-Sensor Deck & Standalone Subterranean Atlas HUD
    const s11Deck = document.getElementById("all-11-scans-deck");
    if (s11Deck && !managedWindows.has("all-11-scans-deck")) {
      registerWindow("all-11-scans-deck", s11Deck, "🛰️ 11-Scan Sensor Deck", { startCollapsed: window.innerWidth <= 900 });
    }
    const subHud = document.getElementById("sub-hud-panel");
    if (subHud && !managedWindows.has("sub-hud-panel")) {
      registerWindow("sub-hud-panel", subHud, "⛏️ Subterranean Atlas");
    }
  }

  // Run immediately and re-scan briefly for async modules (like ai_xray_inspector.js ESM load)
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scanAndAttachMenus);
  } else {
    scanAndAttachMenus();
  }
  let scans = 0;
  const timer = setInterval(() => {
    scanAndAttachMenus();
    scans += 1;
    if (scans > 16) clearInterval(timer);
  }, 350);
})();
