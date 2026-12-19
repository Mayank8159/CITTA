# CITTA Small

Cognitive Intelligence through Transient Thought Architecture

Run npm ci and set CITTA_API_URL and CITTA_API_TOKEN in the server environment or ignored .env.local. Use npm run dev for development. Production requires a Next.js server with the /api/citta route. The existing Vercel project is citta.

## Checks

Run npm run lint, npm run typecheck, npm test and npm run build. Install Chromium with npx playwright install chromium before running npm run test:e2e. The browser tests use the production build and create real backend data, including feedback. Use a dedicated test backend when available.

## Privacy and recovery

The public site supports anonymous visitors. Each session requires a signed HttpOnly cookie scoped to the host. Session titles, IDs, selection, preferences and feedback metadata persist in browser storage. Messages load from the backend. Shared browser profiles share access. Clearing site data, cookie eviction, cookie expiry after a year or rotating the signing token can make history inaccessible. Delete conversations from Settings before clearing site data.

The proxy never lists shared sessions or accesses global memory. Memory Explorer searches a selected conversation. Simulations run on the server for the selected inputs and up to 60 cognitive steps. Chat uses the previous successful transition. Regeneration uses the original step and increments the variant. Review history after an uncertain write before resending.
