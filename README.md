# Hadaya Liwa (هدايا ليوا)

**Al Dhafra producers, filling corporate gift orders together.** Tatweer Hackathon Edition 2 · Track 2: Community

> **Pivot, 15 Dec 2026.** Our Round 2 submission was **Wasl**, a WhatsApp + NFC/QR link between festival visitors and vendors. About 45 Tatweer teams built similar post-festival reorder tools, so we pivoted to **Hadaya Liwa**: Al Dhafra producers jointly fill corporate gift orders (Ramadan, Eid, National Day) as a cooperative. Same mission (lasting income after visitors leave), bigger repeat buyers. Carried over: WhatsApp-first and bilingual. Details: [docs/pivot.md](docs/pivot.md). The Wasl plan is kept for the record in [docs/plan.md](docs/plan.md).

**Live app:** https://hadaya-liwa.vercel.app · **Guided demo at [`/demo`](https://hadaya-liwa.vercel.app/demo)** · Buyer chat at `/` · Producer phones (simulated) at `/phones` · Admin at `/admin` · Tester log at `/test-log`

## Demo mode (current deployment)

The live app runs with **no third-party keys and dummy data**:

| Part | Demo mode (no keys) | With keys |
| --- | --- | --- |
| Assistant | Scripted assistant (`lib/scripted-agent.ts`): asks the same five questions in English or Arabic and calls the same pricing functions | Google Gemini (`GEMINI_API_KEY`) with function calling |
| WhatsApp | Simulated: producer messages appear on 4 on-screen phones at `/phones`, where you tap 1 or 2 | Twilio WhatsApp Sandbox |
| Storage | Vercel Blob in the project's own Vercel account (no outside key) | Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`) |
| Members | 4 sample producers with demo numbers +971500000001 to 4 | Testers' real numbers, set in `/admin` |

**Guided walkthrough:** open https://hadaya-liwa.vercel.app/demo on a laptop and press **Auto-play** (or **Next** step by step). It plays a full order on the live app: a buyer orders 250 Signature boxes, gets the quote, confirms, the four producers receive their shares, three accept and one declines, and the dashboard updates. Each run restores member stock first, so the split is always 107 / 71 / 53 / 19. Good for the demo video.

**How to test with 2 people (phone browsers):**
1. Buyer opens https://hadaya-liwa.vercel.app and orders, for example "250 Signature boxes", "28 December", "Abu Dhabi", "Test Company", then "yes".
2. Producer opens https://hadaya-liwa.vercel.app/phones, sees their share arrive and taps **1 · Accept** or **2 · Decline**.
3. Anyone with the admin password opens `/admin` and sees the order, each share and its status (refreshes every 5 s).
4. Each tester fills in `/test-log`.

## What it does

1. A company buyer messages the Hadaya Liwa WhatsApp number (or uses the web chat at `/`).
2. The assistant asks, one at a time: number of boxes, tier or per-box budget, deliver-by date, city, company.
3. It prices the order with the cooperative's rules and shows the quote. Every number comes from the pricing tool, never from the AI.
4. The buyer confirms. The order is split between member producers in proportion to their stock; leftover boxes go to the member with the lowest season earnings.
5. Each producer gets their share on WhatsApp in Arabic and English and replies **1** (accept) or **2** (decline).
6. `/admin` shows orders, each producer's share and their accept/decline status, refreshing every 5 seconds.

### Pricing rules (`lib/rules.ts`)

| Rule | Value |
| --- | --- |
| Tiers | Essential AED 60 · Signature AED 90 · Heritage AED 160 per box |
| Volume discount | 5% from 200 boxes, 8% from 500 |
| VAT | 5% on the discounted amount |
| Deposit | 30% of the total |
| Lead time | Delivery at least 7 days from today, or the quote is refused |
| Allocation | Proportional to member stock (rounded down); leftovers to the member with the lowest season earnings |

