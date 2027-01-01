# LevelRead

A daily learning game. Pick a domain, read a real article, then prove you got it: a quiz, an explanation in your own words, and teaching it to a friend. Each step earns XP, and XP levels up your domains and your overall level.

Built with Next.js (App Router), TypeScript, Tailwind, and the Gemini API. There's no login and no database: progress lives in your browser's `localStorage`.

## Setup

1. **Get a Gemini API key.** Sign in at [Google AI Studio](https://aistudio.google.com/apikey) and create a key. The free tier works.
2. **Install dependencies.**
   ```bash
   npm install
   ```
3. **Create `.env.local`** in the project root:
   ```bash
   GEMINI_API_KEY=your-key-here

   # Optional
   GEMINI_MODEL=gemini-3.8-flash              # default; any Gemini model that supports JSON output
   LEVELREAD_CONTACT=you@example.com          # raises Wikipedia's rate limit (see below)
   ```
   The key is only read by server route handlers. It is never sent to the browser.
4. **Run it.**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000. Restart the dev server after editing `.env.local`.

### Free-tier limits

Free Gemini quotas are small and differ by model. They can be as low as 20 requests per day per model, and you can check yours at https://ai.dev/rate-limit. When a limit is hit, the app says so ("come back in a minute") instead of failing silently. To keep going, switch `GEMINI_MODEL` to another model, which has its own quota.

Roughly how many Gemini calls each action uses:

| Action | Gemini calls |
|---|---|
| Load a domain's 3 articles | 2 (subtopics + summaries), cached per domain per day |
| Quiz | 1, cached per article |
| Explain question | 1, cached per article |
| Grade an explanation | 1 |
| Grade "tell a friend" | 1 (0 if the text is nearly empty) |

## How a session works

1. **Read:** open the article in a new tab and come back when done (honor system).
2. **Quiz:** 5 multiple-choice questions written from the article, worth 6 XP per correct answer (max 30).
3. **Explain:** answer one open-ended question in at least 20 words. Gemini grades it 0-10 and gives feedback; you earn score × 4 XP (max 40).
4. **Tell a friend:** write what you told a friend and how they reacted. This is graded only on clarity and effort, since the conversation can't be verified, and earns score × 2 XP (max 20).
5. **Bonus:** finishing all steps adds +10 XP. Each article can be completed once.

Level N takes `100 × N^1.5` total XP (L1 = 100, L2 = 283, L3 = 520, …). Every domain has its own level. The overall level uses the same curve on the sum of all domain XP.

## How the resource pipeline works

`POST /api/resources { domainId }` returns 3 readable articles from 3 different subtopics. No articles are seeded; everything is found live.

1. **Subtopics (`lib/resources.ts`):** Gemini, in JSON mode, suggests 5 beginner-friendly subtopics for the domain, guided by the domain's `searchKeywords`. Three are used, and two are spares.
2. **Free APIs first (`lib/sources.ts`):** each subtopic is searched in the domain's `preferredSources` order, and all sources are queried in parallel.
   - **Wikipedia:** MediaWiki search plus plain-text extracts.
   - **dev.to:** by tag; the public API has no full-text search.
   - **Hacker News:** Algolia search; stories link to external articles.
   - **Reddit:** public JSON. It is often blocked for servers, so it is skipped without error.

   Candidates whose title shares no words with the subtopic are dropped (`lib/relevance.ts`; singular and plural forms, and accented and plain spellings, count as the same word). The rest are ranked by overlap, then by source order.
3. **Grounding fallback (`lib/grounding.ts`):** if no API result is usable, Gemini is called with the Google Search tool to find real article URLs. That call can't use JSON schema mode, so its text is parsed separately. Note that Google Search grounding is **not available on the free tier** for Gemini 3.x models; on the free tier this step finds nothing and the spare subtopics are used instead.
4. **Extraction and filters (`lib/extract.ts`):** pages are fetched and their main text is extracted with `@mozilla/readability` and `jsdom`. A candidate is rejected, and the next one tried, if it:
   - fails to load or isn't HTML;
   - looks paywalled (JSON-LD `isAccessibleForFree: false` or "subscribe to keep reading" text);
   - has under 300 words;
   - points at localhost or a private network, or redirects there (every redirect hop is checked before it is requested).

   URLs are normalized so the 3 results are always distinct.
5. **Summaries:** one Gemini call writes a 1-2 sentence summary for all 3 articles.
6. **Caching (`lib/resourceStore.ts`):** results are cached per domain per day in server memory. Each article's full cleaned text stays on the server, keyed by resource id. The quiz and grading routes read it from there, and it is never sent to the client. The cache resets when the server restarts.

Wikimedia limits clients without contact info to 10 requests per minute. Set `LEVELREAD_CONTACT` to raise that to 200.

All Gemini output is validated with zod before use (`lib/gemini.ts`), and invalid responses are retried. Quiz questions must quote the article word for word as evidence, or the quiz is regenerated. Gemini 500/503 errors are retried twice, after 1s and 3s.

## Project layout

```
app/
  api/            route handlers: resources, quiz, explain-question, grade-explain, grade-friend, health
  domain/[id]/    a domain's 3 articles
  session/[id]/   read → quiz → explain → tell a friend → summary
  profile/        levels, domain bars, history, reset
components/       UI (session steps in components/session, profile in components/profile)
lib/              gemini client, pipeline, grading, xp/levels, localStorage wrapper
SPEC.md           the phased build spec
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (also type-checks) |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check only |
| `npm test` | Unit tests for XP/levels, daily domain picks, session ids, saved progress, quiz validation, article title matching and the article URL guard (`lib/*.test.ts`) |

Tests use Node's built-in test runner and run the TypeScript directly, so they need Node 22.18+ (or 23.6+) and no extra packages.
