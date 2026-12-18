# चित्त

Cognitive Intelligence through Transient Thought Architecture is a Buddhist-inspired research frontend for inspecting perception, affect, memory, and action. Everything runs in the browser. Computed emotions and simulated mind-states provide no evidence of subjective consciousness.

## Setup

Use Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The production build writes a static site to `out/`. Serve that directory with a static host that resolves clean URLs to the corresponding HTML files.

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run build
```

Set `CITTA_CHROMIUM` to a local Chromium-family executable to use an existing browser in Playwright.

## How the prototype works

- **Chat** classifies messages by keyword and selects from deterministic canned replies. Regeneration uses the next variant of the same turn, and ratings are available in Learning Lab.
- **Mind Lab and Emotion Lab** share the same local trace. For each affect dimension, the simulator computes `e_next = clip(alpha * e_current + (1 - alpha) * stimulus, 0, 1)`. Valence and arousal are illustrative functions of the resulting vector. The most recent 60 transitions are retained.
- **Memory Explorer** uses typed example records and stores local deletions. Restoring examples reinstates the initial fixture set.
- **Learning Lab** compares a fixed uniform action distribution with an adaptive distribution. At every step it reweights action probabilities by an exponentiated advantage over the fixed baseline and mixes in a uniform exploration term. The four reward inputs per action are synthetic. Chat ratings appear as a separate feedback history and do not train the demo policy.
- **Settings and sessions** use Zustand persistence backed by browser local storage. Reduced motion applies automatically when requested by the operating system or in Settings. The WebGL visualization is loaded on demand and has a procedural static fallback.

## Future FastAPI integration

`src/types/citta.ts` contains the shared contracts. `src/lib/citta-service.ts` defines `CittaService`, its mock implementation, and the exported adapter used by the client. Fixtures live in `src/mocks`. Zustand provides the current session lifecycle and local simulation state.

A future adapter can implement `chat()` against `POST /chat`; retain the local simulator for offline labs. When the backend owns sessions, add asynchronous session state and trace reads for `GET /sessions/{id}/state` and `GET /sessions/{id}/trace`, and replace the local session removal and feedback persistence paths with calls to `DELETE /sessions/{id}` and `POST /feedback`. Use `GET /health` to represent service availability. Configure the API base URL when that adapter is introduced. The static prototype does not implement or call these endpoints.

The UI uses bundled OFL-licensed DM Sans and Tiro Devanagari Sanskrit, Lucide icons, and original procedural visuals. The heading typeface comes from a design for the Murty Classical Library of India and supports the Latin diacritics used for Pāli transliteration. [Tiro Typeworks](https://www.tiro.com/fonts/tiro-devanagari-sanskrit)