Worked example (tested in `tests/rules.test.ts`): 250 Signature boxes → AED 22,500 − 5% (1,125) = 21,375 + VAT 1,068.75 = **AED 22,443.75**, deposit AED 6,733.13. Split across the 4 sample members (stock 300/200/150/50): 107, 71, 53 and 17+2 = 19 boxes to Al Qasr Honey, the lowest earner.

## Real vs simulated

| Real | Simulated |
| --- | --- |
| Pricing, discounts, VAT and deposit calculations, delivery-date check | **Payments**: no payment link, no money collected |
| Allocation of each order across members | **VAT**: calculated and shown, no tax invoice issued |
| Orders, shares and accept/decline, stored and shown live in `/admin` | **Deposits**: calculated and shown, not collected |
| English and Arabic conversation | **Producers and stock**: 4 sample members with sample stock and earnings |
| Tester log | **WhatsApp** (in demo mode): on-screen phones at `/phones` instead of real messages |
| | **AI** (in demo mode): a scripted assistant instead of Gemini |
| | **Delivery and logistics**: not handled |

## Try it on WhatsApp (Twilio Sandbox)

1. Save **+1 415 523 8886** in your contacts (Twilio's sandbox number; ours may differ, see the banner on the home page).
2. Send the sandbox join phrase shown on the home page (for example `join <two-words>`) to that number on WhatsApp. Twilio replies that you joined.
3. Say hello, for example "We need 150 gift boxes for National Day" or "نحتاج 150 علبة هدايا لليوم الوطني".
4. To start over, send `new order` or `طلب جديد`.

**Producers** must also join the sandbox the same way (the sandbox only delivers to numbers that joined in the last 72 hours), and their number must be saved against a member in `/admin`. When an order is confirmed they get their share and reply `1` or `2`.

## Run and deploy

```bash
npm install
cp .env.example .env.local   # fill in the values
npm test                     # rules, order flow, webhook signature and dedupe
npm run dev
```

With no keys at all the app runs in demo mode. Locally it keeps data in memory; on Vercel, connect a Blob store (Storage → Create → Blob) and it uses that.

**Deploy:**
1. Supabase: create a project, run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor, copy the project URL and service-role key.
2. Vercel: import this repository, set every variable from [`.env.example`](.env.example), deploy. Set `PUBLIC_BASE_URL` to the production URL and redeploy.
3. Twilio: Console → Messaging → Try it out → Send a WhatsApp message → Sandbox settings. Set **When a message comes in** to `https://<your-app>/api/whatsapp` (POST).
4. In `/admin`, put the testers' WhatsApp numbers on the members who should receive shares.

## Code map

```
lib/rules.ts         Pricing, delivery-date and allocation rules (pure, unit-tested)
lib/agent.ts         Gemini function-calling loop: create_quote, confirm_order; max 6 tool calls per turn
lib/scripted-agent.ts  Demo-mode assistant used when no GEMINI_API_KEY is set
lib/orders.ts        Quotes, orders, allocations, producer 1/2 replies
lib/store.ts         Document store: Supabase, else Vercel Blob, else in-memory (local dev)
lib/whatsapp.ts      Twilio WhatsApp sender
app/page.tsx         Web chat (same agent as WhatsApp)
app/api/whatsapp     Twilio webhook: signature check, duplicate MessageSid ignored
app/demo             Guided walkthrough (auto-play) for pitches and the demo video
app/phones           Simulated producer WhatsApp (demo mode)
app/admin            Orders, allocations, member phones (password from ADMIN_PASSWORD)
app/test-log         Tester log form: name, role, start/end, rating, quote, would-use
tests/               Vitest tests
docs/pivot.md        Why we moved from Wasl to Hadaya Liwa
```

## Team

| Name | Role |
| --- | --- |
| Riya Deepak Shet | Ideation and product design |
| Jayanta Prashar | Ideation and product design |
| Himasri Allu | Build: AI, voice, bot and integrations |
| Seifeldin Abdellatif | Build: AI, voice, bot and integrations |
