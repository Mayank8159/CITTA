# CITTA Medium v15

Cognitive Intelligence through Transient Thought Architecture

[Open the existing workspace](https://citta-rose.vercel.app/chat). The Next.js App Router frontend runs in the Vercel project `citta`. It uses the existing AWS Lambda API in ap-southeast-2.

## Development

Run `npm ci`, configure the server environment, then run `npm run dev`. The server requires `CITTA_API_TOKEN`. The optional `CITTA_API_URL` defaults to `https://rkhz7cngr0.execute-api.ap-southeast-2.amazonaws.com`. Keep local values in ignored `.env.local`. Never use a public prefix for the token. A server runtime is required for `/api/citta`.

## Conversations

- The model header reads readiness, name and version from `/ready` on connection and periodically while visible. The live Medium v15 version at integration was `baa38725e7dc197c`.
- Open Emotional Analysis below a reply for independent percentages. Backend levels take precedence. Fallback cutoffs are 35% and 70%. Missing estimates stay unavailable. The orb blends reply scores and shows interface activity. The animation does not measure computation.
- Cognitive Insights separates message tone, response tone and simulated state. Select a turn or expand the timeline to compare turns and toggle series. Emotion values are experimental AI estimates and may be inaccurate.
- Open the book beside the composer for lessons, language switches and recall prompts. English, Hindi and Hinglish are available for selected topics. Try `नालंदा`, `Quiz me`, then `Bihar` or `जवाब बताओ`. The backend supplies the question and feedback. Unstructured quizzes stay in chat. A structured `quiz.question` enables the card.
- Use the last reply’s regenerate action to replace it with an incremented variant at its original step. Ratings use the returned response ID. Read aloud depends on the browser and installed voices.

## Privacy and recovery

The same-origin proxy attaches the token server-side. A signed HttpOnly cookie authorizes each session. Session history refresh filters the backend’s first page to signed IDs and merges it with the local index. The shared global list and global memory are never sent to the browser. Memory Explorer searches the selected conversation. The state and trace endpoints require the same cookie as chat.

This browser stores session titles, IDs, selection, preferences and rating metadata. Messages and estimates load from the backend. Shared browser profiles share access. Clearing site data, cookie eviction, expiry after a year or rotating the signing token can make history inaccessible. Delete conversations from Settings before clearing site data.

Upstream calls time out after 25 seconds. Conflicts and uncertain chat writes trigger readback without an automatic resend. Review saved replies before resubmitting. If readback fails, refresh the conversation first.

## Verification

Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`. Install Chromium with `npx playwright install chromium`, then use `npm run test:e2e`. By default Playwright starts the local production build. Set `CITTA_E2E_URL` to the authorized deployment URL to exercise its server route instead. Browser tests create synthetic sessions, submit feedback, exercise the simulation and delete test conversations in isolated browser contexts. Use only an authorized environment.
