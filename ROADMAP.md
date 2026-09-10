# PPMS — Detailed Functionality Roadmap

**Status of the codebase today (September 2026):** the application is a React shell.
Every module has a landing screen (`ModuleHome`) with KPIs, function tiles and an
AI-insights panel, plus four bespoke screens (Dashboard, Committees & Organogram,
Members, Wings) and Login / Register forms. There is **no backend, no persistence,
no authentication, and no working forms or workflows**. The AI Assistant works through
an Express proxy to the Claude API.

This roadmap turns each landing screen into a working module. It is organised as:

1. [Delivery phases](#1-delivery-phases) — the order in which things get built
2. [Platform foundation](#2-platform-foundation) — what every module depends on
3. [Module-by-module functionality](#3-module-by-module-functionality) — screens, workflows, data, rules, reports
4. [New: Marketplace module](#4-new-module-marketplace-member-e-commerce) — member e-commerce
5. [Cross-cutting tracks](#5-cross-cutting-tracks) — mobile, AI, security, reporting
6. [Definition of done per module](#6-definition-of-done-per-module)

Each module lists **MVP** (needed for the first pilot party), **V1** (full module) and
**V2** (advanced / AI). Priorities: **P0** blocks the pilot, **P1** pilot quarter 2,
**P2** later.

---

## 1. Delivery phases

| Phase | Window | Goal | Modules that become functional |
|---|---|---|---|
| **0 — Foundation** | Q4 2026 | Backend, auth, RBAC, data model, audit, file storage, notifications | None yet (platform only) |
| **1 — Registers** | Q1 2027 | The two registers every party needs | Members, Committees & Organogram, Leadership, Wings & Affiliates, Documents, Tasks |
| **2 — Money & reach** | Q2 2027 | Fees, donations, finance, communication, mobile app | Finance, Donations, Communication, Events, Meetings, Volunteers, Marketplace (MVP) |
| **3 — Election season** | Q3–Q4 2027 | Everything a party needs on election day | Campaigns, Elections, Internal Elections, Voter Database, Surveys, Complaints, Media |
| **4 — Intelligence** | 2028 H1 | Insight and automation | Analytics, Reports (full), AI features V2, Training, Assets, Marketplace V1/V2 |

Dependencies that fix this order:

- Members must exist before committees can hold positions, fees can be collected, or anything can be sold.
- Committees must exist before leadership appointments, internal elections and campaign assignment.
- Payments (Phase 2) are shared by Fees, Donations, Events and Marketplace.
- Communication (Phase 2) is used by every later module for notifications.

---

## 2. Platform foundation

Everything below is Phase 0 and **P0** unless marked.

### 2.1 Backend and data
- Django + Django REST Framework, PostgreSQL, Redis (cache, queues), Elasticsearch (member/product search).
- Multi-tenant from day one: `Organisation` (parent party, each wing, each affiliate) with row-level tenant scoping. Wings share the member identity but keep their own committees.
- Core entities: `Person` (one identity), `Membership` (person × organisation × status × category), `Geography` (division → district → upazila/thana → union/pourashava → ward → unit, plus institution and overseas nodes), `Committee`, `Position`, `Appointment`, `Payment`, `Document`, `AuditEvent`.
- Every table carries `created_by / updated_by / tenant_id`; every mutating request writes an `AuditEvent` (who, what, before/after, IP, device).
- Background jobs (Celery): reminders, bulk messaging, report generation, imports, reconciliation.
- File storage: S3-compatible (in-country object storage where required). Virus scan on upload. Signed URLs.

### 2.2 Identity, access, security
- Authentication: email/phone + password, OTP over SMS, TOTP MFA (mandatory for admin roles), session and device management.
- RBAC with the 16 roles in the spec (Super Admin → Supporter). Permissions are `module:action:scope` (e.g. `members:approve:district`). Scope is a geography or committee node, so a district admin only sees their district.
- Consent capture at registration (data use, communications), data-retention rules, right-to-erasure workflow.
- Rate limiting, CSRF, encrypted fields for NID, phone, bank details.

### 2.3 Shared services
- **Notifications hub**: in-app, push (FCM), SMS, email, WhatsApp. Templates in Bangla and English with placeholders. Every module raises events; the hub delivers.
- **Payments hub**: bKash, Nagad, Rocket, card gateway (SSLCommerz), bank transfer and cash receipts. One `Payment` record regardless of purpose (fee, donation, event ticket, marketplace order). Reconciliation screen.
- **Workflow engine**: generic approval chains (submit → review → approve/reject with comments), reusable by membership approval, committee formation, complaint resolution, press-release approval, seller onboarding.
- **Import/export**: CSV/Excel import wizard with mapping, validation report and dry run; export with column selection and permission checks.
- **Search**: global search box (already in the top bar) backed by Elasticsearch across members, committees, documents, products.
- **Localisation**: Bangla-first UI, Bengali calendar dates alongside Gregorian, `৳` formatting in lakh/crore.
- **Frontend**: replace demo data in `src/data/*.js` with an API client, add React Query for data fetching, form library (react-hook-form + zod), a `DataTable` component (server-side pagination, sort, filter, column chooser, bulk actions), `FormDrawer`, `DetailPage` and `Timeline` components that every module reuses.

---

## 3. Module-by-module functionality

### 3.1 Members (Phase 1, P0)

The heart of the system. Today: directory table with 42 demo rows and a digital-card preview.

**Screens**
- Directory (server-side table, saved filters, bulk actions: approve, tag, message, export)
- Member profile (tabs: Overview, Membership, Committees & positions, Payments, Family, Education & profession, Political history, Documents, Disciplinary, Activity timeline)
- Registration form (public + admin-assisted), with draft save and resume
- Approval queue (per scope, with SLA timer)
- Digital card (QR verification page, PDF card, print batch)
- Fee desk (collect cash, record bank/mobile payment, issue receipt)
- Duplicate review screen

**Workflows**
- Registration → NID/passport verification (OCR + manual) → sponsor/referrer confirmation → ward/unit committee review → district approval → member ID issued → card generated → welcome message
- Renewal: reminder at 60/30/7 days → payment → status update → new card validity
- Status changes: active, lapsed, suspended, expelled, deceased, transferred (with reason, approver, effective date)
- Transfer between units/districts with both sides approving
- Merge duplicates (keeps history, remaps references)

**Data**
- Personal, contact, address (present/permanent, geography-coded), social media, blood group, emergency contact
- Family info, education, profession, skills, political history, awards
- Categories (General, Active, Volunteer, Leader, Donor, wing tags) as multi-select with effective dates
- Fee schedule per category and organisation

**Rules**
- One person, many memberships (party + wings); NID uniqueness enforced per person, not per membership
- Age and eligibility rules per wing (e.g. student wing requires institution)
- Card QR encodes a signed token; verification endpoint returns name, photo, status, validity only

**Reports**: growth by geography and wing, renewals due, lapsed list, category breakdown, verification backlog, card issuance.

**V2 (AI)**: duplicate detection across spelling variants, OCR of paper forms, churn-risk scoring, engagement score.

---

### 3.2 Committees & Organogram (Phase 1, P0)

Today: scope chips, committee-type table and a static national tree.

**Screens**
- Committee explorer (tree by geography and type; drill from National to Unit; search by name/person)
- Committee detail (positions with holders, tenure, documents, meetings, history)
- Committee type configurator (name, scope, allowed positions, size limits, tenure length, quorum, approving authority)
- Formation wizard (choose type + scope → propose members per position → attach approval letter → submit)
- Organogram viewer (zoom/pan, print to PDF, per committee type)
- Vacancy board (empty positions, expiring tenures, dissolution due)

**Workflows**
- Lifecycle: Formation → Approval → Effective → In tenure → Renewal due → Dissolution → Archived (already modelled in `LIFECYCLE`)
- Reconstitution: clone previous committee, mark changes, re-approve
- Ad-hoc/convening committees with an end date
- Position change (resign, remove, promote, acting) with effective dates and reason

**Data**
- Committee: type, scope node, parent committee, tenure start/end, sanctioned size, status
- Position master (17 positions) per type, with ordering and "one holder / many holders"
- Appointment: person, committee, position, from, to, approving authority, letter reference

**Rules**
- A person cannot hold conflicting positions across the same scope (configurable)
- Formation requires the approving authority defined for the type (e.g. district committee approved by division)
- Tenure expiry raises alerts at 90/30 days (the "Renewal Due 212" KPI becomes real)

**Reports**: coverage by scope (the dashboard bars), vacancies, tenure expiry, committee history for a person, sanctioned vs filled.

---

### 3.3 Leadership (Phase 1, P1)

**Screens**: leader directory (filter by committee, portfolio, level), leader profile (biography, portfolios, term history, media), appointment console, portfolio matrix (department × responsible leader).

**Workflows**: appointment/promotion with letter generation, succession on resignation, term renewal.

**Data**: portfolio master, term history, public-profile flag and bio for the website/app.

**Reports**: tenure, promotions YTD, vacant portfolios.

---

### 3.4 Wings & Affiliates (Phase 1, P0)

Today: cards for 12 wings and 6 affiliates.

- Each wing becomes an `Organisation` tenant with its own committee types, positions and admins.
- Wing membership links to the parent `Person`; a member's profile shows all wing memberships.
- Cross-wing views for central leadership: combined membership, committee coverage per wing, wing-level KPIs.
- Affiliate bodies: lighter model (board, members, documents) without geography tree if not needed.
- Wing admins are scoped by RBAC to their wing only.

---

### 3.5 Volunteers (Phase 2, P1)

**Screens**: volunteer pool (skills, availability calendar, location), assignment board (campaign/event → volunteers, drag to assign), check-in (QR at event), training record, engagement score.

**Workflows**: sign-up (member or supporter) → skills profile → availability → assignment offer via push/SMS → accept → check-in → hours logged → feedback.

**Data**: skills taxonomy, availability slots, assignment, hours, certifications.

**V2**: AI matching of volunteers to tasks by skill/location; engagement scoring.

---

### 3.6 Campaigns (Phase 3, P0)

**Screens**: campaign list, campaign workspace (plan, budget, target areas map, materials, team, daily reports, timeline), field report form (mobile-first, offline), materials library, budget vs actual.

**Workflows**: create campaign → set target constituencies/areas → assign candidate(s) and coordinators → budget lines → approve → run (daily reports from field) → close-out report.

**Data**: campaign, target area (geography), budget line, expense (links to Finance), material (asset + stock), report (date, area, reporter, metrics, photos, issues).

**Rules**: expense over budget requires approval; reports geo-tagged and time-stamped.

**Reports**: daily coverage, spend vs plan, reach by area, issues heat map.

**V2**: sentiment by area from social media; AI summarisation of daily field reports into a leadership brief.

---

### 3.7 Elections (Phase 3, P0)

**Screens**: constituency register (300 seats, boundaries, candidate), polling centre map (42k centres, booths), agent roster (assignment, credentials, training status), election-day command dashboard (turnout by hour, incidents, booth coverage, results feed), result entry (form 16 equivalent per booth), result board.

**Workflows**: import polling centres → assign agents per booth (two per booth rule) → issue credentials (QR ID) → training → election day: agent check-in, hourly turnout, incident reporting with photo → result capture per booth → aggregation → publication.

**Data**: constituency, centre, booth, agent assignment, turnout snapshot, incident (type, severity, status), result line.

**Rules**: an agent can hold one booth; incidents auto-escalate by severity; results locked after sign-off.

**Reports**: coverage %, incidents by type, turnout trends, result comparison with previous election.

**Mobile**: polling agent app (offline capable) is essential here.

---

### 3.8 Internal Elections (Phase 3, P1)

**Screens**: election setup (body, positions, schedule, rules), nomination desk, voter roll (generated from eligible members), ballot design, voting (in-person QR-verified or optional e-vote), counting, result publication, audit log viewer.

**Workflows**: announce → nominations (with proposer/seconder) → scrutiny → final candidate list → voter roll freeze → voting window → count → results → objections → certification.

**Rules**: one member one vote per position; roll freeze immutable; every ballot event hashed into an append-only audit chain.

**V2**: remote e-voting with OTP + device binding.

---

### 3.9 Voter Database (Phase 3, P1, subject to local law)

**Screens**: voter list by constituency/centre, support-level tagging (strong/lean/swing/opposed), issue tracker per area, previous-results overlay, canvassing sheets.

**Workflows**: import legal voter list → assign to canvassers by booth → door-to-door updates from mobile → support map.

**Rules**: legal-basis flag per dataset; access restricted to constituency role; export disabled unless permitted; full audit of access.

**Reports**: support estimate by booth, canvass coverage, issue frequency.

---

### 3.10 Events (Phase 2, P1)

**Screens**: calendar (month/week/list), event page (agenda, venue, budget, invitees, RSVPs, attendance), invitation composer, check-in (QR scan), post-event report.

**Workflows**: propose → approve budget → invite (by segment) → RSVP → reminders → check-in → attendance count → expenses to Finance → report.

**Data**: event type (meeting, conference, rally, press conference, training, workshop), venue master, agenda items, invitees, attendance, budget lines.

**V2**: attendance prediction; automatic photo gallery from field uploads.

---

### 3.11 Communication (Phase 2, P0)

**Screens**: campaign composer (channel, segment, template, schedule, cost estimate), segment builder (any member/volunteer filter saved as audience), template library (Bangla/English), delivery dashboard (sent, delivered, failed, opt-outs), inbox (WhatsApp/SMS replies), chatbot configuration.

**Workflows**: draft → approval (above N recipients) → send/schedule → delivery tracking → reply handling.

**Rules**: opt-out honoured across channels; quiet hours; per-role sending limits; cost cap per campaign.

**Integrations**: SMS aggregator, WhatsApp Business API, FCM push, email (SES/SMTP), voice broadcast.

**V2**: AI chatbot on member FAQs (fees, card, committee info) using the assistant proxy already in place; translation of notices.

---

### 3.12 Complaints (Phase 3, P1)

**Screens**: intake form (member app + admin), case list, case page (timeline, evidence, assignees, notes, decision), desk dashboard (open, aging, SLA breaches).

**Workflows**: Submitted → Assigned (routing by category/scope) → Investigation → Resolved → Closed, with reopen; misconduct cases can trigger a disciplinary record on the member.

**Rules**: confidentiality levels; anonymous submission option; SLA per category.

**Reports**: resolution time, categories, by district, repeat subjects.

---

### 3.13 Surveys (Phase 3, P1)

**Screens**: survey builder (question types, logic, quotas, Bangla/English), distribution (link, app, SMS, field enumerator), live results (charts, cross-tabs by demographics), export.

**Workflows**: design → pilot → launch to segment → collect (online/offline enumerator) → close → analyse → publish internally.

**V2**: AI summaries of open-text responses; trend comparison across waves.

---

### 3.14 Meetings (Phase 2, P1)

**Screens**: schedule, meeting page (agenda, attendees, attendance QR, minutes editor, decisions, action items), action-item tracker (mine / my committee), minutes approval and circulation.

**Workflows**: schedule → invite → attendance → minutes drafted → approved by chair → circulated → action items tracked to completion → follow-up reminders.

**Rules**: quorum check from committee configuration; minutes immutable after approval (amendments as addenda).

**V2**: speech-to-text minute drafting.

---

### 3.15 Media (Phase 3, P2)

**Screens**: press-release editor with approval, media contact directory, interview log, news archive (clippings with tags), social post planner (calendar, approvals), coverage dashboard.

**Workflows**: draft → legal/leadership approval → publish (website, email to contacts, social) → track coverage.

**V2**: AI coverage sentiment and draft assistance.

---

### 3.16 Finance (Phase 2, P0)

**Screens**: chart of accounts, journal entry, income and expense registers, budget builder (annual, per committee/campaign), budget vs actual, bank/mobile-wallet reconciliation, payroll (optional), audit trail viewer, financial statements.

**Workflows**: expense request → approval chain by amount → payment → posting; income from Fees/Donations/Events/Marketplace posts automatically; month-end close.

**Rules**: double-entry; approvals by threshold and scope; committee-level ledgers roll up to national; locked periods.

**Reports**: income statement, expense report, donor report, budget vs actual, committee financial return, Election Commission expense return format.

**V2**: AI anomaly flags (duplicate invoices, unusual spend patterns).

---

### 3.17 Donations (Phase 2, P0)

**Screens**: donor directory (individual, corporate), donation entry, online donation page (public, with campaign/purpose), receipts, compliance queue (limit checks, screening), pledge tracker.

**Workflows**: donation received (online or manual) → compliance checks (per-donor limits, source screening, anonymous rules) → receipt issued → posted to Finance → thank-you message.

**Rules**: legal limits configurable; flagged donations held until cleared; full audit.

**Reports**: by donor, by campaign, online share, flagged items, year-end statements.

**V2**: donation forecasting; suspicious-pattern detection.

---

### 3.18 Assets (Phase 4, P2)

**Screens**: office register (leases, contacts), vehicle fleet (assignment, maintenance, fuel), equipment register with QR labels, campaign inventory (stock in/out per campaign), maintenance tickets.

**Workflows**: acquire → tag → assign to committee/person → transfer → maintain → dispose (with approval).

**Reports**: asset by location, under repair, inventory levels, depreciation (links to Finance).

---

### 3.19 Documents (Phase 1, P1)

**Screens**: library (folders by type: constitution, minutes, circulars, policies, election guidelines, media), document page (versions, sign-off, access), circular composer (numbered, targeted, acknowledgement tracking), search (full-text incl. OCR).

**Workflows**: upload/draft → review → sign-off (digital signature) → publish to audience → acknowledgement.

**Rules**: access by role and scope; retention per type; version history immutable.

---

### 3.20 Tasks (Phase 1, P1)

**Screens**: board (Kanban) and list, my tasks, task page (checklist, attachments, comments, linked record), team workload.

**Workflows**: assign → accept → progress updates → complete → verify. Tasks are created by other modules (e.g. "fill vacant position", "collect fee", "submit field report").

**Rules**: escalation on overdue; priority rules; reminders through the notification hub.

---

### 3.21 Training (Phase 4, P2)

**Screens**: course catalogue, session calendar, enrolment, attendance (QR), assessments (quiz builder), certificates (PDF with QR verification), learner record on member profile.

**Workflows**: publish course → enrol (self/assigned) → attend → assess → certify → record on profile; prerequisites for certain positions.

---

### 3.22 Analytics (Phase 4, P1)

**Screens**: executive dashboard (already sketched), membership analytics (growth, churn, geography, cohorts), campaign intelligence, regional performance comparison, financial health, custom dashboard builder with saved views.

**Data**: nightly warehouse (read replica or ClickHouse) fed by module events.

**V2 (AI)**: forecasts (membership, donations, turnout), churn risk, resource-allocation recommendations, natural-language questions through the AI Assistant ("which districts fell below 80% committee coverage this quarter?").

---

### 3.23 Reports (Phase 1 basic, Phase 4 full)

- Report catalogue (42 report types in the spec): membership, renewal, expiry, committee, election, donation, financial, attendance, volunteer, campaign, marketplace.
- Parameterised runs with scope enforcement, scheduled runs delivered by email, export PDF/Excel/CSV, report designer for admins (columns, filters, grouping).

---

## 4. New module: Marketplace (member e-commerce)

**Purpose.** A member-to-member commerce space inside PPMS. Verified members open a storefront, list products (farm produce, handicrafts, garments, books, services), and other members and supporters buy them. Every sale can contribute a configurable share to the party fund, turning economic activity among members into a transparent, auditable revenue line.

Registered in the app as the `marketplace` module (sidebar group "Marketplace", route `/marketplace`).

### 4.1 Roles
| Role | Can |
|---|---|
| Seller (verified, fee-current member) | open a storefront, list products, manage orders, request payouts |
| Buyer (member or supporter) | browse, buy, review, raise disputes |
| Marketplace admin (party) | approve sellers, moderate listings, resolve disputes, configure fees and categories |
| Finance | reconcile payouts and fund contribution |
| District/wing admin | see local sellers and orders in their scope |

### 4.2 Screens
- **Storefront directory**: search and filter by category, district, wing, rating, price; featured sellers
- **Seller onboarding wizard**: shop name, logo, description, category, pickup address, delivery zones, payout method (bKash/Nagad/bank), KYC acknowledgement
- **Seller dashboard**: sales, orders to fulfil, stock alerts, payouts, ratings, fund contribution
- **Product editor**: title, Bangla/English description, photos (up to 8), category, price, variants (size/colour), stock, weight, delivery options, status
- **Product page**: gallery, seller card (member ID verified badge, district), reviews, similar items
- **Cart and checkout**: address book, delivery method, payment method, promo code, order summary with fund-contribution line shown transparently
- **Order tracking**: placed → confirmed → packed → shipped (courier + tracking) → delivered → completed; returns
- **Reviews and disputes**: rating + text + photo; dispute case (linked to the Complaints workflow engine)
- **Admin console**: seller approvals, listing moderation queue, prohibited-item rules, category tree, commission settings, promotions, payouts, reconciliation, analytics
- **Mobile**: full buyer and seller experience in the member app, including photo upload from camera and push updates on orders

### 4.3 Workflows
1. **Seller onboarding**: member applies → automatic checks (active membership, fees current, no disciplinary block) → admin approval (scope-based) → storefront live
2. **Listing**: create → automatic screening (prohibited categories, banned words, image check) → published or held for moderation
3. **Order**: cart → checkout → payment (gateway or cash-on-delivery) → seller confirms within SLA → ships → buyer confirms or auto-complete after N days → funds released
4. **Payout**: weekly settlement per seller = order total − platform commission − fund contribution − gateway fee; payout via bKash/Nagad/bank; statement issued
5. **Dispute**: buyer opens within window → seller responds → admin mediates → refund/partial/reject → rating impact
6. **Fund contribution**: configurable % (default 2%) or fixed amount per order, or seller-opt-in higher share; posted to Finance as a distinct income line with receipt to the seller

### 4.4 Data model
- `Shop` (owner member, organisation scope, status, payout account, policies)
- `Product` (shop, category, attributes, variants, price, stock, media, status, moderation state)
- `Order` (buyer, shop, lines, amounts, delivery address, status timeline, payment ref)
- `Payment` (shared hub), `Payout`, `Settlement` (period, shop, lines, fund share)
- `Review`, `Dispute` (links to Complaints), `Promotion`, `Category`, `ProhibitedRule`

### 4.5 Rules and compliance
- Only verified, fee-current members can sell; selling privilege suspended automatically when membership lapses or a disciplinary action is recorded
- Prohibited categories configurable (weapons, alcohol, regulated pharmaceuticals, counterfeit political merchandise, anything unlawful); AI-assisted screening with human moderation
- Fund contribution shown on every invoice; total contribution reported in Finance and Donations compliance (treated per applicable political-finance rules, with a switch to route it as a fee, a donation or platform income depending on legal advice)
- Buyer data visible to the seller only for fulfilment; addresses masked after completion
- VAT/tax fields on invoices where the seller is registered; per-seller invoice numbering
- Ratings cannot be edited by sellers; fake-review detection (velocity, device, buyer history)

### 4.6 Integrations
- Payments hub (bKash, Nagad, Rocket, SSLCommerz cards, cash on delivery)
- Courier APIs (Pathao, RedX, Steadfast, Sundarban) for booking and tracking; manual mode for local pickup
- Notification hub (order updates by push/SMS/WhatsApp)
- Finance (income postings, payout journal), Members (verification, disciplinary block), Complaints (disputes), Analytics (GMV, sellers, categories by district)

### 4.7 KPIs
Active sellers, listed products, orders, GMV, fund contribution, fulfilment SLA, dispute rate, seller retention, buyers per district.

### 4.8 Phasing
| Stage | Window | Scope |
|---|---|---|
| **MVP** (Phase 2) | Q2 2027 | Seller onboarding, listings with moderation, catalogue and search, cart/checkout with bKash/Nagad/COD, order states, manual courier, reviews, fund-contribution accounting, admin console basics |
| **V1** (Phase 4) | 2028 H1 | Courier integrations, weekly automated payouts and statements, promotions, disputes through the Complaints engine, seller analytics, mobile parity, district/wing marketplace views |
| **V2** | 2028 H2 | AI listing assistance (photo cleanup, Bangla descriptions), fraud and fake-review detection, demand insights for farmers and artisans by region, group buying for committees (bulk campaign materials from member sellers), storefront pages on the public website |

---

## 5. Cross-cutting tracks

### 5.1 Mobile app (Phase 2 start, continuous)
Flutter or React Native. Member app: card, profile, fees, events, notifications, complaints, tasks, meetings QR, marketplace. Field app: campaign reports, canvassing, polling agent reporting, all with offline queue and sync.

### 5.2 AI (assistant exists; features per module above)
Order of delivery: duplicate detection and OCR (Members) → chatbot FAQs (Communication) → field-report summarisation (Campaigns) → forecasting (Analytics, Donations) → compliance flags (Finance, Donations, Marketplace). Every AI output is a recommendation attached to a record with a human accept/reject and an audit event.

### 5.3 Security and compliance (Phase 0, continuous)
Penetration test before pilot; quarterly access reviews; data-protection impact assessment for Voter Database and Marketplace; incident-response runbook; backups with tested restore.

### 5.4 Reporting and data warehouse (Phase 1 basic, Phase 4 full)
Event stream from every module; nightly warehouse; report catalogue; scheduled delivery.

---

## 6. Definition of done per module

A module moves from "landing page" to "functional" when all of the following hold:

1. CRUD screens with server-side list, detail page and forms, validated in Bangla and English
2. Workflows implemented on the shared workflow engine with notifications
3. RBAC scopes enforced and tested for at least three roles
4. Audit events for every mutation
5. Import/export where the module holds a register
6. At least the MVP report set available in the Reports catalogue
7. KPI strip on the module landing screen fed by real queries
8. Mobile parity for the actions listed under that module (where applicable)
9. Automated tests: API contract tests, permission tests, one end-to-end happy path
10. Demo data in `src/data/*.js` replaced by API calls
