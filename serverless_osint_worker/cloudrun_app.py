"""
cloudrun_app.py — Route A Serverless CORS-Free Deep-OSINT Microservice (Google Cloud Run)
Deploy via: gcloud run deploy sao-xray-osint --source serverless_osint_worker --allow-unauthenticated --region us-east1
"""
import os
import re
import requests
from flask import Flask, jsonify, request

app = Flask(__name__)
UA = {"User-Agent": "Mozilla/5.0 (compatible; GISResearchService/1.0)"}


def add_cors(resp):
    resp.headers["Access-Control-Allow-Origin"] = "*"
    resp.headers["Access-Control-Allow-Methods"] = "GET, OPTIONS"
    resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return resp


@app.after_request
def after_req(resp):
    return add_cors(resp)


@app.route("/scrape", methods=["GET", "OPTIONS"])
def scrape():
    if request.method == "OPTIONS":
        return ("", 204)
    pin = (request.args.get("pin") or "").strip()
    zip5 = (request.args.get("zip") or "").strip()[:5]
    street = (request.args.get("street") or "").strip()
    out = {"pin": pin, "street": street, "zip": zip5, "njparcels": None, "nppes": []}

    if "_" in pin:
        parts = pin.split("_")
        if len(parts) >= 3:
            u = f"https://njparcels.com/property/{parts[0]}/{parts[1]}/{parts[2]}"
            try:
                r = requests.get(u, headers=UA, timeout=10)
                if r.status_code == 200:
                    html = r.text
                    def grab(pat):
                        m = re.search(pat, html, re.I | re.S)
                        return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", m.group(1))).strip() if m else ""
                    out["njparcels"] = {
                        "url": u,
                        "title": grab(r"<title>([^<]+)</title>"),
                        "owner": grab(r"(?:Owner|Property Owner)[^<]*</t[hd]>\s*<td[^>]*>(.*?)</td>"),
                        "mailing": grab(r"Mailing Address[^<]*</t[hd]>\s*<td[^>]*>(.*?)</td>"),
                        "taxes": grab(r"(?:Taxes|Calculated Taxes)[^<]*</t[hd]>\s*<td[^>]*>(.*?)</td>"),
                    }
            except Exception as e:
                out["njparcels_error"] = str(e)

    if zip5:
        try:
            nr = requests.get("https://npiregistry.cms.hhs.gov/api/", params={"version": "2.1", "postal_code": zip5, "limit": 30}, timeout=8).json()
            pfx = " ".join(street.upper().split()[:2])
            for it in nr.get("results", []):
                if not pfx or any(str(a.get("address_1", "")).upper().startswith(pfx) for a in it.get("addresses", [])):
                    b = it.get("basic", {})
                    nm = b.get("organization_name") or f"{b.get('first_name','')} {b.get('last_name','')}".strip()
                    if nm:
                        out["nppes"].append({"name": nm, "role": b.get("credential") or "NPPES Entity"})
        except Exception:
            pass

    return jsonify(out)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 8080)))
