# Phase 3E: Intelligence opportunity discovery

**Project:** US Merchant Intelligence Hub, independent investigation
**Phase:** 3, workstream 3E
**Date:** 25 December 2026, revised the same day after a self-audit
**Status:** Auto repair (I01) graded, pending the owner's review at the I01 checkpoint. The other 13 trades have not started. They start only after the owner approves the approach used here.

**What this is.** A step-by-step look at where the Hub's value could come from. Every approved auto repair use case is broken into the steps its approved design needs. Each step is graded on one question: can a merchant already buy software that does it? The grades are facts about what exists today, each with its source. They are not verdicts. The report finds; the owner decides.

**The files.** `use-case-register.md` has one row per use case and `component-register.md` one row per step. `phase3-register-additions.md` holds the new evidence, sources and unknowns. This report reads across them. Two candidate use cases that turned up during the work are in `phase3-checkpoint-log.md` under "Workstream 3E". They are listed for approval and not graded.

**Auto repair in counts.** The trade's work is broken into 85 steps. 76 of them are needed by the 38 approved use cases: 40 HIGH, 11 MEDIUM and 25 LOW. The other 9 are steps in the trade's work that no approved use case needs (section 2.4). No step is a BLOCKER. By overall grade, 32 use cases are HIGH, 5 MEDIUM and 1 LOW, and none is blocked. A caution comes with those counts: 25 of the 32 HIGH grades rest on steps where nobody ran a search for a product that does them (section 6).

**What changed in this revision.** A self-audit found grading choices that did not follow the instructions as written. They were fixed, and seven overall grades moved:

| Use case | Was | Now | Why |
|---|---|---|---|
| UC-I01-05 Technician hours that never become billed hours | HIGH | LOW | Only heading 4's steps are listed; cause-finding came from heading 5 |
| UC-I01-07 Findings that were never written up, let alone offered | LOW | HIGH | Route (b) read as the problem describes it; Solera, sold to dealerships, not counted |
| UC-I01-09 Recommended work the customer did not approve, followed up | LOW | HIGH | Route (b) read as the problem describes it |
| UC-I01-11 Overdue direct commercial accounts, chased on a schedule | LOW | HIGH | Route (b) read as the problem describes it |
| UC-I01-14 Missed calls caught and answered | LOW | MEDIUM | Graded on the A shop's own mobile phone, as the problem names A shops first |
| UC-I01-16 Regulars reminded when a service is due | LOW | MEDIUM | Route (b) read as the problem describes it; Solera not counted |
| UC-I01-23 A settlement that came up short, explained | LOW | MEDIUM | Intuit's Square connector not counted for our terminal's deposits |

Eight step grades moved with them (C-I01-20, -22, -31, -32 and -58 to HIGH; C-I01-44, -50 and -53 to MEDIUM). Eight steps from the trade's own workflow were added, and one step (C-I01-62) is no longer used by an approved use case. Vendor terms were removed, unsourced opinions were taken out of the notes, and the reading record below was completed.

---

## 1. How to read it

**The four grades.** Each step gets exactly one grade, by the first rule that applies.

| Grade | What it means | An auto repair example |
|---|---|---|
| **BLOCKER** | Truly blocked: a law forbids the step, or it needs a price or term an outside party sets and the shop cannot change, or no software route can capture it. Paper, missing records, closed software, no developer API, manual work and new capture are never blockers | None found in this trade |
| **HIGH** | Nobody's software does it for these shops: done by hand, on paper, from memory, by a person carrying information between tools, or not at all | The bookkeeper splits a fleet program's bundled payment onto the invoices it paid, by hand (C-I01-35) |
| **MEDIUM** | Software does it, but the data is stuck: no evidence of a developer API, or the software does only its own part and passes nothing on | WickedFile matches parts invoices to repair orders, and no developer API was found on its pages (C-I01-04) |
| **LOW** | Already well served: three or more products sold to these shops do it, or the shop's own system does it, the way the use case's problem describes the work being done, and passes the data on through a developer API | Four vendors sell an automatic text back to a missed caller (C-I01-39) |

LOW comes before HIGH on purpose. Where several products already do a step, a shop doing it by hand is a sale those products have not made, not a gap only the Hub can fill.

**Overall grade and profile.** A use case's overall grade is its worst step: BLOCKER, then HIGH, then MEDIUM, then LOW. Its profile counts the steps at each grade. `H1 · M0 · L4 · B0` means one step nobody's software does for these shops and four steps that software already does. Nothing is averaged or weighted, because an average would hide a HIGH step behind LOW ones.

**Routes and links.** A route says how a record or hand-off reaches the Hub. *Ours* is our payment partner's data, which the Hub reads in full. *Integration* names a product and its access code. *Document* is the inbox, a photo of paper, or a portal download. *Bank* is the bank feed. *New capture* is a tap or a short form in the Hub. A link says what joins two records. It is a *shared reference*, such as the repair order number on both; a *likely match* on amount, date or name that a person needs to confirm; *new capture*; or *nothing*.

**Sort order.** Lists below are sorted by grade, then by ID. That is a sort order, not a recommendation.

**How the grading rule was applied.** Nine readings of the rule. The first is a judgment the owner can change; the rest follow the instructions as written.

