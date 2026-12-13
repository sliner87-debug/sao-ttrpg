/**
 * all_11_scans_overlay_hub.js
 * ============================================================================
 * Universal 11-Scan Multi-Sensor Overlay Deck (Wired into ALL Live GIS Maps)
 * Ordered per specification: #7, #11, #1, #2, #3, #4, #5, #6, #8, #9, #10
 * Automatically attaches to `window.map` (Leaflet) and registers with
 * `window_manager.js` so it is draggable, collapsible, expandable & taskbar-minimizable.
 * ============================================================================
 */
(function initAll11ScansOverlayHub() {
  if (window.__all11ScansHubLoaded) return;
  window.__all11ScansHubLoaded = true;

  const inSub = /\/(mobile_maps|pittstown_15mi_scans|washington_15mi_scans)\//i.test(
    location.pathname.replace(/\\/g, "/")
  );
  const mobPfx = inSub ? "./" : "mobile_maps/";

  const WASH_BOUNDS = [[40.652, -75.150], [40.871, -74.794]];
  const PITT_BOUNDS = [[40.499, -75.136], [40.717, -74.780]];

  const css = document.createElement("style");
  css.textContent = `
    #all-11-scans-deck {
      position: fixed;
      top: 62px;
      right: 10px;
      width: min(335px, 92vw);
      max-height: calc(100vh - 125px);
      background: rgba(11, 17, 30, 0.96);
      border: 1px solid rgba(56, 189, 248, 0.45);
      border-radius: 10px;
      box-shadow: 0 12px 32px rgba(0,0,0,0.75);
      color: #e2e8f0;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 12px;
      z-index: 2350;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    #s11-body {
      padding: 8px 10px 10px;
      overflow-y: auto;
      max-height: calc(100vh - 165px);
    }
    .s11-hdr-sub {
      font-size: 10.5px;
      color: #94a3b8;
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }
    .s11-sub-link {
      color: #f59e0b;
      text-decoration: none;
      font-weight: 700;
      background: rgba(245, 158, 11, 0.14);
      border: 1px solid rgba(245, 158, 11, 0.4);
      padding: 2px 6px;
      border-radius: 5px;
      white-space: nowrap;
    }
    .s11-sub-link:hover { background: rgba(245, 158, 11, 0.28); }
    .s11-row {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      padding: 5px 6px;
      border-radius: 6px;
      border: 1px solid rgba(51, 65, 85, 0.55);
      background: rgba(15, 23, 42, 0.72);
      margin-bottom: 5px;
      cursor: pointer;
    }
    .s11-row:hover { border-color: rgba(56, 189, 248, 0.5); }
    .s11-row input[type="checkbox"] {
      margin-top: 2px;
      accent-color: #38bdf8;
      width: 15px;
      height: 15px;
      flex-shrink: 0;
      cursor: pointer;
    }
    .s11-lbl { flex: 1; line-height: 1.28; }
    .s11-tag {
      display: inline-block;
      font-size: 9.5px;
      font-weight: 800;
      padding: 1px 5px;
      border-radius: 4px;
      margin-right: 4px;
      background: rgba(56, 189, 248, 0.18);
      color: #38bdf8;
      border: 1px solid rgba(56, 189, 248, 0.35);
    }
    .s11-desc {
      display: block;
      font-size: 10px;
      color: #94a3b8;
      margin-top: 2px;
    }
    .s11-era-sel {
      width: 100%;
      margin-top: 4px;
      background: #0f172a;
      color: #e2e8f0;
      border: 1px solid #475569;
      border-radius: 5px;
      padding: 3px 5px;
      font-size: 11px;
    }
    .s11-op-bar {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 6px;
      background: rgba(30, 41, 59, 0.65);
      border-radius: 6px;
      margin-bottom: 7px;
      font-size: 11px;
    }
    .s11-op-bar input[type="range"] { flex: 1; accent-color: #38bdf8; }
  `;
  document.head.appendChild(css);

  const cache = {};
  async function loadJsonOnce(key, filename) {
    if (cache[key]) return cache[key];
    const r = await fetch(`${mobPfx}${filename}`);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    cache[key] = await r.json();
    return cache[key];
  }

  // Expose shared caches so ai_xray_inspector.js and xray_3d_viewer.js can query them with zero duplicate network downloads
  window.__s11LoadSubterranean = () => loadJsonOnce("sub", "nj_subterranean_master.json");
  window.__s11LoadBathymetry = () => loadJsonOnce("bathy", "nj_bathymetry_submerged.json");
  window.__s11LoadEarthMriMt = () => loadJsonOnce("emri", "scan_08_09_10_historic_earthmri_mt.json");

  function buildDeck(map) {
    if (document.getElementById("all-11-scans-deck") || !window.L) return;

    const activeLayers = {};
    let currentOpacity = 0.76;

    const deck = document.createElement("div");
    deck.id = "all-11-scans-deck";
    const rootPfx = inSub ? "../" : "./";
    deck.innerHTML = `
      <div id="s11-body">
        <div class="s11-hdr-sub">
          <span>11 Harvested Multi-Physics Scans</span>
          <a class="s11-sub-link" href="${rootPfx}NW_NJ_Subterranean_Shafts_Mines_Caverns_Map.html">⛏️ Subterranean Map →</a>
        </div>
        <div class="s11-op-bar">
          <span> Raster Opacity:</span>
          <input type="range" id="s11-opacity" min="15" max="100" value="76">
          <span id="s11-op-val">76%</span>
        </div>

        <label class="s11-row">
          <input type="checkbox" data-scan="s07">
          <div class="s11-lbl">
            <span class="s11-tag">#7</span><b>⛏️ Mines, Caverns, Tunnels & Karst</b>
            <span class="s11-desc">1,404 NJGWS shafts/caves/tunnels/springs + 700 faults + 21 karst belts</span>
          </div>
        </label>

        <label class="s11-row">
          <input type="checkbox" data-scan="s11">
          <div class="s11-lbl">
            <span class="s11-tag">#11</span><b>🌊 Lake & Reservoir Bathymetry</b>
            <span class="s11-desc">6,820 NJDEP underwater depth contours + 6 drowned pre-reservoir sites</span>
          </div>
        </label>

        <label class="s11-row">
          <input type="checkbox" data-scan="s01">
          <div class="s11-lbl">
            <span class="s11-tag">#1</span><b>📡 NISAR / 24cm L-Band Sub-Canopy SAR</b>
            <span class="s11-desc">Foliage-penetrating 24 cm HH/HV radar (75 NISAR granules + 15-mi rasters)</span>
          </div>
        </label>

        <label class="s11-row">
          <input type="checkbox" data-scan="s02">
          <div class="s11-lbl">
            <span class="s11-tag">#2</span><b>🛩️ 2025 NJGIN Ortho_Top 6-In & NAIP</b>
            <span class="s11-desc">Newest rolling 6-inch NJGIN Ortho_Top + 2025 leaf-on/off aerial stream</span>
          </div>
        </label>

        <label class="s11-row">
          <input type="checkbox" data-scan="s03">
          <div class="s11-lbl">
            <span class="s11-tag">#3</span><b>🌡️ ECOSTRESS Predawn Night Thermal</b>
            <span class="s11-desc">Nighttime LST (80 ECOSTRESS granules) isolating ~52°F springs & adits</span>
          </div>
        </label>

        <label class="s11-row">
          <input type="checkbox" data-scan="s04">
          <div class="s11-lbl">
            <span class="s11-tag">#4</span><b>🧪 EMIT / 10m Ferric & Karst Mineralogy</b>
            <span class="s11-desc">Red=Iron-Oxide Tailings • Green/Cyan=Dolomite/Clay • Magenta=Slag</span>
          </div>
        </label>

        <label class="s11-row">
          <input type="checkbox" data-scan="s05">
          <div class="s11-lbl">
            <span class="s11-tag">#5</span><b>🌲 NASA GEDI V003 Canopy Waveform LiDAR</b>
            <span class="s11-desc">80 ISS GEDI V3 + ICESat-2 photon transects & forest biomass density</span>
          </div>
        </label>

        <label class="s11-row">
          <input type="checkbox" data-scan="s06">
          <div class="s11-lbl">
            <span class="s11-tag">#6</span><b>🌃 VIIRS Black Marble Night Radiance</b>
            <span class="s11-desc">44 VNP46A2/A3 nighttime artificial light & dark-corridor stealth scan</span>
          </div>
        </label>

        <div class="s11-row" style="cursor:default;">
          <input type="checkbox" data-scan="s08" id="s11-chk-s08">
          <div class="s11-lbl">
            <label for="s11-chk-s08" style="cursor:pointer;"><span class="s11-tag">#8</span><b>📜 1884–2017 Missing-Era Time Machine</b></label>
            <span class="s11-desc">Closes the 1930→2012 gap (1880s USGS Topos + 1970–2017 NJGIN Flights)</span>
            <select id="s11-era-select" class="s11-era-sel">
              <option value="Infrared1995">1995–97 NJGIN Leaf-Off Color-Infrared (1m)</option>
              <option value="Infrared2002">2002 NJGIN Leaf-Off Color-Infrared (1ft)</option>
              <option value="Natural2007">2007–08 NJGIN Leaf-Off Natural Color (1ft)</option>
              <option value="Natural2017">2017 NJGIN Leaf-Off Natural Color (1ft)</option>
              <option value="Wetlands1970">1970s NJDEP Historical Aerial Mosaic</option>
              <option value="Tidelands1977">1977 NJDEP Historical Aerial Mosaic</option>
              <option value="HTMC_1890">1888–1905 19th-Century USGS Historical Topo</option>
            </select>
          </div>
        </div>

        <label class="s11-row">
          <input type="checkbox" data-scan="s09">
          <div class="s11-lbl">
            <span class="s11-tag">#9</span><b>🧲 Earth MRI / NJGWS Gammas & 1-mGal</b>
            <span class="s11-desc">77 high-res magnetic gamma anomalies + 128 1-mGal gravity contours</span>
          </div>
        </label>

        <label class="s11-row">
          <input type="checkbox" data-scan="s10">
          <div class="s11-lbl">
            <span class="s11-tag">#10</span><b>⚡ EarthScope MT (33), Vs30 & Sections</b>
            <span class="s11-desc">3D crustal conductivity stations (4P.NJK59 Jenny Jump) + Vs30 + lithology</span>
          </div>
        </label>
      </div>
    `;
    document.body.appendChild(deck);

    function applyOpacity() {
      Object.values(activeLayers).forEach((grp) => {
        if (!grp) return;
        grp.eachLayer((lyr) => {
          if (typeof lyr.setOpacity === "function") lyr.setOpacity(currentOpacity);
        });
      });
    }

    document.getElementById("s11-opacity").addEventListener("input", (e) => {
      currentOpacity = Number(e.target.value) / 100;
      document.getElementById("s11-op-val").textContent = `${e.target.value}%`;
      applyOpacity();
    });

    function makeDualCorridorOverlay(prefix) {
      const grp = L.layerGroup();
      L.imageOverlay(`${mobPfx}${prefix}_washington_15mi.png`, WASH_BOUNDS, { opacity: currentOpacity, interactive: false }).addTo(grp);
      L.imageOverlay(`${mobPfx}${prefix}_pittstown_15mi.png`, PITT_BOUNDS, { opacity: currentOpacity, interactive: false }).addTo(grp);
      return grp;
    }

    function makeArcGisExportOverlay(serviceUrl, extraParams = {}) {
      // Lightweight dynamic ImageServer overlay on pan/zoom
      const grp = L.layerGroup();
      let imgOverlay = null;
      async function refresh() {
        if (!map.hasLayer(grp)) return;
        const b = map.getBounds();
        const sz = map.getSize();
        const params = new URLSearchParams({
          bbox: `${b.getWest()},${b.getSouth()},${b.getEast()},${b.getNorth()}`,
          bboxSR: "4326",
          imageSR: "3857",
          size: `${Math.min(1400, Math.max(400, sz.x))},${Math.min(1400, Math.max(400, sz.y))}`,
          format: "jpgpng",
          transparent: "true",
          f: "image",
          ...extraParams
        });
        const url = `${serviceUrl}/exportImage?${params.toString()}`;
        const bounds = [[b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]];
        const next = L.imageOverlay(url, bounds, { opacity: currentOpacity, interactive: false });
        next.addTo(grp);
        if (imgOverlay) {
          setTimeout(() => { try { grp.removeLayer(imgOverlay); } catch (_) {} imgOverlay = next; }, 350);
        } else {
          imgOverlay = next;
        }
      }
      grp._onMove = () => refresh();
      grp.on("add", () => {
        refresh();
        map.on("moveend", grp._onMove);
      });
      grp.on("remove", () => {
        map.off("moveend", grp._onMove);
      });
      return grp;
    }

    function buildEraLayer(val) {
      if (val === "HTMC_1890") {
        const grp = L.layerGroup();
        L.imageOverlay(`${mobPfx}usgs_1890_topo_washington.png`, [[40.7366, -75.0040], [40.7866, -74.9400]], { opacity: currentOpacity }).addTo(grp);
        L.imageOverlay(`${mobPfx}usgs_1890_topo_pittstown.png`, [[40.5830, -74.9900], [40.6330, -74.9260]], { opacity: currentOpacity }).addTo(grp);
        const dyn = makeArcGisExportOverlay(
          "https://historical1.arcgis.com/arcgis/rest/services/USGS_Historical_Topographic_Maps/ImageServer",
          { mosaicRule: JSON.stringify({ mosaicMethod: "esriMosaicAttribute", where: "Date_On_Map <= 1925", sortField: "Date_On_Map", sortValue: "1880" }) }
        );
        dyn.addTo(grp);
        return grp;
      }
      const grp = L.layerGroup();
      L.tileLayer.wms(`https://img.nj.gov/imagerywms/${val}`, {
        layers: val,
        format: "image/png",
        transparent: true,
        opacity: currentOpacity,
        maxZoom: 20,
        attribution: `NJGIN ${val}`
      }).addTo(grp);
      return grp;
    }

    async function toggleScan(code, on) {
      if (!on) {
        if (activeLayers[code]) {
          map.removeLayer(activeLayers[code]);
          delete activeLayers[code];
        }
        return;
      }

      let grp = L.layerGroup();

      if (code === "s07") {
        const d = await window.__s11LoadSubterranean();
        // Karst polygons
        (d.karst_zones || []).forEach((kz) => {
          L.polygon(kz.pts, { color: "#a855f7", weight: 1.3, fillColor: "#a855f7", fillOpacity: 0.14 })
            .bindPopup(`<b>🕳️ Carbonate Karst Sinkhole Belt</b><br>${kz.label}`)
            .addTo(grp);
        });
        // Bedrock faults
        (d.faults || []).forEach((fl) => {
          L.polyline(fl.pts, { color: "#ef4444", weight: 1.8, dashArray: "5,4", opacity: 0.82 })
            .bindPopup(`<b>⚡ Mapped Bedrock Fault / Fracture</b><br>${fl.label}`)
            .addTo(grp);
        });
        // Igneous dikes
        (d.dikes || []).forEach((dk) => {
          L.polyline(dk.pts, { color: "#f97316", weight: 2.0, opacity: 0.85 })
            .bindPopup(`<b>🌋 Igneous Diabase / Pegmatite Dike</b><br>${dk.label}`)
            .addTo(grp);
        });
        // Subterranean points
        const catColor = {
          "Abandoned Mine": "#f59e0b",
          "Major Underground Mine": "#dc2626",
          "Limestone Cavern": "#c084fc",
          "Subterranean Tunnel": "#38bdf8",
          "Karst Sinkhole Zone": "#e879f9",
          "Mine Subsidence Zone": "#fb7185",
          "Subsidence / Collapse": "#f43f5e",
          "Karst / Fault Spring": "#22d3ee",
          "Deep Exploration Shaft": "#facc15",
          "Quarry / Excavation": "#94a3b8"
        };
        (d.points || []).forEach((pt) => {
          const col = catColor[pt.cat] || "#fbbf24";
          const rad = pt.cat.includes("Cavern") || pt.cat.includes("Tunnel") || pt.cat.includes("Major") ? 7 : 4.5;
          L.circleMarker([pt.lat, pt.lon], {
            radius: rad, color: "#0f172a", weight: 1.2, fillColor: col, fillOpacity: 0.92
          }).bindPopup(`
            <div style="min-width:210px;font-family:system-ui,sans-serif;font-size:12px;">
              <b style="color:#0284c7;">${pt.cat}: ${pt.name}</b><br>
              <span><b>Detail:</b> ${pt.sub}</span><br>
              <span><b>Coords:</b> ${pt.lat.toFixed(5)}, ${pt.lon.toFixed(5)}</span><br>
              <span><b>Dist:</b> ${pt.dist_wash_mi} mi to 12 Prosper | ${pt.dist_pitt_mi} mi to Pittstown</span><br>
              <span style="font-size:10.5px;color:#64748b;">${pt.source}</span><br>
              <button onclick="window.openXray3dTwin && window.openXray3dTwin(${pt.lat},${pt.lon},'${pt.name.replace(/'/g, "")}')"
                style="margin-top:5px;background:#0284c7;color:#fff;border:none;border-radius:4px;padding:4px 8px;cursor:pointer;font-weight:700;">
                🧊 View 3D Subsurface Cutaway
              </button>
            </div>
          `).addTo(grp);
        });
      } else if (code === "s11") {
        const d = await window.__s11LoadBathymetry();
        (d.contours || []).forEach((ct) => {
          L.polyline(ct.pts, { color: "#06b6d4", weight: 1.3, opacity: 0.78 })
            .bindPopup(`<b>🌊 Bathymetric Contour</b><br>${ct.lake}<br>Depth: <b>${ct.depth_ft} ft</b>`)
            .addTo(grp);
        });
        (d.drowned_sites || []).forEach((ds) => {
          L.circleMarker([ds.lat, ds.lon], {
            radius: 7.5, color: "#fff", weight: 1.5, fillColor: "#0284c7", fillOpacity: 0.95
          }).bindPopup(`
            <div style="max-width:240px;font-size:12px;">
              <b>🌊 Drowned Pre-Reservoir Feature</b><br>
              <b>${ds.name}</b><br>
              Max Basin Depth: <b>${ds.max_depth_ft} ft</b><br>
              <span style="font-size:11px;">${ds.notes}</span>
            </div>
          `).addTo(grp);
        });
      } else if (code === "s01") {
        grp = makeDualCorridorOverlay("lband_radar");
      } else if (code === "s02") {
        grp = makeArcGisExportOverlay("https://maps.nj.gov/arcgis/rest/services/Basemap/Ortho_Top/ImageServer");
      } else if (code === "s03") {
        grp = makeDualCorridorOverlay("predawn_thermal");
      } else if (code === "s04") {
        grp = makeDualCorridorOverlay("mineralogy_emit");
      } else if (code === "s05") {
        grp = makeDualCorridorOverlay("gedi_canopy");
        L.tileLayer("https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/GEDI_ISS_L4B_Aboveground_Biomass_Density_Mean_201904-202303/default/default/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png", {
          maxNativeZoom: 7, maxZoom: 19, opacity: currentOpacity * 0.55
        }).addTo(grp);
      } else if (code === "s06") {
        grp = makeDualCorridorOverlay("black_marble");
        L.tileLayer("https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png", {
          maxNativeZoom: 8, maxZoom: 19, opacity: currentOpacity * 0.65
        }).addTo(grp);
      } else if (code === "s08") {
        const val = document.getElementById("s11-era-select").value;
        grp = buildEraLayer(val);
      } else if (code === "s09") {
        const d = await window.__s11LoadEarthMriMt();
        const em = d.scan_09_earth_mri_geophysics || {};
        (em.njgws_magnetic_anomalies || []).forEach((m) => {
          L.polygon(m.pts, { color: "#ec4899", weight: 1.5, fillColor: "#ec4899", fillOpacity: 0.16 })
            .bindPopup(`<b>🧲 NJGWS / Earth MRI Magnetic Anomaly</b><br>Intensity: <b>${m.gammas} gammas</b>`)
            .addTo(grp);
        });
        (em.njgws_1mgal_gravity_contours || []).forEach((g) => {
          L.polyline(g.pts, { color: "#eab308", weight: 1.7, dashArray: "6,3" })
            .bindPopup(`<b>⚖️ NJGWS 1-mGal Gravity Contour</b><br>Bouguer Anomaly: <b>${g.mgal} mGal</b>`)
            .addTo(grp);
        });
      } else if (code === "s10") {
        const d = await window.__s11LoadEarthMriMt();
        const mt = d.scan_10_mt_vs30_borehole_logs || {};
        L.tileLayer("https://earthquake.usgs.gov/arcgis/rest/services/eq/vs30/MapServer/tile/{z}/{y}/{x}", {
          maxNativeZoom: 11, maxZoom: 19, opacity: currentOpacity * 0.55, attribution: "USGS Vs30 Shear-Wave Velocity"
        }).addTo(grp);
        (mt.njgws_subsurface_cross_sections || []).forEach((cs) => {
          L.polyline(cs.pts, { color: "#10b981", weight: 3.0 })
            .bindPopup(`<b>📐 NJGWS Subsurface Bedrock Cross-Section</b><br>${cs.label}`)
            .addTo(grp);
        });
        (mt.earthscope_mt_stations || []).forEach((st) => {
          L.circleMarker([st.lat, st.lon], {
            radius: 7, color: "#fff", weight: 1.6, fillColor: "#10b981", fillOpacity: 0.95
          }).bindPopup(`
            <b>⚡ EarthScope Magnetotelluric (MT) 3D Crustal Station</b><br>
            Station: <b>${st.net}.${st.station}</b> (${st.site_name})<br>
            Elev: ${st.elev_m} m | Active: ${st.start} → ${st.end}<br>
            <a href="${st.spud_3d_tf_url}" target="_blank" rel="noopener">Open IRIS EMTF 3D Impedance Tensor →</a>
          `).addTo(grp);
        });
      }

      activeLayers[code] = grp;
      grp.addTo(map);
    }

    deck.querySelectorAll('input[type="checkbox"][data-scan]').forEach((chk) => {
      chk.addEventListener("change", () => {
        toggleScan(chk.dataset.scan, chk.checked).catch((err) => console.warn("Scan toggle error:", err));
      });
    });

    document.getElementById("s11-era-select").addEventListener("change", () => {
      const chk8 = document.getElementById("s11-chk-s08");
      if (!chk8.checked) chk8.checked = true;
      toggleScan("s08", false).then(() => toggleScan("s08", true));
    });
  }

  // Poll briefly until Leaflet `window.map` is initialized on any map page
  let tries = 0;
  const poll = setInterval(() => {
    tries += 1;
    if (window.map && typeof window.map.addLayer === "function" && window.L) {
      clearInterval(poll);
      buildDeck(window.map);
    } else if (tries > 40) {
      clearInterval(poll);
    }
  }, 250);
})();
