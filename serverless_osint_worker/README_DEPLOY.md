# Route A — Serverless CORS-Free Deep-OSINT Worker Deployment Guide

Three zero-cost deployment options are included and supported natively in `mobile_maps/ai_xray_inspector.js`:

1. **Zero-Sign-In Hybrid Browser Mode (Active Out of the Box):**
   Uses built-in read-only public CORS gateways + 24 direct CORS-enabled federal/state registries automatically on every tap.
2. **Cloudflare Workers ($0 Free Tier — 100,000 req/day):**
   ```bash
   npx wrangler deploy serverless_osint_worker/cloudflare_worker.js --name sao-xray-osint
   ```
   Paste the resulting `https://sao-xray-osint.<subdomain>.workers.dev` URL into `🔑 Free API Keys -> Custom OSINT Worker URL`.
3. **Google Cloud Run ($0 Free Tier — 2M req/month):**
   ```bash
   gcloud run deploy sao-xray-osint --source serverless_osint_worker --allow-unauthenticated --region us-east1
   ```
4. **GitHub Actions Server-Side Batch Harvester:**
   Trigger `.github/workflows/deep_osint_harvest.yml` from the GitHub Actions mobile web UI or via `gh workflow run deep_osint_harvest.yml -f address="12 Prosper Way, Washington, NJ 07882"`.
