# Relationship Space — MVP (working name)

Public portfolio project for an ethical, mobile-first relationship discovery tool, Russian / English. The application has an independent light lavender/indigo visual system. No chat upload, covert monitoring, diagnosis or ranking of people. The name is provisional.

## Try locally
Node 20+; no package dependencies.
```sh
npm test
npm run dev
```
Open http://localhost:3000. The free conversation-card mode, questionnaire demo, provisional profiles, comparison and approximate astronomy calculations work without cloud credentials. Demo data is browser-local; use invented examples, not sensitive real data. The public sample does not include real personal records.

## What is implemented
- Multiple separate romantic relationship spaces; own private questionnaire.
- Six structured categories (24 questions), 16 open profile questions, and 36 original conversation cards in 3 depths. Random draw with no repetition in a deck, two sequential ready taps, skip, swipe, and reshuffle. Async shared responses in each space.
- Exact-choice matching / topic to discuss / insufficient data, never a predictive percentage. Draft answers are unconfirmed, visible only to initiator; excluded from shared map.
- Guest invitation tokens are random 256-bit, hashed at rest, expire after 7 days, revocable, one submission and one account claim; guest sends only chosen answers.
- Account auth, per-space sharing, joint journal (requires both participants), and ability to leave/remove spaces are written for Supabase.
- Approximate tropical geocentric natal positions and major synastry aspects using simplified orbital elements and lunar corrections; user supplies historical UTC offset. No houses, Ascendant, Pluto, exact ephemeris, composite or Saju in this version. Not evidence of compatibility. Planetary algorithm reference: Paul Schlyter, https://stjarnhimlen.se/comp/ppcomp.html .
- AI endpoint uses only whitelisted shared structured answer choices with express bilateral opt-in, not names, chat logs, free text, draft or birth data. Requires own configured model/key. Deterministic questions are available without AI.

## Deploy on Vercel
Import this repository in Vercel. Framework preset: Other (config builds/tests and serves public/). No secrets in git. Configure SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY for auth & cloud data. Only the URL and publishable key are exposed via /api/config. Do not put a service-role key there.
1. Create a dedicated Supabase project and apply supabase/001_init.sql in SQL editor as a migration. Verify roles/RLS and RPC permissions in a staging environment.
2. Enable email auth; set Site URL and allowed redirect URLs to the deployed Vercel origin. Verify signup, confirmation, sign-in, revoking invites and claim with two separate test accounts.
3. Set the two environment variables on Vercel and redeploy. For optional AI set OPENAI_API_KEY and OPENAI_MODEL (server only). Add rate limiting and usage caps before enabling AI for a public launch.
4. Run integration/privacy checks: each participant sees only their own profile and shared space; owner draft never returned to partner; revoked/expired invite cannot submit; only participant can append journal; leaving withdraws partner responses and journal; manual deletion removes associated invite records. Review security and privacy terms before accepting real user data.

Cloud database/project and AI credentials must be provisioned separately; code has not been integration-tested against a live Supabase or LLM project. Deployment without credentials operates as explicitly marked demo. The current JS prototype provides a lightweight Vercel-native frontend + serverless API without a framework; Next.js may be added in a future refactor.

### Lavender redesign preview
The mobile UI is inspired by the approved original sculptural concept. Four primary navigation items, private connection list and a separate pair detail screen. The generated illustration contains no personal data.

For a new Supabase project, run both migration files in order: `supabase/001_init.sql` and `supabase/002_relationship_stage.sql`. Existing deployments should apply the second migration only once. Relationship mode requires both authenticated space members to independently confirm. Leaving a space resets both confirmations. Local demo permits simulation only for the fictional example; it is not a real partner's consent. The cloud remains disabled until configured.
