const CACHE_NAME = "sao-gis-xray-pwa-v4.0";
const PRECACHE_URLS = [
  "./manifest.json",
  "./mobile_maps/pwa_icon.svg",
  "./mobile_maps/window_manager.js",
  "./mobile_maps/all_11_scans_overlay_hub.js",
  "./mobile_maps/ai_xray_inspector.js",
  "./mobile_maps/xray_3d_viewer.js",
  "./mobile_maps/sao_all_292_sites_1m_bedrock_telemetry.json",
  "./mobile_maps/lost_1930_structures_both_corridors.json",
  "./mobile_maps/nj_subterranean_master.json",
  "./mobile_maps/nj_bathymetry_submerged.json",
  "./mobile_maps/scan_08_09_10_historic_earthmri_mt.json",
  "./mobile_maps/nwis_3d_boreholes_master.json",
  "./mobile_maps/ql2_3d_washington_core.json",
  "./mobile_maps/ql2_3d_pittstown_core.json",
  "./mobile_maps/washington_15mi_merged_map.html",
  "./mobile_maps/pittstown_15mi_merged_map.html",
  "./NW_NJ_Subterranean_Shafts_Mines_Caverns_Map.html",
  "./Tenth_Slack_Tide_Cardinal_Map.html"
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS).catch(() => {}))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Cache same-origin HTML, JS, JSON, and 15-mile scan PNGs + Leaflet CDN assets (Network-first with offline cache fallback)
  const isSameOrigin = url.origin === self.location.origin;
  const isLeafletCdn = /unpkg\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net/i.test(url.hostname);
  if (!isSameOrigin && !isLeafletCdn) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
