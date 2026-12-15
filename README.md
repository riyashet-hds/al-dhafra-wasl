# Hadaya Liwa · هدايا ليوا

**Corporate gifting from the heart of Al Dhafra.** Companies order gift boxes on WhatsApp; we curate each box from the region's family producers (Liwa dates, Sadu weaving, desert honey, bakhoor) and deliver a gift that carries its heritage.

Tatweer Hackathon Edition 2 · Track 2: Community

### ▶ Live site: **https://hadaya-liwa.vercel.app**

| Open this | What you see |
| --- | --- |
| [**1-minute demo**](https://hadaya-liwa.vercel.app/demo) | Press **Auto-play**: a full order from first message to paid deposit, with the families' phones and the dashboard side by side. Best place to start. |
| [Home](https://hadaya-liwa.vercel.app) · [عربي](https://hadaya-liwa.vercel.app/ar) | What we do, how it works, the gift boxes, why companies gift with us |
| [Order on WhatsApp with Hadi](https://hadaya-liwa.vercel.app/chat) | Chat with Hadi, our assistant, as a company buyer (English or Arabic) |
| [The families](https://hadaya-liwa.vercel.app/families) | The four example producer families and what they make |
| [Heritage](https://hadaya-liwa.vercel.app/heritage) | Al Dhafra's land, history, crafts and festivals, and the Amul model we follow |
| [Family phones](https://hadaya-liwa.vercel.app/phones) | What producers receive on WhatsApp (simulated) and how they reply |
| [Admin](https://hadaya-liwa.vercel.app/admin) | Live orders, shares and deposits (password protected) |
| [Tester log](https://hadaya-liwa.vercel.app/test-log) | Feedback form for testers |

> **Payments, VAT and deposits are simulated.** Prices, discounts, VAT and the 30% deposit are calculated for real, but the checkout page collects no card details and no money moves. The four families and their photos are illustrative (AI-generated images).

## Screenshots

**Home page**: what we do in one line, ordering on WhatsApp with Hadi
![Home page](docs/screenshots/home.webp)

**How it works**: one message to Hadi, families make the gifts, we pack and deliver
![How it works](docs/screenshots/how-it-works.webp)

**Guided demo** ([/demo](https://hadaya-liwa.vercel.app/demo)): the buyer's chat, the families' WhatsApp and the live dashboard side by side
![Guided demo](docs/screenshots/demo.webp)

| Order on WhatsApp with Hadi | Deposit checkout (simulated) | Family phones |
| --- | --- | --- |
| ![Chat with Hadi](docs/screenshots/chat.webp) | ![Deposit checkout](docs/screenshots/pay.webp) | ![Family phones](docs/screenshots/phones.webp) |

**Why companies gift with us**
![Why companies gift with us](docs/screenshots/why.webp)

**Heritage page and the Amul model**
![Heritage page](docs/screenshots/heritage.webp)
![Inspired by Amul and India's White Revolution](docs/screenshots/amul-model.webp)

**The families** and the **Arabic site**
![The families](docs/screenshots/families.webp)
![Arabic home page](docs/screenshots/home-ar.webp)

---

## The idea in one picture

```
 Your company ──WhatsApp──▶ Hadi (our assistant) ──▶ quote ──▶ you confirm & pay 30% deposit
                                                                   │
         ┌─────────────────────────────────────────────────────────┘
         ▼
 The order is shared out to Al Dhafra families ──▶ each replies on WhatsApp with how many boxes they can make
         │
         ▼
 We collect, check, pack one gift box per person ──▶ deliver to your company ──▶ families get paid
```

1. **You message us.** Text Hadi on WhatsApp: how many boxes, which tier, the date, the city, the company.
2. **Families make them.** The order is shared out between producer families across Al Dhafra.
3. **We put the box together.** We check quality and pack dates, honey, Sadu and bakhoor into one gift.
4. **You get your gifts.** Delivered on time, with the story of who made them. The money goes to the families.

## Why companies gift with us

- **A gift with a story.** Not another generic hamper: Liwa dates, Sadu and desert honey, with the family behind each one.
- **Impact you can report.** The order pays Al Dhafra families directly, and you can see who made your boxes and what they earned, ready for CSR or ESG reporting.
- **Proudly Emirati.** Made in the UAE by Emirati families, keeping crafts like Sadu (UNESCO-listed) alive.
- **Easy for your team.** One WhatsApp message, fixed prices, volume discounts, one supplier and one invoice, in Arabic or English, for 10 boxes or 1,000.

## The model: Amul, for Al Dhafra

In 1946, small dairy farmers in Anand, Gujarat formed a cooperative so middlemen could no longer set their price. It became **Amul**, and from 1970 Operation Flood, led by Dr Verghese Kurien, spread the model across India's villages: the **White Revolution** that made India the world's largest milk producer. One farmer is too small to sell to big buyers; thousands together are not.

Hadaya Liwa applies the same idea. One family with a palm grove or a loom can't supply a company's 500 Ramadan gifts. Together, with us handling orders, quality, packing and delivery, they can. The four families on the site are examples; the network is built to grow to many more across the region.

---

## What works today

| Built and working | Simulated in this pilot |
| --- | --- |
| Hadi, the ordering assistant (Google Gemini, with a scripted fallback), English and Arabic, one question at a time, never invents prices | **Payments, VAT invoices and deposits**: the checkout page pretends to take the deposit; no money moves |
| Pricing, discounts, VAT, deposit and delivery-date rules (`lib/rules.ts`, unit-tested) | **WhatsApp for families**: shown on on-screen phones at `/phones` (the Twilio WhatsApp webhook is built and tested, used when keys are set) |
| Sharing an order between families in proportion to their stock | **Families and stock**: 4 sample producers with sample stock and earnings |
| Family replies: `1` accept, `2` decline, or a number of boxes they can make; unfilled boxes are offered to the other families | **Delivery and logistics**: not handled |
| Live admin dashboard (polls every 5 s), tester log, guided demo | |
| Full English and Arabic site | |

The guided demo uses pre-written messages, so it costs no AI tokens and plays the same way every time: 250 Signature boxes are split 107 / 71 / 53 / 19; one family pledges 80 of its 107, one declines, the other two take up the open boxes, and the deposit is paid.

## Pricing rules (`lib/rules.ts`)

| Rule | Value |
| --- | --- |
| Tiers | Essential AED 60 · Signature AED 90 · Heritage AED 160 per box |
| Volume discount | 5% from 200 boxes, 8% from 500 |
| VAT | 5% on the discounted amount |
| Deposit | 30% of the total |
| Delivery date | At least 7 days and at most a year from today |
| Sharing | In proportion to each family's stock (rounded down); leftover boxes to the family with the lowest season earnings |

Worked example (tested in `tests/rules.test.ts`): 250 Signature boxes → AED 22,500 − 5% (1,125) = 21,375 + VAT 1,068.75 = **AED 22,443.75**; deposit AED 6,733.13. Shared across the 4 sample families (stock 300 / 200 / 150 / 50): 107, 71, 53 and 17 + 2 leftover = 19.

## How to test it with two people

1. **Buyer:** open https://hadaya-liwa.vercel.app/chat on a phone and order, e.g. "250 Signature boxes", a date at least a week away, "Abu Dhabi", your company, then "yes". Open the payment link Hadi sends.
2. **Family:** open https://hadaya-liwa.vercel.app/phones, see the share arrive and reply `1`, `2` or a number like `80`.
3. **Organiser:** open `/admin` (password from `ADMIN_PASSWORD`) and watch the order, shares and deposit update.
4. Both fill in `/test-log`.

**On real WhatsApp (Twilio sandbox):** save +1 415 523 8886, send the sandbox join phrase, then say hello to Hadi. Families must join too and have their number saved in `/admin`.

---

## Run it yourself

```bash
npm install
cp .env.example .env.local   # optional: with no keys it runs in demo mode
npm test
npm run dev                  # http://localhost:3000
```

With no keys the app runs on dummy data with the scripted assistant and keeps data in memory. All settings are listed in [`.env.example`](.env.example) (secrets live only there, never in the code):

| Variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Hadi on Google Gemini (falls back to the scripted assistant without a key) |
| `ADMIN_PASSWORD` | Protects `/admin` |
| `DATABASE_URL` | Postgres (Neon) store; needed on Vercel so every instance sees the same orders |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Alternative store ([`supabase/schema.sql`](supabase/schema.sql)) |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM` | Real WhatsApp via the Twilio sandbox; webhook at `/api/whatsapp` (signature checked, duplicates ignored) |
| `PUBLIC_BASE_URL` | Production URL, used for payment links and webhook signatures |
| `NEXT_PUBLIC_SANDBOX_JOIN`, `NEXT_PUBLIC_SANDBOX_NUMBER` | Sandbox details shown to testers |
| `MEMBER_PHONE_1` … `MEMBER_PHONE_4` | WhatsApp numbers of the four families |

**Deploy:** import the repo into Vercel, add Neon from Storage (sets `DATABASE_URL`), set the variables above, deploy. For WhatsApp, point the Twilio sandbox's "When a message comes in" to `https://<your-app>/api/whatsapp` (POST).

## Code map

```
lib/rules.ts            Pricing, delivery-date and sharing rules (pure, unit-tested)
lib/agent.ts            Hadi on Gemini: create_quote and confirm_order tools, max 6 tool calls per turn
lib/scripted-agent.ts   Hadi without AI (no key, and the guided demo)
lib/orders.ts           Quotes, orders, shares, family replies and pledges, open boxes, deposit checkout
lib/families.ts         The four example families
lib/store.ts            Storage: Supabase, else Postgres, else Vercel Blob, else memory
lib/api/*.ts            API handlers, served by app/api/[...route]/route.ts
app/page.tsx, app/ar    Landing page (English, Arabic)
app/heritage            Al Dhafra heritage and the Amul model
app/families            The families
app/chat                Order on WhatsApp with Hadi (web version)
app/pay/[ref]           Simulated deposit checkout
app/demo                Guided 1-minute walkthrough
app/phones              Simulated family WhatsApp
app/admin               Dashboard (password protected)
app/test-log            Tester feedback form
tests/                  Vitest tests
```

## How we got here

In Round 2 we submitted **Wasl**, a WhatsApp + NFC/QR link between festival visitors and vendors. About 45 teams built similar post-festival reorder tools, so we pivoted to **Hadaya Liwa**: the same mission (lasting income for Al Dhafra families after the visitors leave) with much bigger, repeat buyers: companies gifting every Ramadan, Eid and National Day. WhatsApp-first and bilingual carried over. Details in [docs/pivot.md](docs/pivot.md); the Wasl plan is kept in [docs/plan.md](docs/plan.md). Changes are logged in [CHANGELOG.md](CHANGELOG.md).

## Team

| Name | Role |
| --- | --- |
| Riya Deepak Shet | Ideation and product design |
| Jayanta Prashar | Ideation and product design |
| Himasri Allu | Build: AI, voice, bot and integrations |
| Seifeldin Abdellatif | Build: AI, voice, bot and integrations |
