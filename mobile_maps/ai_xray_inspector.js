/**
 * ai_xray_inspector.js
 * ============================================================================
 * Click-Anywhere Multi-Sensor & Multi-Engine OSINT + Gemini 4 Vision X-Ray
 * Works 100% client-side on GitHub Pages (mobile & desktop).
 * - Official @google/genai v3.7.0 Interactions API (v1beta)
 * - Models: gemini-4-carbon (frontier deep reasoning) / gemini-4-hydrogen (fast)
 * - Agent: deep-research-preview-04-2026 (background multi-site web research)
 * - Built-in Grounding: google_search + google_maps
 * - Live GIS & OSINT Harvesters:
 *     1. ArcGIS World Reverse Geocoder + NJGIN MOD-IV Cadastral Parcel & Deed
 *     2. NJGIN Preserved Open Space / Estate Registry
 *     3. USGS 3DEP 1m Bare-Earth Elevation + +57.0 ft Tenth Slack Tide Margin
 *     4. USDA NRCS SSURGO Exact Soil Unit, Drainage & Depth-to-Bedrock
 *     5. Live 512x512 Crops: NJGIN 2020 (15cm), USDA NAIP (0.6m), 3DEP LiDAR Hillshade
 *     6. Local Overlay Pixel Sampler (Aeromagnetic, Uranium/Radon, Thermal, Slope, NDVI)
 *     7. Proximity Cross-Network (SAO Declassified Sites, LiDAR Anomalies, NWIS Boreholes, Quakes)
 *     8. Wikipedia GeoSearch + Wikimedia Commons + Internet Archive + 7-Engine OSINT Bar
 * ============================================================================
 */

import { GoogleGenAI } from "https://cdn.jsdelivr.net/npm/@google/genai@3.7.0/+esm";

