# Hadaya Liwa · هدايا ليوا

**One big gift order becomes paid work for many Al Dhafra families.**

## See it working in two steps

1. **Watch the 1:20 video:** https://youtu.be/0Cl53i-kW4A
2. **Try it yourself:** open https://hadaya-liwa.vercel.app/demo and press **Auto-play**

That's all you need. The sections below answer the five things you asked for, one line each. Open any section for the detail.

---

### Hardware
Hadaya Liwa is software. Instead of a device, it runs on phones people already own and on cloud services, and the video and screenshots show each step working.

<details>
<summary>What the system runs on</summary>

| Part | What it is | Who uses it |
| --- | --- | --- |
| Buyer's phone or laptop | WhatsApp, or any web browser at [/chat](https://hadaya-liwa.vercel.app/chat) | Companies, event planners, weddings |
| Families' phones | WhatsApp only. They need no app, account or website. | Producer families in Al Dhafra |
| WhatsApp line | Twilio WhatsApp sandbox number. The webhook is at `/api/whatsapp`. | Buyers and families both message this one number |
| Web app and API | Next.js on Vercel (serverless functions) at https://hadaya-liwa.vercel.app | Everyone |
| AI assistant | Google Gemini (`gemini-3.1-flash-lite`, with backup models), or a scripted fallback if it fails | Hadi talks to buyers |
| Database | Neon Postgres, one `docs` table. If the database fails, the app keeps working from memory. | Orders, shares, families, message log |
| Dashboard | `/admin` in a browser, password protected, updates every 5 seconds | The organiser |

To run it on your own machine, you only need Node.js. With no keys, it runs in demo mode.
</details>

<details>
<summary>Video and screenshots of it working</summary>

**Video (1:20):** https://youtu.be/0Cl53i-kW4A, also in the repo at [docs/hadaya-liwa-demo.mp4](docs/hadaya-liwa-demo.mp4). It shows the live site and one full order, from the first message to a paid deposit.

**Guided demo:** https://hadaya-liwa.vercel.app/demo plays a full order on the live site. The buyer's chat, the families' phones and the dashboard are side by side.

![Guided demo: buyer chat, family phones and dashboard side by side](docs/screenshots/demo.webp)

**One order, step by step:**

| 1. The buyer orders from Hadi | 2. The buyer pays the 30% deposit (simulated) | 3. Families get their share and reply |
| --- | --- | --- |
| ![Chat with Hadi](docs/screenshots/chat.webp) | ![Deposit checkout](docs/screenshots/pay.webp) | ![Family phones](docs/screenshots/phones.webp) |

**The site buyers see:** the home page, how it works, and the Arabic version.

| Home | How it works | Arabic |
| --- | --- | --- |
| ![Home page](docs/screenshots/home.webp) | ![How it works](docs/screenshots/how-it-works.webp) | ![Arabic home page](docs/screenshots/home-ar.webp) |

More screenshots are in [docs/screenshots/](docs/screenshots/).
</details>

### How it works
A buyer orders from Hadi on WhatsApp. Fixed rules price the order, it is split between families by stock, and each family accepts, declines or pledges on WhatsApp.

<details>
<summary>The order flow, step by step</summary>

```mermaid
flowchart TD
    B["Buyer<br/>(company, event planner, wedding)"] -->|WhatsApp via Twilio| WH["/api/whatsapp<br/>signature check, duplicate check, message log"]
    B -->|Web chat /chat| CH["/api/chat"]
    WH --> H
    CH --> H
    H["Hadi, the ordering assistant<br/>Gemini, or a scripted fallback<br/>lib/agent.ts"] -->|create_quote tool| R["Pricing rules<br/>lib/rules.ts<br/>tiers, discount, VAT, deposit, dates"]
    R -->|quote with every figure| H
    H -->|buyer says yes: confirm_order tool| A["Allocation engine<br/>lib/rules.ts allocate()<br/>split by each family's stock"]
    A --> O[("Order + one share per family<br/>Postgres")]
    O -->|share message in Arabic and English| F["Producer families<br/>WhatsApp, or /phones for demo numbers"]
    F -->|"1 accept · 2 decline · a number = pledge"| P["Reply handler<br/>lib/orders.ts"]
    P -->|unfilled boxes become open demand| F
    H -->|payment link| PAY["/pay/ref<br/>simulated 30% deposit"]
    PAY -->|deposit paid| F
    O --> D["Live dashboard /admin<br/>updates every 5 seconds"]
```

