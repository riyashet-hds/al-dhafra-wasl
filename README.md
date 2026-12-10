# Wasl (وصل)

**Al Dhafra's vendors, one tap away.** Tatweer Hackathon Edition 2 · Track 2: Community

Wasl's WhatsApp-based services give every Al Dhafra vendor, from date farmers to Sadu weavers, comprehensive and customizable ways to stay connected with visitors long after the festival.

## The product

Wasl is a WhatsApp-first platform that links visitors to the local businesses they meet, and keeps that link alive after the visit. No app to install and no payments: everything happens in WhatsApp, which vendors and visitors already use.

- **Join a vendor in one step.** At a stall, the visitor taps an NFC stall card or scans its QR code. WhatsApp opens with a pre-filled message, and the Wasl bot adds that vendor to the visitor's list and connects them one-to-one.
- **One list of every vendor, at home.** The visitor messages Wasl (or taps their own keepsake card) to see every Al Dhafra vendor they joined, reorder, ask questions, or discover other sellers across the region.
- **Vendors sign up by Arabic voice note.** The bot asks simple questions; speech-to-text and AI turn the answers into a bilingual (Arabic/English) product profile, and the vendor approves it.
- **Two-level loyalty with Liwa motifs.** Per vendor: date ripening stages (Hababouk, Kimri, Khalal, Rutab, Tamr). Across the region: a Sadu weave that gains a stripe for each new vendor, rewarding visits beyond the festival grounds.

**Entry points.** The first entry point is the **Wasl card**, a physical NFC card with a printed QR fallback that visitors keep as a souvenir. The card only holds a link, so a lost card loses nothing, and the same links work from QR codes, posters or a shared message.

| Who | What they get |
| --- | --- |
| Visitor | A keepsake that also works: one place to reorder from every Al Dhafra seller they liked |
| Vendor | Customers who stay reachable after the festival, plus referrals from other vendors' customers |
| Issuing body (e.g. Heritage Authority, Abu Dhabi Chamber, Khalifa Fund) | A visible Al Dhafra programme and anonymised data on repeat trade |

## Plan of action

| Dates (2026) | Milestone | Status |
| --- | --- | --- |
| 5 Dec | Check-in 1: team, track and problem | Done |
| 7 to 10 Dec | Idea finalised, foundation design, plan (check-in 2) | Done |
| by 12 Dec | Core build and demo: Wasl WhatsApp bot, join flow, voice sign-up, NFC cards with QR fallback | In progress |
| 12 to 15 Dec | Test with at least 2 real people (1 Al Dhafra vendor, 1 customer) during the Liwa festival; capture timestamps, screenshots and quotes | Planned |
| 15 to 16 Dec | Refine from test feedback | Planned |
| 16 to 19 Dec | Pitch deck, demo video, proof write-up | Planned |
| by 19 Dec | MVP and proof in this repository | Planned |
| 26 Dec | Community finals in Liwa | Planned |

Full plan, architecture, test metrics and risks: [docs/plan.md](docs/plan.md).

## Team

| Name | Role |
| --- | --- |
| Riya Deepak Shet | Ideation and product design |
| Jayanta Prashar | Ideation and product design |
| Himasri Allu | Build: AI, voice, bot and integrations |
| Seifeldin Abdellatif | Build: AI, voice, bot and integrations |

## Repository layout

```
docs/plan.md        Plan of action, architecture, test plan, metrics (first piece of work)
meeting-notes/      Team meeting notes, newest first
CHANGELOG.md        Record of notable changes, including renames
src/                Bot and card-link code (from 12 Dec)
proof/              Test evidence: screenshots, timestamps, partner letters (from 15 Dec)
```