(function initAiXrayInspector() {
  // Wait until Leaflet `map` instance exists on window or global scope
  function findLeafletMap() {
    if (window.map && typeof window.map.on === "function") return window.map;
    return null;
  }

  // Inject CSS for floating controls & responsive mobile/desktop X-Ray Dossier Drawer
  const style = document.createElement("style");
  style.textContent = `
    #xray-toolbar {
      position: fixed; top: 12px; left: 54px; z-index: 1200;
      display: flex; gap: 6px; flex-wrap: wrap; align-items: center;
    }
    @media (max-width: 768px) {
      #xray-toolbar { top: auto; bottom: 14px; right: 12px; left: auto; flex-direction: column; align-items: flex-end; }
    }
    .xray-pill {
      background: rgba(15, 23, 42, 0.94); color: #e2e8f0;
      border: 1px solid rgba(56, 189, 248, 0.45); border-radius: 999px;
      padding: 7px 13px; font-size: 12px; font-weight: 700; cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.45); display: flex; align-items: center; gap: 6px;
      font-family: system-ui, -apple-system, sans-serif; transition: all 0.15s ease;
    }
    .xray-pill.active {
      background: linear-gradient(135deg, #0284c7, #7c3aed);
      color: #ffffff; border-color: #facc15; box-shadow: 0 0 16px rgba(56,189,248,0.65);
    }
    #xray-drawer {
      position: fixed; top: 0; right: 0; width: 450px; max-width: 100vw; height: 100vh;
      background: rgba(11, 17, 32, 0.98); color: #f1f5f9; z-index: 2000;
      box-shadow: -6px 0 28px rgba(0,0,0,0.65); border-left: 1px solid rgba(56,189,248,0.35);
      transform: translateX(105%); transition: transform 0.25s ease;
      display: flex; flex-direction: column; font-family: system-ui, -apple-system, sans-serif;
    }
    #xray-drawer.open { transform: translateX(0); }
    .xray-hdr {
      padding: 12px 14px; background: rgba(15, 23, 42, 0.98);
      border-bottom: 1px solid rgba(56,189,248,0.25);
      display: flex; align-items: center; justify-content: space-between; gap: 8px;
    }
    .xray-body { flex: 1; overflow-y: auto; padding: 12px 14px; font-size: 12.5px; line-height: 1.5; }
    .xray-card {
      background: rgba(30, 41, 59, 0.72); border: 1px solid rgba(71, 85, 105, 0.6);
      border-radius: 9px; padding: 10px 12px; margin-bottom: 10px;
    }
    .xray-card h4 { margin: 0 0 6px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: #38bdf8; }
    .xray-thumbs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 10px; }
    .xray-thumbs figure { margin: 0; background: #0f172a; border-radius: 6px; overflow: hidden; border: 1px solid #334155; }
    .xray-thumbs img { width: 100%; aspect-ratio: 1/1; object-fit: cover; display: block; }
    .xray-thumbs figcaption { font-size: 10px; padding: 3px 5px; color: #cbd5e1; text-align: center; }
    .xray-kv { display: grid; grid-template-columns: 118px 1fr; gap: 3px 8px; font-size: 11.8px; }
    .xray-kv span:nth-child(odd) { color: #94a3b8; font-weight: 600; }
    .osint-links { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 6px; }
    .osint-btn {
      text-decoration: none; font-size: 11px; font-weight: 600; padding: 4px 8px;
      border-radius: 6px; background: #1e293b; color: #38bdf8; border: 1px solid #334155;
    }
    .osint-btn:hover { background: #0284c7; color: #fff; }
    .xray-ai-out { white-space: pre-wrap; font-size: 12.5px; color: #e2e8f0; line-height: 1.55; }
    .xray-btn-primary {
      width: 100%; padding: 8px 10px; border-radius: 7px; border: 1px solid #a855f7;
      background: linear-gradient(135deg, #6d28d9, #0284c7); color: #fff;
      font-weight: 700; font-size: 12px; cursor: pointer; margin-top: 6px;
    }
  `;
  document.head.appendChild(style);

  const toolbar = document.createElement("div");
  toolbar.id = "xray-toolbar";
  toolbar.innerHTML = `
    <button id="btn-xray-mode" class="xray-pill" title="Toggle Click-Anywhere Property & Multi-Sensor AI X-Ray">
      <span>🔍 X-Ray Click: OFF</span>
    </button>
    <button id="btn-xray-key" class="xray-pill" title="Configure Gemini API Key & Model (saved locally in browser)">
      <span id="lbl-xray-key">🔑 Gemini Key</span>
    </button>
  `;
  document.body.appendChild(toolbar);

  const drawer = document.createElement("div");
  drawer.id = "xray-drawer";
  drawer.innerHTML = `
    <div class="xray-hdr">
      <div>
        <div style="font-size:13.5px; font-weight:800; color:#38bdf8;">🛰️ Multi-Sensor &amp; OSINT AI X-Ray</div>
        <div id="xray-subhdr" style="font-size:11px; color:#94a3b8;">Tap any house, parcel, or forest coordinate</div>
      </div>
      <div style="display:flex; gap:6px; align-items:center;">
        <select id="xray-model-sel" style="background:#020617; color:#e2e8f0; border:1px solid #334155; border-radius:6px; padding:4px 6px; font-size:11px;">
          <option value="gemini-4-carbon">Gemini 4 Carbon (Deep)</option>
          <option value="gemini-4-hydrogen">Gemini 4 Hydrogen (Fast)</option>
        </select>
        <button id="btn-xray-close" style="background:#be123c; color:#fff; border:none; border-radius:6px; padding:5px 10px; font-weight:700; cursor:pointer;">✕</button>
      </div>
    </div>
    <div class="xray-body" id="xray-body"></div>
  `;
  document.body.appendChild(drawer);

  let xrayEnabled = false;
  let xrayPin = null;
  let lastContext = null;

  function updateKeyBadge() {
    const k = localStorage.getItem("gemini_api_key");
    document.getElementById("lbl-xray-key").textContent = k ? "🔑 AI Key: Ready" : "🔑 Gemini Key";
  }
  updateKeyBadge();

  const savedModel = localStorage.getItem("gemini_xray_model");
  if (savedModel) document.getElementById("xray-model-sel").value = savedModel;
  document.getElementById("xray-model-sel").addEventListener("change", (e) => {
    localStorage.setItem("gemini_xray_model", e.target.value);
  });

  document.getElementById("btn-xray-key").addEventListener("click", () => {
    const cur = localStorage.getItem("gemini_api_key") || "";
    const entered = prompt(
      "🔑 GEMINI 4 MULTIMODAL & WEB-SEARCH API KEY:\n\n" +
      "Paste your Gemini API Key (from aistudio.google.com/apikey).\n" +
      "Saved ONLY in this browser's localStorage — never sent anywhere except Google's official API.\n" +
      "Leave blank to clear.",
      cur
    );
    if (entered !== null) {
      if (entered.trim()) localStorage.setItem("gemini_api_key", entered.trim());
      else localStorage.removeItem("gemini_api_key");
      updateKeyBadge();
      if (lastContext && entered.trim()) runGeminiVisionAndWebSynthesis(lastContext);
    }
  });

  document.getElementById("btn-xray-close").addEventListener("click", () => {
    drawer.classList.remove("open");
  });

  document.getElementById("btn-xray-mode").addEventListener("click", () => {
    xrayEnabled = !xrayEnabled;
    const btn = document.getElementById("btn-xray-mode");
    btn.classList.toggle("active", xrayEnabled);
    btn.querySelector("span").textContent = xrayEnabled ? "🔍 X-Ray Click: ON (Tap Anywhere)" : "🔍 X-Ray Click: OFF";
  });

  function haversineMi(la1, lo1, la2, lo2) {
    const R = 3958.7613, toRad = Math.PI / 180;
    const dLat = (la2 - la1) * toRad, dLon = (lo2 - lo1) * toRad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(la1 * toRad) * Math.cos(la2 * toRad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  async function fetchImageAsBase64(url) {
    try {
      const r = await fetch(url);
      if (!r.ok) return null;
      const blob = await r.blob();
      const dataUrl = await new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result);
        fr.onerror = rej;
        fr.readAsDataURL(blob);
      });
      return { dataUrl, base64: dataUrl.split(",")[1], mimeType: blob.type || "image/png" };
    } catch (_) {
      return null;
    }
  }

  // Sample RGB pixel from any loaded L.imageOverlay on the Leaflet map at [lat, lon]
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

  // Gather nearest embedded markers/features on the current map within 3 miles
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
          if (clean) hits.push({ distMi: Number(dist.toFixed(2)), summary: clean.slice(0, 180) });
        }
      }
    });
    hits.sort((a, b) => a.distMi - b.distMi);
    return hits.slice(0, 14);
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  async function inspectCoordinate(leafletMap, lat, lon) {
    drawer.classList.add("open");
    document.getElementById("xray-subhdr").textContent = `WGS84: ${lat.toFixed(6)}° N, ${lon.toFixed(6)}° W`;
    const body = document.getElementById("xray-body");
    body.innerHTML = `<div class="xray-card"><h4>⚡ Harvesting Multi-Sensor &amp; Parcel/Web OSINT...</h4><div>Querying Cadastral Deeds, 3DEP 1m LiDAR, NJGIN 15cm Ortho, NAIP, SSURGO Bedrock, Wikipedia, Archive.org &amp; Local Overlays...</div></div>`;

    if (xrayPin) leafletMap.removeLayer(xrayPin);
    xrayPin = window.L.circleMarker([lat, lon], {
      radius: 10, color: "#facc15", weight: 3, fillColor: "#a855f7", fillOpacity: 0.85
    }).addTo(leafletMap);

    const dSmall = 0.0018; // ~180m micro-parcel view
    const bboxSmall = `${(lon - dSmall).toFixed(6)},${(lat - dSmall * 0.76).toFixed(6)},${(lon + dSmall).toFixed(6)},${(lat + dSmall * 0.76).toFixed(6)}`;
    const dMed = 0.0045; // ~450m bare-earth woods context
    const bboxMed = `${(lon - dMed).toFixed(6)},${(lat - dMed * 0.76).toFixed(6)},${(lon + dMed).toFixed(6)},${(lat + dMed * 0.76).toFixed(6)}`;

    const njginCropUrl = `https://maps.nj.gov/arcgis/rest/services/Basemap/Orthos_Natural_2020_NJ_WM/MapServer/export?bbox=${bboxSmall}&bboxSR=4326&imageSR=4326&size=512,512&format=png&f=image`;
    const naipCropUrl = `https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer/exportImage?bbox=${bboxSmall}&bboxSR=4326&imageSR=4326&size=512,512&format=png&f=image`;
    const lidarCropUrl = `https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox=${bboxMed}&bboxSR=4326&imageSR=4326&size=512,512&renderingRule=${encodeURIComponent(JSON.stringify({ rasterFunction: "Hillshade Gray" }))}&format=png&f=image`;

    const [
      revGeo,
      njParcel,
      njOpenSpace,
      elevRes,
      ssurgoRes,
      wikiRes,
      imgNjgin,
      imgNaip,
      imgLidar,
      overlayPixels
    ] = await Promise.all([
      fetch(`https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/reverseGeocode?location=${lon},${lat}&f=json`).then(r => r.json()).catch(() => ({})),
      fetch(`https://maps.nj.gov/arcgis/rest/services/Framework/Cadastral/MapServer/0/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&distance=22&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json`).then(r => r.json()).catch(() => ({})),
      fetch(`https://maps.nj.gov/arcgis/rest/services/Framework/Cadastral/MapServer/1/query?geometry=${lon},${lat}&geometryType=esriGeometryPoint&inSR=4326&distance=60&units=esriSRUnit_Meter&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false&f=json`).then(r => r.json()).catch(() => ({})),
      fetch(`https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/identify?geometry=${lon},${lat}&geometryType=esriGeometryPoint&sr=4326&f=json`).then(r => r.json()).catch(() => ({})),
      fetch("https://SDMDataAccess.sc.egov.usda.gov/Tabular/post.rest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: `SELECT mu.musym, mu.muname, muagg.brockdepmin, muagg.wtdepannmin, muagg.drclassdcd, muagg.hydgrpdcd FROM SDA_Get_Mukey_from_intersection_with_WktWgs84('point(${lon} ${lat})') k INNER JOIN mapunit mu ON mu.mukey = k.mukey INNER JOIN muaggatt muagg ON muagg.mukey = mu.mukey`,
          format: "JSON+COLUMNNAME"
        })
      }).then(r => r.json()).catch(() => ({})),
      fetch(`https://en.wikipedia.org/w/api.php?action=query&list=geosearch&gscoord=${lat}|${lon}&gsradius=8000&gslimit=6&format=json&origin=*`).then(r => r.json()).catch(() => ({})),
      fetchImageAsBase64(njginCropUrl),
      fetchImageAsBase64(naipCropUrl),
      fetchImageAsBase64(lidarCropUrl),
      sampleLocalOverlays(leafletMap, lat, lon)
    ]);

    const parcels = (njParcel.features || []).map(f => f.attributes);
    const p0 = parcels[0] || {};
    const openSpace = ((njOpenSpace.features || [])[0] || {}).attributes || {};
    const arcAddr = (revGeo.address && revGeo.address.LongLabel) || "";
    const streetAddr = p0.ST_ADDRESS ? `${p0.ST_ADDRESS}, ${p0.CITY_STATE || p0.MUN_NAME || "NJ"} ${p0.ZIP5 || ""}`.trim() : arcAddr || `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
    const townName = p0.MUN_NAME || (revGeo.address && revGeo.address.City) || "";
    const countyName = p0.COUNTY || (revGeo.address && revGeo.address.Subregion) || "";

    // Query Internet Archive for the specific street / town / open-space name
    const iaQuery = openSpace.OS_NAME || p0.ST_ADDRESS || townName || "Hunterdon Warren NJ";
    const iaRes = await fetch(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(`"${iaQuery}" AND (${countyName || "New Jersey"})`)}&fl[]=identifier,title,year&rows=5&output=json`).then(r => r.json()).catch(() => ({}));
    const iaDocs = (iaRes.response && iaRes.response.docs) || [];

    const elevMeters = elevRes && elevRes.value !== undefined && elevRes.value !== "NoData" ? parseFloat(elevRes.value) : null;
    const elevFt = elevMeters !== null && !isNaN(elevMeters) ? (elevMeters * 3.28084).toFixed(1) : "N/A";
    const slackMargin = elevFt !== "N/A" ? `${(parseFloat(elevFt) - 57.0).toFixed(1)} ft vs +57ft Datum` : "N/A";

    const sTbl = ssurgoRes.Table || [];
    const sRow = sTbl.length > 1 ? sTbl[1] : null;
    const soilStr = sRow ? `${sRow[1]} (${sRow[0]}) | Bedrock: ${sRow[2] ? (parseFloat(sRow[2]) / 30.48).toFixed(1) + " ft" : "Deep/>6ft"} | ${sRow[4] || ""} (Group ${sRow[5] || "?"})` : "N/A";

    const nearbyFeatures = scanNearbyMapFeatures(leafletMap, lat, lon);
    const wikiHits = (wikiRes.query && wikiRes.query.geosearch) || [];

    // Build 7-Engine Multi-Search OSINT Query Strings
    const searchBase = p0.ST_ADDRESS
      ? `"${p0.ST_ADDRESS}" "${townName}" NJ ${p0.PCLBLOCK ? `Block ${p0.PCLBLOCK} Lot ${p0.PCLLOT}` : ""}`
      : `"${streetAddr}" ${lat.toFixed(5)} ${lon.toFixed(5)}`;
    const deedQuery = p0.DEED_BOOK ? `"${p0.ST_ADDRESS}" "${townName}" OR "Book ${p0.DEED_BOOK}" owner OR history OR permit` : `${searchBase} owner OR history OR parcel OR deed`;

    const osintEngines = [
      ["Google Deep", `https://www.google.com/search?q=${encodeURIComponent(deedQuery)}`],
      ["DuckDuckGo", `https://duckduckgo.com/?q=${encodeURIComponent(deedQuery)}`],
      ["Bing", `https://www.bing.com/search?q=${encodeURIComponent(deedQuery)}`],
      ["Brave Search", `https://search.brave.com/search?q=${encodeURIComponent(deedQuery)}`],
      ["NJ Parcels / Tax", `https://www.google.com/search?q=${encodeURIComponent(`"${p0.ST_ADDRESS || streetAddr}" "${townName}" "Block ${p0.PCLBLOCK || ""}" site:njparcels.com OR site:njpropertyrecords.com OR site:gov`)}`],
      ["Archive.org", `https://archive.org/search?query=${encodeURIComponent(townName + " " + countyName)}`],
      ["Library of Congress", `https://www.loc.gov/search/?q=${encodeURIComponent(townName + " " + (countyName || "New Jersey"))}`],
      ["Historic Aerials", `https://www.historicaerials.com/location/${lat.toFixed(5)}/${lon.toFixed(5)}/1930/17`]
    ];

    lastContext = {
      lat, lon, streetAddr, townName, countyName, parcel: p0, allParcelsNear: parcels.slice(0, 3),
      openSpace, elevFt, slackMargin, soilStr, nearbyFeatures, wikiHits, iaDocs, overlayPixels,
      images: [
        imgNjgin && { label: "NJGIN 2020 15cm Leaf-Off Ortho (~350m box)", ...imgNjgin },
        imgNaip && { label: "USDA NAIP 0.6m Aerial (~350m box)", ...imgNaip },
        imgLidar && { label: "USGS 3DEP 1m Bare-Earth LiDAR Hillshade (~900m woods context)", ...imgLidar }
      ].filter(Boolean)
    };

    body.innerHTML = `
      <div class="xray-thumbs">
        ${imgNjgin ? `<figure><img src="${imgNjgin.dataUrl}"/><figcaption>NJGIN 15cm Ortho</figcaption></figure>` : ""}
        ${imgNaip ? `<figure><img src="${imgNaip.dataUrl}"/><figcaption>USDA NAIP 0.6m</figcaption></figure>` : ""}
        ${imgLidar ? `<figure><img src="${imgLidar.dataUrl}"/><figcaption>1m Bare-Earth LiDAR</figcaption></figure>` : ""}
      </div>

      <div class="xray-card">
        <h4>🏛️ Official Cadastral Parcel, Deed &amp; Subsurface Telemetry</h4>
        <div class="xray-kv">
          <span>Address:</span><span><b>${escapeHtml(streetAddr)}</b></span>
          <span>Municipality:</span><span>${escapeHtml(townName)} (${escapeHtml(countyName)})</span>
          ${p0.PAMS_PIN ? `<span>Tax Block / Lot:</span><span>Block <b>${escapeHtml(p0.PCLBLOCK)}</b>, Lot <b>${escapeHtml(p0.PCLLOT)}</b> (PIN: <code>${escapeHtml(p0.PAMS_PIN)}</code>)</span>` : ""}
          ${p0.YR_CONSTR ? `<span>Year Built / Bldg:</span><span><b>${escapeHtml(p0.YR_CONSTR)}</b> | ${escapeHtml(p0.BLDG_DESC || "N/A")} (Class ${escapeHtml(p0.PROP_CLASS)})</span>` : ""}
          ${p0.CALC_ACRE ? `<span>Lot Size:</span><span><b>${Number(p0.CALC_ACRE).toFixed(3)} acres</b> (${escapeHtml(p0.LAND_DESC || "")})</span>` : ""}
          ${p0.DEED_BOOK ? `<span>Deed Record:</span><span>Book <b>${escapeHtml(p0.DEED_BOOK)}</b>, Page <b>${escapeHtml(p0.DEED_PAGE)}</b> (Sale: $${Number(p0.SALE_PRICE || 0).toLocaleString()} | Assessed: $${Number(p0.NET_VALUE || 0).toLocaleString()})</span>` : ""}
          ${openSpace.OS_NAME ? `<span>Preserved Estate:</span><span><b>${escapeHtml(openSpace.OS_NAME)}</b> (${escapeHtml(openSpace.AGENCY || openSpace.OWNER || "")})</span>` : ""}
          <span>3DEP Elevation:</span><span><b>${escapeHtml(elevFt)} ft ASL</b> (${escapeHtml(slackMargin)})</span>
          <span>SSURGO Bedrock:</span><span>${escapeHtml(soilStr)}</span>
        </div>
      </div>

      <div class="xray-card">
        <h4>🌐 Multi-Engine Property, Name &amp; Archival OSINT</h4>
        <div style="font-size:11.3px; color:#cbd5e1;">1-tap cross-engine deep searches for address, Block/Lot, Deed Book, &amp; associated names:</div>
        <div class="osint-links">
          ${osintEngines.map(([lbl, u]) => `<a class="osint-btn" href="${u}" target="_blank" rel="noopener">${escapeHtml(lbl)} ↗</a>`).join("")}
        </div>
      </div>

      <div class="xray-card">
        <h4>🧠 Gemini 4 Vision + Live Web Search &amp; Maps Synthesis</h4>
        <div id="xray-ai-status" class="xray-ai-out"></div>
        <button id="btn-deep-research" class="xray-btn-primary">🔥 Run Exhaustive Multi-Site Deep Research Agent</button>
      </div>

      <div class="xray-card">
        <h4>📡 Cross-Networked Map Proximity (${nearbyFeatures.length} features &le; 3 mi)</h4>
        <div style="font-size:11.3px; color:#cbd5e1; max-height:150px; overflow-y:auto;">
          ${nearbyFeatures.length ? nearbyFeatures.map(h => `<div style="margin-bottom:4px;">• <b>${h.distMi} mi:</b> ${escapeHtml(h.summary)}</div>`).join("") : "No cataloged markers within 3 miles."}
        </div>
      </div>
    `;

    document.getElementById("btn-deep-research").addEventListener("click", () => {
      runDeepResearchAgent(lastContext);
    });

    const apiKey = localStorage.getItem("gemini_api_key");
    if (!apiKey) {
      document.getElementById("xray-ai-status").innerHTML =
        `<span style="color:#fbbf24;">Tap <b>🔑 Gemini Key</b> at top-left (or bottom-right on mobile) to enter your Gemini API key. Once saved, every click automatically runs <b>Gemini 4 Vision</b> (inspecting the 15cm Ortho + NAIP + 1m Bare-Earth LiDAR crops) combined with <b>Live Google Search &amp; Google Maps Grounding</b> to investigate the address, parcel/deed records, and any names associated with this property!</span>`;
    } else {
      await runGeminiVisionAndWebSynthesis(lastContext);
    }
  }

  async function runGeminiVisionAndWebSynthesis(ctx) {
    const outEl = document.getElementById("xray-ai-status");
    if (!outEl) return;
    const apiKey = localStorage.getItem("gemini_api_key");
    if (!apiKey) return;
    const modelName = document.getElementById("xray-model-sel").value || "gemini-4-carbon";
    outEl.textContent = `⏳ Running ${modelName} Multimodal Vision + Live Google Search & Maps Grounding on "${ctx.streetAddr}"...`;

    try {
      const client = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
      const promptText =
        `You are an elite Geospatial Intelligence, Cadastral OSINT, and Subsurface Multi-Sensor Analyst.\n` +
        `Perform an exhaustive visual + multi-query web search & cross-networked investigation on this exact clicked location:\n` +
        `- Street Address: ${ctx.streetAddr}\n` +
        `- Coordinates (WGS84): ${ctx.lat.toFixed(6)}, ${ctx.lon.toFixed(6)}\n` +
        `- NJGIN Official Parcel/Deed Record: ${JSON.stringify(ctx.parcel)}\n` +
        `- Adjacent Parcels (30m): ${JSON.stringify(ctx.allParcelsNear)}\n` +
        `- Preserved Open Space / Estate Record: ${JSON.stringify(ctx.openSpace)}\n` +
        `- 3DEP Ground Elevation: ${ctx.elevFt} ft ASL (${ctx.slackMargin})\n` +
        `- USDA SSURGO Soil & Bedrock: ${ctx.soilStr}\n` +
        `- Sampled Local Geophysical/Satellite Overlay Pixels: ${JSON.stringify(ctx.overlayPixels)}\n` +
        `- Nearby Subsurface Boreholes, Earthquakes, Anomalies & Declassified Sites (<=3 mi): ${JSON.stringify(ctx.nearbyFeatures)}\n` +
        `- Nearby Wikipedia Landmarks: ${JSON.stringify(ctx.wikiHits.map(w => w.title))}\n` +
        `- Internet Archive Hits: ${JSON.stringify(ctx.iaDocs.map(d => d.title))}\n\n` +
        `INSTRUCTIONS:\n` +
        `1. EXTENSIVE WEB & PUBLIC RECORD SEARCH: Use google_search and google_maps thoroughly across multiple queries for the exact street address ("${ctx.streetAddr}"), Block/Lot (${ctx.parcel.PCLBLOCK || "?"}/${ctx.parcel.PCLLOT || "?"}), Deed Book/Page (${ctx.parcel.DEED_BOOK || "?"}/${ctx.parcel.DEED_PAGE || "?"}), coordinates, and ANY names (property owners in public tax/deed/municipal minutes, businesses, LLCs, farms, historic estates, mines, or notable events) publicly associated with this property or immediate parcel.\n` +
        `2. MULTIMODAL VISUAL INSPECTION: Examine the attached high-res aerial ortho and 1m bare-earth LiDAR hillshade crops. Identify building footprints, outbuildings, clearing geometry, access roads, and any hidden under-canopy earthworks (old foundations, stone walls, quarry pits, rail grades, sinkholes, drainage trenches).\n` +
        `3. SUBSURFACE & GEOPHYSICAL CROSS-NETWORKING: Synthesize the elevation, SSURGO bedrock depth, local NWIS borehole depths/aquifers, magnetic/radon/thermal overlays, and nearby mines/faults/earthquakes.\n` +
        `4. Organize your report clearly under 4 headings: [A] Public Property, Deed & Associated Names OSINT, [B] Visual Aerial & 1m Bare-Earth LiDAR Forensics, [C] Subsurface, Bedrock & Geophysical Cross-Correlation, [D] Verifiable Sources & Links.`;

      const inputBlocks = [{ type: "text", text: promptText }];
      for (const im of ctx.images) {
        inputBlocks.push({ type: "text", text: `Attached Sensor Crop: ${im.label}` });
        inputBlocks.push({ type: "image", data: im.base64, mime_type: im.mimeType });
      }

      const interaction = await client.interactions.create({
        model: modelName,
        input: inputBlocks,
        tools: [
          { type: "google_search" },
          { type: "google_maps", latitude: ctx.lat, longitude: ctx.lon }
        ]
      });

      let citations = [];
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
      const citeBlock = citations.length ? `\n\n--- Grounded Citations ---\n${[...new Set(citations)].join("\n")}` : "";
      outEl.textContent = (interaction.output_text || "No text returned.") + citeBlock;
    } catch (err) {
      outEl.textContent = `❌ Gemini API Error: ${err.message || err}`;
    }
  }

  async function runDeepResearchAgent(ctx) {
    const outEl = document.getElementById("xray-ai-status");
    const apiKey = localStorage.getItem("gemini_api_key");
    if (!apiKey) {
      alert("Please tap '🔑 Gemini Key' first to enter your Gemini API Key.");
      return;
    }
    outEl.textContent = `🕵️ Launching Autonomous Deep Research Agent (deep-research-preview-04-2026) across public web search engines, municipal records, deed indexes & archives for "${ctx.streetAddr}"...\n(This scours dozens of sources in the background and updates every 8 seconds.)`;
    try {
      const client = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
      const researchPrompt =
        `Conduct an exhaustive, multi-angle public records and web investigation on the property at "${ctx.streetAddr}" ` +
        `(WGS84: ${ctx.lat.toFixed(6)}, ${ctx.lon.toFixed(6)}; Municipality: ${ctx.townName}, ${ctx.countyName}, NJ; ` +
        `Tax Block ${ctx.parcel.PCLBLOCK || "N/A"}, Lot ${ctx.parcel.PCLLOT || "N/A"}, PAMS PIN ${ctx.parcel.PAMS_PIN || "N/A"}, ` +
        `Deed Book ${ctx.parcel.DEED_BOOK || "N/A"} Page ${ctx.parcel.DEED_PAGE || "N/A"}, Year Built ${ctx.parcel.YR_CONSTR || "N/A"}). ` +
        `Search public property tax/assessment portals (njparcels, njpropertyrecords, county clerk/deed indexes, municipal planning/zoning board PDFs), ` +
        `business/corporate registrations, EPA/NJDEP environmental permits, historical newspapers, genealogical/estate histories, and geological/mining records. ` +
        `Report every verifiable name (owners, businesses, trusts, historical estates), permit, transaction, historical event, and environmental/geological detail found, with exact source citations.`;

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
          outEl.textContent = `🕵️ Deep Research Agent actively scouring web & public registries (${elapsed}s elapsed | status: ${job.status})...`;
        }
      }
    } catch (err) {
      outEl.textContent = `❌ Deep Research Agent Error: ${err.message || err}`;
    }
  }

  // Attach click listener once Leaflet map is ready
  const poll = setInterval(() => {
    const m = findLeafletMap();
    if (m) {
      clearInterval(poll);
      m.on("click", (e) => {
        if (!xrayEnabled) return;
        inspectCoordinate(m, e.latlng.lat, e.latlng.lng);
      });
    }
  }, 250);
})();
