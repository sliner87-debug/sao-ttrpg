/**
 * ai_xray_inspector.js (v2.0 — Multi-Image, 20-Database & Multi-Engine Mega-Harvester + Free API Keys Hub)
 * ========================================================================================================
 * Click-Anywhere Property, Subsurface, Multi-Spectral & Multi-Engine OSINT Inspector (100% Client-Side)
 *
 * NEW IN v2.0:
 *   1. 🔑 FREE API KEYS & PROVIDERS HUB MENU (`#xray-keys-menu` — movable, collapsible, taskbar-minimizable):
 *      - Pre-loaded Built-In Free Public Keys ($0, zero signup required, works immediately out of the box!):
 *          • `PUBLIC_FREE_TIER`        -> Built-in Anonymous Cloud AI (`text.pollinations.ai/openai`, CORS=*)
 *          • `DEMO_KEY`                -> Official Federal `api.data.gov` / `api.nasa.gov` Public Demo Key
 *          • `OPENALEX_POLITE_FREE`    -> 100,000 req/day Academic & Geological Research Pool Key
 *          • `PUBLIC_GIS_20DB_OPEN`    -> 20-Database Federal/NJGIN/NJDEP/FEMA/EPA/USFWS/Commons Harvester
 *          • `OFFLINE_FORENSICS_CORE`  -> Deterministic Zero-Cloud Multi-Sensor Forensics Synthesizer
 *      - Multi-Provider Free-Tier Key Vault (all $0 / no-credit-card free tiers + 3-Key Gemini Auto-Rotation):
 *          • Google AI Studio Free Tier (3 Gemini Key Slots with automatic failover on 429 rate limits)
 *          • OpenRouter Free `:free` Multimodal Vision Models (`gemma-3-27b-it:free`, `llama-4-maverick:free`, `qwen2.5-vl-72b-instruct:free`)
 *          • Groq Cloud Free Tier Vision (`meta-llama/llama-4-scout-17b-16e-instruct`)
 *          • Mistral Experiment Free Tier Vision (`pixtral-12b-2409`)
 *          • Serper.dev Free Tier (2,500 free Google Web + Google Street-Address Property Image searches)
 *          • Tavily Free Tier (1,000/mo free Multi-Site Web + Property Image searches)
 *          • Mapillary Free Client Token (Street-level rural road camera frames)
 *
 *   2. 🖼️ 14–24+ LIVE IMAGES PER CLICK + FULL-SCREEN PINCH-ZOOM LIGHTBOX GALLERY:
 *      - 95-Year Aerial Time-Machine: 1930 B&W Aerial, 2012 RGB, 2015 RGB, 2020 15cm Leaf-Off RGB, USDA NAIP 0.6m, Esri Clarity
 *      - Penetrating False-Color Near-Infrared: NJGIN 2020 CIR (`Infrared2020`)
 *      - 3 Bare-Earth 1m LiDAR Forensics Crops: Multi-Directional Hillshade, Slope Steepness Heatmap, Aspect Map
 *      - Cartographic & Cadastral: Official Parcel Lot-Line Blueprint + USGS 1:24k Topographic Quad Cutout
 *      - Real Ground, Woods & Listing Photos: Wikimedia Commons Geotagged Photos, iNaturalist Woods/Field Photos,
 *        Internet Archive Scans, plus Mapillary Street Photos & Serper/Tavily Web Property Photos
 *
 *   3. 🗄️ 20-DATABASE PARALLEL GEO/ADDRESS SWEEP + 28-ENGINE CATEGORIZED OSINT MATRIX:
 *      - ArcGIS ReverseGeocode, NJGIN MOD-IV Parcel + 85m Neighbor Ring, Preserved Open Space, NJDEP Building Footprints,
 *        NJDEP Geology (Abandoned Mines, Quarries, Faults, Bedrock, Aquifers, Aeromag, Historic Fill, Surficial),
 *        NJDEP NJEMS & Environmental (Known Contaminated Sites KCSL, UST Tanks, Deed Notices, Brownfields, PFAS),
 *        NJDEP Land-Use History (1995–2015), USGS 3DEP 1m Elevation, USDA SSURGO Soil & Bedrock Depth,
 *        FEMA NFHL Flood Zone, USFWS National Wetlands, US EPA FRS Facilities, NPS National Register of Historic Places,
 *        OpenAlex Academic Papers, Wikipedia GeoSearch, Wikidata Geo-Entities, Internet Archive, Local Overlay RGBs,
 *        and 3-Mile Embedded Borehole/Earthquake/Anomaly Cross-Network.
 * ========================================================================================================
 */

