# Changelog

All notable changes to this project are recorded here, newest first.

## WhatsApp (Twilio sandbox)
- `lib/messaging.ts`: messaging adapter with `send()` and `receive()`; Twilio provider now, room for the Meta Cloud API later. Every message (WhatsApp, simulated and web chat) is logged to `conversations` and `messages`.
- `/api/whatsapp`: signature checked, duplicate MessageSid ignored. Numbers saved on a member (members.phone) get the producer flow; everyone else talks to Hadi with the same tools as `/chat`.
- Members: share message now reads "Order HL-0007: 107 x 500 g Khalas dates, you earn AED X. Reply 1 to accept, 2 to decline" (Arabic + English). Replies 1/accept/نعم and 2/decline/لا; "my balance"/"رصيدي" returns earnings. With no share pending, 1/2 no longer pledge a single box.
- `/phones` reads each family's thread from the message log, so real WhatsApp traffic shows there too.
- Home page and `/chat`: sandbox join steps with number, join code and QR code, plus "No WhatsApp? Use the web chat".
- `TWILIO_SANDBOX_JOIN_CODE` replaces `NEXT_PUBLIC_SANDBOX_JOIN`/`NEXT_PUBLIC_SANDBOX_NUMBER` (read at runtime). Pricing and allocation rules unchanged.

## README rewrite
- README rewritten around the current idea: live links table, one-picture flow, why companies gift with us, the Amul model, what works vs what is simulated, setup.
- docs/pivot.md updated with pledges, deposit checkout, the business case and the Amul model.

## Why companies + Amul model
- Landing: "Why companies gift with us" (story, CSR/ESG impact, Proudly Emirati, easy ordering) and an Amul / White Revolution model card (EN + AR).
- Heritage: "Inspired by Amul and India's White Revolution" section; fort photo in History; packing photo above "We are the bridge" (AI-generated illustrations).

## 15 Dec 2026

### Added (tester feedback)
- Heritage page (`/heritage`, `/ar/heritage`): Al Dhafra's land, history, crafts and festivals, and how Hadaya Liwa bridges businesses and families.
- Photos (AI-generated illustrations, labelled as such): Liwa panorama band, gift box, one per family.
- Simpler 4-step flow on the landing page, a heritage-led description line, and Hadi introduced as our WhatsApp assistant everywhere.
- Arabic version of the landing and families pages at `/ar` and `/ar/families` (right-to-left, IBM Plex Sans Arabic), with an English / عربي switch in the menu.
- The guided demo uses the scripted assistant (same rules and prices, no AI tokens) and plays faster. The buyer chat still uses Gemini.
- One-line summary under the landing headline, and a flow diagram in How it works.
- **Pledges and open demand.** Families reply 1 (take the whole share), 2 (decline) or a number of boxes they can make. Boxes not taken go back to their stock and out to the other families on WhatsApp as open demand; a family replies with how many they can add. Dashboard and demo show pledged vs offered, extras and open boxes.
- **Deposit checkout** at `/pay/<order ref>`. Hadi sends the link after confirming; paying marks the order paid and tells the families to start. It is a demo checkout: no money moves and no card details are collected.
- **Families page** (`/families`): illustrated profiles of the four sample families, linked from the landing page.
- Al Dhafra imagery: Liwa dunes, date palms, a fort and a camel caravan in the hero; woven Sadu bands; craft illustrations.
- Back button in the chat header.

### Fixed
- Hadi changed years the buyer typed (2030-12-23 became 2026-12-23). Dates are now parsed in code and handed to the model with the year; dates under 7 days or more than a year ahead are refused straight away.

### Changed
- Landing page copy written for buyers. Removed the "Five ways in" and "What's real today" sections; pilot links moved to the footer.

### Fixed
- **Guided demo autoplay failed with "Sorry, something went wrong".** Vercel suspended the Blob store after the Hobby plan's monthly operations ran out, so every save failed. Storage moved to Neon Postgres (`DATABASE_URL`), with an in-memory fallback if the store fails.
- Gemini returned 503 (overloaded) on `gemini-3.5-flash-lite`. The main model is now `gemini-3.1-flash-lite`, with backup models tried in turn; the demo and chat retry a failed message.

### Changed
- **Pivoted from Wasl to Hadaya Liwa (هدايا ليوا).** Al Dhafra producers jointly fill corporate gift orders as a cooperative, instead of a visitor-to-vendor reorder link. See `docs/pivot.md`. `docs/plan.md` is kept as the Round 2 record.

### Added
- Demo mode with no keys: scripted assistant (English/Arabic), simulated producer phones at `/phones`, Vercel Blob storage, 4 sample members with demo numbers.
- Ordering agent runs on Google Gemini (`gemini-3.5-flash-lite`, set `GEMINI_MODEL` to change), with retries and a 25-second timeout.
- Working core for Milestone 3: Next.js app with pricing and allocation rules (`lib/rules.ts`), Gemini ordering agent, web chat, Twilio WhatsApp webhook, producer accept/decline, `/admin` dashboard and `/test-log` form.

## 10 Dec 2026

### Changed
- **Product renamed to Wasl (وصل, "connection").** The team renamed the product and its NFC card from "SouqLink" and "Al Dhafra Community Card" to **Wasl** and the **Wasl card**. The product, features and plan are unchanged. The repository name (`al-dhafra-souqlink`) is kept for now.

### Added
- README with product summary, plan of action and team.
- `docs/plan.md`: plan of action, architecture, test plan and metrics for Check-in 2.
- `meeting-notes/` folder for team meeting notes.
