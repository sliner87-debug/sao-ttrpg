import json
import os
import re
import sys
import requests

UA = {"User-Agent": "Mozilla/5.0"}
addr = sys.argv[1] if len(sys.argv) > 1 else "12 Prosper Way, Washington, NJ 07882"
pin = sys.argv[2] if len(sys.argv) > 2 else ""

os.makedirs("deep_osint_output", exist_ok=True)
report = {"address": addr, "pams_pin": pin, "records": {}}

# 1. Geocode
rg = requests.get(
    "https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates",
    params={"SingleLine": addr, "maxLocations": 1, "outFields": "*", "f": "json"},
    headers=UA,
    timeout=12,
).json()
cand = (rg.get("candidates") or [{}])[0]
loc = cand.get("location") or {"x": -74.971436, "y": 40.761205}
lon, lat = loc["x"], loc["y"]
report["coordinates"] = {"lat": lat, "lon": lon}

# 2. NJGIN Parcel if pin not provided
if not pin:
    rp = requests.get(
        "https://maps.nj.gov/arcgis/rest/services/Framework/Cadastral/MapServer/0/query",
        params={"geometry": f"{lon},{lat}", "geometryType": "esriGeometryPoint", "inSR": "4326", "spatialRel": "esriSpatialRelIntersects", "outFields": "*", "returnGeometry": "false", "f": "json"},
        headers=UA,
        timeout=12,
    ).json()
    p0 = ((rp.get("features") or [{}])[0]).get("attributes") or {}
    pin = p0.get("PAMS_PIN", "")
    report["records"]["njgin_cadastral"] = p0

# 3. Direct NJParcels Owner & Tax Scrape (Server-side, zero CORS limit)
if "_" in pin:
    pts = pin.split("_")
    u = f"https://njparcels.com/property/{pts[0]}/{pts[1]}/{pts[2]}"
    r = requests.get(u, headers=UA, timeout=12)
    if r.status_code == 200:
        txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " | ", r.text))
        report["records"]["njparcels_url"] = u
        report["records"]["njparcels_extract"] = txt[:3500]

# 4. CMS NPPES Non-CORS Registry
zip_m = re.search(r"\b(\d{5})\b", addr)
if zip_m:
    rn = requests.get("https://npiregistry.cms.hhs.gov/api/", params={"version": "2.1", "postal_code": zip_m.group(1), "limit": 20}, timeout=10).json()
    pfx = " ".join(addr.split(",")[0].upper().split()[:2])
    hits = []
    for it in rn.get("results", []):
        if any(str(a.get("address_1", "")).upper().startswith(pfx) for a in it.get("addresses", [])):
            hits.append(it.get("basic", {}))
    report["records"]["nppes_entities"] = hits

with open("deep_osint_output/dossier.json", "w", encoding="utf-8") as f:
    json.dump(report, f, indent=2)
with open("deep_osint_output/dossier.md", "w", encoding="utf-8") as f:
    f.write(f"# Server-Side Deep OSINT Dossier: {addr}\n\n```json\n{json.dumps(report, indent=2)[:8000]}\n```\n")
print("Deep OSINT dossier generated in deep_osint_output/")