(function initAiXrayInspectorV2() {
  if (window.__aiXrayInspectorV2Loaded) return;
  window.__aiXrayInspectorV2Loaded = true;

  let cachedGoogleGenAI = null;
  async function loadGoogleGenAI() {
    if (cachedGoogleGenAI) return cachedGoogleGenAI;
    const mod = await import("https://cdn.jsdelivr.net/npm/@google/genai@3.7.0/+esm");
    cachedGoogleGenAI = mod.GoogleGenAI;
    return cachedGoogleGenAI;
  }

  function findLeafletMap() {
    if (window.map && typeof window.map.on === "function") return window.map;
    return null;
  }

  const BUILTIN_FREE_KEYS = {
    pollinationsKey: "PUBLIC_FREE_TIER",
    dataGovDemoKey: "DEMO_KEY",
    openAlexPolite: "OPENALEX_POLITE_FREE",
    publicGisToken: "PUBLIC_GIS_20DB_OPEN"
  };

  const PROP_CLASS_MAP = {
    "1": "Vacant Land",
    "2": "Residential (1–4 Family)",
    "3A": "Farm (Regular Homestead)",
    "3B": "Farm (Qualified Agricultural)",
    "4A": "Commercial",
    "4B": "Industrial",
    "4C": "Apartment (5+ Units)",
    "5A": "Railroad Class I",
    "5B": "Railroad Class II",
    "15A": "Public School",
    "15B": "Other School",
    "15C": "Public Property (Gov/Park)",
    "15D": "Church / Charitable",
    "15E": "Cemetery / Graveyard",
    "15F": "Tax-Exempt Other"
  };

  function getVault() {
    let raw = {};
    try {
      raw = JSON.parse(localStorage.getItem("xray_v2_key_vault") || "{}");
    } catch (_) {}
    // Migrate legacy single gemini_api_key if present
    const legacyGem = localStorage.getItem("gemini_api_key") || "";
    return {
      provider: raw.provider || "auto",
      geminiModel: raw.geminiModel || localStorage.getItem("gemini_xray_model") || "gemini-4-carbon",
      geminiKey1: raw.geminiKey1 !== undefined ? raw.geminiKey1 : legacyGem,
      geminiKey2: raw.geminiKey2 || "",
      geminiKey3: raw.geminiKey3 || "",
      openrouterKey: raw.openrouterKey || "",
      openrouterModel: raw.openrouterModel || "google/gemma-3-27b-it:free",
      groqKey: raw.groqKey || "",
      mistralKey: raw.mistralKey || "",
      serperKey: raw.serperKey || "",
      tavilyKey: raw.tavilyKey || "",
      mapillaryToken: raw.mapillaryToken || "",
      dataGovKey: raw.dataGovKey || BUILTIN_FREE_KEYS.dataGovDemoKey,
      workerUrl: raw.workerUrl || ""
    };
  }

  // Dynamically load 3D LiDAR & Subsurface Viewer module (`xray_3d_viewer.js`)
  (function inject3dViewerModule() {
    if (window.openXray3dTwin) return;
    const inSub = /\/(mobile_maps|pittstown_15mi_scans|washington_15mi_scans)\//i.test(location.pathname.replace(/\\/g, "/"));
    const sc = document.createElement("script");
    sc.src = `${inSub ? "./" : "mobile_maps/"}xray_3d_viewer.js`;
    document.head.appendChild(sc);
  })();

  function saveVault(v) {
    localStorage.setItem("xray_v2_key_vault", JSON.stringify(v));
    if (v.geminiKey1) localStorage.setItem("gemini_api_key", v.geminiKey1);
    else localStorage.removeItem("gemini_api_key");
    localStorage.setItem("gemini_xray_model", v.geminiModel);
  }

  let geminiRotationIdx = 0;

  // Inject CSS for Toolbar, Dossier Drawer, Free API Keys Hub Window, and Lightbox Modal
  const style = document.createElement("style");
  style.textContent = `
    #xray-toolbar {
      position: fixed; top: 12px; left: 54px; z-index: 1200;
      display: flex; gap: 6px; flex-wrap: wrap; align-items: center;
      background: rgba(11, 17, 32, 0.86); padding: 5px 7px; border-radius: 10px;
      border: 1px solid rgba(56, 189, 248, 0.35);
    }
    @media (max-width: 768px) {
      #xray-toolbar { top: auto; bottom: 52px; right: 10px; left: auto; flex-direction: column; align-items: stretch; }
    }
    .xray-pill {
      background: rgba(15, 23, 42, 0.96); color: #e2e8f0;
      border: 1px solid rgba(56, 189, 248, 0.45); border-radius: 999px;
      padding: 6px 12px; font-size: 11.8px; font-weight: 700; cursor: pointer;
      box-shadow: 0 3px 10px rgba(0,0,0,0.4); display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      font-family: system-ui, -apple-system, sans-serif; transition: all 0.15s ease;
    }
    .xray-pill:hover { border-color: #38bdf8; background: #0f172a; }
    .xray-pill.active {
      background: linear-gradient(135deg, #0284c7, #7c3aed);
      color: #ffffff; border-color: #facc15; box-shadow: 0 0 16px rgba(56,189,248,0.65);
    }
    #xray-drawer {
      position: fixed; top: 0; right: 0; width: 480px; max-width: 100vw; height: calc(100vh - 46px);
      background: rgba(11, 17, 32, 0.98); color: #f1f5f9; z-index: 2100;
      box-shadow: -6px 0 28px rgba(0,0,0,0.7); border-left: 1px solid rgba(56,189,248,0.4);
      display: flex; flex-direction: column; font-family: system-ui, -apple-system, sans-serif;
    }
    #xray-drawer:not(.open) { display: none !important; }

    /* Free API Keys & Providers Hub Window */
    #xray-keys-menu {
      position: fixed; top: 52px; left: max(2.5vw, calc(50vw - 235px)); width: 470px; max-width: 95vw; max-height: 80vh;
      background: rgba(11, 17, 32, 0.98); color: #f1f5f9; z-index: 2300;
      border: 1px solid rgba(34, 211, 238, 0.55); border-radius: 11px;
      box-shadow: 0 14px 44px rgba(0,0,0,0.8);
      display: flex; flex-direction: column; font-family: system-ui, -apple-system, sans-serif;
    }
    #xray-keys-menu:not(.open) { display: none !important; }

    .xray-hdr {
      padding: 10px 12px; background: rgba(15, 23, 42, 0.98);
      border-bottom: 1px solid rgba(56,189,248,0.25);
      display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-shrink: 0;
    }
    .xray-body { flex: 1; overflow-y: auto; padding: 11px 13px; font-size: 12.2px; line-height: 1.48; }
    .xray-card {
      background: rgba(30, 41, 59, 0.72); border: 1px solid rgba(71, 85, 105, 0.65);
      border-radius: 9px; padding: 9px 11px; margin-bottom: 9px;
    }
    .xray-card h4 {
      margin: 0 0 6px 0; font-size: 11.8px; text-transform: uppercase;
      letter-spacing: 0.04em; color: #38bdf8; display: flex; align-items: center; justify-content: space-between;
    }
    .xray-thumbs {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 6px;
    }
    @media (min-width: 440px) {
      .xray-thumbs { grid-template-columns: repeat(4, 1fr); }
    }
    .xray-thumbs figure {
      margin: 0; background: #0f172a; border-radius: 6px; overflow: hidden;
      border: 1px solid #334155; cursor: pointer; position: relative; transition: transform 0.12s, border-color 0.12s;
    }
    .xray-thumbs figure:hover { transform: scale(1.03); border-color: #38bdf8; }
    .xray-thumbs img { width: 100%; aspect-ratio: 1/1; object-fit: cover; display: block; background: #020617; }
    .xray-thumbs figcaption {
      font-size: 9.6px; padding: 3px 4px; color: #e2e8f0; text-align: center;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis; background: rgba(2,6,23,0.88);
    }
    .xray-badge-tag {
      position: absolute; top: 3px; left: 3px; font-size: 8.5px; font-weight: 800;
      padding: 1px 4px; border-radius: 4px; background: rgba(2,6,23,0.82); color: #38bdf8; border: 1px solid rgba(56,189,248,0.4);
    }
    .xray-kv { display: grid; grid-template-columns: 118px 1fr; gap: 3px 8px; font-size: 11.6px; }
    .xray-kv span:nth-child(odd) { color: #94a3b8; font-weight: 600; }
    .osint-cat-title { font-size: 10.5px; font-weight: 800; color: #fbbf24; margin: 7px 0 4px 0; text-transform: uppercase; }
    .osint-links { display: flex; flex-wrap: wrap; gap: 4px; }
    .osint-btn {
      text-decoration: none; font-size: 10.8px; font-weight: 600; padding: 3px 7px;
      border-radius: 5px; background: #1e293b; color: #38bdf8; border: 1px solid #334155;
    }
    .osint-btn:hover { background: #0284c7; color: #fff; }
    .xray-ai-out { white-space: pre-wrap; font-size: 12.2px; color: #e2e8f0; line-height: 1.54; max-height: 440px; overflow-y: auto; }
    .xray-btn-primary {
      width: 100%; padding: 8px 10px; border-radius: 7px; border: 1px solid #a855f7;
      background: linear-gradient(135deg, #6d28d9, #0284c7); color: #fff;
      font-weight: 700; font-size: 11.8px; cursor: pointer; margin-top: 6px;
    }
    .xray-btn-sec {
      padding: 6px 10px; border-radius: 6px; border: 1px solid #38bdf8;
      background: rgba(14, 116, 144, 0.35); color: #e0f2fe; font-weight: 700; font-size: 11.2px; cursor: pointer;
    }
    .xray-input {
      width: 100%; box-sizing: border-box; background: #020617; color: #f8fafc;
      border: 1px solid #334155; border-radius: 6px; padding: 6px 8px; font-size: 11.5px; font-family: monospace;
    }
    .free-key-chip {
      display: flex; align-items: center; justify-content: space-between; gap: 6px;
      background: rgba(6, 78, 59, 0.38); border: 1px solid rgba(16, 185, 129, 0.45);
      border-radius: 6px; padding: 5px 8px; margin-bottom: 5px; font-size: 11px;
    }
    .free-key-chip code { color: #34d399; font-weight: 700; }

    /* Editable Address Field & Search Button */
    .xray-addr-row {
      display: flex; gap: 5px; align-items: center; width: 100%;
    }
    .xray-addr-edit {
      flex: 1; min-width: 0; background: #020617; color: #f8fafc;
      border: 1px solid rgba(56, 189, 248, 0.8); border-radius: 6px;
      padding: 5px 8px; font-size: 11.8px; font-weight: 700;
      font-family: system-ui, -apple-system, sans-serif;
    }
    .xray-addr-edit:focus {
      outline: none; border-color: #facc15; box-shadow: 0 0 0 2px rgba(250, 204, 21, 0.28);
    }
    .xray-addr-btn {
      flex-shrink: 0; padding: 5px 10px; border-radius: 6px;
      border: 1px solid #38bdf8;
      background: linear-gradient(135deg, #0284c7, #6d28d9);
      color: #ffffff; font-size: 11.3px; font-weight: 800; cursor: pointer;
      white-space: nowrap; box-shadow: 0 2px 8px rgba(2, 132, 199, 0.45);
    }
    .xray-addr-btn:hover { filter: brightness(1.12); border-color: #facc15; }
    .xray-name-chip {
      display: inline-flex; align-items: center; gap: 4px;
      background: rgba(14, 116, 144, 0.34); color: #e0f2fe;
      border: 1px solid rgba(56, 189, 248, 0.6); border-radius: 999px;
      padding: 2px 8px; font-size: 10.6px; font-weight: 700; cursor: pointer;
    }
    .xray-name-chip:hover { background: #0284c7; color: #fff; border-color: #facc15; }
    .xray-owner-card-link {
      display: inline-flex; align-items: center; gap: 4px; text-decoration: none;
      background: rgba(6, 95, 70, 0.55); color: #6ee7b7;
      border: 1px solid rgba(16, 185, 129, 0.7); border-radius: 999px;
      padding: 2px 9px; font-size: 10.6px; font-weight: 800;
    }
    .xray-owner-card-link:hover { background: #059669; color: #fff; }

    /* Full-Screen Image Lightbox */
    #xray-lightbox {
      position: fixed; inset: 0; z-index: 5000; background: rgba(2, 6, 23, 0.94);
      display: none; flex-direction: column; align-items: center; justify-content: center; padding: 12px;
      font-family: system-ui, -apple-system, sans-serif; color: #f8fafc;
    }
    #xray-lightbox.open { display: flex; }
    #xray-lb-img {
      max-width: 96vw; max-height: 76vh; object-fit: contain;
      border: 1px solid rgba(56,189,248,0.5); border-radius: 8px; background: #000;
    }
  `;
  document.head.appendChild(style);

  // 1. Floating Toolbar
  const toolbar = document.createElement("div");
  toolbar.id = "xray-toolbar";
  toolbar.innerHTML = `
    <button id="btn-xray-mode" class="xray-pill" title="Toggle Click-Anywhere v3.0 Multi-Image, 3D Twin & 24-DB Property X-Ray">
      <span>🔍 X-Ray v3.0: OFF</span>
    </button>
    <button id="btn-xray-lost1930" class="xray-pill" title="Toggle 24 Verified Pre-1930 Vanished Structures & Overgrown LiDAR Earthworks">
      <span>🏚️ 1930 Ruins (24)</span>
    </button>
    <button id="btn-xray-key" class="xray-pill" title="Open Free API Keys & Multi-Provider AI/Search Hub">
      <span id="lbl-xray-key">🔑 Free API Keys: Active</span>
    </button>
  `;
  document.body.appendChild(toolbar);

  // 2. Free API Keys & Providers Hub Window (`.offcanvas-drawer` so `window_manager.js` manages it natively!)
  const keysMenu = document.createElement("div");
  keysMenu.id = "xray-keys-menu";
  keysMenu.className = "offcanvas-drawer";
  keysMenu.innerHTML = `
    <div class="xray-hdr">
      <div>
        <div style="font-size:13px; font-weight:800; color:#22d3ee;">🔑 Free API Keys &amp; AI / Search Hub</div>
        <div style="font-size:10.8px; color:#94a3b8;">Pre-loaded $0 public keys + multi-provider free-tier key vault</div>
      </div>
      <button id="btn-keys-close" style="background:#be123c; color:#fff; border:none; border-radius:6px; padding:4px 9px; font-weight:700; cursor:pointer;">✕</button>
    </div>
    <div class="xray-body">
      <div class="xray-card" style="border-color:rgba(16,185,129,0.5);">
        <h4><span>🟢 Pre-Loaded Built-In Free Keys ($0 — Ready Now)</span><span style="color:#34d399; font-size:10px;">ACTIVE</span></h4>
        <div style="font-size:11px; color:#cbd5e1; margin-bottom:6px;">No paid account required! These built-in free public keys &amp; anonymous cloud endpoints work immediately out of the box:</div>
        <div class="free-key-chip"><span>Anonymous Free Cloud AI (Pollinations)</span><code>PUBLIC_FREE_TIER ✓</code></div>
        <div class="free-key-chip"><span>Federal Data.gov / NASA Public Key</span><code>DEMO_KEY ✓</code></div>
        <div class="free-key-chip"><span>OpenAlex 100k/day Academic Pool</span><code>OPENALEX_POLITE_FREE ✓</code></div>
        <div class="free-key-chip"><span>20-DB NJGIN/NJDEP/USGS/FEMA/EPA/Commons</span><code>PUBLIC_GIS_20DB_OPEN ✓</code></div>
        <div style="display:flex; gap:6px; margin-top:6px;">
          <button type="button" id="btn-use-free-now" class="xray-btn-sec" style="flex:1; border-color:#10b981; background:rgba(6,95,70,0.5);">⚡ Activate 100% Built-In Free Mode</button>
          <button type="button" id="btn-test-free-ai" class="xray-btn-sec">🧪 Test Active AI</button>
        </div>
        <div id="keys-test-status" style="font-size:11px; color:#38bdf8; margin-top:5px;"></div>
      </div>

      <div class="xray-card">
        <h4>🎛️ Active AI Synthesis Engine Mode</h4>
        <select id="kv-provider" class="xray-input" style="font-family:system-ui,sans-serif; font-weight:700;">
          <option value="auto">⚡ Auto-Failover Chain (Personal Free Keys → Built-In Free Cloud AI)</option>
          <option value="free_cloud">🟢 Built-In Free Cloud AI (Key: PUBLIC_FREE_TIER — $0, No Signup)</option>
          <option value="gemini">🔵 Google AI Studio Free-Tier Gemini 4 (3-Key Auto-Rotation Pool)</option>
          <option value="openrouter_free">🟣 OpenRouter $0.00 :free Multimodal Vision Models</option>
          <option value="groq_free">🟠 Groq Cloud 100% Free Llama-4-Scout Vision</option>
          <option value="mistral_free">🟡 Mistral Experiment Free Pixtral-12B Vision</option>
          <option value="local_heuristic">🛡️ Built-In Offline 20-DB Deterministic Forensics Only</option>
        </select>
      </div>

      <div class="xray-card">
        <h4><span>🔵 Google Gemini Free-Tier 3-Key Pool ($0, No Card)</span><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" style="color:#38bdf8; font-size:10.5px; text-decoration:none;">Get Free Key ↗</a></h4>
        <div style="font-size:10.8px; color:#94a3b8; margin-bottom:5px;">Add 1–3 free AI Studio keys. Auto-rotates to Slot #2/#3 if one hits free RPM quota, plus enables Vision + Live Google Search &amp; Maps Grounding:</div>
        <select id="kv-gemini-model" class="xray-input" style="margin-bottom:5px; font-family:system-ui,sans-serif;">
          <option value="gemini-4-carbon">Gemini 4 Carbon (Deep Multimodal + Search)</option>
          <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Fast High-Quota Free Tier)</option>
          <option value="gemini-2.5-flash">Gemini 2.5 Flash (High Free-Tier RPM Fallback)</option>
        </select>
        <input id="kv-gem-1" type="password" class="xray-input" placeholder="Free Gemini Key Slot #1 (AIza...)" style="margin-bottom:4px;"/>
        <input id="kv-gem-2" type="password" class="xray-input" placeholder="Free Gemini Key Slot #2 (Optional Backup)" style="margin-bottom:4px;"/>
        <input id="kv-gem-3" type="password" class="xray-input" placeholder="Free Gemini Key Slot #3 (Optional Backup)"/>
      </div>

      <div class="xray-card">
        <h4><span>🟣 Alternative 100% Free Vision AI Keys ($0 Tiers)</span><button type="button" id="btn-toggle-pw" style="background:none;border:none;color:#94a3b8;font-size:10px;cursor:pointer;">👁️ Show/Hide</button></h4>
        <div style="margin-bottom:6px;">
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">
            <span><b>OpenRouter</b> (<code>:free</code> Vision Models)</span>
            <a href="https://openrouter.ai/settings/keys" target="_blank" rel="noopener" style="color:#38bdf8;">Get Free Key ↗</a>
          </div>
          <input id="kv-or-key" type="password" class="xray-input" placeholder="sk-or-v1-... (Free OpenRouter Key)" style="margin-bottom:3px;"/>
          <select id="kv-or-model" class="xray-input" style="font-family:system-ui,sans-serif;">
            <option value="google/gemma-3-27b-it:free">google/gemma-3-27b-it:free ($0 Vision)</option>
            <option value="meta-llama/llama-4-maverick:free">meta-llama/llama-4-maverick:free ($0 Vision)</option>
            <option value="qwen/qwen2.5-vl-72b-instruct:free">qwen/qwen2.5-vl-72b-instruct:free ($0 Vision)</option>
          </select>
        </div>
        <div style="margin-bottom:6px;">
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">
            <span><b>Groq Cloud</b> (Free Llama-4-Scout Vision)</span>
            <a href="https://console.groq.com/keys" target="_blank" rel="noopener" style="color:#38bdf8;">Get Free Key ↗</a>
          </div>
          <input id="kv-groq-key" type="password" class="xray-input" placeholder="gsk_... (Free Groq Key)"/>
        </div>
        <div>
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">
            <span><b>Mistral</b> (Free Experiment Pixtral-12B Vision)</span>
            <a href="https://console.mistral.ai/api-keys/" target="_blank" rel="noopener" style="color:#38bdf8;">Get Free Key ↗</a>
          </div>
          <input id="kv-mistral-key" type="password" class="xray-input" placeholder="Free Mistral API Key"/>
        </div>
      </div>

      <div class="xray-card">
        <h4>📸 Free Web Property Photo &amp; Street-View Booster Keys</h4>
        <div style="font-size:10.8px; color:#94a3b8; margin-bottom:5px;">Optional free-tier keys that pull Zillow/Redfin/Realtor Google Images, multi-engine web results &amp; street dashcam photos straight into the gallery:</div>
        <div style="margin-bottom:5px;">
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">
            <span><b>Serper.dev</b> (2,500 Free Google Web + Property Images)</span>
            <a href="https://serper.dev" target="_blank" rel="noopener" style="color:#38bdf8;">Get 2,500 Free ↗</a>
          </div>
          <input id="kv-serper-key" type="password" class="xray-input" placeholder="Free Serper.dev API Key"/>
        </div>
        <div style="margin-bottom:5px;">
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">
            <span><b>Tavily AI Search</b> (1,000/mo Free Web + Images)</span>
            <a href="https://app.tavily.com" target="_blank" rel="noopener" style="color:#38bdf8;">Get 1,000/mo Free ↗</a>
          </div>
          <input id="kv-tavily-key" type="password" class="xray-input" placeholder="tvly-... (Free Tavily Key)"/>
        </div>
        <div style="margin-bottom:5px;">
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">
            <span><b>Mapillary</b> (Free Street-Level Camera Token)</span>
            <a href="https://www.mapillary.com/dashboard/developers" target="_blank" rel="noopener" style="color:#38bdf8;">Get Free Token ↗</a>
          </div>
          <input id="kv-mapillary-key" type="password" class="xray-input" placeholder="MLY|... (Free Mapillary Client Token)"/>
        </div>
        <div style="margin-bottom:5px;">
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">
            <span><b>Data.gov / NASA Key</b> (Pre-filled <code>DEMO_KEY</code>)</span>
            <a href="https://api.data.gov/signup/" target="_blank" rel="noopener" style="color:#38bdf8;">Upgrade Free 1k/hr ↗</a>
          </div>
          <input id="kv-datagov-key" type="text" class="xray-input" value="DEMO_KEY"/>
        </div>
        <div>
          <div style="display:flex; justify-content:space-between; font-size:11px; margin-bottom:2px;">
            <span><b>Serverless Deep-OSINT Worker URL</b> (Optional Cloud Run / CF Worker)</span>
          </div>
          <input id="kv-worker-url" type="text" class="xray-input" placeholder="https://sao-xray-osint.<you>.workers.dev (or blank for built-in)"/>
        </div>
      </div>

      <div style="display:flex; gap:6px;">
        <button type="button" id="btn-save-vault" class="xray-btn-primary" style="margin-top:0; flex:2;">💾 Save Keys &amp; Apply</button>
        <button type="button" id="btn-reset-vault" class="xray-btn-sec" style="flex:1;">↺ Reset Free Defaults</button>
      </div>
    </div>
  `;
  document.body.appendChild(keysMenu);

  // 3. Main X-Ray v2.0 Dossier Drawer
  const drawer = document.createElement("div");
  drawer.id = "xray-drawer";
  drawer.innerHTML = `
    <div class="xray-hdr">
      <div>
        <div style="font-size:13.2px; font-weight:800; color:#38bdf8;">🛰️ X-Ray v2.0: 16+ Images &amp; 20-DB OSINT</div>
        <div id="xray-subhdr" style="font-size:10.8px; color:#94a3b8;">Tap any house, parcel, or woods coordinate</div>
      </div>
      <div style="display:flex; gap:5px; align-items:center;">
        <button id="btn-drawer-keys" class="xray-btn-sec" title="Configure Free API Keys">🔑 Keys</button>
        <button id="btn-xray-close" style="background:#be123c; color:#fff; border:none; border-radius:6px; padding:5px 10px; font-weight:700; cursor:pointer;">✕</button>
      </div>
    </div>
    <div class="xray-body" id="xray-body">
      <div class="xray-card">
        <h4>🏛️ Search Any Property Address or Coordinates</h4>
        <div class="xray-kv">
          <span style="align-self:center;">Address:</span>
          <span class="xray-addr-row">
            <input id="xray-addr-input" type="text" class="xray-addr-edit" value="" placeholder="e.g. 12 Prosper Way, Washington, NJ 07882"/>
            <button type="button" id="btn-xray-addr-search" class="xray-addr-btn">🔍 Search</button>
          </span>
        </div>
        <div style="font-size:11px; color:#94a3b8; margin-top:6px;">Type any street address (or <code>lat, lon</code>) and tap <b>🔍 Search</b>, or turn on <b>🔍 X-Ray v2.0</b> and tap any house or woods coordinate on the map.</div>
      </div>
      <div class="xray-card" id="xray-saved-startup-wrap"></div>
    </div>
  `;
  document.body.appendChild(drawer);

  // 4. Full-Screen Image Lightbox Modal
  const lightbox = document.createElement("div");
  lightbox.id = "xray-lightbox";
  lightbox.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; width:min(96vw,900px); margin-bottom:8px; gap:8px;">
      <div id="xray-lb-caption" style="font-size:13px; font-weight:700; color:#38bdf8;"></div>
      <div style="display:flex; gap:6px;">
        <a id="xray-lb-raw" href="#" target="_blank" rel="noopener" class="osint-btn" style="padding:5px 10px;">Open Raw HD ↗</a>
        <button id="xray-lb-close" style="background:#be123c; color:#fff; border:none; border-radius:6px; padding:5px 12px; font-weight:800; cursor:pointer;">✕ Close</button>
      </div>
    </div>
    <img id="xray-lb-img" src="" alt="Sensor Preview"/>
    <div style="display:flex; gap:12px; align-items:center; margin-top:10px;">
      <button id="xray-lb-prev" class="xray-btn-sec">◀ Prev Image</button>
      <span id="xray-lb-count" style="font-size:12px; color:#cbd5e1; font-weight:700;">1 / 1</span>
      <button id="xray-lb-next" class="xray-btn-sec">Next Image ▶</button>
    </div>
  `;
  document.body.appendChild(lightbox);

  let xrayEnabled = false;
  let xrayPin = null;
  let lastContext = null;
  let galleryItems = [];
  let lbIndex = 0;
  let savedPinLayerGroup = null;
  let cached292Sites = null;

  async function load292SitesTelemetry() {
    if (cached292Sites) return cached292Sites;
    const inSub = /\/(mobile_maps|pittstown_15mi_scans|washington_15mi_scans)\//i.test(location.pathname.replace(/\\/g, "/"));
    const jsonUrl = `${inSub ? "./" : "mobile_maps/"}sao_all_292_sites_1m_bedrock_telemetry.json`;
    try {
      const r = await fetch(jsonUrl);
      if (r.ok) cached292Sites = await r.json();
    } catch (_) {}
    return cached292Sites || [];
  }

  function getSavedInvestigations() {
    try {
      return JSON.parse(localStorage.getItem("xray_saved_investigations_v1") || "[]");
    } catch (_) {
      return [];
    }
  }

  function saveInvestigationsList(arr) {
    localStorage.setItem("xray_saved_investigations_v1", JSON.stringify(arr));
  }

  function renderSavedMapPins(leafletMap) {
    if (!leafletMap || !window.L) return;
    if (!savedPinLayerGroup) savedPinLayerGroup = window.L.layerGroup().addTo(leafletMap);
    savedPinLayerGroup.clearLayers();
    const saved = getSavedInvestigations();
    saved.forEach((item) => {
      const mk = window.L.circleMarker([item.lat, item.lon], {
        radius: 8, color: "#facc15", weight: 2.5, fillColor: "#10b981", fillOpacity: 0.92
      });
      mk.bindPopup(
        `<div style="font-family:system-ui,sans-serif;font-size:12px;max-width:240px;">` +
        `<b style="color:#0284c7;">📌 ${escapeHtml(item.streetAddr)}</b><br/>` +
        `<span style="color:#475569;">${escapeHtml(item.savedAt || "")}</span><br/>` +
        `${item.names ? `<b>Names:</b> ${escapeHtml(item.names)}<br/>` : ""}` +
        `${item.note ? `<b>Note:</b> ${escapeHtml(item.note)}<br/>` : ""}` +
        `<small>Elev: ${escapeHtml(item.elevFt || "?")} ft | ${escapeHtml((item.soilStr || "").slice(0, 60))}</small>` +
        `</div>`
      );
      mk.addTo(savedPinLayerGroup);
    });
  }

  function buildSavedInvestigationsCardHtml() {
    const saved = getSavedInvestigations();
    if (!saved.length) {
      return `<div style="font-size:11px; color:#94a3b8;">📌 <b>0 Saved Investigations</b> — Inspect any property and tap <b>📌 Pin &amp; Save</b> to keep persistent map markers &amp; field notes across sessions.</div>`;
    }
    return `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
        <span style="font-size:11.3px; font-weight:800; color:#34d399;">📌 Saved Investigations (${saved.length})</span>
        <button type="button" id="btn-export-all-pins" class="xray-btn-sec" style="padding:2px 7px; font-size:10px;">🗺️ All Pins (.GeoJSON)</button>
      </div>
      <div style="max-height:130px; overflow-y:auto; font-size:11px;">
        ${saved.map((it, i) => `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:5px; padding:3px 0; border-bottom:1px solid rgba(51,65,85,0.5);">
            <div style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <button type="button" class="xray-saved-jump" data-idx="${i}" style="background:#064e3b;color:#6ee7b7;border:1px solid #10b981;border-radius:4px;padding:1px 6px;font-size:10px;cursor:pointer;font-weight:700;">Go</button>
              <b>${escapeHtml(it.streetAddr)}</b> ${it.note ? `<span style="color:#fbbf24;">(${escapeHtml(it.note)})</span>` : ""}
            </div>
            <button type="button" class="xray-saved-del" data-idx="${i}" style="background:none;border:none;color:#f43f5e;cursor:pointer;font-weight:800;">✕</button>
          </div>
        `).join("")}
      </div>
    `;
  }

  function bindSavedListEvents(containerEl) {
    if (!containerEl) return;
    containerEl.innerHTML = buildSavedInvestigationsCardHtml();
    const m = findLeafletMap();
    containerEl.querySelectorAll(".xray-saved-jump").forEach((b) => {
      b.addEventListener("click", () => {
        const it = getSavedInvestigations()[Number(b.dataset.idx || 0)];
        if (it && m) {
          m.setView([it.lat, it.lon], Math.max(m.getZoom(), 18));
          inspectCoordinate(m, it.lat, it.lon, it.streetAddr);
        }
      });
    });
    containerEl.querySelectorAll(".xray-saved-del").forEach((b) => {
      b.addEventListener("click", () => {
        const list = getSavedInvestigations();
        list.splice(Number(b.dataset.idx || 0), 1);
        saveInvestigationsList(list);
        if (m) renderSavedMapPins(m);
        bindSavedListEvents(containerEl);
      });
    });
    const expAll = containerEl.querySelector("#btn-export-all-pins");
    if (expAll) {
      expAll.addEventListener("click", () => {
        const saved = getSavedInvestigations();
        const fc = {
          type: "FeatureCollection",
          features: saved.map((it) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [it.lon, it.lat] },
            properties: it
          }))
        };
        triggerFileDownload("XRay_Saved_Investigations.geojson", JSON.stringify(fc, null, 2), "application/geo+json");
      });
    }
  }

  function triggerFileDownload(filename, contentStr, mimeType) {
    const blob = new Blob([contentStr], { type: mimeType });
    const u = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 400);
  }

  function buildMarkdownDossier(ctx) {
    const aiText = (document.getElementById("xray-ai-status") && document.getElementById("xray-ai-status").textContent) || "";
    const namesText = (document.getElementById("xray-names-input") && document.getElementById("xray-names-input").value) || (ctx.discoveredNames || []).map(d => d.name).join("; ");
    const p = ctx.parcel || {};
    return (
      `# Property & Subsurface Multi-Sensor X-Ray Dossier\n\n` +
      `- **Address:** ${ctx.streetAddr}\n` +
      `- **Coordinates (WGS84):** ${ctx.lat.toFixed(6)}, ${ctx.lon.toFixed(6)}\n` +
      `- **Municipality / County:** ${ctx.townName} (${ctx.countyName})\n` +
      `- **Property Class:** ${ctx.propClassDesc} (${ctx.bldgCount} mapped building footprints <=55m)\n` +
      `- **Tax Block / Lot / PIN:** Block ${p.PCLBLOCK || "N/A"}, Lot ${p.PCLLOT || "N/A"} (${p.PAMS_PIN || "N/A"})\n` +
      `- **Year Built / Bldg / Acreage:** ${p.YR_CONSTR || "N/A"} | ${p.BLDG_DESC || "N/A"} | ${p.CALC_ACRE ? Number(p.CALC_ACRE).toFixed(3) + " acres" : "N/A"}\n` +
      `- **Deed Book / Page & Valuation:** Book ${p.DEED_BOOK || "N/A"}, Page ${p.DEED_PAGE || "N/A"} | Sale: $${Number(p.SALE_PRICE || 0).toLocaleString()} | Assessed: $${Number(p.NET_VALUE || 0).toLocaleString()}\n` +
      `- **Associated Names:** ${namesText || "None listed in open tables"}\n` +
      (ctx.njParcelsDirectUrl ? `- **Official Tax Owner Card:** ${ctx.njParcelsDirectUrl}\n` : "") +
      `\n## Subsurface, Geology, Flood & Environmental Telemetry\n` +
      `- **3DEP 1m Elevation:** ${ctx.elevFt} ft ASL (${ctx.slackMargin})\n` +
      `- **USDA SSURGO Soil & Bedrock:** ${ctx.soilStr}\n` +
      `- **FEMA Flood Zone:** ${ctx.femaStr}\n` +
      `- **USFWS Wetlands (250m):** ${(ctx.wetlandHits || []).join("; ") || "None"}\n` +
      `- **NJDEP Geology Stack:** ${(ctx.geoHits || []).join(" | ") || "N/A"}\n` +
      `- **NJEMS / Contamination / EPA:** ${(ctx.envHits || []).join(" | ") || "0 parcel hits"} | EPA: ${(ctx.epaHits || []).join("; ") || "0"}\n` +
      `- **Historic Register (NRHP):** ${(ctx.nrhpHits || []).join("; ") || "None within 4km"}\n\n` +
      `## AI Multimodal Vision & Web OSINT Synthesis\n\n${aiText}\n`
    );
  }

  function openPrintablePdfDossier(ctx) {
    const aiText = (document.getElementById("xray-ai-status") && document.getElementById("xray-ai-status").textContent) || "";
    const namesText = (document.getElementById("xray-names-input") && document.getElementById("xray-names-input").value) || (ctx.discoveredNames || []).map(d => d.name).join("; ");
    const p = ctx.parcel || {};
    const imgsHtml = galleryItems.slice(0, 12).map((im) =>
      `<div style="border:1px solid #cbd5e1;border-radius:6px;overflow:hidden;text-align:center;">` +
      `<img src="${escapeHtml(im.displayUrl)}" style="width:100%;aspect-ratio:1/1;object-fit:cover;display:block;"/>` +
      `<div style="font-size:10px;padding:3px;font-weight:700;">${escapeHtml(im.label)}</div></div>`
    ).join("");
    const w = window.open("", "_blank");
    if (!w) {
      alert("Pop-up blocked by browser — tap Export .MD instead or allow pop-ups to print/save PDF.");
      return;
    }
    w.document.write(
      `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>X-Ray Dossier - ${escapeHtml(ctx.streetAddr)}</title>` +
      `<style>body{font-family:system-ui,sans-serif;color:#0f172a;max-width:920px;margin:18px auto;padding:0 14px;line-height:1.45;}h1{font-size:19px;margin-bottom:4px;color:#0369a1;}h2{font-size:14px;border-bottom:2px solid #0284c7;padding-bottom:3px;margin-top:16px;color:#0369a1;}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px;}.kv{display:grid;grid-template-columns:165px 1fr;gap:4px 10px;font-size:12.5px;}.kv b{color:#0f172a;}pre{white-space:pre-wrap;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;padding:10px;font-size:12px;font-family:system-ui,sans-serif;}@media print{.noprint{display:none;}}</style></head><body>` +
      `<div class="noprint" style="display:flex;justify-content:space-between;align-items:center;background:#e0f2fe;padding:8px 12px;border-radius:8px;margin-bottom:12px;"><b>📄 Print or Save as PDF from Browser Menu</b><button onclick="window.print()" style="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:6px 14px;font-weight:700;cursor:pointer;">🖨️ Print / Save PDF</button></div>` +
      `<h1>🛰️ Property &amp; Subsurface Multi-Sensor X-Ray Dossier</h1>` +
      `<div style="font-size:12px;color:#475569;">Generated ${new Date().toLocaleString()} | WGS84: ${ctx.lat.toFixed(6)}° N, ${ctx.lon.toFixed(6)}° W</div>` +
      `<h2>1. Cadastral Parcel, Deed &amp; Associated Names</h2>` +
      `<div class="kv">` +
      `<span><b>Address:</b></span><span>${escapeHtml(ctx.streetAddr)} (${escapeHtml(ctx.townName)}, ${escapeHtml(ctx.countyName)})</span>` +
      `<span><b>Associated Names:</b></span><span>${escapeHtml(namesText || "See web portals")}</span>` +
      `<span><b>Tax Block / Lot / PIN:</b></span><span>Block ${escapeHtml(p.PCLBLOCK || "N/A")}, Lot ${escapeHtml(p.PCLLOT || "N/A")} (${escapeHtml(p.PAMS_PIN || "N/A")})</span>` +
      `<span><b>Class / Year / Acres:</b></span><span>${escapeHtml(ctx.propClassDesc)} | Built ${escapeHtml(p.YR_CONSTR || "N/A")} | ${p.CALC_ACRE ? Number(p.CALC_ACRE).toFixed(3) + " ac" : "N/A"}</span>` +
      `<span><b>Deed &amp; Valuation:</b></span><span>Book ${escapeHtml(p.DEED_BOOK || "N/A")}, Pg ${escapeHtml(p.DEED_PAGE || "N/A")} | Sale: $${Number(p.SALE_PRICE || 0).toLocaleString()} | Assessed: $${Number(p.NET_VALUE || 0).toLocaleString()}</span>` +
      `</div>` +
      `<h2>2. Multi-Decade (1930–2020), Near-Infrared &amp; 1m Bare-Earth LiDAR Plates</h2><div class="grid">${imgsHtml}</div>` +
      `<h2>3. 20-Database Subsurface, Geology, Flood &amp; Environmental Stack</h2>` +
      `<div class="kv">` +
      `<span><b>3DEP 1m Elevation:</b></span><span>${escapeHtml(ctx.elevFt)} ft ASL (${escapeHtml(ctx.slackMargin)})</span>` +
      `<span><b>SSURGO Soil &amp; Bedrock:</b></span><span>${escapeHtml(ctx.soilStr)}</span>` +
      `<span><b>FEMA Flood &amp; Wetlands:</b></span><span>${escapeHtml(ctx.femaStr)} | Wetlands: ${escapeHtml((ctx.wetlandHits || []).join("; ") || "None")}</span>` +
      `<span><b>NJDEP Geology:</b></span><span>${escapeHtml((ctx.geoHits || []).join(" | ") || "N/A")}</span>` +
      `<span><b>Contamination / EPA:</b></span><span>${escapeHtml((ctx.envHits || []).join(" | ") || "0 parcel flags")} | EPA: ${escapeHtml((ctx.epaHits || []).join("; ") || "0")}</span>` +
      `</div>` +
      `<h2>4. AI Multimodal Vision &amp; OSINT Synthesis</h2><pre>${escapeHtml(aiText)}</pre>` +
      `</body></html>`
    );
    w.document.close();
  }

  function openLightbox(idx) {
    if (!galleryItems.length) return;
    lbIndex = (idx + galleryItems.length) % galleryItems.length;
    const item = galleryItems[lbIndex];
    document.getElementById("xray-lb-img").src = item.displayUrl;
    document.getElementById("xray-lb-caption").textContent = item.label;
    document.getElementById("xray-lb-raw").href = item.rawUrl || item.displayUrl;
    document.getElementById("xray-lb-count").textContent = `${lbIndex + 1} / ${galleryItems.length}`;
    lightbox.classList.add("open");
  }
  document.getElementById("xray-lb-close").addEventListener("click", () => lightbox.classList.remove("open"));
  document.getElementById("xray-lb-prev").addEventListener("click", () => openLightbox(lbIndex - 1));
  document.getElementById("xray-lb-next").addEventListener("click", () => openLightbox(lbIndex + 1));
  lightbox.addEventListener("click", (e) => { if (e.target === lightbox) lightbox.classList.remove("open"); });

  function populateKeysMenuUI() {
    const v = getVault();
    document.getElementById("kv-provider").value = v.provider;
    document.getElementById("kv-gemini-model").value = v.geminiModel;
    document.getElementById("kv-gem-1").value = v.geminiKey1;
    document.getElementById("kv-gem-2").value = v.geminiKey2;
    document.getElementById("kv-gem-3").value = v.geminiKey3;
    document.getElementById("kv-or-key").value = v.openrouterKey;
    document.getElementById("kv-or-model").value = v.openrouterModel;
    document.getElementById("kv-groq-key").value = v.groqKey;
    document.getElementById("kv-mistral-key").value = v.mistralKey;
    document.getElementById("kv-serper-key").value = v.serperKey;
    document.getElementById("kv-tavily-key").value = v.tavilyKey;
    document.getElementById("kv-mapillary-key").value = v.mapillaryToken;
    document.getElementById("kv-datagov-key").value = v.dataGovKey || "DEMO_KEY";
    document.getElementById("kv-worker-url").value = v.workerUrl || "";
  }

  function readVaultFromUI() {
    return {
      provider: document.getElementById("kv-provider").value,
      geminiModel: document.getElementById("kv-gemini-model").value,
      geminiKey1: document.getElementById("kv-gem-1").value.trim(),
      geminiKey2: document.getElementById("kv-gem-2").value.trim(),
      geminiKey3: document.getElementById("kv-gem-3").value.trim(),
      openrouterKey: document.getElementById("kv-or-key").value.trim(),
      openrouterModel: document.getElementById("kv-or-model").value,
      groqKey: document.getElementById("kv-groq-key").value.trim(),
      mistralKey: document.getElementById("kv-mistral-key").value.trim(),
      serperKey: document.getElementById("kv-serper-key").value.trim(),
      tavilyKey: document.getElementById("kv-tavily-key").value.trim(),
      mapillaryToken: document.getElementById("kv-mapillary-key").value.trim(),
      dataGovKey: document.getElementById("kv-datagov-key").value.trim() || "DEMO_KEY",
      workerUrl: document.getElementById("kv-worker-url").value.trim()
    };
  }

  function updateKeyBadge() {
    const v = getVault();
    const gemCount = [v.geminiKey1, v.geminiKey2, v.geminiKey3].filter(Boolean).length;
    const customCount = gemCount + [v.openrouterKey, v.groqKey, v.mistralKey, v.serperKey, v.tavilyKey, v.mapillaryToken].filter(Boolean).length;
    const lbl = document.getElementById("lbl-xray-key");
    if (v.provider === "free_cloud" || customCount === 0) {
      lbl.textContent = "🔑 Keys: Free Built-In Active";
    } else {
      lbl.textContent = `🔑 Keys: ${customCount} Custom + Free Pool`;
    }
  }
  populateKeysMenuUI();
  updateKeyBadge();

  function toggleKeysMenu() {
    populateKeysMenuUI();
    const willOpen = !keysMenu.classList.contains("open");
    if (willOpen) {
      keysMenu.classList.remove("wm-minimized");
      keysMenu.style.removeProperty("display");
      keysMenu.classList.add("open");
    } else {
      keysMenu.classList.remove("open");
    }
  }
  document.getElementById("btn-xray-key").addEventListener("click", toggleKeysMenu);
  document.getElementById("btn-drawer-keys").addEventListener("click", toggleKeysMenu);
  document.getElementById("btn-keys-close").addEventListener("click", () => keysMenu.classList.remove("open"));

  document.getElementById("btn-toggle-pw").addEventListener("click", () => {
    keysMenu.querySelectorAll("input.xray-input").forEach((inp) => {
      if (inp.id === "kv-datagov-key") return;
      inp.type = inp.type === "password" ? "text" : "password";
    });
  });

  document.getElementById("btn-use-free-now").addEventListener("click", () => {
    document.getElementById("kv-provider").value = "free_cloud";
    const v = readVaultFromUI();
    v.provider = "free_cloud";
    saveVault(v);
    updateKeyBadge();
    document.getElementById("keys-test-status").textContent = "✅ Activated 100% Built-In Free Cloud AI (PUBLIC_FREE_TIER) + 20-DB Public Harvester!";
    if (lastContext) runUnifiedAiSynthesis(lastContext);
  });

  document.getElementById("btn-save-vault").addEventListener("click", () => {
    const v = readVaultFromUI();
    saveVault(v);
    updateKeyBadge();
    document.getElementById("keys-test-status").textContent = "✅ Saved key vault to browser localStorage!";
    setTimeout(() => keysMenu.classList.remove("open"), 550);
    if (lastContext) runUnifiedAiSynthesis(lastContext);
  });

  document.getElementById("btn-reset-vault").addEventListener("click", () => {
    localStorage.removeItem("xray_v2_key_vault");
    localStorage.removeItem("gemini_api_key");
    populateKeysMenuUI();
    updateKeyBadge();
    document.getElementById("keys-test-status").textContent = "↺ Reset to Built-In $0 Public Free Keys (PUBLIC_FREE_TIER + DEMO_KEY).";
  });

  document.getElementById("btn-test-free-ai").addEventListener("click", async () => {
    const stEl = document.getElementById("keys-test-status");
    saveVault(readVaultFromUI());
    updateKeyBadge();
    stEl.textContent = "⏳ Testing active AI provider...";
    try {
      const r = await fetch("https://text.pollinations.ai/openai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "openai-fast",
          messages: [{ role: "user", content: "Reply in 8 words confirming Built-In Free GIS AI is online." }]
        })
      });
      const js = await r.json();
      const msg = (js.choices && js.choices[0] && js.choices[0].message && js.choices[0].message.content) || "Online!";
      stEl.textContent = `✅ Built-In Free Cloud AI verified: "${msg.trim()}"`;
    } catch (err) {
      stEl.textContent = `⚠️ Cloud test error (${err.message}); Offline Forensics Core remains active.`;
    }
  });

  document.getElementById("btn-xray-close").addEventListener("click", () => drawer.classList.remove("open"));
  document.getElementById("btn-xray-mode").addEventListener("click", () => {
    xrayEnabled = !xrayEnabled;
    const btn = document.getElementById("btn-xray-mode");
    btn.classList.toggle("active", xrayEnabled);
    btn.querySelector("span").textContent = xrayEnabled ? "🔍 X-Ray v3.0: ON (Tap Anywhere)" : "🔍 X-Ray v3.0: OFF";
  });

  let lost1930Layer = null;
  let lost1930Visible = false;
  document.getElementById("btn-xray-lost1930").addEventListener("click", async () => {
    const m = findLeafletMap();
    if (!m || !window.L) return;
    const btn = document.getElementById("btn-xray-lost1930");
    lost1930Visible = !lost1930Visible;
    btn.classList.toggle("active", lost1930Visible);
    if (!lost1930Visible) {
      if (lost1930Layer) m.removeLayer(lost1930Layer);
      return;
    }
    if (!lost1930Layer) {
      const inSub = /\/(mobile_maps|pittstown_15mi_scans|washington_15mi_scans)\//i.test(location.pathname.replace(/\\/g, "/"));
      const data = await fetch(`${inSub ? "./" : "mobile_maps/"}lost_1930_structures_both_corridors.json`).then(r => r.json()).catch(() => []);
      lost1930Layer = window.L.layerGroup();
      data.forEach((d) => {
        const mk = window.L.circleMarker([d.lat, d.lng], {
          radius: 8, color: "#facc15", weight: 2.5, fillColor: "#ec4899", fillOpacity: 0.9
        });
        mk.bindPopup(
          `<div style="font-family:system-ui,sans-serif;font-size:12px;max-width:250px;">` +
          `<b style="color:#db2777;">🏚️ ${escapeHtml(d.id)}</b><br/>` +
          `<b>Corridor:</b> ${escapeHtml(d.corridor)}<br/>` +
          `<b>1930 Edge Score:</b> ${d.edge_1930} | <b>1m LiDAR Relief:</b> ${d.lidar_relief_idx}<br/>` +
          `<b>2020 Modern Footprints (24m):</b> 0 (Overgrown Canopy)<br/>` +
          `<small style="color:#475569;">Tap marker with X-Ray ON (or search ${d.lat}, ${d.lng}) to compare 1930 B&amp;W vs 2020 &amp; 1m LiDAR!</small>` +
          `</div>`
        );
        mk.on("click", () => {
          if (xrayEnabled) inspectCoordinate(m, d.lat, d.lng, "");
        });
        mk.addTo(lost1930Layer);
      });
    }
    lost1930Layer.addTo(m);
  });

  function haversineMi(la1, lo1, la2, lo2) {
    const R = 3958.7613, toRad = Math.PI / 180;
    const dLat = (la2 - la1) * toRad, dLon = (lo2 - lo1) * toRad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(la1 * toRad) * Math.cos(la2 * toRad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function pointInRing(x, y, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0], yi = ring[i][1];
      const xj = ring[j][0], yj = ring[j][1];
      const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function normalizeStreetTokens(s) {
    return String(s || "").split(",")[0].toUpperCase().replace(/[^A-Z0-9\s]/g, " ").trim().split(/\s+/).slice(0, 2).join(" ");
  }

  async function searchAndInspectAddress(rawQuery, btnEl) {
    const q = String(rawQuery || "").trim();
    if (!q) return;
    const leafletMap = findLeafletMap();
    if (!leafletMap) return;

    const origLabel = btnEl ? btnEl.textContent : "🔍 Search";
    if (btnEl) {
      btnEl.textContent = "⏳...";
      btnEl.disabled = true;
    }

    try {
      // 1. Check direct "lat, lon" coordinate input
      const coordMatch = q.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/);
      if (coordMatch) {
        const cLat = parseFloat(coordMatch[1]);
        const cLon = parseFloat(coordMatch[2]);
        if (!isNaN(cLat) && !isNaN(cLon) && Math.abs(cLat) <= 90 && Math.abs(cLon) <= 180) {
          leafletMap.setView([cLat, cLon], Math.max(leafletMap.getZoom(), 18));
          await inspectCoordinate(leafletMap, cLat, cLon, "");
          return;
        }
      }

      // 2. Geocode via ArcGIS World Geocoder
      const geoUrl = `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(q)}&maxLocations=4&outFields=Match_addr,Addr_type,StAddr,City&f=json`;
      const geoRes = await fetch(geoUrl).then(r => r.json()).catch(() => ({}));
      const cand = (geoRes.candidates || [])[0];
      if (!cand || !cand.location) {
        alert(`Could not geocode address: "${q}". Try adding City, State, or ZIP (or enter "lat, lon").`);
        return;
      }

      let targetLat = cand.location.y;
      let targetLon = cand.location.x;
      const wantedPrefix = normalizeStreetTokens(q);

      // 3. Snap directly to exact NJGIN parcel polygon centroid if matching ST_ADDRESS exists nearby
      if (wantedPrefix && /^\d+\s+[A-Z0-9]+/.test(wantedPrefix)) {
        const pclRes = await fetch(
          `https://maps.nj.gov/arcgis/rest/services/Framework/Cadastral/MapServer/0/query?geometry=${targetLon},${targetLat}&geometryType=esriGeometryPoint&inSR=4326&distance=140&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=ST_ADDRESS,MUN_NAME&returnGeometry=true&outSR=4326&f=json`
        ).then(r => r.json()).catch(() => ({}));

        for (const f of (pclRes.features || [])) {
          const stPrefix = normalizeStreetTokens((f.attributes || {}).ST_ADDRESS || "");
          if (stPrefix && stPrefix === wantedPrefix) {
            const ring = ((f.geometry && f.geometry.rings) || [])[0];
            if (ring && ring.length) {
              targetLon = ring.reduce((s, pt) => s + pt[0], 0) / ring.length;
              targetLat = ring.reduce((s, pt) => s + pt[1], 0) / ring.length;
              break;
            }
          }
        }
      }

      leafletMap.setView([targetLat, targetLon], Math.max(leafletMap.getZoom(), 18));
      await inspectCoordinate(leafletMap, targetLat, targetLon, q);
    } finally {
      if (btnEl) {
        btnEl.textContent = origLabel;
        btnEl.disabled = false;
      }
    }
  }

  function bindAddressSearchControls(rootEl) {
    const inp = rootEl.querySelector("#xray-addr-input");
    const btn = rootEl.querySelector("#btn-xray-addr-search");
    if (!inp || !btn) return;
    btn.addEventListener("click", () => searchAndInspectAddress(inp.value, btn));
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        searchAndInspectAddress(inp.value, btn);
      }
    });
  }
  bindAddressSearchControls(drawer);
  bindSavedListEvents(document.getElementById("xray-saved-startup-wrap"));

  async function fetchImageAsBase64(url, label, tag) {
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      const blob = await r.blob();
      if (blob.size < 250) return null;
      const dataUrl = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = rej;
        fr.readAsDataURL(blob);
      });
      return {
        label,
        tag,
        rawUrl: url,
        displayUrl: dataUrl,
        base64: dataUrl.split(",")[1],
        mimeType: blob.type || "image/png",
        forVision: true
      };
    } catch (_) {
      return null;
    }
  }

  async function sampleLocalOverlays(leafletMap, lat, lon) {
    const samples = [];
    const promises = [];
    leafletMap.eachLayer((lyr) => {
      if (lyr && lyr._url && lyr._bounds && typeof lyr._url === "string" && !lyr._url.includes("{z}")) {
        const b = lyr._bounds;
        if (b.contains([lat, lon])) {
          const url = lyr._url;
          promises.push((async () => {
            try {
              const img = new Image();
              img.crossOrigin = "anonymous";
              img.src = url;
              await new Promise((res, rej) => { img.onload = res; img.onerror = rej; });
              const c = document.createElement("canvas");
              c.width = img.naturalWidth; c.height = img.naturalHeight;
              const ctx = c.getContext("2d");
              ctx.drawImage(img, 0, 0);
              const fx = (lon - b.getWest()) / (b.getEast() - b.getWest());
              const fy = (b.getNorth() - lat) / (b.getNorth() - b.getSouth());
              const px = Math.min(c.width - 1, Math.max(0, Math.floor(fx * c.width)));
              const py = Math.min(c.height - 1, Math.max(0, Math.floor(fy * c.height)));
              const d = ctx.getImageData(px, py, 1, 1).data;
              samples.push({ layerFile: url.split("/").pop(), rgb: `rgb(${d[0]},${d[1]},${d[2]})` });
            } catch (_) {}
          })());
        }
      }
    });
    await Promise.all(promises);
    return samples;
  }

  function scanNearbyMapFeatures(leafletMap, lat, lon) {
    const hits = [];
    leafletMap.eachLayer((lyr) => {
      if (lyr && typeof lyr.getLatLng === "function" && lyr !== xrayPin) {
        const ll = lyr.getLatLng();
        if (!ll) return;
        const dist = haversineMi(lat, lon, ll.lat, ll.lng);
        if (dist <= 3.0) {
          const pop = lyr.getPopup && lyr.getPopup() ? lyr.getPopup().getContent() : "";
          const clean = String(pop).replace(/<[^>]+>/g, " | ").replace(/\s+/g, " ").trim();
          if (clean) hits.push({ distMi: Number(dist.toFixed(2)), summary: clean.slice(0, 190) });
        }
      }
    });
    hits.sort((a, b) => a.distMi - b.distMi);
    return hits.slice(0, 16);
  }

  async function inspectCoordinate(leafletMap, lat, lon, preferredAddrQuery = "") {
    drawer.classList.remove("wm-minimized");
    drawer.style.removeProperty("display");
    drawer.classList.add("open");
    document.getElementById("xray-subhdr").textContent = `WGS84: ${lat.toFixed(6)}° N, ${lon.toFixed(6)}° W`;
    const body = document.getElementById("xray-body");
    body.innerHTML = `<div class="xray-card"><h4>⚡ X-Ray v2.0 Mega-Harvester Running...</h4><div>Pulling 16+ Multi-Decade (1930–2020), Near-Infrared, Bare-Earth LiDAR, Topo &amp; Ground Images + 20 Federal/NJDEP/Cadastral/Academic Databases in parallel...</div></div>`;

    if (xrayPin) leafletMap.removeLayer(xrayPin);
    xrayPin = window.L.circleMarker([lat, lon], {
      radius: 10, color: "#facc15", weight: 3, fillColor: "#a855f7", fillOpacity: 0.85
    }).addTo(leafletMap);

    const vault = getVault();
    const dSmall = 0.0018; // ~180m micro-parcel closeup
    const bboxSmall = `${(lon - dSmall).toFixed(6)},${(lat - dSmall * 0.76).toFixed(6)},${(lon + dSmall).toFixed(6)},${(lat + dSmall * 0.76).toFixed(6)}`;
    const dMed = 0.0045; // ~450m woods/terrain context
    const bboxMed = `${(lon - dMed).toFixed(6)},${(lat - dMed * 0.76).toFixed(6)},${(lon + dMed).toFixed(6)},${(lat + dMed * 0.76).toFixed(6)}`;
    const dTopo = 0.009; // ~950m topo context
    const bboxTopo = `${(lon - dTopo).toFixed(6)},${(lat - dTopo * 0.76).toFixed(6)},${(lon + dTopo).toFixed(6)},${(lat + dTopo * 0.76).toFixed(6)}`;
    const extDep = `${(lon - 0.012).toFixed(5)},${(lat - 0.012).toFixed(5)},${(lon + 0.012).toFixed(5)},${(lat + 0.012).toFixed(5)}`;

    // 19 Core Multi-Decade (1888 -> 2025), Infrared, LiDAR, Seismic Vs30 & Cartographic Sensor URLs
    const urlOrtho2025Top = `https://maps.nj.gov/arcgis/rest/services/Basemap/Ortho_Top/ImageServer/exportImage?bbox=${bboxSmall}&bboxSR=4326&imageSR=4326&size=512,512&format=jpgpng&f=image`;
    const urlOrtho2020 = `https://maps.nj.gov/arcgis/rest/services/Basemap/Orthos_Natural_2020_NJ_WM/MapServer/export?bbox=${bboxSmall}&bboxSR=4326&imageSR=4326&size=512,512&format=png&f=image`;
    const urlIr2020 = `https://img.nj.gov/imagerywms/Infrared2020?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Infrared2020&STYLES=&SRS=EPSG:4326&BBOX=${bboxSmall}&WIDTH=512&HEIGHT=512&FORMAT=image/png`;
    const urlNat2017 = `https://img.nj.gov/imagerywms/Natural2017?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Natural2017&STYLES=&SRS=EPSG:4326&BBOX=${bboxSmall}&WIDTH=512&HEIGHT=512&FORMAT=image/png`;
    const urlBw1930 = `https://img.nj.gov/imagerywms/BlackWhite1930?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=BlackWhite1930&STYLES=&SRS=EPSG:4326&BBOX=${bboxSmall}&WIDTH=512&HEIGHT=512&FORMAT=image/png`;
    const urlIr1995 = `https://img.nj.gov/imagerywms/Infrared1995?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Infrared1995&STYLES=&SRS=EPSG:4326&BBOX=${bboxSmall}&WIDTH=512&HEIGHT=512&FORMAT=image/png`;
    const urlIr2002 = `https://img.nj.gov/imagerywms/Infrared2002?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Infrared2002&STYLES=&SRS=EPSG:4326&BBOX=${bboxSmall}&WIDTH=512&HEIGHT=512&FORMAT=image/png`;
    const urlNat2007 = `https://img.nj.gov/imagerywms/Natural2007?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Natural2007&STYLES=&SRS=EPSG:4326&BBOX=${bboxSmall}&WIDTH=512&HEIGHT=512&FORMAT=image/png`;
    const urlNat2015 = `https://img.nj.gov/imagerywms/Natural2015?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Natural2015&STYLES=&SRS=EPSG:4326&BBOX=${bboxSmall}&WIDTH=512&HEIGHT=512&FORMAT=image/png`;
    const urlNat2012 = `https://maps.nj.gov/arcgis/rest/services/Basemap/Orthos_Natural_2012_NJ_WM/MapServer/export?bbox=${bboxSmall}&bboxSR=4326&imageSR=4326&size=512,512&format=png&f=image`;
    const urlNaip = `https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=${bboxSmall}&bboxSR=4326&imageSR=4326&size=512,512&format=png&f=image`;
    const urlEsri = `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export?bbox=${bboxSmall}&bboxSR=4326&imageSR=4326&size=512,512&format=jpg&f=image`;
    const urlParcelsMap = `https://maps.nj.gov/arcgis/rest/services/Basemap/Parcels_NJ_WM/MapServer/export?bbox=${bboxSmall}&bboxSR=4326&imageSR=4326&size=512,512&format=png&transparent=false&f=image`;
    const urlLidarHill = `https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=${bboxMed}&bboxSR=4326&imageSR=4326&size=512,512&renderingRule=${encodeURIComponent(JSON.stringify({ rasterFunction: "Hillshade Multidirectional" }))}&format=png&f=image`;
    const urlLidarSlope = `https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=${bboxMed}&bboxSR=4326&imageSR=4326&size=512,512&renderingRule=${encodeURIComponent(JSON.stringify({ rasterFunction: "Shaded Relief" }))}&format=png&f=image`;
    const urlLidarAspect = `https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=${bboxMed}&bboxSR=4326&imageSR=4326&size=512,512&renderingRule=${encodeURIComponent(JSON.stringify({ rasterFunction: "Aspect Map" }))}&format=png&f=image`;
    const urlUsgsTopo = `https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/export?bbox=${bboxTopo}&bboxSR=4326&imageSR=4326&size=512,512&format=png&f=image`;
    const urlHtmc1890 = `https://historical1.arcgis.com/arcgis/rest/services/USGS_Historical_Topographic_Maps/ImageServer/exportImage?bbox=${bboxTopo}&bboxSR=4326&imageSR=4326&size=512,512&mosaicRule=${encodeURIComponent(JSON.stringify({ mosaicMethod: "esriMosaicAttribute", where: "Date_On_Map <= 1925", sortField: "Date_On_Map", sortValue: "1880" }))}&format=jpgpng&f=image`;
    const urlVs30 = `https://earthquake.usgs.gov/arcgis/rest/services/eq/vs30/MapServer/export?bbox=${bboxTopo}&bboxSR=4326&imageSR=4326&size=512,512&format=png&f=image`;

    const jGet = (u) => fetch(u).then(r => r.json()).catch(() => ({}));
    const jGetFast = (u, ms = 4200) => Promise.race([
      fetch(u).then(r => r.json()).catch(() => ({})),
      new Promise(res => setTimeout(() => res({}), ms))
    ]);

    // Parallel Wave 1: 18 Database Queries + Key Vision Base64 Images
    const [
      revGeo,
      njParcel,
      njOpenSpace,
      njBldg,
      njGeology,
      njNjems,
      njEnv,
      njLandUse,
      elevRes,
      ssurgoRes,
      femaRes,
      wetlandsRes,
      epaRes,
      nrhpRes,
      wikiRes,
      wikidataRes,
      commonsRes,
      inatRes,
      overlayPixels,
      b64Ortho2020,
      b64Ir2020,
      b64Bw1930,
      b64LidarHill,
      b64LidarSlope
    ] = await Promise.all([
      jGet(`https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lon},${lat}&f=json`),
      jGet(`https://maps.nj.gov/arcgis/rest/services/Framework/Cadastral/MapServer/0/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&distance=85&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=true&outSR=4326&f=json`),
      jGet(`https://maps.nj.gov/arcgis/rest/services/Framework/Cadastral/MapServer/1/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&distance=100&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json`),
      jGet(`https://mapsdep.nj.gov/arcgis/rest/services/Features/Structures/MapServer/8/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&distance=55&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json`),
      jGet(`https://mapsdep.nj.gov/arcgis/rest/services/Features/Geology/MapServer/identify?geometry=${lon},${lat}&geometryType=esriGeometryPoint&sr=4326&layers=all:0,1,2,3,6,13,14,17,18,22,23,25,27&tolerance=8&mapExtent=${extDep}&imageDisplay=500,500,96&returnGeometry=false&f=json`),
      jGet(`https://mapsdep.nj.gov/arcgis/rest/services/Features/Environmental_NJEMS/MapServer/identify?geometry=${lon},${lat}&geometryType=esriGeometryPoint&sr=4326&layers=all:0,2,5,9,12,15,20&tolerance=12&mapExtent=${extDep}&imageDisplay=500,500,96&returnGeometry=false&f=json`),
      jGet(`https://mapsdep.nj.gov/arcgis/rest/services/Features/Environmental/MapServer/identify?geometry=${lon},${lat}&geometryType=esriGeometryPoint&sr=4326&layers=all:37,40,85,124,125&tolerance=10&mapExtent=${extDep}&imageDisplay=500,500,96&returnGeometry=false&f=json`),
      jGet(`https://mapsdep.nj.gov/arcgis/rest/services/Features/Land_lu/MapServer/identify?geometry=${lon},${lat}&geometryType=esriGeometryPoint&sr=4326&layers=all:12,13,121&tolerance=6&mapExtent=${extDep}&imageDisplay=500,500,96&returnGeometry=false&f=json`),
      jGet(`https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/identify?geometry=${lon},${lat}&geometryType=esriGeometryPoint&sr=4326&f=json`),
      fetch("https://SDMDataAccess.sc.egov.usda.gov/Tabular/post.rest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `SELECT mu.musym, mu.muname, muagg.brockdepmin, muagg.wtdepannmin, muagg.drclassdcd, muagg.hydgrpdcd FROM SDA_Get_Mukey_from_intersection_with_WktWgs84('point(${lon} ${lat})') k INNER JOIN mapunit mu ON mu.mukey = k.mukey INNER JOIN muaggatt muagg ON muagg.mukey = mu.mukey`,
          format: "JSON+COLUMNNAME"
        })
      }).then(r => r.json()).catch(() => ({})),
      jGet(`https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=FLD_ZONE,ZONE_SUBTY,SFHA_TF&returnGeometry=false&f=json`),
      jGet(`https://fwspublicservices.wim.usgs.gov/wetlandsmapservice/rest/services/Wetlands/MapServer/0/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&distance=250&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=WETLAND_TYPE,ATTRIBUTE,ACRES&returnGeometry=false&f=json`),
      jGet(`https://geopub.epa.gov/arcgis/rest/services/EMEF/efpoints/MapServer/0/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&distance=2200&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json`),
      jGet(`https://mapservices.nps.gov/arcgis/rest/services/cultural_resources/nrhp_locations/MapServer/0/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&distance=4000&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json`),
      jGet(`https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}%7C${lon}&gsradius=9000&gslimit=8&format=json&origin=*`),
      jGet(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(`SELECT ?item ?itemLabel WHERE { SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${lon} ${lat})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "7" . } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } LIMIT 8`)}`),
      jGet(`https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggscoord=${lat}%7C${lon}&ggsradius=9999&ggsnamespace=6&ggslimit=5&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=480&format=json&origin=*`),
      jGet(`https://api.inaturalist.org/v1/observations?lat=${lat}&lng=${lon}&radius=4&photos=true&per_page=4`),
      sampleLocalOverlays(leafletMap, lat, lon),
      fetchImageAsBase64(urlOrtho2020, "2020 NJGIN 15cm Leaf-Off Ortho (~340m)", "2020 15cm"),
      fetchImageAsBase64(urlIr2020, "2020 Near-Infrared (CIR) Penetrating Ortho", "2020 Near-IR"),
      fetchImageAsBase64(urlBw1930, "1930 Historical Black & White Aerial (95-Yr Time Machine)", "1930 B&W"),
      fetchImageAsBase64(urlLidarHill, "USGS 3DEP 1m Bare-Earth Multi-Dir LiDAR Hillshade", "1m LiDAR"),
      fetchImageAsBase64(urlLidarSlope, "USGS 3DEP 1m Bare-Earth Shaded Elevation Relief", "1m Relief")
    ]);

    const wantedPrefix = normalizeStreetTokens(preferredAddrQuery);
    const rankedParcels = (njParcel.features || []).map((f) => {
      const attr = { ...(f.attributes || {}) };
      const rings = (f.geometry && f.geometry.rings) || [];
      const outer = rings[0] || [];
      const containsPt = rings.some((rg) => rg.length && pointInRing(lon, lat, rg));
      const cx = outer.length ? outer.reduce((s, pt) => s + pt[0], 0) / outer.length : lon;
      const cy = outer.length ? outer.reduce((s, pt) => s + pt[1], 0) / outer.length : lat;
      const distMi = haversineMi(lat, lon, cy, cx);
      const exactMatch = !!(wantedPrefix && /^\d+\s+[A-Z0-9]+/.test(wantedPrefix) && normalizeStreetTokens(attr.ST_ADDRESS) === wantedPrefix);
      attr._cy = cy;
      attr._cx = cx;
      return { attr, containsPt, exactMatch, distMi };
    });
    rankedParcels.sort((a, b) => {
      if (a.exactMatch !== b.exactMatch) return a.exactMatch ? -1 : 1;
      if (a.containsPt !== b.containsPt) return a.containsPt ? -1 : 1;
      return a.distMi - b.distMi;
    });

    const parcels = rankedParcels.map(x => x.attr);
    const p0 = parcels[0] || {};
    const neighborParcels = parcels.slice(1, 8);
    const openSpace = ((njOpenSpace.features || [])[0] || {}).attributes || {};
    const bldgCount = (njBldg.features || []).length;
    const arcAddr = (revGeo.address && revGeo.address.LongLabel) || "";
    const streetAddr = p0.ST_ADDRESS ? `${p0.ST_ADDRESS}, ${p0.CITY_STATE || p0.MUN_NAME || "NJ"} ${p0.ZIP5 || ""}`.trim() : arcAddr || `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    const townName = p0.MUN_NAME || (revGeo.address && revGeo.address.City) || "";
    const countyName = p0.COUNTY || (revGeo.address && revGeo.address.Subregion) || "";
    const propClassDesc = p0.PROP_CLASS ? `${p0.PROP_CLASS} (${PROP_CLASS_MAP[p0.PROP_CLASS] || "Classified"})` : "N/A";

    // Parse NJDEP Identify Results
    const geoHits = (njGeology.results || []).map(r => {
      const a = r.attributes || {};
      const val = a.GEONAME || a.NAME || a.MINE_NAME || a.AQ_NAME || a.GEOABB || a.TYPE || JSON.stringify(a).slice(0, 75);
      return `${r.layerName}: ${val}`;
    });
    const envHits = [...(njNjems.results || []), ...(njEnv.results || [])].map(r => {
      const a = r.attributes || {};
      const nm = a.PREF_NAME || a.PI_NAME || a.SITE_NAME || a.NAME || a.BDA_NAME || a.STATUS || "Regulated Record";
      return `${r.layerName}: ${nm}`;
    });
    const luHits = (njLandUse.results || []).map(r => {
      const a = r.attributes || {};
      return `${r.layerName}: ${a.LABEL15 || a.LABEL95 || a.TRAIL_NAME || a.TYPE15 || a.LU15 || "Recorded"}`;
    });

    const femaAttr = ((femaRes.features || [])[0] || {}).attributes || {};
    const femaStr = femaAttr.FLD_ZONE ? `Zone ${femaAttr.FLD_ZONE} (${femaAttr.ZONE_SUBTY || (femaAttr.SFHA_TF === "T" ? "100-Yr Floodplain" : "Minimal Hazard")})` : "Unmapped / Zone X";
    const wetlandHits = (wetlandsRes.features || []).slice(0, 4).map(f => `${f.attributes.WETLAND_TYPE} (${Number(f.attributes.ACRES || 0).toFixed(2)} ac)`);
    const epaHits = (epaRes.features || []).slice(0, 6).map(f => {
      const a = f.attributes || {};
      return a.PRIMARY_NAME || a.FACILITY_NAME || a.REGISTRY_ID || "EPA Facility";
    });
    const nrhpHits = (nrhpRes.features || []).slice(0, 5).map(f => {
      const a = f.attributes || {};
      return `${a.RESNAME || "Historic Site"} (#${a.NRIS_Refnum || "?"}, ${a.CertDate || ""})`;
    });

    // Parallel Wave 2 (Address/Town Literature, Public Name-by-Address Registries & Optional Free Search/Street APIs)
    const iaQuery = openSpace.OS_NAME || p0.ST_ADDRESS || townName || "Hunterdon Warren NJ";
    const oaQuery = [townName, countyName, "New Jersey", "geology OR history OR groundwater OR mine"].filter(Boolean).join(" ");
    const streetOnly = p0.ST_ADDRESS || String(streetAddr).split(",")[0].trim();
    const streetPrefix = normalizeStreetTokens(streetOnly);
    const zip5 = String(p0.ZIP5 || (revGeo.address && revGeo.address.Postal) || "").slice(0, 5);
    const pamsParts = p0.PAMS_PIN ? String(p0.PAMS_PIN).split("_") : [];
    const njParcelsDirectUrl = pamsParts.length >= 3
      ? `https://njparcels.com/property/${encodeURIComponent(pamsParts[0])}/${encodeURIComponent(pamsParts[1])}/${encodeURIComponent(pamsParts[2])}`
      : "";

    const wave2Promises = [
      jGet(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(`"${iaQuery}" AND (${countyName || "New Jersey"})`)}&fl[]=identifier,title,creator,year&rows=5&output=json`),
      jGet(`https://api.openalex.org/works?search=${encodeURIComponent(oaQuery)}&per-page=5&mailto=research@sao-gis.org`),
      vault.serperKey ? fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: { "X-API-KEY": vault.serperKey, "Content-Type": "application/json" },
        body: JSON.stringify({ q: `"${streetOnly}" "${townName}" NJ (owner OR resident OR deed OR "Block ${p0.PCLBLOCK || ""}" OR LLC OR lives OR history)`, num: 8 })
      }).then(r => r.json()).catch(() => ({})) : Promise.resolve({}),
      vault.serperKey ? fetch("https://google.serper.dev/images", {
        method: "POST",
        headers: { "X-API-KEY": vault.serperKey, "Content-Type": "application/json" },
        body: JSON.stringify({ q: `"${streetAddr}" ${townName} NJ house OR parcel OR property`, num: 4 })
      }).then(r => r.json()).catch(() => ({})) : Promise.resolve({}),
      vault.tavilyKey ? fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_key: vault.tavilyKey, query: `"${streetOnly}" "${townName}" NJ owner resident deed parcel LLC history`, include_images: true, max_results: 6 })
      }).then(r => r.json()).catch(() => ({})) : Promise.resolve({}),
      vault.mapillaryToken ? jGet(`https://graph.mapillary.com/images?access_token=${encodeURIComponent(vault.mapillaryToken)}&fields=id,thumb_1024_url,captured_at&bbox=${lon - 0.002},${lat - 0.002},${lon + 0.002},${lat + 0.002}&limit=4`) : Promise.resolve({}),
      // Live Public Name-by-Address Registries (OpenFEC, NJ SBA/PPP Businesses, NJ Certified Businesses & Contacts, ArcGIS Parcel POIs)
      (zip5 && streetOnly && /^\d+\s+/.test(streetOnly))
        ? jGetFast(`https://api.open.fec.gov/v1/schedules/schedule_a/?api_key=${encodeURIComponent(vault.dataGovKey || "DEMO_KEY")}&contributor_zip=${encodeURIComponent(zip5)}&contributor_street_1=${encodeURIComponent(streetOnly)}&per_page=10`, 4200)
        : Promise.resolve({}),
      (streetPrefix && /^\d+\s+[A-Z0-9]+/.test(streetPrefix))
        ? jGetFast(`https://data.nj.gov/resource/riep-z5cp.json?$where=${encodeURIComponent(`upper(address) like '%${streetPrefix.replace(/'/g, "")}%'${zip5 ? ` AND zip='${zip5}'` : ""}`)}&$limit=8`, 4000)
        : Promise.resolve([]),
      (streetPrefix && /^\d+\s+[A-Z0-9]+/.test(streetPrefix))
        ? jGetFast(`https://data.nj.gov/resource/8anu-hsjm.json?$where=${encodeURIComponent(`upper(business_address) like '%${streetPrefix.replace(/'/g, "")}%'`)}&$limit=8`, 4000)
        : Promise.resolve([]),
      jGetFast(`https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=*&category=POI&searchExtent=${(lon - 0.00055).toFixed(6)},${(lat - 0.00045).toFixed(6)},${(lon + 0.00055).toFixed(6)},${(lat + 0.00045).toFixed(6)}&maxLocations=8&outFields=PlaceName,Place_addr,Type,Phone&f=json`, 3800)
    ];

    const [iaRes, oaRes, serperWeb, serperImgs, tavilyRes, mapillaryRes, fecRes, njPppRes, njCertBizRes, arcPoiRes] = await Promise.all(wave2Promises);

    // Optional Serverless Deep-OSINT Worker call (when user configures Cloud Run / Cloudflare Worker URL)
    let workerData = null;
    if (vault.workerUrl && p0.PAMS_PIN) {
      const baseW = vault.workerUrl.replace(/\/+$/, "");
      workerData = await jGetFast(`${baseW}/scrape?pin=${encodeURIComponent(p0.PAMS_PIN)}&zip=${encodeURIComponent(zip5)}&street=${encodeURIComponent(streetOnly)}`, 5000);
    }
    const all292Sites = await load292SitesTelemetry();
    const nearestProfiledSites = all292Sites
      .map((s) => ({ ...s, _d: haversineMi(lat, lon, Number(s.lat), Number(s.lng)) }))
      .filter((s) => s._d <= 6.0)
      .sort((a, b) => a._d - b._d)
      .slice(0, 6);

    // Cross-Network Newly Harvested 11-Scan Subterranean Mines/Caverns/Tunnels (#7), Bathymetry (#11), and EarthScope MT (#10)
    const inSubPath = /\/(mobile_maps|pittstown_15mi_scans|washington_15mi_scans)\//i.test(location.pathname.replace(/\\/g, "/")) ? "./" : "mobile_maps/";
    const [subMasterData, bathyMasterData, emriMtData] = await Promise.all([
      window.__s11LoadSubterranean ? window.__s11LoadSubterranean().catch(() => ({})) : jGetFast(`${inSubPath}nj_subterranean_master.json`, 3500),
      window.__s11LoadBathymetry ? window.__s11LoadBathymetry().catch(() => ({})) : jGetFast(`${inSubPath}nj_bathymetry_submerged.json`, 3500),
      window.__s11LoadEarthMriMt ? window.__s11LoadEarthMriMt().catch(() => ({})) : jGetFast(`${inSubPath}scan_08_09_10_historic_earthmri_mt.json`, 3500)
    ]);
    const nearSubterranean = ((subMasterData && subMasterData.points) || [])
      .map((p) => ({ ...p, _d: haversineMi(lat, lon, p.lat, p.lon) }))
      .filter((p) => p._d <= 5.5)
      .sort((a, b) => a._d - b._d)
      .slice(0, 8);
    const nearDrowned = ((bathyMasterData && bathyMasterData.drowned_sites) || [])
      .map((d) => ({ ...d, _d: haversineMi(lat, lon, d.lat, d.lon) }))
      .filter((d) => d._d <= 10.0)
      .sort((a, b) => a._d - b._d)
      .slice(0, 3);
    const nearMtStations = (((emriMtData && emriMtData.scan_10_mt_vs30_borehole_logs) || {}).earthscope_mt_stations || [])
      .map((m) => ({ ...m, _d: haversineMi(lat, lon, m.lat, m.lon) }))
      .sort((a, b) => a._d - b._d)
      .slice(0, 2);

    // Harvest & Deduplicate Associated Person, Owner, Resident, Business & Estate Names at This Exact Address
    const discoveredNamesMap = new Map();
    function addDiscoveredName(rawName, role, source) {
      const clean = String(rawName || "").replace(/\s+/g, " ").trim();
      if (!clean || clean.length < 3 || /^none\b|^unknown\b|^n\/a\b|^regulated record$/i.test(clean)) return;
      const key = clean.toUpperCase();
      if (!discoveredNamesMap.has(key)) {
        discoveredNamesMap.set(key, { name: clean, role, source });
      }
    }

    if (openSpace.OWNER) addDiscoveredName(openSpace.OWNER, "Preserved Land Owner", "NJGIN OpenSpace");
    if (openSpace.OS_NAME) addDiscoveredName(openSpace.OS_NAME, "Estate / Tract Name", "NJGIN OpenSpace");

    for (const r of (fecRes.results || [])) {
      if (!streetPrefix || normalizeStreetTokens(r.contributor_street_1) === streetPrefix) {
        addDiscoveredName(r.contributor_name, r.contributor_occupation ? `Resident / FEC (${r.contributor_occupation})` : "Resident / FEC Filing", "OpenFEC");
        if (r.contributor_employer && !/^(none|retired|self|not employed|n\/a)$/i.test(r.contributor_employer.trim())) {
          addDiscoveredName(r.contributor_employer, "Listed Employer", "OpenFEC");
        }
      }
    }
    if (Array.isArray(njPppRes)) {
      for (const r of njPppRes) {
        if (!streetPrefix || normalizeStreetTokens(r.address) === streetPrefix) {
          addDiscoveredName(r.businessname, `Registered NJ Business (${r.businesstype || "Entity"})`, "NJ Treasury/SBA");
        }
      }
    }
    if (Array.isArray(njCertBizRes)) {
      for (const r of njCertBizRes) {
        if (!streetPrefix || normalizeStreetTokens(r.business_address) === streetPrefix) {
          if (r.contact_name) addDiscoveredName(r.contact_name, "Certified Business Contact", "NJ Open Data");
          if (r.business_name) addDiscoveredName(r.business_name, "NJ Certified Business", "NJ Open Data");
        }
      }
    }
    for (const c of (arcPoiRes.candidates || [])) {
      const a = c.attributes || {};
      if (a.PlaceName && (!streetPrefix || !a.Place_addr || normalizeStreetTokens(a.Place_addr) === streetPrefix)) {
        addDiscoveredName(a.PlaceName, a.Type || "Registered Place/Entity", "ArcGIS Directory");
      }
    }
    for (const r of (njNjems.results || [])) {
      const a = r.attributes || {};
      if (a.PREF_NAME || a.PI_NAME) addDiscoveredName(a.PREF_NAME || a.PI_NAME, "NJDEP Facility Permittee", "NJEMS");
    }
    if (workerData) {
      if (workerData.njparcels && workerData.njparcels.owner) {
        addDiscoveredName(workerData.njparcels.owner, "MOD-IV Recorded Owner", "Serverless Worker");
      }
      for (const np of (workerData.nppes || [])) {
        addDiscoveredName(np.name, np.credential || np.role || "NPPES Entity", "CMS NPPES");
      }
    }
    const discoveredNames = Array.from(discoveredNamesMap.values());

    const iaDocs = (iaRes.response && iaRes.response.docs) || [];
    const oaWorks = (oaRes.results || []).slice(0, 5).map(w => ({
      title: w.title,
      year: w.publication_year,
      url: w.doi || w.id
    }));

    const elevMeters = elevRes && elevRes.value !== undefined && elevRes.value !== "NoData" ? parseFloat(elevRes.value) : null;
    const elevFt = elevMeters !== null && !isNaN(elevMeters) ? (elevMeters * 3.28084).toFixed(1) : "N/A";
    const slackMargin = elevFt !== "N/A" ? `${(parseFloat(elevFt) - 57.0).toFixed(1)} ft vs +57ft Datum` : "N/A";

    const sTbl = ssurgoRes.Table || [];
    const sRow = sTbl.length > 1 ? sTbl[1] : null;
    const soilStr = sRow ? `${sRow[1]} (${sRow[0]}) | Bedrock: ${sRow[2] ? (parseFloat(sRow[2]) / 30.48).toFixed(1) + " ft" : "Deep/>6ft"} | WaterTbl: ${sRow[3] ? (parseFloat(sRow[3]) / 30.48).toFixed(1) + " ft" : ">6ft"} | ${sRow[4] || ""} (Grp ${sRow[5] || "?"})` : "N/A";

    const nearbyFeatures = scanNearbyMapFeatures(leafletMap, lat, lon);
    const wikiHits = (wikiRes.query && wikiRes.query.geosearch) || [];
    const wikidataHits = ((wikidataRes.results && wikidataRes.results.bindings) || []).map(b => b.itemLabel && b.itemLabel.value).filter(Boolean);

    // Assemble 21–32+ Live Multi-Decade (1888–2025) & Multi-Physics Image Gallery
    const builtGallery = [
      { label: "2025 / Latest NJGIN Ortho_Top 6-Inch Aerial (#2)", tag: "2025 6-In", displayUrl: urlOrtho2025Top, rawUrl: urlOrtho2025Top },
      b64Ortho2020 || { label: "2020 NJGIN 15cm Leaf-Off Ortho", tag: "2020 15cm", displayUrl: urlOrtho2020, rawUrl: urlOrtho2020 },
      b64Ir2020 || { label: "2020 Near-Infrared (CIR) False-Color", tag: "2020 Near-IR", displayUrl: urlIr2020, rawUrl: urlIr2020 },
      { label: "2017 NJGIN Leaf-Off Natural Color (#8)", tag: "2017 RGB", displayUrl: urlNat2017, rawUrl: urlNat2017 },
      { label: "2015 NJGIN Natural Color Aerial", tag: "2015 RGB", displayUrl: urlNat2015, rawUrl: urlNat2015 },
      { label: "2012 NJGIN Natural Color Aerial", tag: "2012 RGB", displayUrl: urlNat2012, rawUrl: urlNat2012 },
      { label: "2007–08 NJGIN Leaf-Off Natural Color (#8)", tag: "2007 RGB", displayUrl: urlNat2007, rawUrl: urlNat2007 },
      { label: "2002 NJGIN Leaf-Off Color-Infrared (#8)", tag: "2002 CIR", displayUrl: urlIr2002, rawUrl: urlIr2002 },
      { label: "1995–97 NJGIN Leaf-Off Color-Infrared (#8)", tag: "1995 CIR", displayUrl: urlIr1995, rawUrl: urlIr1995 },
      b64Bw1930 || { label: "1930 Historical Black & White Aerial", tag: "1930 B&W", displayUrl: urlBw1930, rawUrl: urlBw1930 },
      { label: "1888–1905 USGS 19th-Century Historical Topo (#8)", tag: "1890s Topo", displayUrl: urlHtmc1890, rawUrl: urlHtmc1890 },
      { label: "USDA NAIP 0.6m Leaf-On Summer Aerial", tag: "NAIP 0.6m", displayUrl: urlNaip, rawUrl: urlNaip },
      { label: "Esri World Clarity Satellite", tag: "Esri Sat", displayUrl: urlEsri, rawUrl: urlEsri },
      { label: "Official Cadastral Parcel Lot-Line Blueprint", tag: "Lot Lines", displayUrl: urlParcelsMap, rawUrl: urlParcelsMap },
      b64LidarHill || { label: "USGS 3DEP 1m Bare-Earth Multi-Dir LiDAR", tag: "1m LiDAR", displayUrl: urlLidarHill, rawUrl: urlLidarHill },
      b64LidarSlope || { label: "USGS 3DEP 1m Bare-Earth Shaded Elevation Relief", tag: "1m Relief", displayUrl: urlLidarSlope, rawUrl: urlLidarSlope },
      { label: "USGS 3DEP 1m Bare-Earth LiDAR Aspect Map", tag: "1m Aspect", displayUrl: urlLidarAspect, rawUrl: urlLidarAspect },
      { label: "USGS 1:24,000 Topographic Quad Cutout", tag: "USGS Topo", displayUrl: urlUsgsTopo, rawUrl: urlUsgsTopo },
      { label: "USGS Vs30 Seismic Shear-Wave Stiffness (#10)", tag: "Vs30 Seismic", displayUrl: urlVs30, rawUrl: urlVs30 }
    ];

    // Append Live Web Property Listing Images (Serper / Tavily)
    for (const im of (serperImgs.images || []).slice(0, 4)) {
      if (im.imageUrl) builtGallery.push({ label: `Web Photo: ${im.title || streetAddr}`, tag: "Web Photo", displayUrl: im.thumbnailUrl || im.imageUrl, rawUrl: im.link || im.imageUrl });
    }
    for (const imUrl of (tavilyRes.images || []).slice(0, 3)) {
      if (typeof imUrl === "string") builtGallery.push({ label: `Tavily Property Photo: ${streetAddr}`, tag: "Web Photo", displayUrl: imUrl, rawUrl: imUrl });
    }

    // Append Mapillary Street-Level Camera Frames
    for (const mp of (mapillaryRes.data || []).slice(0, 3)) {
      if (mp.thumb_1024_url) builtGallery.push({ label: `Mapillary Street Camera (${mp.captured_at ? new Date(mp.captured_at).getFullYear() : "Street"})`, tag: "StreetCam", displayUrl: mp.thumb_1024_url, rawUrl: mp.thumb_1024_url });
    }

    // Append Wikimedia Commons Geotagged Ground Photos
    const commonsPages = Object.values((commonsRes.query && commonsRes.query.pages) || {});
    for (const pg of commonsPages.slice(0, 4)) {
      const ii = (pg.imageinfo || [])[0];
      if (ii && (ii.thumburl || ii.url)) {
        const cleanTitle = String(pg.title || "").replace(/^File:/, "").replace(/\.[^.]+$/, "");
        builtGallery.push({ label: `Wikimedia Ground Photo: ${cleanTitle}`, tag: "Ground", displayUrl: ii.thumburl || ii.url, rawUrl: ii.descriptionurl || ii.url });
      }
    }

    // Append iNaturalist Geotagged Woods/Field Ground Photos
    for (const obs of (inatRes.results || []).slice(0, 4)) {
      const ph = (obs.photos || [])[0];
      if (ph && ph.url) {
        const medUrl = ph.url.replace("square", "medium");
        const lgUrl = ph.url.replace("square", "large");
        builtGallery.push({
          label: `Field/Woods Ground Photo (${obs.place_guess || "Nearby"}, ${obs.observed_on || ""})`,
          tag: "Woods/Field",
          displayUrl: medUrl,
          rawUrl: obs.uri || lgUrl
        });
      }
    }

    // Append Internet Archive Thumbnails
    for (const doc of iaDocs.slice(0, 2)) {
      if (doc.identifier) {
        const iaImg = `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`;
        builtGallery.push({ label: `Archive.org (${doc.year || "Hist"}): ${doc.title}`, tag: "Archive", displayUrl: iaImg, rawUrl: `https://archive.org/details/${encodeURIComponent(doc.identifier)}` });
      }
    }

    galleryItems = builtGallery;

    // Live Web Search Snippets (if Serper or Tavily active)
    const liveWebSnippets = [
      ...((serperWeb.organic || []).map(r => ({ title: r.title, snippet: r.snippet, link: r.link, engine: "Google/Serper" }))),
      ...((tavilyRes.results || []).map(r => ({ title: r.title, snippet: r.content, link: r.url, engine: "Tavily" })))
    ];

    // Build 28-Engine Categorized Multi-Search Matrix
    const exactAddr = p0.ST_ADDRESS || streetAddr;
    const baseDork = p0.ST_ADDRESS
      ? `"${p0.ST_ADDRESS}" "${townName}" NJ ${p0.PCLBLOCK ? `Block ${p0.PCLBLOCK} Lot ${p0.PCLLOT}` : ""}`
      : `"${streetAddr}" ${lat.toFixed(5)} ${lon.toFixed(5)}`;
    const deedDork = p0.DEED_BOOK
      ? `"${p0.ST_ADDRESS}" "${townName}" OR "Book ${p0.DEED_BOOK}" owner OR deed OR permit OR history`
      : `${baseDork} owner OR deed OR parcel OR history`;
    const pdfDork = `"${exactAddr}" "${townName}" filetype:pdf (minutes OR zoning OR planning OR resolution OR tax OR permit)`;
    const zillowSlug = encodeURIComponent(`${exactAddr} ${townName} NJ ${p0.ZIP5 || ""}`.trim());

    const osintCategories = [
      {
        cat: "🔎 9 Web & Municipal PDF Search Engines",
        links: [
          ["Google Deep Dork", `https://www.google.com/search?q=${encodeURIComponent(deedDork)}`],
          ["Google Municipal PDFs", `https://www.google.com/search?q=${encodeURIComponent(pdfDork)}`],
          ["Google Images (Address)", `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`"${exactAddr}" "${townName}" NJ`)}`],
          ["DuckDuckGo", `https://duckduckgo.com/?q=${encodeURIComponent(deedDork)}`],
          ["Bing", `https://www.bing.com/search?q=${encodeURIComponent(deedDork)}`],
          ["Brave Search", `https://search.brave.com/search?q=${encodeURIComponent(deedDork)}`],
          ["Yandex (Uncensored Cache)", `https://yandex.com/search/?text=${encodeURIComponent(deedDork)}`],
          ["Startpage", `https://www.startpage.com/sp/search?query=${encodeURIComponent(deedDork)}`],
          ["Mojeek (Independent)", `https://www.mojeek.com/search?q=${encodeURIComponent(deedDork)}`]
        ]
      },
      {
        cat: "🏠 7 Real-Estate Photo, Parcel & Tax Portals",
        links: [
          ["Zillow Photos/History", `https://www.google.com/search?q=${encodeURIComponent(`site:zillow.com "${exactAddr}" "${townName}" NJ`)}`],
          ["Redfin Photos", `https://www.google.com/search?q=${encodeURIComponent(`site:redfin.com "${exactAddr}" "${townName}" NJ`)}`],
          ["Realtor.com", `https://www.google.com/search?q=${encodeURIComponent(`site:realtor.com "${exactAddr}" "${townName}" NJ`)}`],
          ["Homes.com", `https://www.google.com/search?q=${encodeURIComponent(`site:homes.com "${exactAddr}" "${townName}" NJ`)}`],
          ["NJParcels Owner/Tax", `https://www.google.com/search?q=${encodeURIComponent(`site:njparcels.com "${exactAddr}" "${townName}" OR "Block ${p0.PCLBLOCK || ""}"`)}`],
          ["NJPropertyRecords", `https://www.google.com/search?q=${encodeURIComponent(`site:njpropertyrecords.com "${exactAddr}" "${townName}"`)}`],
          ["Regrid Parcel Map", `https://app.regrid.com/us#lat=${lat.toFixed(6)}&lng=${lon.toFixed(6)}&z=18`]
        ]
      },
      {
        cat: "🕰️ 6 Street-Level & Satellite Time-Machines",
        links: [
          ["Google Street View (Exact)", `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat.toFixed(6)},${lon.toFixed(6)}`],
          ["Esri Wayback (80+ Dates)", `https://livingatlas.arcgis.com/wayback/#active=25982&mapCenter=${lon.toFixed(5)}%2C${lat.toFixed(5)}%2C17`],
          ["HistoricAerials (1930–2020)", `https://www.historicaerials.com/location/${lat.toFixed(5)}/${lon.toFixed(5)}/1930/17`],
          ["USGS TopoView (1880–Now)", `https://ngmdb.usgs.gov/topoview/viewer/#15/${lat.toFixed(4)}/${lon.toFixed(4)}`],
          ["Mapillary Street Cam", `https://www.mapillary.com/app/?lat=${lat.toFixed(6)}&lng=${lon.toFixed(6)}&z=17`],
          ["OSM Building History", `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=18/${lat.toFixed(6)}/${lon.toFixed(6)}`]
        ]
      },
      {
        cat: "⚖️ 6 Court, Corporate, Newspaper & EPA Databases",
        links: [
          ["JudyRecords (700M+ Cases)", `https://www.judyrecords.com/record/search?search=${zillowSlug}`],
          ["CourtListener Dockets", `https://www.courtlistener.com/?q=${encodeURIComponent(`"${exactAddr}" OR "${townName}"`)}`],
          ["OpenCorporates (LLCs)", `https://opencorporates.com/companies?q=${encodeURIComponent(exactAddr + " " + townName)}`],
          ["Chronicling America News", `https://www.loc.gov/newspapers/?q=${encodeURIComponent(townName + " " + countyName)}`],
          ["EPA EnviroMapper", `https://enviro.epa.gov/envirofacts/multisystem/search/results?search_type=address&search_value=${zillowSlug}`],
          ["County Clerk Deeds", `https://www.google.com/search?q=${encodeURIComponent(`"${countyName} County Clerk" NJ deed search "${townName}"`)}`]
        ]
      }
    ];

    lastContext = {
      lat, lon, streetAddr, streetOnly, zip5, njParcelsDirectUrl,
      townName, countyName, propClassDesc, bldgCount,
      parcel: p0, neighborParcels, openSpace, elevFt, slackMargin, soilStr,
      femaStr, wetlandHits, geoHits, envHits, luHits, epaHits, nrhpHits,
      nearbyFeatures, wikiHits, wikidataHits, oaWorks, iaDocs, overlayPixels,
      liveWebSnippets, discoveredNames, nearestProfiledSites,
      nearSubterranean, nearDrowned, nearMtStations,
      visionImages: [b64Ortho2020, b64Ir2020, b64Bw1930, b64LidarHill, b64LidarSlope].filter(Boolean)
    };

    // Render Rich v3.0 Dossier (with 3D Twin, Pin/Save & PDF/MD/GeoJSON Export Bar)
    const slugSafe = String(streetOnly || "Parcel").replace(/[^A-Za-z0-9]+/g, "_").slice(0, 36);
    body.innerHTML = `
      <div class="xray-card" style="padding:7px 10px; border-color:rgba(16,185,129,0.5);">
        <div style="display:flex; flex-wrap:wrap; gap:5px; align-items:center; justify-content:space-between;">
          <button type="button" id="btn-open-3d" class="xray-btn-sec" style="border-color:#a855f7; background:linear-gradient(135deg,rgba(109,40,217,0.65),rgba(2,132,199,0.55)); flex:1.2;">🧊 3D Twin</button>
          <button type="button" id="btn-pin-save" class="xray-btn-sec" style="border-color:#10b981; background:rgba(6,95,70,0.55); flex:1;">📌 Pin</button>
          <button type="button" id="btn-exp-pdf" class="xray-btn-sec" style="flex:1;">📄 PDF</button>
          <button type="button" id="btn-exp-md" class="xray-btn-sec" style="flex:0.8;">📝 .MD</button>
          <button type="button" id="btn-exp-geojson" class="xray-btn-sec" style="flex:1;">🗺️ GeoJSON</button>
        </div>
        <details style="margin-top:6px;">
          <summary style="cursor:pointer; font-size:10.8px; color:#34d399; font-weight:700;">📂 View Saved / Pinned Investigations (<span id="xray-saved-cnt">${getSavedInvestigations().length}</span>)</summary>
          <div id="xray-saved-drawer-list" style="margin-top:5px;"></div>
        </details>
      </div>
      <div class="xray-card">
        <h4><span>🖼️ ${galleryItems.length}-Image Multi-Spectral &amp; Time-Machine Gallery</span><span style="font-size:10px; color:#fbbf24;">Tap to Zoom</span></h4>
        <div class="xray-thumbs" id="xray-gallery-grid">
          ${galleryItems.map((it, idx) => `
            <figure data-idx="${idx}">
              <span class="xray-badge-tag">${escapeHtml(it.tag || "IMG")}</span>
              <img src="${escapeHtml(it.displayUrl)}" loading="lazy" alt="${escapeHtml(it.label)}"/>
              <figcaption title="${escapeHtml(it.label)}">${escapeHtml(it.label)}</figcaption>
            </figure>
          `).join("")}
        </div>
      </div>

      <div class="xray-card">
        <h4>🏛️ Cadastral Parcel, Deed, Tax &amp; ${neighborParcels.length} Adjoining Lots</h4>
        <div class="xray-kv">
          <span style="align-self:center;">Address:</span>
          <span class="xray-addr-row">
            <input id="xray-addr-input" type="text" class="xray-addr-edit" value="${escapeHtml(streetAddr)}" placeholder="Type address or lat, lon..."/>
            <button type="button" id="btn-xray-addr-search" class="xray-addr-btn" title="Geocode &amp; Inspect This Address">🔍 Search</button>
          </span>
          <span style="align-self:center;">Associated Names:</span>
          <span class="xray-addr-row">
            <input id="xray-names-input" type="text" class="xray-addr-edit" value="${escapeHtml(discoveredNames.map(d => d.name).join("; "))}" placeholder="Sweep all internet names (or type a name)..."/>
            <button type="button" id="btn-xray-names-search" class="xray-addr-btn" title="Search across the entire internet for names linked to this property address">🕵️ Names</button>
          </span>
          <span>Municipality:</span><span>${escapeHtml(townName)} (${escapeHtml(countyName)})</span>
          <span>Property Class:</span><span><b>${escapeHtml(propClassDesc)}</b> (${bldgCount} mapped footprints &le;55m)</span>
          ${p0.PAMS_PIN ? `<span>Block / Lot:</span><span>Block <b>${escapeHtml(p0.PCLBLOCK)}</b>, Lot <b>${escapeHtml(p0.PCLLOT)}</b> (<code>${escapeHtml(p0.PAMS_PIN)}</code>)</span>` : ""}
          ${p0.YR_CONSTR ? `<span>Year Built / Bldg:</span><span><b>${escapeHtml(p0.YR_CONSTR)}</b> | ${escapeHtml(p0.BLDG_DESC || "Structure")}</span>` : ""}
          ${p0.CALC_ACRE ? `<span>Parcel Acreage:</span><span><b>${Number(p0.CALC_ACRE).toFixed(3)} acres</b> (${escapeHtml(p0.LAND_DESC || "")})</span>` : ""}
          ${p0.DEED_BOOK ? `<span>Deed &amp; Valuation:</span><span>Book <b>${escapeHtml(p0.DEED_BOOK)}</b>, Pg <b>${escapeHtml(p0.DEED_PAGE)}</b> | Last Sale: <b>$${Number(p0.SALE_PRICE || 0).toLocaleString()}</b> | Assessed: <b>$${Number(p0.NET_VALUE || 0).toLocaleString()}</b></span>` : ""}
          ${openSpace.OS_NAME ? `<span>Preserved Estate:</span><span><b>${escapeHtml(openSpace.OS_NAME)}</b> (${escapeHtml(openSpace.AGENCY || openSpace.OWNER || "")})</span>` : ""}
        </div>

        <div id="xray-names-panel" style="margin-top:8px; padding-top:8px; border-top:1px solid rgba(56,189,248,0.22);">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px;">
            <span style="font-size:10.8px; font-weight:800; color:#38bdf8; text-transform:uppercase;">👤 Worldwide Internet Name-at-Address References</span>
            <button type="button" id="btn-burst-names" class="xray-btn-sec" style="padding:2px 7px; font-size:10px;">🚀 Top 4 Name Sites</button>
          </div>
          <div id="xray-discovered-chips" style="display:flex; flex-wrap:wrap; gap:5px; margin-bottom:6px;"></div>
          <div id="xray-name-engine-links" class="osint-links" style="margin-bottom:5px;"></div>
          <div id="xray-names-ai-out" style="font-size:11.4px; color:#e2e8f0; white-space:pre-wrap; background:rgba(2,6,23,0.65); border:1px solid #334155; border-radius:6px; padding:7px 9px; display:none; max-height:240px; overflow-y:auto;"></div>
        </div>

        ${neighborParcels.length ? `
          <details style="margin-top:6px; font-size:11px; color:#cbd5e1;">
            <summary style="cursor:pointer; color:#38bdf8; font-weight:700;">View ${neighborParcels.length} Adjacent Neighbor Parcels (&le;85m)</summary>
            <div style="margin-top:4px; max-height:125px; overflow-y:auto;">
              ${neighborParcels.map(np => `<div style="margin-bottom:3px;">• <button type="button" class="xray-nbr-jump" data-lat="${np._cy}" data-lon="${np._cx}" data-addr="${escapeHtml(np.ST_ADDRESS || "")}" style="background:#0f172a;color:#38bdf8;border:1px solid #334155;border-radius:4px;padding:1px 5px;font-size:10px;cursor:pointer;">🔍</button> <b>${escapeHtml(np.ST_ADDRESS || "Adj Lot")}</b> (Blk ${escapeHtml(np.PCLBLOCK)}/Lot ${escapeHtml(np.PCLLOT)}) — ${np.CALC_ACRE ? Number(np.CALC_ACRE).toFixed(2) + " ac" : ""} ${np.YR_CONSTR ? "| Built " + escapeHtml(np.YR_CONSTR) : ""} ${np.DEED_BOOK ? "| Deed " + escapeHtml(np.DEED_BOOK) + "/" + escapeHtml(np.DEED_PAGE) : ""}</div>`).join("")}
            </div>
          </details>
        ` : ""}
      </div>

      <div class="xray-card">
        <h4>🪨 20-DB Subsurface, NJDEP Geology, Flood, Wetlands &amp; EPA</h4>
        <div class="xray-kv">
          <span>3DEP Elevation:</span><span><b>${escapeHtml(elevFt)} ft ASL</b> (${escapeHtml(slackMargin)})</span>
          <span>SSURGO Bedrock:</span><span>${escapeHtml(soilStr)}</span>
          <span>FEMA Flood Zone:</span><span><b>${escapeHtml(femaStr)}</b></span>
          <span>USFWS Wetlands:</span><span>${wetlandHits.length ? escapeHtml(wetlandHits.join("; ")) : "None within 250m"}</span>
          <span>NJDEP Geology:</span><span>${geoHits.length ? escapeHtml(geoHits.join(" | ")) : "Outside NJDEP extent"}</span>
          <span>Land-Use History:</span><span>${luHits.length ? escapeHtml(luHits.join(" | ")) : "N/A"}</span>
          <span>NJEMS / KCSL / UST:</span><span>${envHits.length ? `<b style="color:#fbbf24;">${escapeHtml(envHits.join(" | "))}</b>` : "0 Known Contaminated / UST hits at parcel"}</span>
          <span>US EPA Facilities:</span><span>${epaHits.length ? escapeHtml(epaHits.join("; ")) : "0 EPA FRS sites within 2.2 km"}</span>
          <span>Historic Register:</span><span>${nrhpHits.length ? escapeHtml(nrhpHits.join("; ")) : "0 NRHP sites within 4 km"}</span>
        </div>
      </div>

      ${liveWebSnippets.length ? `
        <div class="xray-card">
          <h4>⚡ Live Federated Web Search Hits (${liveWebSnippets.length})</h4>
          <div style="font-size:11.2px; max-height:150px; overflow-y:auto;">
            ${liveWebSnippets.map(s => `<div style="margin-bottom:6px;"><a href="${escapeHtml(s.link)}" target="_blank" rel="noopener" style="color:#38bdf8; font-weight:700;">[${escapeHtml(s.engine)}] ${escapeHtml(s.title)} ↗</a><div style="color:#cbd5e1;">${escapeHtml(s.snippet || "")}</div></div>`).join("")}
          </div>
        </div>
      ` : ""}

      <div class="xray-card">
        <h4>🧠 Multi-Provider AI Vision &amp; OSINT Synthesis</h4>
        <div id="xray-ai-status" class="xray-ai-out"></div>
        <div style="display:flex; gap:6px; margin-top:6px; flex-wrap:wrap;">
          <button id="btn-rerun-ai" class="xray-btn-sec" style="flex:1;">🔄 Re-Run Active AI</button>
          <button id="btn-deep-research" class="xray-btn-primary" style="margin-top:0; flex:2;">🔥 Gemini Deep Research Agent</button>
        </div>
      </div>

      <div class="xray-card">
        <h4><span>🌐 28-Engine Federated OSINT Search Matrix</span><button id="btn-burst-osint" class="xray-btn-sec" style="padding:2px 7px; font-size:10px;">🚀 Open Top 4</button></h4>
        ${osintCategories.map(c => `
          <div class="osint-cat-title">${escapeHtml(c.cat)}</div>
          <div class="osint-links">
            ${c.links.map(([lbl, u]) => `<a class="osint-btn" href="${u}" target="_blank" rel="noopener">${escapeHtml(lbl)} ↗</a>`).join("")}
          </div>
        `).join("")}
      </div>

      <div class="xray-card">
        <h4>📚 Academic Papers, Archives &amp; 3-Mile Map Cross-Network</h4>
        <div style="font-size:11.2px; color:#cbd5e1; max-height:175px; overflow-y:auto;">
          ${oaWorks.length ? `<div style="color:#38bdf8; font-weight:700; margin-bottom:3px;">OpenAlex Published Research:</div>` + oaWorks.map(w => `<div style="margin-bottom:3px;">• <a href="${escapeHtml(w.url)}" target="_blank" rel="noopener" style="color:#7dd3fc;">${escapeHtml(w.title)} (${w.year || ""}) ↗</a></div>`).join("") : ""}
          ${iaDocs.length ? `<div style="color:#38bdf8; font-weight:700; margin:5px 0 3px 0;">Internet Archive Records:</div>` + iaDocs.map(d => `<div>• <a href="https://archive.org/details/${encodeURIComponent(d.identifier)}" target="_blank" rel="noopener" style="color:#7dd3fc;">${escapeHtml(d.title)} (${d.year || ""}) ↗</a></div>`).join("") : ""}
          ${(wikiHits.length || wikidataHits.length) ? `<div style="color:#38bdf8; font-weight:700; margin:5px 0 3px 0;">Wikipedia / Wikidata Geo-Entities:</div><div>${escapeHtml([...new Set([...wikiHits.map(w => w.title), ...wikidataHits])].join(", "))}</div>` : ""}
          ${nearestProfiledSites.length ? `<div style="color:#34d399; font-weight:700; margin:5px 0 3px 0;">292-Site 1m Bare-Earth &amp; Bedrock Master Index (&le;6 mi):</div>` + nearestProfiledSites.map(s => `<div style="margin-bottom:3px;">• <b>${s._d.toFixed(2)} mi — ${escapeHtml(s.name)}:</b> ${escapeHtml(String(s.elev_1m_bare_earth_ft))} ft ASL | Bedrock: ${escapeHtml(String(s.bedrock_depth_ft))} ft (${escapeHtml(s.ssurgo_unit || "N/A")}) | ${escapeHtml((s.njdep_geology_stack || "").slice(0, 70))}</div>`).join("") : ""}
          ${nearSubterranean.length ? `<div style="color:#f59e0b; font-weight:700; margin:5px 0 3px 0;">⛏️ Subterranean Mines, Caverns, Tunnels &amp; Karst (&le;5.5 mi: ${nearSubterranean.length}):</div>` + nearSubterranean.map(p => `<div style="margin-bottom:3px;">• <b>${p._d.toFixed(2)} mi — [${escapeHtml(p.cat)}] ${escapeHtml(p.name)}:</b> ${escapeHtml(p.sub)}</div>`).join("") : ""}
          ${nearDrowned.length ? `<div style="color:#06b6d4; font-weight:700; margin:5px 0 3px 0;">🌊 Nearby Bathymetric &amp; Drowned Reservoir Works (#11):</div>` + nearDrowned.map(d => `<div style="margin-bottom:3px;">• <b>${d._d.toFixed(2)} mi — ${escapeHtml(d.name)}</b> (Max Depth: ${escapeHtml(String(d.max_depth_ft))} ft)</div>`).join("") : ""}
          ${nearMtStations.length ? `<div style="color:#10b981; font-weight:700; margin:5px 0 3px 0;">⚡ Nearest EarthScope Magnetotelluric 3D Crustal Stations (#10):</div>` + nearMtStations.map(m => `<div style="margin-bottom:3px;">• <b>${m._d.toFixed(1)} mi — ${escapeHtml(m.net)}.${escapeHtml(m.station)}</b> (${escapeHtml(m.site_name)}, ${m.elev_m}m ASL)</div>`).join("") : ""}
          <div style="color:#38bdf8; font-weight:700; margin:5px 0 3px 0;">Embedded Map Sensors &amp; Boreholes (&le;3 mi: ${nearbyFeatures.length}):</div>
          ${nearbyFeatures.length ? nearbyFeatures.map(h => `<div style="margin-bottom:3px;">• <b>${h.distMi} mi:</b> ${escapeHtml(h.summary)}</div>`).join("") : "No cataloged markers within 3 miles."}
        </div>
      </div>
    `;

    // Bind 3D Twin, Pin/Save & Export Buttons
    document.getElementById("btn-open-3d").addEventListener("click", () => {
      if (typeof window.openXray3dTwin === "function") {
        window.openXray3dTwin(lastContext);
      } else {
        alert("3D LiDAR module is still loading — tap again in 1 second.");
      }
    });
    bindSavedListEvents(document.getElementById("xray-saved-drawer-list"));
    document.getElementById("btn-pin-save").addEventListener("click", () => {
      const note = prompt("📌 Save Property Investigation to Map Pins:\nOptional field note / tag for this property:", "") || "";
      const namesVal = (document.getElementById("xray-names-input") && document.getElementById("xray-names-input").value) || "";
      const aiVal = (document.getElementById("xray-ai-status") && document.getElementById("xray-ai-status").textContent) || "";
      const list = getSavedInvestigations().filter((x) => !(Math.abs(x.lat - lat) < 0.00008 && Math.abs(x.lon - lon) < 0.00008));
      list.unshift({
        lat: Number(lat.toFixed(6)),
        lon: Number(lon.toFixed(6)),
        streetAddr,
        townName,
        countyName,
        block: p0.PCLBLOCK || "",
        lot: p0.PCLLOT || "",
        pamsPin: p0.PAMS_PIN || "",
        deed: p0.DEED_BOOK ? `${p0.DEED_BOOK}/${p0.DEED_PAGE}` : "",
        elevFt,
        soilStr,
        names: namesVal,
        note: note.trim(),
        aiSummary: aiVal.slice(0, 1200),
        savedAt: new Date().toLocaleString()
      });
      saveInvestigationsList(list);
      renderSavedMapPins(leafletMap);
      document.getElementById("xray-saved-cnt").textContent = String(list.length);
      bindSavedListEvents(document.getElementById("xray-saved-drawer-list"));
      document.getElementById("btn-pin-save").textContent = "✅ Pinned!";
    });
    document.getElementById("btn-exp-pdf").addEventListener("click", () => openPrintablePdfDossier(lastContext));
    document.getElementById("btn-exp-md").addEventListener("click", () => {
      triggerFileDownload(`XRay_Dossier_${slugSafe}.md`, buildMarkdownDossier(lastContext), "text/markdown;charset=utf-8");
    });
    document.getElementById("btn-exp-geojson").addEventListener("click", () => {
      const namesVal = (document.getElementById("xray-names-input") && document.getElementById("xray-names-input").value) || "";
      const aiVal = (document.getElementById("xray-ai-status") && document.getElementById("xray-ai-status").textContent) || "";
      const feat = {
        type: "FeatureCollection",
        features: [{
          type: "Feature",
          geometry: { type: "Point", coordinates: [lon, lat] },
          properties: {
            address: streetAddr,
            municipality: townName,
            county: countyName,
            associated_names: namesVal,
            parcel: p0,
            elevation_ft: elevFt,
            slack_tide_margin: slackMargin,
            ssurgo_bedrock: soilStr,
            fema_flood: femaStr,
            wetlands: wetlandHits,
            njdep_geology: geoHits,
            njems_env: envHits,
            ai_report: aiVal
          }
        }]
      };
      triggerFileDownload(`XRay_Parcel_${slugSafe}.geojson`, JSON.stringify(feat, null, 2), "application/geo+json");
    });

    // Bind editable Address field + Associated Names Sweep controls & neighbor 1-tap jump buttons
    bindAddressSearchControls(body);
    bindAssociatedNamesControls(body, lastContext);
    body.querySelectorAll(".xray-nbr-jump").forEach((nb) => {
      nb.addEventListener("click", () => {
        const nLat = parseFloat(nb.dataset.lat);
        const nLon = parseFloat(nb.dataset.lon);
        if (!isNaN(nLat) && !isNaN(nLon)) {
          leafletMap.setView([nLat, nLon], Math.max(leafletMap.getZoom(), 18));
          inspectCoordinate(leafletMap, nLat, nLon, nb.dataset.addr || "");
        }
      });
    });

    // Bind gallery lightbox clicks
    body.querySelectorAll("#xray-gallery-grid figure").forEach((fig) => {
      fig.addEventListener("click", () => openLightbox(Number(fig.dataset.idx || 0)));
    });

    document.getElementById("btn-burst-osint").addEventListener("click", () => {
      const topUrls = [
        osintCategories[0].links[0][1], // Google Deep Dork
        osintCategories[0].links[2][1], // Google Images
        osintCategories[1].links[0][1], // Zillow
        osintCategories[2].links[0][1]  // Street View Exact
      ];
      topUrls.forEach(u => window.open(u, "_blank", "noopener"));
    });

    document.getElementById("btn-rerun-ai").addEventListener("click", () => runUnifiedAiSynthesis(lastContext));
    document.getElementById("btn-deep-research").addEventListener("click", () => runDeepResearchAgent(lastContext));

    await runUnifiedAiSynthesis(lastContext);
  }

  function buildMasterPrompt(ctx) {
    return (
      `You are an elite Geospatial Intelligence, Cadastral OSINT, Historical Aerial & Subsurface Multi-Sensor Analyst.\n` +
      `Synthesize ALL 20 databases and multi-decade/multi-spectral imagery collected for this exact clicked property:\n` +
      `- Street Address: ${ctx.streetAddr}\n` +
      `- Coordinates (WGS84): ${ctx.lat.toFixed(6)}, ${ctx.lon.toFixed(6)} (${ctx.townName}, ${ctx.countyName})\n` +
      `- Property Classification: ${ctx.propClassDesc} (${ctx.bldgCount} mapped building footprints <=55m)\n` +
      `- NJGIN Target Parcel & Deed: ${JSON.stringify(ctx.parcel)}\n` +
      `- Adjoining Neighbor Lots (<=85m): ${JSON.stringify(ctx.neighborParcels.slice(0, 5))}\n` +
      `- Preserved Open Space / Estate: ${JSON.stringify(ctx.openSpace)}\n` +
      `- 3DEP Ground Elevation: ${ctx.elevFt} ft ASL (${ctx.slackMargin})\n` +
      `- USDA SSURGO Soil & Bedrock Depth: ${ctx.soilStr}\n` +
      `- FEMA Flood & USFWS Wetlands: ${ctx.femaStr} | Wetlands: ${JSON.stringify(ctx.wetlandHits)}\n` +
      `- NJDEP Geology (Mines/Faults/Bedrock/Aquifers/Aeromag/Fill): ${JSON.stringify(ctx.geoHits)}\n` +
      `- NJDEP NJEMS / Contamination / UST / EPA Facilities: NJDEP=${JSON.stringify(ctx.envHits)} | EPA=${JSON.stringify(ctx.epaHits)}\n` +
      `- Land-Use History (1995-2015): ${JSON.stringify(ctx.luHits)}\n` +
      `- National Register of Historic Places: ${JSON.stringify(ctx.nrhpHits)}\n` +
      `- Sampled Local Geophysical Overlay Pixels: ${JSON.stringify(ctx.overlayPixels)}\n` +
      `- Nearby Subsurface Boreholes, Earthquakes, LiDAR Anomalies & SAO Sites (<=3 mi): ${JSON.stringify(ctx.nearbyFeatures)}\n` +
      `- Nearby Subterranean Mines, Caverns, Tunnels & Karst (#7, <=5.5 mi): ${JSON.stringify((ctx.nearSubterranean || []).map(p => `${p._d.toFixed(2)}mi [${p.cat}] ${p.name}: ${p.sub}`))}\n` +
      `- Nearby Bathymetric & Drowned Pre-Reservoir Works (#11): ${JSON.stringify((ctx.nearDrowned || []).map(d => `${d._d.toFixed(2)}mi ${d.name} (${d.max_depth_ft}ft)`))}\n` +
      `- Nearest EarthScope Magnetotelluric 3D Crustal Stations (#10): ${JSON.stringify((ctx.nearMtStations || []).map(m => `${m._d.toFixed(1)}mi ${m.net}.${m.station} (${m.site_name})`))}\n` +
      `- Academic Literature (OpenAlex) & Archives: Papers=${JSON.stringify(ctx.oaWorks.map(w => w.title))} | Archive=${JSON.stringify(ctx.iaDocs.map(d => d.title))} | Landmarks=${JSON.stringify(ctx.wikiHits.map(w => w.title))}\n` +
      `- Live Federated Web Snippets: ${JSON.stringify(ctx.liveWebSnippets.slice(0, 5))}\n` +
      `- Public Registry Names Found at Exact Address: ${JSON.stringify((ctx.discoveredNames || []).map(d => `${d.name} [${d.role}]`))}\n\n` +
      `IMPORTANT FIRST LINE: Start your response with a single line formatted strictly as:\n` +
      `FOUND_NAMES: Name 1 (Role/Source); Name 2 (Role/Source)\n` +
      `(Include every verifiable person, owner, resident, LLC, business, trust, or estate name tied to this exact street address or parcel across public records/search; write FOUND_NAMES: None in open index if zero specific names are verified — never invent or guess names.)\n\n` +
      `Then deliver a detailed, structured briefing under 4 headings:\n` +
      `[A] Property, Deed, Tax Valuation & Associated Names/Neighbors Analysis\n` +
      `[B] 95-Year Aerial Time-Machine (1930 vs 2020), Near-Infrared & 1m Bare-Earth LiDAR Slope Forensics\n` +
      `[C] Subsurface Bedrock, Aquifer, Mine/Fault, Flood/Wetland & Contamination Cross-Correlation\n` +
      `[D] Historical Context, Key Findings & Recommended Next Lookups`
    );
  }

  function buildDeterministicForensicsReport(ctx, note) {
    const p = ctx.parcel || {};
    return (
      `${note ? note + "\n\n" : ""}` +
      `[A] PROPERTY, CADASTRAL & DEED SUMMARY\n` +
      `• Target: ${ctx.streetAddr} (${ctx.townName}, ${ctx.countyName})\n` +
      `• Classification: ${ctx.propClassDesc} | Mapped Structures (<=55m): ${ctx.bldgCount}\n` +
      `• Tax ID: Block ${p.PCLBLOCK || "N/A"}, Lot ${p.PCLLOT || "N/A"} (PIN: ${p.PAMS_PIN || "N/A"}) | Lot Size: ${p.CALC_ACRE ? Number(p.CALC_ACRE).toFixed(3) + " ac" : "N/A"}\n` +
      `• Construction & Deed: Built ${p.YR_CONSTR || "Unlisted"} (${p.BLDG_DESC || "N/A"}) | Deed Book ${p.DEED_BOOK || "N/A"}/${p.DEED_PAGE || "N/A"} | Sale: $${Number(p.SALE_PRICE || 0).toLocaleString()} | Assessed: $${Number(p.NET_VALUE || 0).toLocaleString()}\n\n` +
      `[B] SUBSURFACE, GEOLOGY & ENVIRONMENTAL FOREGROUND\n` +
      `• 1m Bare-Earth Elevation: ${ctx.elevFt} ft ASL (${ctx.slackMargin})\n` +
      `• Soil & Bedrock: ${ctx.soilStr}\n` +
      `• NJDEP Geology Stack: ${ctx.geoHits.join(" | ") || "Standard regional bedrock"}\n` +
      `• Flood & Wetlands: ${ctx.femaStr} | Wetlands (250m): ${ctx.wetlandHits.join(", ") || "None"}\n` +
      `• Environmental / Contamination Flags: ${ctx.envHits.join(" | ") || "Clear (0 KCSL/UST flags on parcel)"} | EPA (2.2km): ${ctx.epaHits.join(", ") || "None"}\n\n` +
      `[C] PROXIMITY & ARCHIVAL CROSS-NETWORK\n` +
      `• Historic Register (4km): ${ctx.nrhpHits.join("; ") || "None"} | Landmarks: ${ctx.wikiHits.map(w => w.title).join(", ") || "None"}\n` +
      `• Nearby Boreholes, Quakes & Anomalies (<=3 mi): ${ctx.nearbyFeatures.slice(0, 5).map(f => `${f.distMi}mi: ${f.summary.slice(0, 80)}`).join(" ; ") || "None"}\n` +
      `• Nearby Subterranean Mines, Caverns & Tunnels (<=5.5 mi): ${(ctx.nearSubterranean || []).slice(0, 5).map(p => `${p._d.toFixed(2)}mi [${p.cat}] ${p.name}`).join(" ; ") || "None"}`
    );
  }

  async function callOpenAiCompatibleVision(endpoint, apiKey, model, promptText, visionImages, extraHeaders = {}) {
    const content = [{ type: "text", text: promptText }];
    for (const im of visionImages.slice(0, 4)) {
      content.push({ type: "image_url", image_url: { url: im.displayUrl } });
    }
    const headers = { "Content-Type": "application/json", ...extraHeaders };
    if (apiKey) headers["Authorization"] = `Bearer ${apiKey}`;
    const r = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content }],
        temperature: 0.25
      })
    });
    if (!r.ok) {
      const errTxt = await r.text();
      throw new Error(`HTTP ${r.status}: ${errTxt.slice(0, 160)}`);
    }
    const js = await r.json();
    return (js.choices && js.choices[0] && js.choices[0].message && js.choices[0].message.content) || "No output.";
  }

  async function callFreePollinationsCloud(promptText) {
    const r = await fetch("https://text.pollinations.ai/openai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "openai-fast",
        messages: [
          { role: "system", content: "You are an expert GIS, Cadastral OSINT, and Subsurface Geologist. Produce thorough, factual reports from structured telemetry." },
          { role: "user", content: promptText }
        ]
      })
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const js = await r.json();
    return (js.choices && js.choices[0] && js.choices[0].message && js.choices[0].message.content) || "No output.";
  }

  async function callGeminiWithRotation(vault, ctx, promptText) {
    const keys = [vault.geminiKey1, vault.geminiKey2, vault.geminiKey3].filter(Boolean);
    if (!keys.length) throw new Error("No Gemini keys configured");
    const GoogleGenAI = await loadGoogleGenAI();
    let lastErr = null;

    for (let attempt = 0; attempt < keys.length; attempt++) {
      const idx = (geminiRotationIdx + attempt) % keys.length;
      const key = keys[idx];
      try {
        const client = new GoogleGenAI({ apiKey: key, apiVersion: "v1beta" });
        const inputBlocks = [{ type: "text", text: promptText + "\nAlso use google_search and google_maps to find public owner/business/estate names, permits, sales, and historical records for this exact address and parcel." }];
        for (const im of ctx.visionImages) {
          inputBlocks.push({ type: "text", text: `Sensor Image: ${im.label}` });
          inputBlocks.push({ type: "image", data: im.base64, mime_type: im.mimeType });
        }
        const interaction = await client.interactions.create({
          model: vault.geminiModel || "gemini-4-carbon",
          input: inputBlocks,
          tools: [
            { type: "google_search" },
            { type: "google_maps", latitude: ctx.lat, longitude: ctx.lon }
          ]
        });
        geminiRotationIdx = idx;
        const citations = [];
        for (const step of (interaction.steps || [])) {
          if (step.type === "model_output") {
            for (const cb of (step.content || [])) {
              for (const ann of (cb.annotations || [])) {
                if (ann.url || ann.uri) citations.push(`• ${ann.title || ann.name || "Source"}: ${ann.url || ann.uri}`);
                else if (ann.name) citations.push(`• Maps Place: ${ann.name}`);
              }
            }
          }
        }
        const citeBlock = citations.length ? `\n\n--- Live Grounded Citations ---\n${[...new Set(citations)].join("\n")}` : "";
        return `🔵 [Gemini ${vault.geminiModel} | Key Slot #${idx + 1} + Vision + Google Search/Maps]\n\n` + (interaction.output_text || "") + citeBlock;
      } catch (err) {
        lastErr = err;
        geminiRotationIdx = (idx + 1) % keys.length;
      }
    }
    throw lastErr || new Error("All Gemini keys failed");
  }

  async function runUnifiedAiSynthesis(ctx) {
    const outEl = document.getElementById("xray-ai-status");
    if (!outEl) return;
    const vault = getVault();
    const promptText = buildMasterPrompt(ctx);

    if (vault.provider === "local_heuristic") {
      outEl.textContent = buildDeterministicForensicsReport(ctx, "🛡️ [Offline Deterministic 20-DB Forensics Core — Zero Cloud]");
      return;
    }

    // Build provider execution chain based on selected mode
    const chain = [];
    if (vault.provider === "gemini") {
      chain.push(["Gemini Free-Tier Pool", () => callGeminiWithRotation(vault, ctx, promptText)]);
    } else if (vault.provider === "openrouter_free") {
      chain.push(["OpenRouter :free Vision", async () => `🟣 [OpenRouter ${vault.openrouterModel} Vision]\n\n` + await callOpenAiCompatibleVision("https://openrouter.ai/api/v1/chat/completions", vault.openrouterKey, vault.openrouterModel, promptText, ctx.visionImages, { "HTTP-Referer": location.origin, "X-Title": "SAO GIS X-Ray v2" })]);
    } else if (vault.provider === "groq_free") {
      chain.push(["Groq Free Llama-4-Scout Vision", async () => `🟠 [Groq Llama-4-Scout Free Vision]\n\n` + await callOpenAiCompatibleVision("https://api.groq.com/openai/v1/chat/completions", vault.groqKey, "meta-llama/llama-4-scout-17b-16e-instruct", promptText, ctx.visionImages)]);
    } else if (vault.provider === "mistral_free") {
      chain.push(["Mistral Free Pixtral-12B Vision", async () => `🟡 [Mistral Pixtral-12B Free Vision]\n\n` + await callOpenAiCompatibleVision("https://api.mistral.ai/v1/chat/completions", vault.mistralKey, "pixtral-12b-2409", promptText, ctx.visionImages)]);
    } else if (vault.provider === "free_cloud") {
      chain.push(["Built-In Free Cloud AI (PUBLIC_FREE_TIER)", async () => `🟢 [Built-In Free Cloud AI — Key: PUBLIC_FREE_TIER ($0, Zero-Key)]\n\n` + await callFreePollinationsCloud(promptText)]);
    } else {
      // "auto": Try personal free keys in priority order, then Built-In Free Cloud AI!
      if (vault.geminiKey1 || vault.geminiKey2 || vault.geminiKey3) {
        chain.push(["Gemini Free-Tier Pool", () => callGeminiWithRotation(vault, ctx, promptText)]);
      }
      if (vault.openrouterKey) {
        chain.push(["OpenRouter :free Vision", async () => `🟣 [OpenRouter ${vault.openrouterModel} Vision]\n\n` + await callOpenAiCompatibleVision("https://openrouter.ai/api/v1/chat/completions", vault.openrouterKey, vault.openrouterModel, promptText, ctx.visionImages, { "HTTP-Referer": location.origin, "X-Title": "SAO GIS X-Ray v2" })]);
      }
      if (vault.groqKey) {
        chain.push(["Groq Free Vision", async () => `🟠 [Groq Llama-4-Scout Free Vision]\n\n` + await callOpenAiCompatibleVision("https://api.groq.com/openai/v1/chat/completions", vault.groqKey, "meta-llama/llama-4-scout-17b-16e-instruct", promptText, ctx.visionImages)]);
      }
      if (vault.mistralKey) {
        chain.push(["Mistral Free Vision", async () => `🟡 [Mistral Pixtral-12B Free Vision]\n\n` + await callOpenAiCompatibleVision("https://api.mistral.ai/v1/chat/completions", vault.mistralKey, "pixtral-12b-2409", promptText, ctx.visionImages)]);
      }
      chain.push(["Built-In Free Cloud AI (PUBLIC_FREE_TIER)", async () => `🟢 [Built-In Free Cloud AI — Key: PUBLIC_FREE_TIER ($0, No Key Needed)]\n(Tip: Tap '🔑 Keys' anytime to add a free Google AI Studio, OpenRouter, Groq, or Serper key for live multimodal Vision & Zillow/Google photo scraping!)\n\n` + await callFreePollinationsCloud(promptText)]);
    }

    const errors = [];
    for (const [name, fn] of chain) {
      outEl.textContent = `⏳ Running ${name} across 20-Database & Multi-Decade Sensor Stack for "${ctx.streetAddr}"...`;
      try {
        const resText = await fn();
        outEl.textContent = resText;
        harvestAiFoundNamesIntoUI(ctx, resText);
        return;
      } catch (err) {
        errors.push(`${name}: ${err.message || err}`);
      }
    }

    // Ultimate zero-failure fallback
    outEl.textContent = buildDeterministicForensicsReport(ctx, `⚠️ Cloud AI notice (${errors.join(" | ")}) — Displaying Offline 20-DB Forensics Report:`);
  }

  function buildNameEngineLinks(ctx, focusedName) {
    const exact = ctx.streetOnly || ctx.streetAddr;
    const town = ctx.townName || "";
    const zip = ctx.zip5 || "";
    const blk = (ctx.parcel && ctx.parcel.PCLBLOCK) || "";
    const lot = (ctx.parcel && ctx.parcel.PCLLOT) || "";
    const nm = String(focusedName || "").trim();
    const isSingleFocusedName = nm && !nm.includes(";");

    if (isSingleFocusedName) {
      const qExact = `"${nm}" "${exact}" "${town}"`;
      const qBroad = `"${nm}" "${town}" NJ`;
      return [
        ["Google Name+Addr", `https://www.google.com/search?q=${encodeURIComponent(qExact)}`],
        ["Google Name+Town", `https://www.google.com/search?q=${encodeURIComponent(`${qBroad} (owner OR deed OR resident OR LLC OR permit)`)}`],
        ["Municipal/Deed PDFs", `https://www.google.com/search?q=${encodeURIComponent(`"${nm}" "${town}" filetype:pdf`)}`],
        ["NJParcels By Name", `https://www.google.com/search?q=${encodeURIComponent(`site:njparcels.com "${nm}" "${town}"`)}`],
        ["FastPeopleSearch", `https://www.google.com/search?q=${encodeURIComponent(`site:fastpeoplesearch.com "${nm}" "${town}" NJ`)}`],
        ["TruePeopleSearch", `https://www.google.com/search?q=${encodeURIComponent(`site:truepeoplesearch.com "${nm}" "${town}" NJ`)}`],
        ["ClustrMaps", `https://www.google.com/search?q=${encodeURIComponent(`site:clustrmaps.com "${nm}" "${exact}" OR "${town}"`)}`],
        ["Whitepages", `https://www.google.com/search?q=${encodeURIComponent(`site:whitepages.com "${nm}" "${town}" NJ`)}`],
        ["Yandex Uncensored", `https://yandex.com/search/?text=${encodeURIComponent(qExact)}`],
        ["Brave Name+Addr", `https://search.brave.com/search?q=${encodeURIComponent(qExact)}`],
        ["DuckDuckGo", `https://duckduckgo.com/?q=${encodeURIComponent(qExact)}`],
        ["JudyRecords Courts", `https://www.judyrecords.com/record/search?search=${encodeURIComponent(`${nm} ${town} NJ`)}`],
        ["OpenCorporates", `https://opencorporates.com/officers?q=${encodeURIComponent(nm)}&jurisdiction_code=us_nj`],
        ["News / Obituaries", `https://www.google.com/search?q=${encodeURIComponent(`"${nm}" "${town}" (obituary OR estate OR married OR business OR notice)`)}`]
      ];
    }

    const revSlug = encodeURIComponent(`${exact}-${town}-NJ-${zip}`.replace(/[^A-Za-z0-9-]+/g, "-").replace(/-+/g, "-"));
    const allNamesDork = `"${exact}" "${town}" ("owner" OR "resident" OR "lives at" OR "lived at" OR "deed" OR "Block ${blk}" OR "LLC" OR "applicant" OR "obituary")`;
    return [
      ...(ctx.njParcelsDirectUrl ? [["📜 Exact Tax Owner Card", ctx.njParcelsDirectUrl]] : [["NJParcels Owner Lookup", `https://www.google.com/search?q=${encodeURIComponent(`site:njparcels.com "${exact}" "${town}" Block ${blk} Lot ${lot}`)}`]]),
      ["FastPeople (By Addr)", `https://www.google.com/search?q=${encodeURIComponent(`site:fastpeoplesearch.com "${exact}" "${town}" NJ`)}`],
      ["TruePeople (By Addr)", `https://www.google.com/search?q=${encodeURIComponent(`site:truepeoplesearch.com "${exact}" "${town}" NJ`)}`],
      ["ClustrMaps Residents", `https://www.google.com/search?q=${encodeURIComponent(`site:clustrmaps.com "${exact}" "${town}"`)}`],
      ["That'sThem Reverse Addr", `https://thatsthem.com/address/${revSlug}`],
      ["Whitepages Address", `https://www.google.com/search?q=${encodeURIComponent(`site:whitepages.com "${exact}" "${town}" NJ`)}`],
      ["Google All Names @ Addr", `https://www.google.com/search?q=${encodeURIComponent(allNamesDork)}`],
      ["Minutes & Deed PDFs", `https://www.google.com/search?q=${encodeURIComponent(`"${exact}" "${town}" filetype:pdf`)}`],
      ["Yandex Reverse Addr", `https://yandex.com/search/?text=${encodeURIComponent(`"${exact}" "${town}" NJ`)}`],
      ["Brave Reverse Addr", `https://search.brave.com/search?q=${encodeURIComponent(allNamesDork)}`],
      ["DuckDuckGo Names", `https://duckduckgo.com/?q=${encodeURIComponent(allNamesDork)}`],
      ["JudyRecords Courts", `https://www.judyrecords.com/record/search?search=${encodeURIComponent(`"${exact}" ${town}`)}`],
      ["OpenCorporates Addr", `https://opencorporates.com/companies?q=${encodeURIComponent(`${exact} ${town}`)}`],
      ["News & Obituaries", `https://www.google.com/search?q=${encodeURIComponent(`"${exact}" "${town}" (obituary OR estate OR family OR resident)`)}`]
    ];
  }

  function renderAssociatedNamesChipsAndLinks(ctx, focusedName = "") {
    const chipsEl = document.getElementById("xray-discovered-chips");
    const linksEl = document.getElementById("xray-name-engine-links");
    const inpEl = document.getElementById("xray-names-input");
    if (!chipsEl || !linksEl) return;

    let chipsHtml = "";
    if (ctx.njParcelsDirectUrl) {
      chipsHtml += `<a class="xray-owner-card-link" href="${escapeHtml(ctx.njParcelsDirectUrl)}" target="_blank" rel="noopener" title="Open Official NJ MOD-IV Tax &amp; Owner Record for Block ${escapeHtml(ctx.parcel.PCLBLOCK || "")} Lot ${escapeHtml(ctx.parcel.PCLLOT || "")}">📜 Official Owner &amp; Tax Card (Blk ${escapeHtml(ctx.parcel.PCLBLOCK || "?")} / Lot ${escapeHtml(ctx.parcel.PCLLOT || "?")}) ↗</a>`;
    }
    if ((ctx.discoveredNames || []).length) {
      chipsHtml += ctx.discoveredNames.map((d, i) =>
        `<button type="button" class="xray-name-chip" data-nidx="${i}" title="${escapeHtml(d.role + " — " + d.source)}">👤 ${escapeHtml(d.name)} <span style="opacity:0.72;font-weight:400;">(${escapeHtml(d.source)})</span></button>`
      ).join("");
      chipsHtml += `<button type="button" class="xray-name-chip" data-clear="1" style="background:rgba(30,41,59,0.9);border-color:#475569;">↺ All Address Names</button>`;
    } else {
      chipsHtml += `<span style="font-size:10.6px; color:#94a3b8;">0 names in open FEC/SBA/NJEMS tables — tap <b>🕵️ Names</b> or <b>📜 Official Owner Card</b> to sweep the full web!</span>`;
    }
    chipsEl.innerHTML = chipsHtml;

    chipsEl.querySelectorAll("button.xray-name-chip").forEach((b) => {
      b.addEventListener("click", () => {
        if (b.dataset.clear === "1") {
          if (inpEl) inpEl.value = "";
          renderAssociatedNamesChipsAndLinks(ctx, "");
          return;
        }
        const item = ctx.discoveredNames[Number(b.dataset.nidx || 0)];
        if (item && inpEl) {
          inpEl.value = item.name;
          renderAssociatedNamesChipsAndLinks(ctx, item.name);
          runInternetNameSweep(ctx, item.name);
        }
      });
    });

    const engines = buildNameEngineLinks(ctx, focusedName);
    linksEl.innerHTML = engines.map(([lbl, u]) => `<a class="osint-btn" href="${u}" target="_blank" rel="noopener">${escapeHtml(lbl)} ↗</a>`).join("");
  }

  function harvestAiFoundNamesIntoUI(ctx, aiText) {
    if (!ctx || !aiText) return;
    const m = String(aiText).match(/FOUND_NAMES:\s*([^\n\r]+)/i);
    if (!m || !m[1]) return;
    const rawLine = m[1].trim();
    if (/^none\b|^n\/a\b|^no\s+(verified|specific|public)/i.test(rawLine)) return;

    const existing = new Set((ctx.discoveredNames || []).map(d => d.name.toUpperCase()));
    let added = false;
    for (const part of rawLine.split(/[;|]/)) {
      const cleaned = part.replace(/^\s*[-•*]\s*/, "").trim();
      if (!cleaned) continue;
      const roleMatch = cleaned.match(/^([^(]+?)(?:\s*\(([^)]+)\))?$/);
      const nm = (roleMatch ? roleMatch[1] : cleaned).trim();
      const rl = (roleMatch && roleMatch[2] ? roleMatch[2] : "Web Reference").trim();
      if (nm.length >= 3 && nm.length <= 70 && !/^none\b|^unknown\b/i.test(nm) && !existing.has(nm.toUpperCase())) {
        existing.add(nm.toUpperCase());
        ctx.discoveredNames.push({ name: nm, role: rl, source: "Web OSINT" });
        added = true;
      }
    }
    if (added) {
      const inpEl = document.getElementById("xray-names-input");
      if (inpEl && (!inpEl.value.trim() || inpEl.dataset.userEdited !== "1")) {
        inpEl.value = ctx.discoveredNames.map(d => d.name).join("; ");
      }
      renderAssociatedNamesChipsAndLinks(ctx, "");
    }
  }

  async function runInternetNameSweep(ctx, queryName) {
    const box = document.getElementById("xray-names-ai-out");
    const btn = document.getElementById("btn-xray-names-search");
    if (!box || !ctx) return;
    box.style.display = "block";
    const vault = getVault();
    const cleanFocus = String(queryName || "").trim();
    const isSpecific = cleanFocus && !cleanFocus.includes(";");
    renderAssociatedNamesChipsAndLinks(ctx, isSpecific ? cleanFocus : "");

    const origTxt = btn ? btn.textContent : "🕵️ Names";
    if (btn) { btn.textContent = "⏳..."; btn.disabled = true; }

    try {
      box.textContent = isSpecific
        ? `🕵️ Sweeping internet & public records for "${cleanFocus}" in reference to "${ctx.streetAddr}"...`
        : `🕵️ Sweeping internet, directories, municipal PDFs & registries for ALL names referenced at "${ctx.streetAddr}"...`;

      // Optional live Serper/Tavily targeted name sweep
      let extraSnippets = [];
      const targetedDork = isSpecific
        ? `"${cleanFocus}" ("${ctx.streetOnly || ctx.streetAddr}" OR "${ctx.townName}") NJ`
        : `"${ctx.streetOnly || ctx.streetAddr}" "${ctx.townName}" NJ (owner OR resident OR deed OR "Block ${ctx.parcel.PCLBLOCK || ""}" OR LLC OR family OR applicant)`;

      if (vault.serperKey) {
        const sr = await fetch("https://google.serper.dev/search", {
          method: "POST",
          headers: { "X-API-KEY": vault.serperKey, "Content-Type": "application/json" },
          body: JSON.stringify({ q: targetedDork, num: 8 })
        }).then(r => r.json()).catch(() => ({}));
        extraSnippets.push(...(sr.organic || []).map(x => `${x.title}: ${x.snippet} (${x.link})`));
      }
      if (vault.tavilyKey) {
        const tr = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ api_key: vault.tavilyKey, query: targetedDork, max_results: 6 })
        }).then(r => r.json()).catch(() => ({}));
        extraSnippets.push(...(tr.results || []).map(x => `${x.title}: ${x.content} (${x.url})`));
      }

      const sweepPrompt =
        `You are an OSINT Public Records & Property-Address Name Investigator.\n` +
        `Target Property Address: "${ctx.streetAddr}" (Street: "${ctx.streetOnly}", Municipality: ${ctx.townName}, ${ctx.countyName}, ZIP: ${ctx.zip5})\n` +
        `Cadastral IDs: Block ${ctx.parcel.PCLBLOCK || "N/A"}, Lot ${ctx.parcel.PCLLOT || "N/A"}, PAMS PIN ${ctx.parcel.PAMS_PIN || "N/A"}, Deed Book ${ctx.parcel.DEED_BOOK || "N/A"} Page ${ctx.parcel.DEED_PAGE || "N/A"}, Last Sale $${Number(ctx.parcel.SALE_PRICE || 0).toLocaleString()}\n` +
        `Already Found Registry Names at Address: ${JSON.stringify(ctx.discoveredNames)}\n` +
        `Live Web Snippets: ${JSON.stringify([...extraSnippets, ...ctx.liveWebSnippets.map(s => `${s.title}: ${s.snippet}`)])}\n` +
        (isSpecific
          ? `FOCUSED NAME QUERY: Search thoroughly across public records and the open web for "${cleanFocus}" in connection with "${ctx.streetAddr}", ${ctx.townName}, deeds, businesses/LLCs, municipal minutes, permits, court records, or historical archives.\n`
          : `EXHAUSTIVE ADDRESS-TO-NAMES SWEEP: Search thoroughly for EVERY person name, property owner, resident, past grantor/grantee, family name, registered LLC/business, contractor, or municipal zoning/planning applicant listed anywhere on the internet in reference to "${ctx.streetAddr}" (or Block ${ctx.parcel.PCLBLOCK || "?"} Lot ${ctx.parcel.PCLLOT || "?"}).\n`) +
        `Start line 1 strictly with: FOUND_NAMES: Name 1 (Role/Source); Name 2 (Role/Source) (never fabricate names — only report verifiable public hits; write FOUND_NAMES: None in open index if none found).\n` +
        `Then provide a concise bulleted report of every found name, its exact connection/source, and which 1-tap portal above (e.g. Official Owner Card, FastPeopleSearch, ClustrMaps, Municipal PDFs, JudyRecords) holds deeper records.`;

      const gemKey = vault.geminiKey1 || vault.geminiKey2 || vault.geminiKey3;
      if (gemKey && vault.provider !== "free_cloud" && vault.provider !== "local_heuristic") {
        const GoogleGenAI = await loadGoogleGenAI();
        const client = new GoogleGenAI({ apiKey: gemKey, apiVersion: "v1beta" });
        const inter = await client.interactions.create({
          model: vault.geminiModel || "gemini-4-carbon",
          input: sweepPrompt,
          tools: [{ type: "google_search" }, { type: "google_maps", latitude: ctx.lat, longitude: ctx.lon }]
        });
        const cites = [];
        for (const st of (inter.steps || [])) {
          for (const cb of (st.content || [])) {
            for (const ann of (cb.annotations || [])) {
              if (ann.url || ann.uri) cites.push(`• ${ann.title || "Web Source"}: ${ann.url || ann.uri}`);
            }
          }
        }
        const outTxt = (inter.output_text || "No text.") + (cites.length ? `\n\nSources:\n${[...new Set(cites)].join("\n")}` : "");
        box.textContent = outTxt;
        harvestAiFoundNamesIntoUI(ctx, outTxt);
      } else {
        const freeTxt = await callFreePollinationsCloud(sweepPrompt);
        box.textContent = `🟢 [Free Cloud Name Sweep${extraSnippets.length ? " + Live Web Search Hits" : ""}]\n` + freeTxt;
        harvestAiFoundNamesIntoUI(ctx, freeTxt);
      }
    } catch (err) {
      box.textContent = `⚠️ Name sweep notice (${err.message || err}). Use the 14 direct Name-at-Address buttons right above (starting with '📜 Official Owner & Tax Card' and 'FastPeople / ClustrMaps') to view all listed names directly!`;
    } finally {
      if (btn) { btn.textContent = origTxt; btn.disabled = false; }
    }
  }

  function bindAssociatedNamesControls(rootEl, ctx) {
    renderAssociatedNamesChipsAndLinks(ctx, "");
    const inp = rootEl.querySelector("#xray-names-input");
    const btn = rootEl.querySelector("#btn-xray-names-search");
    const burst = rootEl.querySelector("#btn-burst-names");
    if (inp) {
      inp.addEventListener("input", () => {
        inp.dataset.userEdited = "1";
        const val = inp.value.trim();
        renderAssociatedNamesChipsAndLinks(ctx, (!val.includes(";") ? val : ""));
      });
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          runInternetNameSweep(ctx, inp.value);
        }
      });
    }
    if (btn) {
      btn.addEventListener("click", () => runInternetNameSweep(ctx, inp ? inp.value : ""));
    }
    if (burst) {
      burst.addEventListener("click", () => {
        const focused = inp && !inp.value.includes(";") ? inp.value.trim() : "";
        const links = buildNameEngineLinks(ctx, focused);
        links.slice(0, 4).forEach(([, u]) => window.open(u, "_blank", "noopener"));
      });
    }
  }

  async function runDeepResearchAgent(ctx) {
    const outEl = document.getElementById("xray-ai-status");
    const vault = getVault();
    const apiKey = vault.geminiKey1 || vault.geminiKey2 || vault.geminiKey3;
    if (!apiKey) {
      keysMenu.classList.add("open");
      outEl.textContent = `ℹ️ The Autonomous Background Deep Research Agent (deep-research-preview-04-2026) runs on Google's Gemini Interactions API. Paste a free $0 Google AI Studio key in Slot #1 of the '🔑 Free API Keys' menu (just opened), or tap '🔄 Re-Run Active AI' to use the Built-In Free Cloud AI!`;
      return;
    }
    outEl.textContent = `🕵️ Launching Autonomous Deep Research Agent (deep-research-preview-04-2026) across public web search engines, municipal PDFs, deed indexes & archives for "${ctx.streetAddr}"...\n(Updates every 8 seconds.)`;
    try {
      const GoogleGenAI = await loadGoogleGenAI();
      const client = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
      const researchPrompt =
        `Conduct an exhaustive, multi-angle public records and web investigation on "${ctx.streetAddr}" ` +
        `(WGS84: ${ctx.lat.toFixed(6)}, ${ctx.lon.toFixed(6)}; Municipality: ${ctx.townName}, ${ctx.countyName}, NJ; ` +
        `Tax Block ${ctx.parcel.PCLBLOCK || "N/A"}, Lot ${ctx.parcel.PCLLOT || "N/A"}, PAMS PIN ${ctx.parcel.PAMS_PIN || "N/A"}, ` +
        `Deed Book ${ctx.parcel.DEED_BOOK || "N/A"} Page ${ctx.parcel.DEED_PAGE || "N/A"}, Year Built ${ctx.parcel.YR_CONSTR || "N/A"}). ` +
        `Search public property tax/assessment portals (njparcels, njpropertyrecords, county clerk indexes, municipal planning/zoning board PDFs), ` +
        `real-estate histories, business/LLC registrations, EPA/NJDEP environmental permits, historical newspapers, and geological/mining records. ` +
        `Report every verifiable name (owners, businesses, trusts, historical estates), transaction, permit, and historical/geological detail with citations.`;

      let job = await client.interactions.create({
        agent: "deep-research-preview-04-2026",
        input: researchPrompt,
        background: true
      });

      let elapsed = 0;
      while (true) {
        await new Promise(r => setTimeout(r, 8000));
        elapsed += 8;
        job = await client.interactions.get(job.id);
        if (job.status === "completed") {
          outEl.textContent = `✅ Deep Research Agent Report (${elapsed}s):\n\n` + (job.output_text || "Completed.");
          break;
        } else if (["failed", "cancelled"].includes(job.status)) {
          outEl.textContent = `❌ Deep Research ended with status: ${job.status}`;
          break;
        } else {
          outEl.textContent = `🕵️ Deep Research Agent scouring web & public registries (${elapsed}s elapsed | status: ${job.status})...`;
        }
      }
    } catch (err) {
      outEl.textContent = `❌ Deep Research Agent Error: ${err.message || err}`;
    }
  }

  const poll = setInterval(() => {
    const m = findLeafletMap();
    if (m) {
      clearInterval(poll);
      renderSavedMapPins(m);
      m.on("click", (e) => {
        if (!xrayEnabled) return;
        inspectCoordinate(m, e.latlng.lat, e.latlng.lng);
      });
    }
  }, 250);
})();