1. **Order.** The buyer writes to Hadi in English or Arabic. Hadi asks one question at a time for five details: the number of boxes, the box tier or a budget per box, the delivery date, the city and the company. Hadi repeats the date back with the year.
2. **Price.** Hadi calls the `create_quote` tool. The rules in `lib/rules.ts` set every number, so Hadi never makes up a price:

   | Rule | Value |
   | --- | --- |
   | Tiers | Essential AED 60 · Signature AED 90 · Heritage AED 160 per box |
   | Volume discount | 5% from 200 boxes, 8% from 500 |
   | VAT | 5% on the discounted amount |
   | Deposit | 30% of the total |
   | Delivery date | At least 7 days and at most 365 days ahead |

3. **Share.** When the buyer says yes, `confirm_order` splits the boxes between families in proportion to their stock, rounded down. Any boxes left after rounding go to the family with the **lowest earnings this season**. Each family's stock is reserved.
4. **Reply.** Each family gets a WhatsApp message in Arabic and English, for example *"Order HL-0007: 107 x 500 g Khalas dates, you earn AED 9,148.50. Reply 1 to accept, 2 to decline"*. They can reply `1` / `accept` / `نعم`, `2` / `decline` / `لا`, or a number of boxes they can make. Boxes that a family declines or doesn't pledge go back to its stock. Those boxes are offered to the other families as **open demand**, and each family replies with how many it can add. A family can send `my balance` / `رصيدي` to see its earnings.
5. **Pay.** Hadi sends a link to `/pay/<order ref>`. Paying the 30% deposit marks the order as paid, and every family is told to start.

**Worked example** (tested in `tests/rules.test.ts`): 250 Signature boxes cost AED 22,500. The 5% discount takes off AED 1,125, leaving AED 21,375. VAT adds AED 1,068.75, for a total of **AED 22,443.75** and a deposit of AED 6,733.13. Across the four sample families, with stock of 300 / 200 / 150 / 50, the shares are 107, 71, 53 and 17. The 2 boxes left over go to the family with the lowest season earnings, which makes 19.
</details>

<details>
<summary>How the data is structured</summary>

All data sits in **one Postgres table**, `docs(collection, id, data jsonb, created_at)`, with the key `(collection, id)`. The table is created on first use, and its schema is in [`supabase/schema.sql`](supabase/schema.sql). Each record is a JSON document in one of these collections:

```mermaid
erDiagram
    MEMBERS ||--o{ ALLOCATIONS : "gets a share"
    QUOTES ||--o| ORDERS : "confirmed as"
    ORDERS ||--|{ ALLOCATIONS : "split into"
    CONVERSATIONS ||--o{ MESSAGES : "holds"
    MEMBERS {
        string id
        string nameEn_nameAr
        string phone
        int stockBoxes
        number seasonEarningsAed
    }
    QUOTES {
        string id "Q-XXXXXXXX"
        string company_city_deliverBy
        object pricing
        string status "open or confirmed"
    }
    ORDERS {
        string ref "HL-0007"
        object pricing
        string allocationIds
        int openBoxes
        string depositPaidAt
    }
    ALLOCATIONS {
        string memberId
        int boxes
        int offeredBoxes
        bool extra
        number shareAed
        string status "pending, accepted, declined"
    }
    CONVERSATIONS {
        string channel "whatsapp, simulated, web"
        string phone
        string role "buyer or member"
    }
    MESSAGES {
        string direction "in or out"
        string body
        string providerId "Twilio MessageSid"
    }
```

There are three more collections. `processed_messages` makes sure each WhatsApp message is handled only once, even when Twilio retries it. `test_logs` stores the tester feedback form. `meta` records when the demo data was last reset.
</details>

### Technical notes
Next.js, Gemini, Twilio WhatsApp and Postgres on Vercel. It runs locally with no keys: `npm install && npm run dev`.

<details>
<summary>Code map</summary>

**Stack:** Next.js 15 (React 19, TypeScript), Google Gemini through `@google/genai`, Twilio WhatsApp, Neon Postgres, deployed on Vercel. Tests run on Vitest.

