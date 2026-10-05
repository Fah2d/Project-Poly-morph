# LevelRead spec

Source of truth for the phased build. Re-read before starting each phase.

> **Incomplete.** Phases 1 and 2 were never provided verbatim. Phases 3-8 are verbatim.

## Stack reminder

Next.js (App Router) + TypeScript + Tailwind. No login or database: all progress lives in localStorage. Gemini key only in server route handlers. Playful, game-like UI: XP bars, level-up animations, domain emojis and colors, mobile-friendly.

## Global rules

- Never expose the API key to the client.
- All Gemini outputs must be strict JSON validated before use.
- Keep code typed and small-file; no unused dependencies.
- Tell me before installing any dependency not listed in the spec.
- After each phase, list any assumptions you made.

### Global rules as first stated in Phase 3

- Never expose the API key to the client.
- All Gemini outputs must be strict validated JSON.
- Keep code typed and small-file.
- No unused dependencies.
- Ask before installing anything not listed in the phase. Phase 3 allowed `@mozilla/readability` and `jsdom`; `@types/jsdom` was approved afterwards.
- Stop after each phase and wait for "go".

## Phase 1

_Not yet provided._ Phase 3 says Phases 1-2 covered the domains, types, and `lib/gemini.ts` `generateJson`, with zod schemas and retries.

## Phase 2

_Not yet provided._

## Phase 3: Resource pipeline (API-only, no seeded articles)

Context: Phases 1-2 are done (domains, types, lib/gemini.ts generateJson with zod schemas and retries). Global rules: never expose the API key to the client, all Gemini outputs must be strict validated JSON, keep code typed and small-file, no unused dependencies, tell me before installing anything not listed here (you may install @mozilla/readability and jsdom). Stop after this phase and wait for my "go".

POST /api/resources { domainId } returns 3 resources.

1. Ask Gemini (JSON) for 3 distinct, interesting, beginner-friendly subtopics within the domain (use the domain's searchKeywords for guidance).
2. For each subtopic, search free APIs first, in the order given by the domain's preferredSources, in /lib/sources.ts: Wikipedia (REST/search API), dev.to API, Hacker News Algolia API, Reddit public JSON (skip gracefully if blocked). Pick the best candidate per subtopic.
3. Fallback only if no usable API result: call Gemini with the google_search grounding tool to find a real article URL (grounding may not combine with JSON schema mode, so use a separate call path and parse the result yourself), then fetch the page and extract the main text with @mozilla/readability + jsdom in /lib/extract.ts.
4. Reject any resource that fails to fetch, is paywalled, or has under 300 words of extracted text; try the next candidate. The 3 resources must come from 3 different subtopics and have distinct URLs.
5. Each returned resource: id, title, url, source, 1-2 sentence summary (Gemini), wordCount, readMinutes (ceil(words / 200)). Keep the full cleaned text server-side (in-memory cache keyed by resource id/URL) so later phases can use it; never send the full text to the client.
6. Cache results per domain per day to save free-tier quota. Run the Gemini calls in parallel where possible to keep response time down.

UI: /domain/[id] shows the 3 resource cards (title, source badge, summary, "~X min read"), a loading skeleton, and a retry button on failure. Remove the "arrive in Phase 3" placeholder.

Acceptance:

- For at least 5 different domains, 3 real, readable resources load.
- At least one test shows the grounding fallback working.
- Bad or short URLs are filtered out.
- tsc, eslint, and build pass.
- List any assumptions you made.

### Phase 3 status (as built)

- Model: `GEMINI_MODEL` env var, default `gemini-3.8-flash`; currently set to `gemini-3.1-flash-lite`.
- The Google Search grounding tool is not available on the free tier for Gemini 3.x. Its fallback path was verified only with a mocked grounded response.
- Full article text lives server-side in `lib/resourceStore.ts`. Read it with `getStoredResource(id)`.
- Set `LEVELREAD_CONTACT` (an email or URL) to raise the Wikimedia rate limit from 10 to 200 requests/min.

## Phase 4: Reading + quiz

- Selecting a resource opens a session page: link opens in a new tab, read-time shown, and an "I finished reading" button (with a small honesty note, no verification).
- POST /api/quiz { resourceId }: Gemini generates 5 MCQs from the cached article text (JSON: question, 4 options, correctIndex, one-line explanation). Questions must be answerable from the article only.
- Quiz UI: one question at a time, instant feedback with the explanation, final score screen.
- XP: up to 30 (6 per correct answer).
- Acceptance: quiz matches the article content; score and XP are calculated correctly.

## Phase 5: Explain step

- POST /api/explain-question { resourceId }: Gemini asks ONE open-ended question testing real understanding (not recall).
- User types an answer in their own words (minimum 20 words).
- POST /api/grade-explain { resourceId, question, answer }: Gemini returns JSON {score 0-10, feedback (2-3 sentences, encouraging, says what was good and what was missed)}.
- XP: up to 40 (score * 4).
- Acceptance: vague answers score low, good answers score high; feedback is specific to the article.

## Phase 6: Tell a friend step

- User writes (a) what they told a friend and (b) the friend's reaction.
- POST /api/grade-friend: Gemini grades clarity and effort only (it can't verify the conversation), returns {score 0-10, feedback}.
- XP: up to 20 (score * 2).
- After all steps are complete: +10 bonus XP and a session summary screen with total XP earned.
- Acceptance: empty or low-effort text scores low; the session can only be completed once per resource.

## Phase 7: XP, levels, profile

- /lib/xp.ts: domain XP and levels. Level N requires about 100 * N^1.5 total XP. Overall level is computed from the sum of all domain XP using the same formula.
- /lib/storage.ts: typed localStorage wrapper holding progress per domain, the session history, and the day's cached picks. Handle missing or corrupted data safely, with a versioned schema.
- Level-up animation/toast whenever a domain level or the overall level increases.
- /profile page: overall level + XP bar, a bar per domain (only domains with XP, plus locked/greyed ones), session history list (date, domain, resource title, XP earned), and a "Reset progress" button with confirmation.
- Show a small overall level + XP bar in the header on all pages.
- Acceptance: XP persists across refresh; levels and bars update after each session; reset works.

## Phase 8: Polish

- Consistent loading and error states everywhere, plus a friendly message when the Gemini free-tier limit is hit ("come back in a minute").
- Basic animations (card hover, XP bar fill, confetti on level-up), accessible contrast, and a responsive check at 375px width.
- A README with setup (get a Gemini API key, create .env.local, npm run dev) and how the resource pipeline works.
- Acceptance: a full run-through works on mobile width with no console errors.
