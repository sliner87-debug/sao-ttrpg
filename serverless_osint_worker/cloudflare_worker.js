/**
 * cloudflare_worker.js — Route A Serverless CORS-Free Deep-OSINT Scraper
 * Deploy free (100,000 req/day) via: npx wrangler deploy cloudflare_worker.js --name sao-xray-osint
 */
export default {
  async fetch(request) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);
    const pin = (url.searchParams.get("pin") || "").trim(); // e.g. 2121_68_2
    const zip = (url.searchParams.get("zip") || "").trim();
    const street = (url.searchParams.get("street") || "").trim();
    const out = { pin, street, zip, njparcels: null, nppes: [], fcc: [] };

    // 1. Parse NJParcels Official MOD-IV Owner, Mailing Address, Taxes & Deed Sales History
    if (pin && pin.includes("_")) {
      const [mun, blk, lot] = pin.split("_");
      try {
        const njpUrl = `https://njparcels.com/property/${encodeURIComponent(mun)}/${encodeURIComponent(blk)}/${encodeURIComponent(lot)}`;
        const r = await fetch(njpUrl, { headers: { "User-Agent": "Mozilla/5.0 (compatible; GISResearchBot/1.0)" } });
        if (r.ok) {
          const html = await r.text();
          const cleanField = (re) => {
            const m = html.match(re);
            return m ? m[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim() : "";
          };
          out.njparcels = {
            url: njpUrl,
            title: cleanField(/<title>([^<]+)<\/title>/i),
            owner: cleanField(/(?:Owner|Property Owner)[^<]*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i),
            mailing: cleanField(/(?:Mailing Address)[^<]*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i),
            taxes: cleanField(/(?:Taxes|Calculated Taxes)[^<]*<\/t[hd]>\s*<td[^>]*>([\s\S]*?)<\/td>/i)
          };
        }
      } catch (e) {
        out.njparcels_error = String(e);
      }
    }

    // 2. Query CMS NPPES Provider / Home-LLC Registry (non-CORS federal endpoint)
    if (zip) {
      try {
        const nr = await fetch(`https://npiregistry.cms.hhs.gov/api/?version=2.1&postal_code=${encodeURIComponent(zip)}&limit=25`);
        if (nr.ok) {
          const nj = await nr.json();
          const pfx = street.toUpperCase().split(/\s+/).slice(0, 2).join(" ");
          for (const item of (nj.results || [])) {
            const addrs = item.addresses || [];
            if (!pfx || addrs.some(a => String(a.address_1 || "").toUpperCase().startsWith(pfx))) {
              const basic = item.basic || {};
              const nm = basic.organization_name || `${basic.first_name || ""} ${basic.last_name || ""}`.trim();
              if (nm) out.nppes.push({ name: nm, credential: basic.credential || "Registered Entity" });
            }
          }
        }
      } catch (_) {}
    }

    return new Response(JSON.stringify(out), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json;charset=utf-8" }
    });
  }
};