### Code map

| File | What it does |
| --- | --- |
| `lib/rules.ts` | Pricing, delivery dates and the allocation engine. Pure functions with no I/O. All money is worked out in fils (1 AED = 100 fils) to avoid rounding drift. |
| `lib/agent.ts` | Hadi on Gemini, with two tools, `create_quote` and `confirm_order`. A manual tool-calling loop allows at most 6 tool calls per turn. If the main model is overloaded, it tries backup models in turn. |
| `lib/scripted-agent.ts` | Hadi without AI, used when no Gemini key is set and in the guided demo. It collects the same five details and calls the same functions. |
| `lib/orders.ts` | Quotes, orders, shares, family replies and pledges, open demand, balances and the deposit checkout |
| `lib/messaging.ts` | The only code that talks to WhatsApp: `send()` and `receive()`. Twilio is the provider now, and the Meta Cloud API can be added later without touching the rest. Every message is logged. |
| `lib/api/whatsapp.ts` | WhatsApp webhook. It checks Twilio's signature and ignores duplicate messages. A number saved on a family gets the family flow, and anyone else talks to Hadi. The work runs after the reply to Twilio, so Twilio's 15-second timeout never fires. |
| `lib/store.ts` | Storage. It uses Supabase or Postgres if set, then Vercel Blob, then memory. If the remote store fails, the app keeps working from memory. |
| `lib/auth.ts` | Password check for `/admin`, using a timing-safe compare |
| `app/*` | Pages: landing (English and Arabic), `/chat`, `/demo`, `/phones`, `/admin`, `/pay/[ref]`, `/families`, `/heritage`, `/test-log` |
| `tests/*` | 32 tests in 7 files: pricing and allocation rules, orders and pledges, the scripted assistant, the WhatsApp family flow and webhook, and storage |
</details>

<details>
<summary>Run it and test it</summary>

```bash
npm install
cp .env.example .env.local   # optional: with no keys it runs in demo mode
npm test
npm run dev                  # http://localhost:3000
```

