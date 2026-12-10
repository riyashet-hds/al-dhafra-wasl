# SouqLink: plan of action

Tatweer Hackathon Edition 2 · Track 2: Community · Check-in 2, 10 Dec 2026

## 1. The problem

The Al Dhafra Festival and the Liwa Date Festival bring hundreds of thousands of visitors to the region, and many buy from small family businesses: date farms, Sadu weavers, food sellers, local experiences. When the visitor goes home, the connection ends. Most of these vendors have no website, no customer list and no easy way to be found again, so a one-off festival sale rarely becomes repeat trade.

The brief asks us to turn visits into lasting local opportunity and to connect visitors to places and experiences across the whole region. That is what we will build.

## 2. What we will build

SouqLink's WhatsApp-based services give every Al Dhafra vendor comprehensive and customizable ways to stay connected with visitors long after the festival.

**SouqLink** is a WhatsApp-first platform linking visitors to Al Dhafra vendors. Its first entry point is the **Al Dhafra Community Card**: a physical NFC card with a printed QR fallback, kept as a souvenir. Vendors get a matching stall card.

| Part | What it does |
| --- | --- |
| SouqLink WhatsApp bot | One hub number that holds each visitor's list of vendors and connects them one-to-one |
| Vendor stall card | Holds the vendor's link. A visitor taps it, WhatsApp opens with "Join (vendor)", and the bot adds that vendor to the visitor's list |
| Visitor card | Holds a personal link. Tapping it at home shows every vendor joined, to reorder or discover more sellers |
| Arabic voice sign-up | Vendor answers simple questions by voice note; speech-to-text and AI write a bilingual product card; vendor approves it |
| Liwa-motif loyalty | Per vendor: date ripening stages (Hababouk, Kimri, Khalal, Rutab, Tamr). Across the region: a Sadu weave stripe for each new vendor |

**Design choices**

- **No app and no payments.** Everything happens in WhatsApp, which vendors and visitors already use. Apple Wallet and card machines already handle paying.
- **The card is a key, not the record.** NFC cards only hold a link, so the vendor list lives online. A lost card loses nothing.
- **Privacy first.** One-to-one chats and per-vendor WhatsApp Channels, not open groups that expose phone numbers. Visitors opt in to updates when they activate their card.
- **Works for people who can't tap.** The vendor can tap the visitor's card on the vendor's phone, and every card has a QR code.

## 3. How it works

```
Visitor phone ──tap stall card──▶ WhatsApp "Join <vendor>" ──▶ SouqLink bot
                                                              │  adds vendor to visitor's list
                                                              │  connects visitor ↔ vendor (1:1)
Visitor phone ──tap own card────▶ WhatsApp "My vendors" ─────▶ bot replies with list, reorder links,
                                                                 loyalty stage and Sadu weave image
Vendor ──voice notes (Arabic)──▶ bot ──▶ speech-to-text ──▶ AI ──▶ bilingual product card ──▶ vendor approves
```

Planned stack (to confirm on 12 Dec): WhatsApp Business Platform (Cloud API) for the bot, a small backend and database for visitor and vendor records, a speech-to-text model with Arabic support, an LLM for the bilingual product card, and programmable NFC tags (NTAG) with printed QR codes.

## 4. Steps to get there

| Dates (2026) | Step | Output |
| --- | --- | --- |
| 10 Dec | Plan and repo (this document) | Check-in 2 |
| 10 to 12 Dec | Build the core: bot number, join flow, visitor list, voice sign-up, product card; program and print cards | Working demo |
| 11 Dec onward | Recruit a real vendor and customer at the Liwa festival and from our outreach list | Test participants |
| 12 to 15 Dec | Test with at least 2 real people: 1 Al Dhafra vendor, 1 customer, each with a card | Timestamps, screenshots, quotes |
| 15 to 16 Dec | Fix what the test shows; follow up 7 days later on whether the card was kept and tapped again | Refined product |
| 16 to 19 Dec | Pitch deck, demo video, proof write-up; request a support letter from the vendor or an Al Dhafra body | Pitch pack |
| by 19 Dec | MVP and proof in this repository | Final submission |
| 26 Dec | Community finals in Liwa | Live demo |

## 5. How we will prove it works

With two people these are a case study, not statistics. Each result will be shown as a real event with a screenshot or timestamp.

| Criterion | Metric | Target for the test |
| --- | --- | --- |
| Proof | Tap to first WhatsApp message | Under 30 seconds, no help |
| Proof | Vendor sign-up time by voice | Under 10 minutes, Arabic only |
| Proof | Product card right first time | Approved in 2 tries or fewer |
| Proof | Ease of use, both people | 4 or more out of 5, plus a quote each |
| Al Dhafra impact | Order placed after the customer left the stall | At least 1 real order, AED amount reported |
| Al Dhafra impact | Card kept and tapped again | Yes, after 7 days |
| Sustainability | Running cost per vendor per month, cost per card | Sum shown, two supplier quotes |
| Sustainability | Vendor would keep using or pay for it | Yes, with a quote |
| Novelty | Comparison with festival apps, WhatsApp Business, business cards, loyalty apps | Shown in the pitch |
| Partnership bonus | Letter or email from the vendor or an Al Dhafra body | 1, saved in `proof/` |

The headline we are working toward: *"A visitor left Liwa, tapped their card at home, and ordered again: AED X went to an Al Dhafra family business."*

## 6. Pilot vs. long-term

- **Pilot (by 15 Dec):** the team runs the bot number and issues the cards itself. Joining is voluntary for vendors and visitors.
- **At scale:** a central body such as the Heritage Authority, Abu Dhabi Chamber (Al Dhafra) or Khalifa Fund issues cards and owns the hub number. Visitors collect a card at the festival info centre by showing a receipt from a local vendor, so only buyers get one and the first vendor is known.

## 7. Risks

| Risk | Response |
| --- | --- |
| Lost or forgotten card | The card is only a key; the visitor can still message the bot |
| Privacy in group chats | One-to-one chats and Channels, not open groups |
| Cost per card at scale | Two supplier quotes; printed QR stickers as a fallback |
| Vendors find voice sign-up hard | Ask test vendors; offer a simple form instead |
| WhatsApp API approval time | Start registration on day one; use a test number for the demo |

## 8. Team

| Name | Role |
| --- | --- |
| Riya Deepak Shet | Ideation and product design |
| Jayanta Prashar | Ideation and product design |
| Himasri Allu | Build: AI, voice, bot and integrations |
| Seifeldin Abdellatif | Build: AI, voice, bot and integrations |

This plan will be updated with decisions from our team meeting notes in [`meeting-notes/`](../meeting-notes/).