1. **What counts as verified.** A product counts only where a cited source shows that named product doing the step. A category such as "CRM tools" does not count. The new searches read vendors' own pages as search summaries, not full pages. They are counted, labeled as summaries, and listed in `phase3-register-additions.md`. This is the main judgment left for the owner.
2. **Which products count.** A product counts toward the three only if it is sold to the kinds of shop the use case names: the software register lists it for this trade or for all trades, it is sold to small businesses in general, or its own page markets it to auto repair. Products sold only to another trade (Toast; xtraCHEF, MarginEdge, Ottimate) or only to franchised dealers (Solera) do not count.
3. **Steps that work on our terminal's records.** A product counts only if it is not tied to its own processing. Not counted for that reason: shop systems' own integrated payments (C-I01-25); Stripe Capital, Square Loans and Toast Capital (C-I01-58); and Intuit's Square connector (C-I01-50, C-I01-53). Whether a product that serves several processors, such as Synder or A2X, supports our partner is an unknown (UN-P3E-011). It does not move a grade.
4. **Route (b), as the problem describes it.** The shop's own system counts only where the use case's problem describes the work being done in that system. A feature that exists but that the problem describes as unused counts toward the three in route (a), not toward route (b). This reading moved C-I01-20, -22, -31, -32 and -44.
5. **MEDIUM, as written.** MEDIUM applies only where a product that does the step shows no developer API, or does only its own part and passes nothing on. Read as written, this has one odd result. Where the only products that do a step carry an API, and the problem says the shops don't use them, the step is HIGH rather than MEDIUM (C-I01-20, -22, -31 and -32). A product with an API makes these steps grade worse than one without. That is the rule's wording, and the owner may want to look at it.
6. **Steps follow heading 4.** A use case lists only the steps its approved design (heading 4) needs. Extras that heading 5 describes go in the notes. This moved UC-I01-05 and trimmed UC-I01-06 and UC-I01-29.
7. **Typed records against copied information.** A record a person keys into the shop system as the job's own record counts as software doing the step. Examples are a repair order line, or an approval the customer clicks. Information a person copies into the shop system from someone else's call, portal or paper counts as a person carrying information between tools, which is HIGH. The example is a warranty administrator's approved amount (C-I01-23).
8. **Shops that work in different ways.** Where the named shops do a step differently, the grade follows the use case's problem, and the notes give the other ways. UC-I01-14 names A shops first, and an A shop's phone is the owner's own mobile (dossier s1). So its call log is graded on an ordinary mobile phone (MEDIUM). A business phone service would be LOW.
9. **Card data is a given.** Where workstream 3B hedged on whether the venture would receive a payment field (UN-P0-004), the hedge is set aside, as the instructions require. Payments on our terminal have one consequence. Shop systems tie a payment to its repair order when it runs through their own processing. Whether they record a payment taken on another terminal is not documented (EV-P2-024). On the pages read, then, matching our terminal's payments to repair orders is done by a person (C-I01-25, HIGH, in 9 use cases).

**Terms used.**