With no keys, the app runs on sample data, uses the scripted assistant and keeps data in memory. All settings are listed in [`.env.example`](.env.example): `GEMINI_API_KEY`, `ADMIN_PASSWORD`, `DATABASE_URL`, `TWILIO_*`, `PUBLIC_BASE_URL` and `MEMBER_PHONE_1..4`. Secrets are never stored in the code. The full Vercel and Twilio setup is in the [README](README.md#run-it-yourself).

**Tests:** `npm test` runs 32 tests. The 2 Postgres tests run only when `DATABASE_URL` is set. One storage test calls Vercel Blob, so it needs an internet connection.

### Try it with two people

1. **Buyer:** open https://hadaya-liwa.vercel.app/chat and order, for example "250 Signature boxes". Give a date at least a week away, "Abu Dhabi" and your company, then say "yes". Open the payment link that Hadi sends.
2. **Family:** open https://hadaya-liwa.vercel.app/phones. When the share arrives, reply `1`, `2` or a number such as `80`.
3. **Real WhatsApp:** the home page and `/chat` show the Twilio sandbox number, the join code and a QR code. Join once, then talk to Hadi exactly as in the web chat.
</details>

### Novelty
The order is shared fairly between many small makers, and families can pledge part of a share. The AI handles the talking, but it can't make up a price.

<details>
<summary>What is new, and where to see it in the code</summary>

| What is new | Why it matters | Where to see it |
| --- | --- | --- |
| **One order, many small makers.** The app pools families into a single supplier, then splits each order in proportion to stock, with the leftover going to the family that has earned least this season. | A company gets one supplier and one invoice. Families get a fair share of orders that none of them could fill alone. Fairness is part of the rule itself. | `allocate()` in `lib/rules.ts`, `confirmOrder()` in `lib/orders.ts`, `tests/rules.test.ts` |
| **Pledges and open demand.** A family can take its whole share, decline it or pledge part of it. Boxes nobody takes go out to the other families straight away, and they reply with how many they can add. | Real home producers can't always fill a share. The order still gets filled, and no one is forced into all or nothing. | `handleProducerReply()` and `openDemand()` in `lib/orders.ts`, `tests/orders.test.ts`, `tests/whatsapp-members.test.ts` |
| **An AI assistant that can't invent prices.** Hadi gets every number from a tool result. The prices, discounts, VAT, deposit and date checks are tested code worked out in whole fils. | Buyers get an AI conversation they can trust with money. The language model handles the talking, and the code handles the numbers. | `systemPrompt()` and the tool loop in `lib/agent.ts`, `lib/rules.ts` |
| **WhatsApp-first, in Arabic, for families.** Families need no app, account or website. One WhatsApp number does the routing: families get the family flow, and buyers get Hadi. Replies work in Arabic or English (`نعم`, `لا`, `رصيدي`). | It works on the phones families already use. | `lib/api/whatsapp.ts`, `handleMemberMessage()` in `lib/orders.ts` |
| **Works when a service fails.** If Gemini fails, the scripted assistant takes over. If the database fails, the app keeps working from memory. The messaging layer doesn't depend on any one provider. | The demo and the pilot keep working during outages or when credits run out. | `lib/scripted-agent.ts`, `lib/store.ts`, `lib/messaging.ts` |

**Our model is the Amul cooperative.** One small producer can't supply a big buyer, but many producers working together can. Hadaya Liwa applies this to Al Dhafra's gift producers. More detail is in the [README](README.md#the-model-amul-for-al-dhafra) and [docs/pivot.md](docs/pivot.md).
</details>

### What is real
The live site, the AI assistant, the pricing rules, the order splitting and real WhatsApp all work. Payments, the four families and their stock are simulated.

<details>
<summary>Live vs. simulated, in full</summary>

| Live and working | Simulated or sample data |
| --- | --- |
| Live site at https://hadaya-liwa.vercel.app, in English and Arabic | **Payments, VAT invoices and deposits.** The maths is real, but the checkout takes no card details and no money moves. |
| Hadi on Google Gemini, in English and Arabic, with the scripted fallback | **The four families.** Umm Saeed Dates, Bin Hamad Farm, Bint Khalifa Sadu and Al Qasr Honey are examples. Their names, stock and earnings are sample data, and their photos are AI-generated illustrations. |
| Pricing, discounts, VAT, deposit and delivery-date rules, all unit-tested | **The families' WhatsApp numbers** are dummies (+97150000000N), so their messages show on `/phones`. Put a real number on a family in `/admin`, and that family gets real WhatsApp. |
| Splitting orders between families, family replies, pledges and open demand | **The guided demo** at `/demo` uses pre-written messages, so it plays the same way every time. |
| Real WhatsApp through the Twilio sandbox, for both buyers and families. We ran full orders end to end from a real phone. | **WhatsApp sandbox limits.** Testers must send the join code first, and the sandbox only reaches numbers that joined in the last 72 hours. |
| Postgres storage, a password-protected live dashboard at `/admin` and the tester log | **Delivery and logistics** are not handled in the app. |
</details>

<details>
<summary>Who tested it and who we spoke to</summary>

- **Two testers from outside the team** used the live app on 15 Dec 2026. One works at a UAE gifting company, and the other is an Emirati resident of Al Dhafra. Both completed an order without help. Both said demand is real for Ramadan, Eid, National Day and weddings, with orders of 200 to 300 boxes placed about a month ahead.
- **What we changed because of their feedback:** families can now pledge part of a share, buyers pay the deposit through a checkout link, a families page shows who makes the gifts, and the site has a heritage page and a full Arabic version. See the [CHANGELOG](CHANGELOG.md).
- **Who we pitched to:** a Liwa date store (interested), a project manager and HR staff at an oil and gas contractor working in Al Dhafra (positive), event companies in Dubai and India (interested) and founders at Sheraa. Our PwC mentor advised us to register as an organisation, appoint a representative for the families and bring every producer under one name. These were conversations, **not signed partnerships**. Details are in [docs/validation.md](docs/validation.md).
</details>

---

## Team

| Name | Role |
| --- | --- |
| Riya Deepak Shet | Ideation and product design |
| Jayanta Prashar | Ideation and product design |
| Himasri Allu | Build: AI, voice, bot and integrations |
| Seifeldin Abdellatif | Build: AI, voice, bot and integrations |
