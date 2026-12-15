# Changelog

All notable changes to this project are recorded here, newest first.

## 15 Dec 2026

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