| Term | What it means |
|---|---|
| Developer API, access code | A documented way for another product to read a system's data with the merchant's permission. The access code says how it is reached: Open (any approved product), Merchant key (the shop creates a key), Partner (the vendor must approve), Enterprise (higher tiers only), Named only (the vendor's chosen partners), None found, or Not checked |
| ACH | An electronic transfer between US bank accounts, such as a fleet program's payment |
| Card-not-present or keyed sale | A card payment where the number is typed in rather than the card being tapped, inserted or swiped |
| Chargeback or dispute | The cardholder's bank pulls a payment back while the merchant answers the claim |
| Core charge | A deposit on a part that the supplier refunds when the old part is returned |
| Effective labor rate | Labor sales divided by labor hours, compared with the posted hourly rate |
| Flat rate, flag hours | Paying and billing technicians by labor-guide hours for the job rather than clock hours |
| Form 1099-K | The IRS form on which the processor reports a merchant's gross card sales for the year |
| Interchange | The fee the card-issuing bank receives on each card payment, part of what the merchant pays to accept cards |
| PO | Purchase order: the reference a shop gives a supplier when ordering |
| Remittance | The statement that comes with a payment, listing the invoices it covers and what was deducted |
| Repair order | The shop's record of one job |
| Reversal | Cancelling a card payment soon after it is taken, before it settles, instead of refunding it |
| Settlement or payout | The processor's transfer of card sales, less fees, to the merchant's bank |
| Sublet | Work the shop buys from another business for a customer's job, such as machining or programming |
| VIN | The vehicle identification number |
| 10DLC | The carrier registration a business needs to send texts from an ordinary local number |

**What was read.** The files in section 5 of the instructions. `LLM-INDEX.md`; the founder's document (version 2); `phase3-payment-intelligence.md` sections 3 and 5; `phase3-automotive.md` sections 1 to 6; the dossier sections on workflows, purchasing, software, information, existing responses and unsolved problems (5, 8, 11, 12, 16 and 17), plus the archetype table in section 1 for the kinds of shop; the Phase 2 map for I01; the software register; the I01 part of the checkpoint log; and evidence IDs looked up one at a time. From the Phase 3 file, only facts were taken: sourced statements, how the work is done today (heading 3), the approved design (heading 4), the records needed (heading 7), named products and prices, and laws. Its verdicts were not used as reasons. The Phase 2 map's owner-question table was not used.

**Also on screen, beyond the listed sections.** None of these is used as a reason, except where a cell says "cited in 3B" for a dossier section that 3B itself cites.

- 3A sections 1, 2 and 4.
- 3B sections 7 to 10.
- The dossier's key findings, scope note, sections 6 and 7, part of 9, sections 13 to 15 and 18, and its source list.
- The industry register's I01 rows, in a search result.
- Lines from the Phase 2 landscape report, in a search result.
- Other trades' parts of the checkpoint log, in a search result.
- Closed pull request #17, which section 5 excludes. A list of the repo's pull requests showed its title and the first lines of its description, an earlier attempt at workstream 3E. Nothing from it was used. The first version of this report said no closed pull request was opened, and that was wrong.

**What was searched.** Twelve searches and one page read, on ten questions, all on 25 December 2026:

| Question | Found | Evidence |
|---|---|---|
| Does WickedFile have a developer API? | None on its own pages | EV-P3E-001 |
| Does any other product match parts invoice lines to repair orders? | None besides WickedFile | EV-P3E-002 |
| Do general capture tools read supplier invoice lines? | Dext, QuickBooks, BILL | EV-P3E-003 |
| Is missed-call text-back sold to repair shops? | Frontdesk, SalesCaptain, Onvert, Quo | EV-P3E-004 |
| Do shop systems compute effective labor rate? | Tekmetric | EV-P3E-005 |
| Is payout-to-bank-deposit matching sold? | Synder, A2X | EV-P3E-006 |
| Is borrowing sized from card volume sold? | Stripe Capital, tied to its own processing | EV-P3E-007 |
| Is cash-flow forecasting sold? | Xero, QuickBooks, BILL | EV-P3E-008 |
| Is lapsed-customer detection sold to repair shops? | Kukui, Mitchell 1 SocialCRM; Solera AutoPoint for dealerships | EV-P3E-009 |
| Do shop systems report inspection completion? | Shopmonkey, Tekmetric; Solera for dealerships | EV-P3E-010 |

The same searches also turned up customer texting and campaign attribution findings (EV-P3E-011). Two limits apply to this research.

- Step 4 allows a search only where no source shows whether products do a step. Several of these questions were searched where a source already showed one product, to see whether three existed. That covers the invoice, matching, payout, borrowing and forecasting questions.
- Questions were chosen where products seemed likely to exist. The steps graded HIGH on "not found on the pages read" were not searched (section 6).

---

## 2. Auto repair (I01)

### 2.1 Trade facts

**Can merchants keep their core software on our terminal? Yes, on every page read.** The core record in this trade is the shop management system (P2 map). No page read makes its card processing compulsory (EV-P2-024), and no penalty for using another processor is sourced for this trade.

| Core product | Card processing code | Source |
|---|---|---|
| Tekmetric (SW-031) | Optional: "not included by default"; Stripe-based, with other options | EV-P2-020; SRC-A-012 |
| Shopmonkey (SW-032) | Optional in practice: its own payments are included in the subscription; whether they are required is not stated | EV-P2-019; SW-032 |
| Shop-Ware (SW-033) | Optional: fees apply if the shop uses Shop-Ware Payments | SW-033 |
| Protractor, Shop Boss, Tire Guru (SW-034) | Optional or not stated; Shop Boss accepted a shop's own gateway in 2020 | EV-P2-024 |
| Mitchell 1 Manager SE (SW-035) | Optional | EV-P2-024 |
| RO Writer, NAPA TRACS, AutoLeap, Torque360 (SW-036) | Integrated options (1stMILE, Global Payments, 360 Payments, Torque Payment); whether required is not stated | SW-036; EV-P2-024 |

The codes are copied as the software register writes them. Two things are not known. One is what happens to a shop system's own payment features when another processor is used (UN-P2-019). The other is whether a payment taken elsewhere can be recorded against the repair order (EV-P2-024). Elsewhere in the trade's software map, QuickBooks Online's processing is Optional, Xero and WickedFile have None, and fleet portals are paid by the fleet (software register).

**Where developer APIs exist.** Access codes only, copied from the software register unless a new source is shown. Vendor terms are out of scope and are not recorded.

| System | Access code | Source |
|---|---|---|
| Shopmonkey | Merchant key | EV-P2-019 |
| Tekmetric | Partner | EV-P2-020 |
| Shop-Ware, Protractor, Shop Boss, Tire Guru | Partner | EV-P2-021 |
| Mitchell 1 Manager SE | Named only | EV-P2-022 |
| RO Writer, NAPA TRACS, AutoLeap, Torque360 | Named only | EV-P2-023 |
| Parts catalogs (PartsTech, Nexpart, speedDIAL, NAPA PROLink) | Named only, through shop systems | SW-038 |
| Repair information: ProDemand; ALLDATA, Identifix | Partner; Not checked | SW-039 |
| Inspection and marketing tools (AutoVitals, Bolt On, Kukui, Steer, Podium, Broadly) | Not checked | SW-040 |
| WickedFile | None found on its own pages (the register says Not checked) | EV-P3E-001 |
| Fleet portals (Holman, Element with AutoIntegrate, Fleetio) | Not checked | SW-042; UN-P2-006 |
| QuickBooks Online | Open | EV-P2-013 |
| Xero | Open | SW-010 |
| Wave and FreshBooks; BILL; Dext | Not checked | SW-011 to SW-013 |
| Gusto | Partner | EV-P2-015 |
| ADP, Paychex, OnPay | Not checked | SW-016 |
| Plaid | Open | EV-P2-016 |
| RingCentral; Dialpad | Open | EV-P2-065 |
| Quo; CallRail | Merchant key | EV-P2-065 |
| Grasshopper; Google Voice | None found | EV-P2-065 |
| Ordinary mobile phones | None | EV-P2-064 |
| Gmail; Microsoft 365 mail | Open | EV-P2-057, -058 |
| Google Business Profile; Instagram and Facebook | Partner | EV-P2-068, -069 |
| Zelle, Venmo, Cash App | None found | SW-019 |

**Money that does not pass through our terminal, and how it reaches the Hub.**

- **Fleet program payments.** These come by ACH or check, less the program's fee. Element's State of Georgia program pays in 5 days for 8% or in 15 days for 5%. Fleetio pays by ACH in about two business days for typically 4.35% plus Auto Integrate's fee, or by check on a 30-day cycle (SRC-A-034, -035). They reach the Hub through the bank feed and the remittance, as a document or through the portal, whose access is Not checked.
- **Direct commercial accounts paying by check.** They reach the Hub through the bank feed, but checks often carry no payee text (3B UC-11 h5, UC-20 h7).
- **Cash.** It reaches the Hub as bank deposits that do not identify themselves, or through the shop system if staff ring it in (3B UC-20 h7; 3A s5).
- **Payment apps.** A solo mechanic may be paid by card reader or by a payment app (dossier s1). App payments reach the Hub through the bank feed, where Zelle shows as a transfer with a memo at most (INF-005; SW-019).
- **Consumer financing.** Affirm, Klarna and Sunbit are linked in one shop system (SRC-A-012). The lender pays the shop and sends settlement reporting (dossier s11, hypothesis). That money reaches the Hub through the bank feed.
- **Not on this list: warranty administrators.** They usually pay with a card number read over the phone (SRC-A-032, -033). Their payments do pass through our terminal, as keyed card-not-present sales.
- **How much of a shop's money takes each route is unknown** (UN-A-002).

**The kinds of shop.** These are the dossier's five analytic groupings, built from survey distributions rather than measured (dossier s1, hypothesis). **A** is the solo or mobile mechanic, often with no shop software. **B** is the small fixed shop: an owner-technician plus one to three staff and two to four bays. **C** is the established multi-bay shop: five to twelve staff with a service advisor and cloud software. **D** is the specialist (European, Asian, diesel, transmission, electrical). **E** is the multi-location independent with two to about six sites.

### 2.2 The 38 use cases, by overall grade

Sort order: grade, then ID. Not a recommendation. The right-hand column names the steps that set each overall grade; the full step lists are in `use-case-register.md`.

**HIGH (32)**

| ID | Use case | Profile | Steps at this grade |
|---|---|---|---|
| UC-I01-02 | Core charges and return credits that never arrive | `H1 · M2 · L2 · B0` | C-I01-07 |
| UC-I01-03 | Supplier charges that do not match the order or the quoted price | `H1 · M1 · L2 · B0` | C-I01-10 |
| UC-I01-04 | Sublet work that never reaches the customer's invoice | `H1 · M0 · L2 · B0` | C-I01-11 |
| UC-I01-06 | An effective labor rate the owner can trust, with its causes separated | `H1 · M0 · L5 · B0` | C-I01-17 |
| UC-I01-07 | Findings that were never written up, let alone offered | `H1 · M0 · L2 · B0` | C-I01-20 |
| UC-I01-08 | Extra work done on the lift but never authorized or billed | `H1 · M0 · L2 · B0` | C-I01-21 |
| UC-I01-09 | Recommended work the customer did not approve, followed up | `H1 · M0 · L2 · B0` | C-I01-22 |
| UC-I01-10 | The customer's share of a warranty job, never collected | `H4 · M0 · L3 · B0` | C-I01-23, C-I01-25, C-I01-26, C-I01-27 |
| UC-I01-11 | Overdue direct commercial accounts, chased on a schedule | `H2 · M0 · L2 · B0` | C-I01-31, C-I01-32 |
| UC-I01-12 | Fleet program deadlines met, and bundled remittances unpacked | `H2 · M2 · L2 · B0` | C-I01-34, C-I01-35 |
| UC-I01-13 | Warranty claims against suppliers for parts that failed | `H2 · M1 · L2 · B0` | C-I01-16, C-I01-37 |
| UC-I01-15 | A promise time the shop can keep | `H2 · M0 · L2 · B0` | C-I01-15, C-I01-41 |
| UC-I01-17 | Advertising and referrals tied to paid jobs | `H3 · M0 · L3 · B0` | C-I01-46, C-I01-25, C-I01-47 |
| UC-I01-18 | Comebacks found and costed | `H1 · M0 · L2 · B0` | C-I01-16 |
| UC-I01-19 | A commercial account that has quietly stopped sending work | `H2 · M0 · L2 · B0` | C-I01-26, C-I01-48 |
| UC-I01-20 | Books that reconcile: tickets, fees, refunds, deposits and the tax figure | `H2 · M1 · L3 · B0` | C-I01-25, C-I01-51 |
| UC-I01-21 | Third-party money separated from retail before any revenue figure is shown | `H3 · M0 · L2 · B0` | C-I01-23, C-I01-25, C-I01-26 |
| UC-I01-22 | What card acceptance really costs, per job and per payer | `H3 · M0 · L1 · B0` | C-I01-25, C-I01-26, C-I01-52 |
| UC-I01-24 | Why money was given back, captured when it is given back | `H2 · M0 · L2 · B0` | C-I01-54, C-I01-25 |
| UC-I01-25 | A warning when taking a card by phone shifts the fraud loss to the shop | `H3 · M0 · L2 · B0` | C-I01-55, C-I01-25, C-I01-56 |
| UC-I01-26 | A refund that has to be a reversal, caught inside the window | `H1 · M0 · L1 · B0` | C-I01-57 |
| UC-I01-27 | Borrowing capacity sized from settled sales, with its blind spot named | `H2 · M0 · L3 · B0` | C-I01-58, C-I01-59 |
| UC-I01-29 | Authorization records that meet the state's own rule | `H1 · M0 · L3 · B0` | C-I01-63 |
| UC-I01-30 | Pay checked against hours where technicians are paid by the book | `H1 · M0 · L4 · B0` | C-I01-64 |
| UC-I01-31 | Sales tax split correctly between parts and labor | `H1 · M0 · L1 · B0` | C-I01-65 |
| UC-I01-32 | Certificates, waste records and lift inspections kept current | `H1 · M0 · L0 · B0` | C-I01-66 |
| UC-I01-33 | What to stock, from what the shop actually uses | `H1 · M0 · L4 · B0` | C-I01-68 |
| UC-I01-34 | Whether a fleet or warranty program is worth taking | `H6 · M1 · L3 · B0` | C-I01-23, C-I01-35, C-I01-25, C-I01-26, C-I01-70, C-I01-71 |
| UC-I01-35 | Whether to buy the tool, from what the shop keeps sending out | `H3 · M0 · L1 · B0` | C-I01-11, C-I01-15, C-I01-72 |
| UC-I01-36 | Taking today's walk-in with the real capacity in view | `H2 · M0 · L3 · B0` | C-I01-15, C-I01-73 |
| UC-I01-37 | A business record for a shop that has none | `H1 · M3 · L5 · B0` | C-I01-25 |
| UC-I01-38 | Card sales taken offline that never went through | `H1 · M0 · L1 · B0` | C-I01-77 |

**MEDIUM (5)**

| ID | Use case | Profile | Steps at this grade |
|---|---|---|---|
| UC-I01-01 | Parts bought but never billed to a customer | `H0 · M2 · L2 · B0` | C-I01-02, C-I01-04 |
| UC-I01-14 | Missed calls caught and answered | `H0 · M1 · L2 · B0` | C-I01-74 |
| UC-I01-16 | Regulars reminded when a service is due | `H0 · M1 · L2 · B0` | C-I01-44 |
| UC-I01-23 | A settlement that came up short, explained | `H0 · M1 · L3 · B0` | C-I01-53 |
| UC-I01-28 | Cash timing: what to pay, and when | `H0 · M1 · L5 · B0` | C-I01-02 |

**LOW (1)**

| ID | Use case | Profile | Steps at this grade |
|---|---|---|---|
| UC-I01-05 | Technician hours that never become billed hours | `H0 · M0 · L3 · B0` | All steps LOW |

Three patterns in these counts, as description only. Of the founder's eight Gary problems, one LOW (unbilled technician hours), three MEDIUM (unbilled parts, missed calls, regulars forgetting services) and four HIGH (quotes nobody approved, overdue direct accounts, supplier price creep, ads with no visible return). Sixteen of the HIGH use cases have exactly one HIGH step, so a single step sets each of those grades (UC-02, UC-03, UC-04, UC-06, UC-07, UC-08, UC-09, UC-18, UC-26, UC-29, UC-30, UC-31, UC-32, UC-33, UC-37, UC-38). The HIGH step that recurs most is matching our terminal's payments to repair orders (C-I01-25), in 9 use cases.

### 2.3 HIGH and MEDIUM steps, with the use cases that need each

Sort order: grade, then step ID. Not a recommendation. Every step, with its evidence, is in `component-register.md`.

| Step | Grade | Kind | What it is | Use cases that need it |
|---|---|---|---|---|
| C-I01-07 | HIGH | action | Send the supplier a request for a missing credit | UC-02 (1) |
| C-I01-10 | HIGH | check | Track each supplier item's price over time and across suppliers (here, parts) | UC-03 (1) |
| C-I01-11 | HIGH | hand-off | Match sublet invoices to jobs and their billed lines | UC-04, UC-35 (2) |
| C-I01-15 | HIGH | record | Record what each open job is waiting for: a part, an approval or a technician | UC-15, UC-35, UC-36 (3) |
| C-I01-16 | HIGH | check | Spot comebacks and cost them against the original job | UC-13, UC-18 (2) |
| C-I01-17 | HIGH | check | Find the causes of lost labor: discounts, unbilled diagnosis, comebacks, waiting time, slow jobs | UC-06 (1) |
| C-I01-20 | HIGH | check | Check every job has a completed inspection and its findings were priced | UC-07 (1) |
| C-I01-21 | HIGH | check | Check for work added after the last recorded authorization | UC-08 (1) |
| C-I01-22 | HIGH | action | Text the customer a follow-up on declined work, with an approval link | UC-09 (1) |
| C-I01-23 | HIGH | record | Capture the third-party payer's claim or PO number, approved amount and deductible against the job | UC-10, UC-21, UC-34 (3) |
| C-I01-25 | HIGH | hand-off | Match card payments to the jobs they paid (here, repair orders) | UC-10, UC-17, UC-20, UC-21, UC-22, UC-24, UC-25, UC-34, UC-37 (9) |
| C-I01-26 | HIGH | check | Tell apart who paid each card payment (here: the customer, a warranty administrator or a fleet) | UC-10, UC-19, UC-21, UC-22, UC-34 (5) |
| C-I01-27 | HIGH | check | Check that both payers on a two-payer job have paid, and that any shortfall has been decided | UC-10 (1) |
| C-I01-31 | HIGH | hand-off | Match bank receipts to open customer invoices | UC-11 (1) |
| C-I01-32 | HIGH | action | Chase overdue customer invoices on a schedule | UC-11 (1) |
| C-I01-34 | HIGH | check | Track each program job against the program's filing deadline | UC-12 (1) |
| C-I01-35 | HIGH | hand-off | Split each fleet remittance onto the invoices it paid, show the fee, and match it to the bank deposit | UC-12, UC-34 (2) |
| C-I01-37 | HIGH | action | Assemble and send a parts warranty claim to the supplier | UC-13 (1) |
| C-I01-41 | HIGH | check | Check which promise times are about to break | UC-15 (1) |
| C-I01-46 | HIGH | record | Capture where each inquiry came from | UC-17 (1) |
| C-I01-47 | HIGH | hand-off | Link each inquiry to its booking and paid job | UC-17 (1) |
| C-I01-48 | HIGH | check | Spot a commercial account whose visits or spend fall below its own pattern | UC-19 (1) |
| C-I01-51 | HIGH | check | Reconcile the year's card gross to the processor's Form 1099-K figure | UC-20 (1) |
| C-I01-52 | HIGH | check | Flag payments that cleared at a worse rate than the shop's normal band | UC-22 (1) |
| C-I01-54 | HIGH | record | Capture the reason for each refund or discount when it is given | UC-24 (1) |
| C-I01-55 | HIGH | check | Flag key-entered or swiped chip-card payments as they happen | UC-25 (1) |
| C-I01-56 | HIGH | action | Assemble the authorization and job record that would answer a dispute | UC-25 (1) |
| C-I01-57 | HIGH | action | Refund inside the reversal window as a reversal | UC-26 (1) |
| C-I01-58 | HIGH | check | Size borrowing capacity from settled card volume, its trend and seasonality | UC-27 (1) |
| C-I01-59 | HIGH | check | Measure the share of the shop's money that does not pass through our terminal | UC-27 (1) |
| C-I01-63 | HIGH | check | Check each job's authorization trail against the shop's state rule before invoicing | UC-29 (1) |
| C-I01-64 | HIGH | check | Check each pay period against the state's piece-rate pay rule | UC-30 (1) |
| C-I01-65 | HIGH | check | Check each invoice's parts-and-labor split and tax treatment against the state's rule | UC-31 (1) |
| C-I01-66 | HIGH | record | Read compliance certificates and inspection records, with their renewal dates (here: A/C certification, used-oil receipts, lift inspections) | UC-32 (1) |
| C-I01-68 | HIGH | check | Work out each part's usage across all suppliers and which items to stock | UC-33 (1) |
| C-I01-70 | HIGH | record | Capture the advisor time each claim takes | UC-34 (1) |
| C-I01-71 | HIGH | check | Compare what each program nets per bay hour with retail work | UC-34 (1) |
| C-I01-72 | HIGH | check | Set a year of sent-out jobs against the cost of the tool and training | UC-35 (1) |
| C-I01-73 | HIGH | check | Work out the hours actually available today and this week | UC-36 (1) |
| C-I01-77 | HIGH | check | Find offline card payments that expired, declined or never uploaded | UC-38 (1) |
| C-I01-02 | MEDIUM | record | Read supplier statements | UC-01, UC-02, UC-28 (3) |
| C-I01-04 | MEDIUM | hand-off | Match supplier invoice lines to repair orders and their billed lines | UC-01, UC-13 (2) |
| C-I01-06 | MEDIUM | hand-off | Match supplier credits to open core charges and returns, and age what is still open | UC-02 (1) |
| C-I01-09 | MEDIUM | check | Check invoice prices against the order or quote | UC-03 (1) |
| C-I01-33 | MEDIUM | record | Read fleet program authorizations, purchase orders and remittances | UC-12, UC-34 (2) |
| C-I01-36 | MEDIUM | action | File or query a payment request in the program's portal | UC-12 (1) |
| C-I01-44 | MEDIUM | check | Spot regular customers who have stopped coming back | UC-16 (1) |
| C-I01-50 | MEDIUM | action | Post sales, fees, refunds and deposits to the accounting file | UC-20, UC-37 (2) |
| C-I01-53 | MEDIUM | check | Explain a short deposit by the adjustment, reserve, refund or dispute behind it | UC-23 (1) |
| C-I01-74 | MEDIUM | record | Read calls and texts on an ordinary mobile phone | UC-14, UC-37 (2) |
| C-I01-76 | MEDIUM | record | Read payment-app receipts: Zelle, Venmo, Cash App | UC-37 (1) |

### 2.4 Steps in the trade's work that no approved use case needs

These come from the dossier's workflow and software sections and the Phase 2 map. They are listed so the trade's step list is whole. None is a use case, and none is proposed as one.

| Step | Grade | Kind | What it is | Why |
|---|---|---|---|---|
| C-I01-62 | HIGH | record | Record approvals given by phone or in person | Rule 4, HIGH: kept in memory or not at all. A tap or form in the Hub can capture it, so it is not a blocker. |
| C-I01-78 | LOW | record | Look up repair procedures, wiring and labor times | Rule 2, LOW by route (b): the shop's repair information subscription does it. ProDemand's program covers repair information (EV-P2-022) and carries a developer API code (Partner, SW-039). ALLDATA and Identifix are named without verification (dossier s11) and are not counted. |
| C-I01-79 | LOW | record | Build an estimate from labor times, parts quotes and the pricing matrix | Rule 2, LOW by route (a): shop systems build estimates: Tekmetric (SW-031), Mitchell 1 Manager SE (SW-035), and RO Writer, NAPA TRACS, AutoLeap and Torque360 (SW-036). |
| C-I01-80 | LOW | record | Invoice the job, with parts, labor, fees and tax itemized | Rule 2, LOW by route (a): Tekmetric (SW-031), Shopmonkey (orders and payments, EV-P2-019) and QuickBooks Online (invoices, SW-009) produce invoices. |
| C-I01-81 | HIGH | record | Record the quality check: road test, codes rechecked, torque | Rule 4, HIGH: done verbally. No product for it is named on the pages read (dossier s11). |
| C-I01-82 | HIGH | action | Order sublet work from an outside vendor | Rule 4, HIGH: done by phone. No product for it is named on the pages read (dossier s11). |
| C-I01-83 | LOW | action | Offer consumer financing at checkout | Rule 2, LOW by route (a): Affirm, Klarna and Sunbit each offer financing at checkout through Tekmetric's links (SRC-A-012). |
| C-I01-84 | LOW | action | Run payroll and its tax filings | Rule 2, LOW by route (a): Gusto (SW-015) and ADP, Paychex and OnPay (SW-016) run payrolls and their tax filings. |
| C-I01-85 | MEDIUM | action | Get a fleet program's approval in its portal before work starts | Rule 3, MEDIUM: the portal performs the approval but takes nothing from the shop system, and its access code is Not checked (SW-042; UN-P2-006). |

---

## 3. Steps that recur across trades

Only auto repair has been graded, so no cross-trade grade can be shown yet. The steps below are named so that the same step in another trade can take the same name and be grouped here. One sign is already in the evidence. Tracking each supplier item's price over time (C-I01-10) is HIGH in auto repair, while three food-trade products are recorded doing it (xtraCHEF SW-054, MarginEdge SW-055, Ottimate SW-014).

| Step (name to be used in every trade) | I01 | I02 to I14 |
|---|---|---|
| C-I01-01 Read supplier invoices, delivery tickets and credit memos, line by line (parts and sublet) | LOW | Not yet graded |
| C-I01-02 Read supplier statements | MEDIUM | Not yet graded |
| C-I01-10 Track each supplier item's price over time and across suppliers (here, parts) | HIGH | Not yet graded |
| C-I01-24 Read card payments, refunds, fees, disputes and settlements from our terminal | LOW | Not yet graded |
| C-I01-25 Match card payments to the jobs they paid (here, repair orders) | HIGH | Not yet graded |
| C-I01-26 Tell apart who paid each card payment (here: the customer, a warranty administrator or a fleet) | HIGH | Not yet graded |
| C-I01-28 Send the customer a request to pay a balance | LOW | Not yet graded |
| C-I01-29 Read open customer invoices and account balances | LOW | Not yet graded |
| C-I01-30 Read the business bank feed | LOW | Not yet graded |
| C-I01-31 Match bank receipts to open customer invoices | HIGH | Not yet graded |
| C-I01-32 Chase overdue customer invoices on a schedule | HIGH | Not yet graded |
| C-I01-38 Read calls and texts from a business phone service | LOW | Not yet graded |
| C-I01-39 Text a missed caller back with a booking link | LOW | Not yet graded |
| C-I01-40 Read and create bookings in the shop's calendar | LOW | Not yet graded |
| C-I01-44 Spot regular customers who have stopped coming back | MEDIUM | Not yet graded |
| C-I01-45 Read marketing spend by channel | LOW | Not yet graded |
| C-I01-46 Capture where each inquiry came from | HIGH | Not yet graded |
| C-I01-47 Link each inquiry to its booking and paid job | HIGH | Not yet graded |
| C-I01-49 Match card settlements to bank deposits | LOW | Not yet graded |
| C-I01-50 Post sales, fees, refunds and deposits to the accounting file | MEDIUM | Not yet graded |
| C-I01-51 Reconcile the year's card gross to the processor's Form 1099-K figure | HIGH | Not yet graded |
| C-I01-52 Flag payments that cleared at a worse rate than the shop's normal band | HIGH | Not yet graded |
| C-I01-53 Explain a short deposit by the adjustment, reserve, refund or dispute behind it | MEDIUM | Not yet graded |
| C-I01-54 Capture the reason for each refund or discount when it is given | HIGH | Not yet graded |
| C-I01-55 Flag key-entered or swiped chip-card payments as they happen | HIGH | Not yet graded |
| C-I01-57 Refund inside the reversal window as a reversal | HIGH | Not yet graded |
| C-I01-58 Size borrowing capacity from settled card volume, its trend and seasonality | HIGH | Not yet graded |
| C-I01-59 Measure the share of the shop's money that does not pass through our terminal | HIGH | Not yet graded |
| C-I01-60 Read payroll dates and amounts | LOW | Not yet graded |
| C-I01-61 Forecast the next two weeks of cash in and out | LOW | Not yet graded |
| C-I01-66 Read compliance certificates and inspection records, with their renewal dates (here: A/C certification, used-oil receipts, lift inspections) | HIGH | Not yet graded |
| C-I01-69 Reorder stock from a supplier | LOW | Not yet graded |
| C-I01-74 Read calls and texts on an ordinary mobile phone | MEDIUM | Not yet graded |
| C-I01-76 Read payment-app receipts: Zelle, Venmo, Cash App | MEDIUM | Not yet graded |
| C-I01-77 Find offline card payments that expired, declined or never uploaded | HIGH | Not yet graded |
| C-I01-80 Invoice the job, with parts, labor, fees and tax itemized | LOW | Not yet graded |
| C-I01-84 Run payroll and its tax filings | LOW | Not yet graded |

---

## 4. The founder's ideas

Where each idea in "Where the founder's ideas landed" (checkpoint log, I01) sits now, with its grade.

| Founder's idea | Where it landed, with overall grade and profile |
|---|---|
| Gary row 1: unbilled parts | UC-I01-01 MEDIUM, `H0 · M2 · L2 · B0` |
| Gary row 2: unbilled technician hours | UC-I01-05 LOW, `H0 · M0 · L3 · B0` |
| Gary row 3: missed calls | UC-I01-14 MEDIUM, `H0 · M1 · L2 · B0` |
| Gary row 4: quotes nobody approved | UC-I01-09 HIGH, `H1 · M0 · L2 · B0` |
| Gary row 5: overdue accounts | UC-I01-11 HIGH, `H2 · M0 · L2 · B0`; UC-I01-12 HIGH, `H2 · M2 · L2 · B0` |
| Gary row 6: supplier price creep | UC-I01-03 HIGH, `H1 · M1 · L2 · B0` |
| Gary row 7: ads with no visible return | UC-I01-17 HIGH, `H3 · M0 · L3 · B0` |
| Gary row 8: regulars forgetting services | UC-I01-16 MEDIUM, `H0 · M1 · L2 · B0` |
| Bookkeeping as the clearest monthly saving | UC-I01-20 HIGH, `H2 · M1 · L3 · B0` |
| Lending and working capital from daily sales | UC-I01-27 HIGH, `H2 · M0 · L3 · B0` |
| Wages and timesheets compared with takings | UC-I01-05 LOW, `H0 · M0 · L3 · B0`; UC-I01-06 HIGH, `H1 · M0 · L5 · B0`; UC-I01-30 HIGH, `H1 · M0 · L4 · B0` |
| Marketing attribution | UC-I01-17 HIGH, `H3 · M0 · L3 · B0` |
| The inbox as the adapter, asking the owner a quick question where a match is unclear (a mechanism, not a use case) | UC-I01-01 MEDIUM, `H0 · M2 · L2 · B0`; UC-I01-02 HIGH, `H1 · M2 · L2 · B0`; UC-I01-03 HIGH, `H1 · M1 · L2 · B0`; UC-I01-04 HIGH, `H1 · M0 · L2 · B0`; UC-I01-32 HIGH, `H1 · M0 · L0 · B0`; UC-I01-37 HIGH, `H1 · M3 · L5 · B0` |
| One engine with a playbook for each trade's leaks (architecture; the leaks named for a mechanic) | UC-I01-01 MEDIUM, `H0 · M2 · L2 · B0`; UC-I01-05 LOW, `H0 · M0 · L3 · B0` |
| Keeping only derived figures such as daily totals | Not a use case. Answered by 3A section 9, which found it is not enough |

---

## 5. Every BLOCKER

**None in auto repair.** Each of these was tested against the blocker rule and is not one:

- **Approvals given in the hallway or by phone (C-I01-62).** The Hub can capture them with a tap or a short form. That makes it new capture, which is HIGH.
- **Calls and texts on an ordinary mobile phone (C-I01-74).** The handset gives an outside product no access (EV-P2-064). Closed software is graded MEDIUM, never BLOCKER (rule 7).
- **A warranty administrator's choice to pay by a card number read over the phone (UC-I01-25).** The administrator sets that term (RK-006). No step in the use case needs it changed, because the steps warn and keep records.
- **Visa's limits on disclosing card-product attributes (EV-PAY-043).** They bear on explaining why a payment cleared at a worse rate. No step needs those attributes, because flagging uses the fee on the payment.
- **Rules that regulate a step without forbidding it.** These are noted against the use cases and do not block. Texting consent and opt-outs (EV-P2-066, -067; UN-P2-017). State authorization records (SRC-A-014 to -017). California's piece-rate rules (SRC-A-025). Sales-tax treatment of labor (SRC-A-022, -023). Texas registration for sales-based financing by 31 December 2026 (EV-P0-025). EPA A/C and used-oil records (SRC-A-018, -019).

---

## 6. Unknowns that could change a grade

**6.1 Searches not done.** Ten questions were searched (section 1). Beyond those, many grades rest on what earlier phases did not find on the pages they read.

- **Six steps are Not checked: no source looked for a product.** Three use cases' overall grades rest on them alone: UC-I01-26 on C-I01-57, UC-I01-31 on C-I01-65 and UC-I01-32 on C-I01-66. A search that found three products doing the step would make each of those three LOW.

- **C-I01-51** Reconcile the year's card gross to the processor's Form 1099-K figure (HIGH). Used by UC-I01-20.
- **C-I01-52** Flag payments that cleared at a worse rate than the shop's normal band (HIGH). Used by UC-I01-22.
- **C-I01-56** Assemble the authorization and job record that would answer a dispute (HIGH). Used by UC-I01-25.
- **C-I01-57** Refund inside the reversal window as a reversal (HIGH). Used by UC-I01-26.
- **C-I01-65** Check each invoice's parts-and-labor split and tax treatment against the state's rule (HIGH). Used by UC-I01-31.
- **C-I01-66** Read compliance certificates and inspection records, with their renewal dates (here: A/C certification, used-oil receipts, lift inspections) (HIGH). Used by UC-I01-32.

- **Twenty-six HIGH steps used by approved use cases are "Not found on the pages read".** Earlier phases read product pages and named no product that does the step, but nobody searched for one. Twenty-two more HIGH use cases rest on these steps, some alongside Not checked steps. Together with the three above, that is 25 of the 32 HIGH grades. The other seven rest on at least one step where products were looked for and fewer than three qualifying products were found. A search per step would settle each one. The steps are C-I01-07, C-I01-10, C-I01-11, C-I01-15, C-I01-16, C-I01-21, C-I01-23, C-I01-25, C-I01-26, C-I01-27, C-I01-34, C-I01-35, C-I01-37, C-I01-41, C-I01-47, C-I01-54, C-I01-55, C-I01-59, C-I01-63, C-I01-64, C-I01-68, C-I01-70, C-I01-71, C-I01-72, C-I01-73, C-I01-77.
- **One MEDIUM rests on a search not run.** UC-I01-28 is MEDIUM because of supplier statements (C-I01-02). Two products read statements, and no search for a third was run (UN-P3E-001).

**6.2 Access codes Not checked.** Each would settle with the vendor's developer pages.

- Fleet portals (SW-042). C-I01-33, -36 and -85 are MEDIUM on this code; an API would make C-I01-33 LOW (UN-P3E-002).
- Dext (SW-013). It affects C-I01-02 (UN-P3E-001).
- Synder and A2X, which are not in the software register. C-I01-50 and C-I01-53 are MEDIUM because their access is not recorded.
- Kukui (SW-040). C-I01-44 is MEDIUM on this code.
- ADP, Paychex and OnPay (SW-016). C-I01-60 is LOW through Gusto only (UN-P3E-010).

**6.3 Other unknowns that bear on a grade.** None of these moves a grade by itself.

- Whether shop systems expose line-level timestamps on repair orders. UC-I01-08 needs them (UN-P3E-008).
- Whether a shop system will take a payment from another terminal against the repair order. This bears on C-I01-25, in 9 use cases (UN-P3E-009; UN-P2-019).
- Whether multi-processor connectors support the venture's payment partner. This bears on C-I01-49, -50 and -53 (UN-P3E-011).
- Whether text-back products work with a personal mobile number. This bears on UC-I01-14.
- Whether a shop may text a customer or caller who did not consent. This bears on every texting step (UN-P2-017).
- How many shops clock technicians into jobs. This bears on C-I01-12 in flat-rate shops (UN-A-004).
- Whether shops use the products behind the LOW grades. No usage share exists for any product (UN-P2-001), and a LOW grade says the step can be bought, not that shops buy it.

---

## 7. Candidate new use cases

Two came up during the grading. Both are recorded in `phase3-checkpoint-log.md` under "Workstream 3E", with the problem, the source, what the Hub would do, the level of action and the doubts. Neither is graded. Only the owner approves.

- **CAND-3E-01: A card payment on our terminal posted to the repair order it paid.** Shop systems tie a payment to its repair order when it runs through their own processing. Whether they record a payment taken on another terminal is not documented (EV-P2-024). On the pages read, then, a shop on our terminal records each payment against the order by hand, and every use case that needs to know whether a job was paid rests on a likely match on amount and time. This is step C-I01-25, in 9 of the 38 use cases.
- **CAND-3E-02: Texting consent and opt-outs kept for every customer the Hub texts.** Five approved auto repair use cases send customers texts (UC-I01-09, -10, -14, -15, -16). A revocation of consent must be honored within ten business days (EV-P2-067), and no approved use case keeps the consent record.

---

## 8. Later phases

- **Phase 4:** database design, screens and build decisions, including where the repair order number is captured at our terminal and how the card-free record of settled sales is held.
- **Phase 5:** legal analysis, pricing and venture economics, including the terms behind shop-system partner access. Full access to every transaction our partner processes was assumed throughout this work, as the instructions set, and was not tested.
- **Phase 6:** ranking the trades and choosing a first market.

---

## 9. Self-check

This is a self-check by the session that did the work. It is not independent. It was run twice: once on the first version, and again after the self-audit that produced this revision.

| Check | Result |
|---|---|
| Use cases graded equal the number approved in the log for I01 (38) | Yes: 38 rows. A script read the 38 approved rows from the checkpoint log and confirmed every ID, and every title word for word |
| Every step has one grade that follows section 6 from the cited facts | Yes: 85 steps, one grade each. A script confirmed that each step's "Why" opens with the rule for its grade. Each row's facts were then read against the readings in section 1 |
| No verdict from 3A to 3D is used as a reason | Yes, as far as this session can see. Reasons cite facts, named products, prices, laws and "not found" statements. Citations of 3B's heading 5 ("what becomes possible") and opinions about counsel and conflicts were removed in this revision |
| No number lacks a source | Yes. A script flags every cell holding a figure without a source marker, and the report's prose was scanned the same way. Counts of use cases and steps are this workstream's own arithmetic on its own registers |
| Every overall grade follows step 5 | Yes: computed by script from the step grades, as are the profiles |
| Steps follow heading 4 | Yes: each use case's steps were read against its heading 4; three were trimmed in this revision |
| Routes for records and hand-offs only; links for hand-offs only | Yes: checked by script |
| Search cells take one of the four forms, with a count when Found | Yes: checked by script |
| American spelling | Yes: checked by script for common British forms |
| Every step used by an approved use case is graded once, and trade steps no use case needs are marked as such | Yes: checked by script |
| Unknowns never move a grade | Yes: steps with unknown inputs are graded on what is known, with the unknown listed in section 6 |
