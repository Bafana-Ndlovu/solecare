# SoleCare: Product Requirements Document (PRD)

Doorstep sneaker cleaning for your community.

## Document details

| Field | Answer |
|---|---|
| Product name | SoleCare |
| Author(s) | Bafana |
| Link to original app idea | SoleCare App Concept Document (written before this PRD) |
| Version | v0.6 |
| Status | Draft |

## Change log

| Version | Date | Section(s) changed | What changed | Regenerated? |
|---|---|---|---|---|
| v0.1 | 28 Oct 2026 | All | First draft | None (nothing generated yet) |
| v0.2 | 8 Nov 2026 | 2.4, 4.4 (BR4, BR6, BR8, BR9, BR14), 4.5, 5, 6.1 (US5, US7), 6.2, 7.1 (Flows 2, 5, 6), 7.2, 8.2 (S7, S8, S10), 8.2 modals (M1), 8.3, 10.1, 10.3, 11.1, 11.4, 11.7, 15 | Closed gaps: cancelled Orders don't count toward slot limit; Order auto-cancelled when no Pair is collected; missed-pickup rescheduling rules and auto-cancel after 2 misses; account deletion blocked while a Report is Open; cancelled Order view on S7; Runner profile has no address; Late is a flag, not a status; Rating has customer_id; added flows for S4 and S8 | None (nothing generated yet) |
| v0.3 | 8 Nov 2026 | 2.1, 9.5, 10.4, 13.3 | Launch suburbs confirmed (Glenwood and Berea, Durban); added colour contrast results (all pass); closed 2 open questions | None (nothing generated yet) |
| v0.4 | 8 Nov 2026 | 4.4 (BR16), 10.1, 12.4, 13.2, 13.3, 15 | Prices and dates confirmed; added compensation rule BR16; Privacy Notice on Google Sites; Expo SDK rule set; all open questions closed | None (nothing generated yet) |
| v0.5 | 8 Nov 2026 | 4.4 (BR10, BR17, BR18), 5, 6.1 (US9), 8.2 (S6, S7, S8, S9, S11, M2–M6), 8.4, 10.1, 10.4, 11.1, 11.4, 12.4, 15 | After design review of the Stitch screens: EFT bank details and proof-of-payment rule; anonymised sales records kept after account deletion; damage photo note; report and rating cards on S7; S6 chip sub-labels and pair counter; Runner chip on S8; S9 lists only jobs needing action; guard-state buttons on M2 and M5; exact sample timestamps; seed Report is Open | Screens S1–S11 and M1–M6 generated in Stitch from v0.1; fixes listed in Stitch-fix-prompts.md |
| v0.6 | 8 Nov 2026 | 4.5, 8.2 (S9), 10.1 | From the build: email is not copied into Profile; Delivery job cards show ready date instead of a slot; delivery-assignment notification text | App and backend v1 built from this PRD |

---

## 1. Product overview

**1.1 Product name:** SoleCare

**1.2 One-line pitch:** SoleCare helps sneaker owners in a community to get their sneakers cleaned at their door so that they save time. (20 words)

**1.3 Problem statement:** Sneakers often cost R1,000 or more, but washing them at home with the wrong method can damage glue, suede and leather. Professional sneaker cleaners are usually in malls or far from where people live, so an owner makes two trips: one to drop off and one to collect. Owners who hand over a pair also worry about getting the wrong pair back, or having no proof of its condition if it returns damaged. Today most people risk washing at home or leave their sneakers dirty, because no cleaning service comes to them.

**1.4 Solution:** A customer books a pickup in the app by choosing the number of pairs, a cleaning tier for each pair and a pickup slot. A runner collects the sneakers at the door and photographs every pair from four angles, so each pair gets a unique tag and a photo record the customer can see straight away. A partner cleaner cleans the pairs, and the customer follows the order through each status in the app. The runner delivers the clean pairs back to the door, the customer pays on delivery, and the customer can report a problem within 48 hours.

**1.5 Platform:** Android app, designed and built for Android first. iPhone is a future feature.

**1.6 Vision:** The most trusted way for people in South African communities to keep their sneakers clean, with every pair tracked from the door to the cleaner and back.

**1.7 Key terms**

| Term | Exact meaning in this app |
|---|---|
| Order | One request to collect, clean and deliver one or more Pairs, with one pickup slot and one address |
| Pair | One pair of sneakers inside an Order |
| Tier | The cleaning level chosen for a Pair: Basic, Deep or Premium (BR1) |
| Pickup | The Runner collecting the Pairs from the customer's door during the pickup slot (BR4) |
| Delivery | The Runner returning the cleaned Pairs to the customer's door |
| Tag | The unique code of a Pair, written "SC-" plus 5 digits, e.g. SC-00001 (BR7) |
| Photo record | The photos of one Pair taken at Pickup (BR6) |
| Runner | A person who does Pickups and Deliveries |
| Late | A flag on an Order (is_late) that is not Delivered in time (BR9). Late is not a status; it is shown next to the status |

---

## 2. Users, personas and roles

**2.1 Primary user:** Sneaker owners aged 18–35 who live in the launch community: Glenwood and Berea, Durban. They are students, early-career workers or sneaker collectors. Tech comfort: Medium. Device: Android phone. Data situation: mostly prepaid mobile data.

**2.2 Secondary users:** Runners (collect and deliver Orders) and Admin (see 2.5).

**2.3 Personas**

| Field | Persona 1 | Persona 2 | Persona 3 |
|---|---|---|---|
| Name and age | Lindiwe Zulu, 23 | Ayanda Mokoena, 29 | Sizwe Dlamini, 22 |
| Role (from 2.4) | Customer | Customer | Runner |
| Occupation / situation | 4th-year student, shares a flat | Sneaker collector, works in an office | Part-time runner who rides a scooter |
| Device and connectivity | Android phone, prepaid data | Android phone, fibre at home | Android phone, data paid by SoleCare |
| Tech comfort | Medium | High | Medium |
| Language(s) | English, isiZulu | English, Afrikaans | English, isiZulu |
| Goal | Keep her white sneakers clean without a trip to the mall | Get rare pairs cleaned safely, with proof of condition | Finish all assigned jobs each day without mistakes |
| Frustrations today | Shops are far and taxis cost money | Fears a pair will be swapped or damaged | Paper lists, unclear addresses, disputes about condition |
| How the app helps | Books from her room and gets them back at the door | Photo record of every pair at the door | One job list with address, slot and photo steps |
| Quote | "I just want clean sneakers without leaving home." | "If something goes wrong, I want proof." | "Tell me where to go and what to photograph." |

**2.4 Roles and permissions** (every "Cannot do" is blocked by the server or database, not only hidden on the screen)

| Role | How someone gets this role | Can do | Cannot do |
|---|---|---|---|
| Customer | Signs up and verifies their email | Edit own profile; book, view and cancel own Orders (BR5); view own Photo records; report a problem and rate own delivered Orders; delete own account (Section 5) | See other customers' Orders, addresses or photos; change prices or statuses; see Runners' phone numbers before a Delivery is Out for delivery; reschedule an Order |
| Runner | Account created by Admin in the database dashboard, who sets the role | See jobs assigned to them; photograph Pairs; mark Pairs Not collected; mark Orders Collected, Out for delivery and Delivered; record payment; mark "Customer not available"; see the customer's name, phone and address for assigned jobs only; edit own name and phone | See jobs assigned to other Runners; change prices; cancel Orders directly (an Order is only cancelled automatically under BR6 or BR14); see reports and ratings; delete own account (Admin removes Runner accounts) |
| Admin | Not an app account in v1 | In the database dashboard: assign Runners, set statuses Cleaning and Ready for delivery, reschedule Orders (BR14), review reports, manage reference data, block dates, remove accounts | Book a slot that already has 8 Orders (the database limit in BR4 also applies to the dashboard) |

**2.5 Admin:** Admin work is done directly in the Supabase database dashboard, with no admin screens in v1.

---

## 3. Goals, success metrics and non-goals

### 3.1 Goals

| # | Goal | Metric (what you count) | Target | How you will check it |
|---|---|---|---|---|
| G1 | New customers book quickly | % of new customers who book at least 1 Order within 7 days of signing up | 40% | Order table: first created_at per customer compared with Profile.created_at |
| G2 | Every Pair has a complete Photo record | % of collected Pairs with all 4 required photos | 100% | PairPhoto table: count of required photo types per Pair with pair_status Photographed |
| G3 | Orders are delivered on time | % of Orders Delivered within 3 working days of Collected | 90% | Order table: collected_at compared with delivered_at (BR9) |
| G4 | The app is easy to use | Average rating from a test group | 4 out of 5 from 10 testers | Google Form after a 10-minute test |

### 3.2 Non-goals

- No in-app card or online payments. Payment is cash or EFT to the Runner on delivery, which avoids a paid payment service in v1.
- No same-day or express cleaning. A fixed 3-working-day turnaround keeps planning simple.
- No in-app chat between customer and Runner. Calls use the phone's dialler.
- No live map or GPS tracking of Runners. It needs location services beyond this project.
- No iPhone or web version. The first version is built for Android only.
- No cleaning of items other than sneakers (bags, caps, clothes).
- No customer self-rescheduling. Admin reschedules missed pickups in the dashboard (BR14).

---

## 4. Features, business rules and notifications

### 4.1 Feature list

| ID | Feature name | What the user can do | Priority | Goal | Stories | Screens |
|---|---|---|---|---|---|---|
| F1 | Account | Sign up, verify email, log in, reset password, log out, edit profile, delete account | Must | G1 | US1, US2, US11 | S1–S4, S8, M1 |
| F2 | Book a pickup | Add 1–6 Pairs with a Tier each, choose a pickup date and slot, see the price, book, cancel before pickup | Must | G1 | US3 | S5, S6, M2 |
| F3 | Pickup with Photo record | Runner sees assigned jobs, photographs each Pair from 4 angles plus optional damage photos, marks Pairs Collected or Not collected; customer views the Photo record | Must | G2 | US4, US5, US6 | S7, S9, S10, S11, M6 |
| F4 | Track order | See Order status and a timeline, receive in-app notifications, see a late banner | Must | G3 | US7 | S5, S7 |
| F5 | Delivery and payment record | Runner starts Delivery, records cash or EFT payment and marks Delivered | Must | G3 | US4, US8 | S9, S10, M5 |
| F6 | Report a problem | Customer reports a problem within 48 hours of Delivery | Should | G4 | US9 | S7, M3 |
| F7 | Rate the service | Customer rates a delivered Order from 1 to 5 stars with an optional comment | Should | G4 | US10 | S7, M4 |

**4.2 MVP:** A customer can sign up, book a pickup for their sneakers, have them collected with a photo record, follow the Order, and get them back clean at the door.

**4.3 Future features:**

- iPhone app
- In-app card payments
- Push notifications
- QR code on each Tag
- Express cleaning
- Live Runner location
- Subscriptions and loyalty points
- Customer self-rescheduling

### 4.4 Business rules

| ID | Rule (exact logic, numbers and limits) | Used by |
|---|---|---|
| BR1 | **Tiers and prices.** Each Pair has one Tier: Basic R90.00 (surface wash, laces and insoles), Deep R140.00 (full wash, stain treatment, deodorising), Premium R220.00 (Deep plus suede, leather or sole restoration). | F2, S6, S7 |
| BR2 | **Delivery fee.** R35.00 per Order, covering Pickup and Delivery. The fee is R0.00 when the total of the Pair prices is R300.00 or more. The fee is also R0.00 when the subtotal is R0.00 (no Pair collected, BR6). | F2, S6, S7 |
| BR3 | **Order size.** An Order has 1 to 6 Pairs. A customer can have at most 3 active Orders at once. An Order is active until its status is Delivered or Cancelled. A Booked Order with a missed pickup is still active (BR14). | F2, S5, S6 |
| BR4 | **Pickup slots.** Monday to Saturday only, in 3 slots: 08:00–11:00, 11:00–14:00 and 14:00–17:00 (SAST). A customer can book a slot at least 12 hours before it starts and up to 7 days ahead. A slot holds at most 8 Orders; only Orders whose status is not Cancelled count toward the 8. The limit is enforced by the database, so it also applies when Admin reschedules an Order (BR14). Dates in ClosedDate (set by Admin) cannot be booked. | F2, S6, BR14 |
| BR5 | **Cancelling.** A customer can cancel only while the Order status is Booked and at least 2 hours before the slot starts. After that, no cancel. | F2, M2 |
| BR6 | **Photo record.** Each Pair needs 4 required photos: Top, Outer side, Sole and Inside. The Runner can add up to 3 extra Damage photos. A Runner cannot finish a Pickup until every Pair is either fully photographed with a Tag (Photographed) or marked Not collected with a reason. If a Pair is Not collected, the Order total is recalculated without it (BR1, BR2). When at least 1 Pair is Photographed, the Runner taps "Mark as collected" and the Order becomes Collected. When every Pair is Not collected, the button reads "Close job – nothing collected"; tapping it sets the Order to Cancelled with cancel_reason Nothing collected, subtotal, delivery fee and total R0.00, and notifies the customer. Each photo is resized to at most 1080 px on the longest side, compressed to under 300 KB, and has location data removed before upload. | F3, S10, S11 |
| BR7 | **Tag.** When an Order is booked, each Pair gets the next Tag in the sequence SC-00001, SC-00002 and so on. A Tag is unique and never reused, including Tags of cancelled Orders and Not collected Pairs. The Runner writes it on a paper label attached to the Pair at Pickup. | F3, S6, S11 |
| BR8 | **Status changes.** Statuses: Booked, Collected, Cleaning, Ready for delivery, Out for delivery, Delivered, Cancelled. Customer: Booked to Cancelled (BR5). Runner: Booked to Collected (BR6), Ready for delivery to Out for delivery, Out for delivery to Delivered (BR10). Database (automatic): Booked to Cancelled when nothing is collected (BR6) or after the 2nd missed pickup (BR14). Admin: Collected to Cleaning, Cleaning to Ready for delivery. No other changes are allowed. Late is not a status (BR9). | F3, F4, F5 |
| BR9 | **Turnaround and late flag.** Target: Delivered within 3 working days after Collected (Monday to Saturday, not counting ClosedDate dates). An Order not Delivered by 17:00 on the 3rd working day gets is_late = Yes. The status does not change. S5 and S7 then show a "Late" chip next to the status chip, and S7 shows the late banner. | F4, S5, S7 |
| BR10 | **Payment on delivery.** The customer pays the total (Pair prices plus delivery fee) to the Runner in cash or by EFT. The Runner records the method. For EFT, the customer pays into SoleCare's bank account shown on S7 (BR18), and the Runner chooses EFT only after seeing the customer's proof of payment with the correct reference. An Order cannot be marked Delivered until payment is recorded as Paid. | F5, S7, S10, M5 |
| BR11 | **Problem reports.** A customer can send 1 report per Order, from Delivered until 48 hours later. Reason is one of: Still dirty, Damaged, Wrong pair, Missing item, Other. Details are optional, up to 300 characters. Admin reviews it in the dashboard and sets the status to Resolved or Dismissed. | F6, M3 |
| BR12 | **Ratings.** A customer can rate a Delivered Order once, within 14 days, from 1 to 5 stars with an optional comment of up to 200 characters. | F7, M4 |
| BR13 | **Address and zone.** A customer saves one address: street (up to 80 characters), suburb from the active Suburb list, and optional delivery notes (up to 150 characters). An Order stores a copy of the address at the time of booking. Only suburbs marked active can be chosen. Runners have no address. | F1, F2, S2, S6, S8 |
| BR14 | **Missed pickup.** If the customer is not available, the Runner taps "Customer not available". The Order stays Booked, missed_pickups goes up by 1, and the customer is notified. The Order still counts as active (BR3). On the 1st missed pickup, Admin contacts the customer and reschedules the Order in the dashboard to a future slot that is not on a closed date and has fewer than 8 Orders (BR4); the 12-hour minimum does not apply to Admin. The customer is notified of the new slot. On the 2nd missed pickup, the database sets the Order to Cancelled with cancel_reason Missed pickups and notifies the customer. | F3, S10 |
| BR15 | **Photo retention.** Photos are deleted 90 days after the Order is Delivered, or 90 days after a report on that Order is closed (Resolved or Dismissed), whichever is later. | F3, Section 11 |
| BR16 | **Compensation.** When Admin resolves a Report with reason Damaged, Wrong pair or Missing item in the customer's favour: (a) the customer gets back the price of each affected Pair (BR1); and (b) for damage or loss proven by the Photo record, SoleCare also pays up to R1,000.00 per affected Pair towards the sneakers' value. The cost of (b) is shared with the cleaning partner as set out in the partner agreement. Payments are made by EFT outside the app, and Admin records the amount on the Report (resolution_note, compensation_amount). | F6, M3, Section 13.2 |
| BR17 | **Record keeping after account deletion.** When a customer deletes their account, their Orders are not deleted. On each Order, customer_id, street, suburb_id and delivery_notes are cleared; Pairs (name, Tier, price, Tag) are kept; photos, reports, ratings and notifications are deleted. The anonymised Order (order number, dates, Pairs, subtotal, delivery fee, total, payment method) is kept for 5 years as a sales record for tax, then deleted by a scheduled job. The 5-year period is to be confirmed with an accountant. | F1, M1, Section 12.4 |
| BR18 | **EFT details.** SoleCare's bank details (account name, bank, account number, branch code) are kept in one PaymentSettings record, maintained by Admin. S7 shows them while the Order is Unpaid and not Cancelled, with the payment reference "SOLE" plus the order number (e.g. SOLE1001). In M5, when EFT is chosen, the Runner sees "Only confirm after you've seen proof of payment with reference SOLE1001." | F5, S7, M5 |

### 4.5 Notifications

In-app only in v1. The latest update shows on the Order card or job card with a red dot until the Order or job is opened.

| Trigger | Who receives it | Channel | Exact text | Tapping it opens |
|---|---|---|---|---|
| Order booked | Customer | In-app | "Pickup booked for Thu 29 Oct, 08:00–11:00." | S7 for that Order |
| Runner assigned by Admin | Runner | In-app | "New job: pickup on Thu 29 Oct, 08:00–11:00." (or, for a Delivery, "New job: delivery for Order #1002.") | S10 for that job |
| Order marked Collected | Customer | In-app | "We've collected your sneakers. Your photo record is ready." | S7 |
| Nothing collected (BR6) | Customer | In-app | "No pairs were collected, so this order was cancelled. You weren't charged." | S7 |
| Missed pickup, 1st (BR14) | Customer | In-app | "We couldn't reach you for pickup. We'll contact you to reschedule." | S7 |
| Pickup rescheduled by Admin (BR14) | Customer and assigned Runner | In-app | "Pickup moved to Sat 31 Oct, 11:00–14:00." | S7 (customer) or S10 (Runner) |
| Missed pickup, 2nd (BR14) | Customer | In-app | "We missed you twice, so this order was cancelled. You can book again any time." | S7 |
| Ready for delivery | Customer | In-app | "Your sneakers are clean and ready for delivery." | S7 |
| Out for delivery | Customer | In-app | "Your runner is on the way." | S7 |
| Delivered | Customer | In-app | "Delivered! Tell us how it went." | S7 |
| Report status changed by Admin | Customer | In-app | "Your report was updated." | S7 |

No push, SMS or other email notifications in v1. The only emails sent are the account emails in Section 5.

---

## 5. Accounts and sign-in

| Decision | Answer |
|---|---|
| Sign-up methods | Email + password only |
| Who may sign up | Anyone with an email address and a South African cell number who is 18 or older, with an address in an active suburb (BR13). Runner accounts are created by Admin, not by sign-up. |
| Minimum age | 18. Sign Up has the checkbox "I am 18 or older", which must be ticked. This avoids needing parent consent under POPIA in v1. |
| Email verification | Required. After sign-up the user goes to S3 Log In with the banner "Check your email and tap the link to verify your account." Log-in is refused until the user verifies. |
| Password rules | At least 8 characters, including at least 1 number. Eye icon to show or hide. |
| Forgot password | S4 Forgot Password sends a reset link. The link works for 1 hour. The link opens the app on a "Set new password" step of S4 (Flow 5). |
| Failed log-in attempts | After 5 wrong passwords: "Too many attempts. Try again in 15 minutes." |
| Stay logged in | 30 days, then the user must log in again |
| Log out | S8 Profile → "Log out". No confirmation. |
| Delete account | Customers only: S8 Profile → "Delete account" → M1. Blocked while the customer has an active Order (BR3) or a Report with status Open (BR11). Otherwise it immediately and permanently deletes the profile, address, photos, reports, ratings and notifications. Orders and their Pairs are kept only as anonymised sales records, with no name, phone or address, for 5 years (BR17). Runner accounts are removed by Admin. |
| Change email | Not in v1. Customers can edit name, phone, street, suburb and delivery notes on S8. Runners can edit name and phone. |

---

## 6. User stories, acceptance criteria and edge cases

### 6.1 Stories

**US1 (F1):** As a customer, I want to create an account so that I can book a pickup.

- **T-US1-1:** Given I am on S2 Sign Up, when I enter my full name, email, a South African cell number, street, suburb and a password of 8+ characters with a number, tick "I am 18 or older" and "I agree to the Privacy Notice", and tap "Sign up", then my account is created with the role Customer and I go to S3 with the banner "Check your email and tap the link to verify your account."
- **T-US1-2 (unhappy):** Given the email already has an account, when I tap "Sign up", then I see "This email already has an account. Log in instead?" with a "Log in" link.
- **T-US1-3 (unhappy):** Given either checkbox is unticked, or the password is shorter than 8 characters or has no number, then "Sign up" is greyed out. When I leave the password field, it shows a red border and "At least 8 characters, including a number."
- **T-US1-4 (unhappy):** Given the phone number is not 10 digits starting with 0 (or +27 followed by 9 digits), when I leave the field, then I see "Enter a South African cell number, e.g. 082 123 4567."

**US2 (F1):** As a customer, I want to log in and reset my password so that I can get back into my account. Runners use the same screens.

- **T-US2-1:** Given my email is verified, when I enter the correct email and password on S3 and tap "Log in", then I go to S5 My Orders.
- **T-US2-2 (unhappy):** Given I have not verified my email, when I tap "Log in", then I see "Please verify your email first." and a "Resend email" link.
- **T-US2-3:** Given I tap "Forgot password?" and enter my email on S4, when I tap "Send link", then I always see "If an account exists for this email, we've sent a reset link." The message never reveals whether the account exists.
- **T-US2-4:** Given I am a Runner with a verified email, when I log in on S3, then I go to S9 Jobs.
- **T-US2-5:** Given I tap the reset link within 1 hour, when I enter a new valid password on the "Set new password" step and tap "Save password", then I go to S3 with the toast "Password updated. Log in with your new password."
- **T-US2-6 (unhappy):** Given the reset link is older than 1 hour or already used, when I open it, then I see "This link has expired. Request a new one." with a "Send new link" button.

**US3 (F2):** As a customer, I want to book a pickup so that my sneakers are collected from my door.

- **T-US3-1:** Given I am on S6 Book Pickup, when I add 2 Pairs (name and Tier each), choose Thu 29 Oct 2026 and the 08:00–11:00 slot, and tap "Book pickup", then the Order is created with status Booked, each Pair gets a Tag (BR7), and I go to S5 with the toast "Pickup booked".
- **T-US3-2 (unhappy):** Given a slot already has 8 Orders that are not Cancelled (BR4), then that slot is greyed out and labelled "Full".
- **T-US3-3 (unhappy):** Given a slot starts in less than 12 hours (BR4), then that slot is greyed out and labelled "Too soon".
- **T-US3-4 (unhappy):** Given I already have 3 active Orders (BR3), when I tap "Book a pickup" on S5, then I see "You already have 3 active orders. You can book again once one is delivered."
- **T-US3-5:** Given a slot had 8 Orders and one is cancelled, then that slot shows as available again.

**US4 (F3, F5):** As a runner, I want to see my assigned jobs so that I know where to go and when.

- **T-US4-1:** Given Admin has assigned me Orders, when I open S9 Jobs, then I see each job as Pickup or Delivery, ordered by date and slot, earliest first.
- **T-US4-2 (unhappy):** Given I have no assigned jobs, then I see "No jobs assigned yet. Check back later."
- **T-US4-3 (unhappy):** Given a job is assigned to another Runner, when I try to open it, then I see "You can't do that." and nothing is shown.
- **T-US4-4:** Given Admin reschedules one of my Pickups (BR14), then the job card moves to the new date and slot and shows the update "Pickup moved to …" with a red dot.

**US5 (F3):** As a runner, I want to photograph each Pair at pickup so that its condition is recorded.

- **T-US5-1:** Given I am on S10 for a Pickup, when I tap "Photograph pairs", take the Top, Outer side, Sole and Inside photos for each Pair on S11 and tap "Save pair", then the Pair shows a green tick; when every Pair is done, "Mark as collected" is enabled, and tapping it sets the Order to Collected and notifies the customer.
- **T-US5-2 (unhappy):** Given fewer than 4 required photos are taken for a Pair, then "Save pair" is greyed out and shows "Take all 4 photos to continue."
- **T-US5-3 (unhappy):** Given I refuse camera permission, then I see "Allow camera access in your phone settings to take photos." with an "Open settings" button.
- **T-US5-4 (unhappy):** Given the customer hands over fewer Pairs than booked, when I tap "Not collected" on a Pair and pick a reason, then that Pair is excluded and the Order total is recalculated (BR6).
- **T-US5-5 (unhappy):** Given every Pair is marked Not collected, then the primary button on S10 reads "Close job – nothing collected"; when I tap it, the Order becomes Cancelled with total R0.00, the customer is notified (4.5), and I return to S9 with the toast "Job closed".
- **T-US5-6 (unhappy):** Given the customer is not at home, when I tap "Customer not available" on S10, then I return to S9 with the toast "Marked as missed", missed_pickups goes up by 1, and the customer is notified. If this is the 2nd missed pickup, the Order is cancelled instead (BR14) and the job leaves my list.

**US6 (F3):** As a customer, I want to see the photos taken of my Pairs so that I have proof of their condition.

- **T-US6-1:** Given my Order is Collected or later, when I open S7 and tap a Pair, then I see its Tag and its photos in a grid, and tapping a photo opens it in M6.
- **T-US6-2 (unhappy):** Given my Order is still Booked, then I see "Photos appear here after pickup."
- **T-US6-3 (unhappy):** Given photos were deleted under BR15, then I see "Photos are no longer stored."
- **T-US6-4 (unhappy):** Given a Pair was Not collected, then its row shows "Not collected" with the reason and no photo grid.

**US7 (F4):** As a customer, I want to follow my Order so that I know where my sneakers are.

- **T-US7-1:** Given I have Orders, when I open S5, then I see them newest first, each with the order number, status chip, number of Pairs and pickup date and slot.
- **T-US7-2:** Given I open S7, then I see a timeline of every status with the date and time reached, and the current status highlighted.
- **T-US7-3 (unhappy):** Given an Order is Late (BR9), then S5 and S7 show a "Late" chip next to the status chip, and S7 shows the banner "Running late. Sorry! We'll deliver as soon as we can."
- **T-US7-4 (unhappy):** Given I have no Orders yet, then I see "No orders yet. Book your first pickup." with a "Book a pickup" button.
- **T-US7-5:** Given an Order is Cancelled, when I open S7, then the timeline shows only Booked and Cancelled with their date and time, a line under Cancelled gives the reason ("Cancelled by you", "No pairs were collected" or "Missed pickup twice"), and no action buttons are shown.

**US8 (F5):** As a runner, I want to complete a delivery and record payment so that the Order is closed correctly.

- **T-US8-1:** Given an Order is Ready for delivery, when I tap "Start delivery" on S10, then the status becomes Out for delivery and the customer is notified.
- **T-US8-2:** Given an Order is Out for delivery, when I tap "Confirm delivery", choose Cash or EFT in M5 and tap "Payment received and delivered", then the Order is Delivered and Paid, and I return to S9 with the toast "Delivered".
- **T-US8-3 (unhappy):** Given the customer has not paid, when I tap "Customer has not paid" in M5, then the Order stays Out for delivery and I see "Delivery not completed. Payment is needed."

**US9 (F6):** As a customer, I want to report a problem so that it gets fixed.

- **T-US9-1:** Given my Order was Delivered less than 48 hours ago, when I tap "Report a problem" on S7, choose a reason in M3 and tap "Send report", then the report is saved with status Open and I see the toast "Thanks. We'll review this."
- **T-US9-2 (unhappy):** Given more than 48 hours have passed (BR11), then the button is hidden and S7 shows "The 48-hour window to report a problem has passed."
- **T-US9-3 (unhappy):** Given I already sent a report for this Order, then the button is replaced by a Report card showing the reason and a status chip: "Under review" (Open), "Resolved" or "Closed" (Dismissed).

**US10 (F7):** As a customer, I want to rate the service so that SoleCare can improve.

- **T-US10-1:** Given my Order is Delivered, when I tap "Rate this clean" on S7, choose 1–5 stars in M4 and tap "Submit", then my rating is saved and I see the toast "Thanks for rating".
- **T-US10-2 (unhappy):** Given no star is chosen, then "Submit" is greyed out.
- **T-US10-3 (unhappy):** Given I already rated the Order or 14 days have passed (BR12), then "Rate this clean" is hidden.

**US11 (F1):** As a user, I want to manage my profile so that my details are correct and I control my account.

- **T-US11-1:** Given I am a customer on S8, when I change my street and tap "Save changes", then I see the toast "Saved" and my next booking uses the new address. Existing Orders keep their copied address (BR13).
- **T-US11-2:** Given I am a Runner on S8, then I see only Full name and Cell number fields, "Privacy Notice" and "Log out"; there are no address fields and no "Delete account" button.
- **T-US11-3:** Given I tap "Log out" on S8, then I go to S1 with no confirmation.
- **T-US11-4:** Given I have no active Order and no Open Report, when I tap "Delete account" and confirm in M1, then all my data is deleted and I go to S1.
- **T-US11-5 (unhappy):** Given I have an active Order, when I tap "Delete account", then M1 shows "You have an active order. You can delete your account after it is delivered." and nothing is deleted.
- **T-US11-6 (unhappy):** Given I have a Report with status Open, when I tap "Delete account", then M1 shows "You have an open report. You can delete your account once it is resolved." and nothing is deleted.

### 6.2 Edge cases

| Situation | What the user sees (exact text) | What the app does |
|---|---|---|
| Customer is not home at pickup (1st time) | Customer: "We couldn't reach you for pickup. We'll contact you to reschedule." | Runner taps "Customer not available"; Order stays Booked; missed_pickups goes up by 1; Admin reschedules (BR14) |
| Customer is not home at pickup (2nd time) | Customer: "We missed you twice, so this order was cancelled. You can book again any time." | Order becomes Cancelled with cancel_reason Missed pickups (BR14) |
| Customer hands over no Pairs at all | Customer: "No pairs were collected, so this order was cancelled. You weren't charged." | Runner marks every Pair Not collected and taps "Close job – nothing collected"; Order Cancelled, total R0.00 (BR6) |
| Admin tries to reschedule into a full slot | Dashboard shows the database error "Slot is full" | The change is refused (BR4) |
| Two customers book the last slot at the same moment | The second sees "That slot just filled up. Choose another." | The database limit of 8 Orders per slot keeps only the first |
| Runner loses internet while uploading photos | "Upload failed. Check your connection." with "Try again" | Photos stay on the phone; "Mark as collected" stays disabled until every photo is uploaded |
| Customer taps Delete account with an active Order | "You have an active order. You can delete your account after it is delivered." | Nothing is deleted |
| Customer taps Delete account with an Open Report | "You have an open report. You can delete your account once it is resolved." | Nothing is deleted |
| Login expires while the customer is booking | "Please log in again." | The chosen Pairs, date and slot are kept on the phone until log-in |
| Customer cancels less than 2 hours before the slot | "It's too late to cancel this pickup." | Order stays Booked (BR5) |
| Customer's suburb is switched off by Admin after booking | No message | Existing Orders are unchanged; new bookings must use an active suburb |
| Reset link expired or already used | "This link has expired. Request a new one." with "Send new link" | Goes to S4 |

---

## 7. User flows and navigation map

### 7.1 Flows

**Flow 1: First sign-up to first booking (F1, F2)**

Starts when: Lindiwe opens the app for the first time and wants her sneakers cleaned.

1. S1 Welcome: taps "Create account" → S2 Sign Up
2. S2 Sign Up: fills in the form, taps "Sign up" → S3 Log In with the verify-email banner
3. Taps the link in her email, returns to the app and logs in on S3 → S5 My Orders
4. S5 My Orders: taps "Book a pickup". If she already has 3 active Orders → message "You already have 3 active orders. You can book again once one is delivered."; otherwise → S6 Book Pickup
5. S6 Book Pickup: names each Pair and picks a Tier, picks a date and slot (if a slot is Full or Too soon she picks another), taps "Book pickup" → S5 with the toast "Pickup booked"

Ends when: S5 shows her Order with the status chip Booked.

**Flow 2: Pickup with Photo record (F3)**

Starts when: Sizwe has a Pickup job assigned and arrives at the customer's door.

1. S9 Jobs: taps the Pickup job → S10 Job Details
2. If the customer is not at home → on S10 he taps "Customer not available" → S9 with the toast "Marked as missed" (BR14). Flow ends.
3. S10: taps "Photograph pairs" → S11 Capture Photos for the first Pair
4. S11: takes the 4 required photos (and up to 3 Damage photos if needed), taps "Save pair" → S11 for the next Pair, or back to S10 after the last Pair
5. If the customer hands over fewer Pairs than booked → on S11 he taps "Not collected", picks a reason and taps "Confirm"; otherwise he continues
6. S10: when every Pair is done:
   - if at least 1 Pair is Photographed → taps "Mark as collected" → S9 with the toast "Collected"
   - if every Pair is Not collected → taps "Close job – nothing collected" → S9 with the toast "Job closed" (BR6)

Ends when: The Order is Collected (or Cancelled) and the customer is notified.

**Flow 3: Track the Order and view the Photo record (F4, F3)**

Starts when: Lindiwe sees the update "We've collected your sneakers. Your photo record is ready." on her Order card.

1. S5 My Orders: taps the Order card → S7 Order Details
2. S7: reads the timeline, taps a Pair to open its photos, taps a photo → M6 Photo Viewer, then closes it
3. If the Order is Late → a "Late" chip next to the status and the banner "Running late. Sorry! We'll deliver as soon as we can." at the top of S7; otherwise no banner

Ends when: She sees the current status, for example Cleaning, and her Pairs' photos.

**Flow 4: Delivery and payment (F5, F6, F7)**

Starts when: An Order is Ready for delivery and assigned to Sizwe.

1. S9 Jobs: taps the Delivery job → S10 Job Details
2. S10: taps "Start delivery" → status Out for delivery; at the door taps "Confirm delivery" → M5 Confirm Delivery
3. M5: picks Cash or EFT. If the customer has paid → taps "Payment received and delivered" → S9 with the toast "Delivered"; otherwise → taps "Customer has not paid", the Order stays Out for delivery
4. The customer opens S7 and, if she wants, taps "Report a problem" → M3 or "Rate this clean" → M4

Ends when: The Order is Delivered and Paid.

**Flow 5: Reset a forgotten password (F1)**

Starts when: Ayanda can't remember her password on S3.

1. S3 Log In: taps "Forgot password?" → S4 Forgot Password
2. S4: enters her email, taps "Send link" → S4 shows "If an account exists for this email, we've sent a reset link."
3. Taps the link in her email within 1 hour → the app opens on S4's "Set new password" step. If the link is expired → "This link has expired. Request a new one." with "Send new link"
4. Enters a new password (8+ characters with a number), taps "Save password" → S3 with the toast "Password updated. Log in with your new password."
5. S3: logs in → S5 My Orders

Ends when: She is logged in with her new password.

**Flow 6: Manage profile, log out or delete account (F1)**

Starts when: Lindiwe moves to a new flat and opens the Profile tab.

1. S5 My Orders: taps the Profile tab → S8 Profile
2. S8: changes Street address and Delivery notes, taps "Save changes" → toast "Saved"
3. To log out → taps "Log out" → S1 Welcome. Flow ends.
4. To delete her account → taps "Delete account" → M1
5. M1: if she has an active Order or an Open Report → M1 shows the matching blocked message and only a "Close" button → back to S8. Otherwise → taps "Delete account" → all her data is deleted → S1

Ends when: Her details are saved, she is logged out, or her account is deleted.

Runner version: Sizwe opens S8 from the Jobs tab and can only edit name and phone, read the Privacy Notice and log out.

### 7.2 Navigation map

Tabs (bottom bar): customers see S5 My Orders and S8 Profile; runners see S9 Jobs and S8 Profile. The tab bar is shown on S5, S8 and S9, and hidden on S6, S7, S10 and S11 so those screens have the full height.

```mermaid
flowchart TD
  S1["S1 Welcome"] -->|Create account| S2["S2 Sign Up"]
  S1 -->|Log in| S3["S3 Log In"]
  S2 -->|Sign up| S3
  S3 -->|Forgot password?| S4["S4 Forgot Password"]
  S4 -->|Back to log in| S3
  S4 -->|Save password| S3
  S3 -->|Customer logs in| S5["S5 My Orders (tab)"]
  S3 -->|Runner logs in| S9["S9 Jobs (tab)"]
  S5 -->|Book a pickup| S6["S6 Book Pickup"]
  S6 -->|Book pickup| S5
  S6 -->|Change address| S8
  S5 -->|Order card| S7["S7 Order Details"]
  S5 -->|Profile tab| S8["S8 Profile (tab)"]
  S8 -->|Orders tab| S5
  S8 -->|Jobs tab| S9
  S9 -->|Profile tab| S8
  S7 -->|Cancel order| M2["M2 Cancel Order"]
  S7 -->|Photo| M6["M6 Photo Viewer"]
  S7 -->|Report a problem| M3["M3 Report a Problem"]
  S7 -->|Rate this clean| M4["M4 Rate Service"]
  S8 -->|Delete account| M1["M1 Delete Account"]
  M1 -->|Delete account| S1
  S8 -->|Log out| S1
  S9 -->|Job card| S10["S10 Job Details"]
  S10 -->|Photograph pairs| S11["S11 Capture Photos"]
  S11 -->|Save pair| S10
  S10 -->|Mark as collected / Close job / Customer not available| S9
  S10 -->|Confirm delivery| M5["M5 Confirm Delivery"]
  M5 -->|Payment received and delivered| S9
```

---

## 8. Screens

### 8.1 Screen inventory

| ID | Screen name | Type | Who can open it | Purpose (one line) | Tab bar? | Stories |
|---|---|---|---|---|---|---|
| S1 | Welcome | Full screen | Logged out | Logo, pitch, "Create account" and "Log in" buttons | No | US1, US2 |
| S2 | Sign Up | Full screen | Logged out | Create a customer account | No | US1 |
| S3 | Log In | Full screen | Logged out | Log in; shows the verify-email banner | No | US2 |
| S4 | Forgot Password | Full screen | Logged out | Request a reset link; set a new password from the link | No | US2 |
| S5 | My Orders | Tab | Logged in: Customer | List Orders, book a pickup | Yes | US3, US7 |
| S6 | Book Pickup | Full screen | Logged in: Customer | Add Pairs, choose date and slot, book | No | US3 |
| S7 | Order Details | Full screen | Logged in: Customer | Timeline, Photo record, cancel, report, rate | No | US6, US7, US9, US10 |
| S8 | Profile | Tab | Logged in: Customer, Runner | Edit details, Privacy Notice, log out, delete account | Yes | US11 |
| S9 | Jobs | Tab | Logged in: Runner | List assigned Pickups and Deliveries | Yes | US4 |
| S10 | Job Details | Full screen | Logged in: Runner | Customer details, Pairs, pickup and delivery actions | No | US4, US5, US8 |
| S11 | Capture Photos | Full screen | Logged in: Runner | Photograph one Pair for the Photo record | No | US5 |
| M1 | Delete Account | Modal | Logged in: Customer | Confirm permanent deletion | — | US11 |
| M2 | Cancel Order | Modal | Logged in: Customer | Confirm cancelling a Booked Order | — | US3 |
| M3 | Report a Problem | Bottom sheet | Logged in: Customer | Choose a reason and send a report | — | US9 |
| M4 | Rate Service | Modal | Logged in: Customer | Choose 1–5 stars and send | — | US10 |
| M5 | Confirm Delivery | Bottom sheet | Logged in: Runner | Record payment and mark Delivered | — | US8 |
| M6 | Photo Viewer | Modal (full height) | Logged in: Customer | See one photo at full width | — | US6 |

Not needed: onboarding slides (the address is collected on S2), a separate settings screen (log out, delete account and the Privacy Notice are on S8), and a notifications screen (the latest update shows on each Order card on S5 and each job card on S9).

### 8.2 Screen specifications

#### S1 Welcome

- **Purpose:** Introduce the app and send the user to sign up or log in. **Who can open it:** Logged out. **Comes from / goes to:** App start → S1 → S2 or S3.
- **Layout:** (1) Wordmark "SoleCare" centred; (2) line illustration of a sneaker with a water drop; (3) title "Clean sneakers, collected from your door."; (4) primary button "Create account"; (5) secondary button "Log in".
- **Buttons:** "Create account" → S2; "Log in" → S3.
- **States:** Normal as above. Offline: banner "You're offline. Changes will not be saved." Empty, Loading, Error, Success: not needed because the screen shows fixed content.

#### S2 Sign Up

- **Purpose:** Create a customer account. **Who can open it:** Logged out. **Comes from / goes to:** S1 → S2 → S3.
- **Layout:** (1) Header: back arrow, title "Create account"; (2) the form fields below; (3) two checkboxes; (4) primary button "Sign up"; (5) link "Already have an account? Log in" → S3.

| Field | Type | Required? | Placeholder | Rules | Error message |
|---|---|---|---|---|---|
| Full name | Text | Yes | "Full name" | 2–60 characters | "Enter your full name." |
| Email | Email | Yes | "Email" | Must look like name@example.com | "Enter an email like name@example.com." |
| Cell number | Phone | Yes | "082 123 4567" | 10 digits starting with 0, or +27 and 9 digits; saved as +27 | "Enter a South African cell number, e.g. 082 123 4567." |
| Street address | Text | Yes | "12 Jacaranda Road" | 3–80 characters | "Enter your street address." |
| Suburb | Dropdown | Yes | "Choose your suburb" | Active suburbs only (BR13) | "Choose your suburb." |
| Password | Password | Yes | "Password" | At least 8 characters, 1 number; eye icon | "At least 8 characters, including a number." |
| I am 18 or older | Checkbox | Yes | — | Unticked by default | — |
| I agree to the Privacy Notice | Checkbox | Yes | — | Unticked by default; "Privacy Notice" opens the notice page | — |

- **States:** Normal; Loading: button shows a spinner and the text "Creating account"; Error: "Something went wrong. Try again." with a retry button; Offline: banner and "Sign up" disabled; Success: go to S3 with the verify-email banner.
- **Sample content:** Lindiwe Zulu, lindiwe.zulu@example.com, 082 555 0142, 12 Jacaranda Road, Glenwood.

#### S3 Log In

- **Purpose:** Log in. **Who can open it:** Logged out. **Comes from / goes to:** S1, S2, S4 → S3 → S4, S5 (customer) or S9 (runner).
- **Layout:** (1) Header: back arrow, title "Log in"; (2) banner (only after sign-up): "Check your email and tap the link to verify your account."; (3) fields Email and Password (as in S2); (4) primary button "Log in"; (5) link "Forgot password?" → S4; (6) link "New here? Create account" → S2.
- **States:** Normal; Loading: button spinner; Error: "Incorrect email or password."; unverified: "Please verify your email first." with "Resend email"; locked: "Too many attempts. Try again in 15 minutes."; Offline: banner and "Log in" disabled; Success: go to S5 or S9; after a password reset: toast "Password updated. Log in with your new password."

#### S4 Forgot Password

- **Purpose:** Request a reset link, then set a new password from the link. **Who can open it:** Logged out. **Comes from / goes to:** S3 → S4 → S3; reset link → S4 (Set new password) → S3.
- **Layout, step 1 (Request link):** (1) Header: back arrow, title "Reset password"; (2) Email field; (3) primary button "Send link"; (4) link "Back to log in" → S3.
- **Layout, step 2 (Set new password, opened from the email link):** (1) Header: title "Set new password"; (2) field New password (rules as in S2, eye icon); (3) primary button "Save password", greyed until the password is valid.
- **States:** Normal; Loading: button spinner; Success (step 1): "If an account exists for this email, we've sent a reset link."; Success (step 2): go to S3 with the toast "Password updated. Log in with your new password."; Expired link: "This link has expired. Request a new one." with "Send new link" → step 1; Error and Offline as in S2.

#### S5 My Orders (customer home)

- **Purpose:** See all my Orders and book a new pickup. **Who can open it:** Logged in: Customer. **Comes from / goes to:** S3, S6, S8 tab → S5 → S6, S7.
- **Layout:** (1) Header: title "My orders"; (2) scrolling list of Order cards, newest first; (3) primary button "Book a pickup" above the tab bar; (4) tab bar (Orders active; red dot when any Order has an unread update).
- **Order card shows, in order:** "Order #1001" in bold, a status chip, and a "Late" chip when is_late is Yes (BR9); "2 pairs · Thu 29 Oct, 08:00–11:00"; total "R265.00"; the latest unread update text with a red dot (hidden when read).
- **Buttons:** tap card → S7; "Book a pickup" → S6, or the message in T-US3-4 if I have 3 active Orders (BR3).
- **States:** Normal (cards); Empty: "No orders yet. Book your first pickup." with a primary button "Book a pickup"; Loading: 3 grey placeholder cards; Error: "Something went wrong. Try again." with "Try again"; Offline: banner "You're offline. Changes will not be saved." and "Book a pickup" disabled; Success: toast "Pickup booked" after booking.
- **Sample content:** Order #1001, Booked, 2 pairs, Thu 29 Oct, 08:00–11:00, R265.00; Order #1003, Delivered, 1 pair, Tue 20 Oct, R255.00.

#### S6 Book Pickup

- **Purpose:** Create an Order. **Who can open it:** Logged in: Customer. **Comes from / goes to:** S5 → S6 → S5.
- **Layout:** (1) Header: back arrow, title "Book pickup"; (2) section "Your pairs" with a counter on the right (e.g. "2 pairs added"): a Pair row for each Pair with a name field and three Tier chips "Basic R90", "Deep R140", "Premium R220", plus a remove icon when there is more than 1 Pair; (3) secondary button "Add another pair" (hidden at 6 Pairs); (4) section "Pickup date": chips for the next 7 days, each with a small second line: "Tomorrow" for the next day, otherwise "Available"; Sundays and closed dates greyed and labelled "Closed"; (5) section "Pickup slot": three buttons "08:00–11:00", "11:00–14:00", "14:00–17:00", with the second lines "Morning", "Midday" and "Afternoon"; a slot that is not available is greyed and its second line reads "Full" or "Too soon" (BR4); (6) section "Address": card with street, suburb and delivery notes, and a "Change" link → S8; (7) price summary "Pairs R230.00", "Delivery R35.00", "Total R265.00" and the line "You pay the runner on delivery, in cash or by EFT."; (8) primary button "Book pickup".

| Field | Type | Required? | Placeholder | Rules | Error message |
|---|---|---|---|---|---|
| Pair name | Text | Yes | "White Air Force 1" | 1–40 characters | "Give this pair a name." |
| Tier | Choice | Yes | — | Basic, Deep or Premium; default Basic | — |
| Pickup date | Date | Yes | — | BR4 | "Choose a pickup date." |
| Pickup slot | Choice | Yes | — | BR4 | "Choose a pickup slot." |

- **Buttons:** "Add another pair"; "Book pickup" is greyed until there is at least 1 named Pair and a date and slot are chosen; tapping it creates the Order and goes to S5 with the toast "Pickup booked".
- **States:** Normal; Loading (slots): 3 grey bars; Error: "Something went wrong. Try again." with "Try again"; Offline: banner and "Book pickup" disabled; Success: toast on S5; slot taken at the same moment: "That slot just filled up. Choose another."
- **Sample content:** Pair 1 "White Air Force 1", Deep; Pair 2 "Grey New Balance 574", Basic; Thu 29 Oct 2026, 08:00–11:00; total R265.00 (BR1, BR2).

#### S7 Order Details

- **Purpose:** Follow one Order, see the Photo record, cancel, report or rate. **Who can open it:** Logged in: Customer who owns the Order. **Comes from / goes to:** S5 → S7 → M2, M3, M4, M6.
- **Layout:** (1) Header: back arrow, title "Order #1001", status chip, and "Late" chip when is_late is Yes; (2) late banner (only when Late); (3) timeline of 6 steps (Booked, Collected, Cleaning, Ready for delivery, Out for delivery, Delivered), each with the date and time reached, the current step highlighted; for a Cancelled Order the timeline shows only Booked and Cancelled, with a reason line under Cancelled: "Cancelled by you", "No pairs were collected" or "Missed pickup twice"; (4) section "Pickup": date, slot, address; when Out for delivery it also shows "Runner: Sizwe" and a "Call runner" button; (5) section "Your pairs": a row per Pair with Tag, name, Tier and price; a Not collected Pair shows "Not collected" and its reason instead of a price; tapping a Photographed row opens a 2-column grid of its photos with the captions Top, Outer side, Sole, Inside and any Damage photos (tap a photo → M6); (6) price summary and payment line: "Pay the runner on delivery", "Paid in cash" or "Paid by EFT"; hidden for a Cancelled Order with total R0.00; while the Order is Unpaid and not Cancelled, an "EFT details" box shows SoleCare's account name, bank, account number, branch code and the reference (e.g. "SOLE1001"), with a "Copy" button next to the account number and the reference (BR18); (7) buttons by status: danger button "Cancel order" (Booked and BR5) → M2; secondary "Report a problem" (Delivered, within 48 hours) → M3; primary "Rate this clean" (Delivered, not yet rated, within 14 days) → M4. A Cancelled Order shows no buttons; (8) after a report is sent, a "Report" card shows the reason and a status chip: "Under review" (Open), "Resolved" or "Closed" (Dismissed); (9) after rating, a "Your rating" card shows the stars and the comment.
- **States:** Normal; Empty (no photos yet): "Photos appear here after pickup."; Photos deleted: "Photos are no longer stored."; Loading: grey timeline and 2 grey rows; Error: "Something went wrong. Try again." with "Try again"; Offline: last loaded Order stays visible, banner shown, buttons disabled; Success: toasts "Order cancelled", "Thanks. We'll review this." and "Thanks for rating".
- **Sample content:** Order #1002, Cleaning, 3 pairs: SC-00003 Puma Suede, Premium, R220.00; SC-00004 Adidas Samba, Deep, R140.00; SC-00005 Vans Old Skool, Basic, R90.00; total R450.00 (delivery free, BR2).

#### S8 Profile

- **Purpose:** Edit my details, read the Privacy Notice, log out or delete my account. **Who can open it:** Logged in: Customer, Runner. **Comes from / goes to:** Tab bar, S6 "Change" link → S8 → M1, S1.
- **Layout (Customer):** (1) Header: title "Profile"; (2) avatar circle with the first letter of my name, my name and email; (3) fields Full name, Cell number, Street address, Suburb and Delivery notes (optional, up to 150 characters, placeholder "Gate code, dog, parking"), validated as on S2; (4) primary button "Save changes"; (5) links "Privacy Notice" and "Log out"; (6) danger button "Delete account" → M1; (7) tab bar, Profile active.
- **Layout (Runner):** same as Customer but with only the fields Full name and Cell number, no address section and no "Delete account" button. A "Runner" chip shows next to the name. No runner ID is shown.
- **States:** Normal; Loading: grey fields; Error: "Something went wrong. Try again."; Offline: banner and "Save changes" disabled; Success: toast "Saved". Empty: not needed because the profile always has data.

#### S9 Jobs (runner home)

- **Purpose:** See assigned Pickups and Deliveries. **Who can open it:** Logged in: Runner. **Comes from / goes to:** S3, S10 → S9 → S10.
- **Layout:** (1) Header: title "My jobs"; (2) list of Job cards ordered by date and slot, earliest first; only jobs that still need action are listed (a Pickup while Booked; a Delivery while Ready for delivery or Out for delivery), so a job leaves the list once it is Collected, Delivered or Cancelled; (3) tab bar (Jobs active; red dot when a job has an unread update).
- **Job card shows, in order:** chip "Pickup" or "Delivery"; for a Pickup "Thu 29 Oct · 08:00–11:00", for a Delivery "Ready since Wed 28 Oct" or "Out for delivery" (Deliveries have no slot); customer first name and suburb; "2 pairs"; a "New" chip until opened; the latest unread update (for example "Pickup moved to …") with a red dot.
- **States:** Normal; Empty: "No jobs assigned yet. Check back later."; Loading: 3 grey cards; Error: "Something went wrong. Try again."; Offline: banner; Success: toasts "Collected", "Job closed", "Marked as missed" and "Delivered".
- **Sample content:** Pickup, Thu 29 Oct, 08:00–11:00, Lindiwe, Glenwood, 2 pairs; Delivery, Fri 30 Oct, 14:00–17:00, Ayanda, Berea, 3 pairs.

#### S10 Job Details

- **Purpose:** Do a Pickup or Delivery. **Who can open it:** Logged in: Runner assigned to the job. **Comes from / goes to:** S9 → S10 → S11, M5, S9.
- **Layout:** (1) Header: back arrow, title "Pickup · Order #1001" or "Delivery · Order #1002"; (2) section "Customer": name, address, delivery notes, and a "Call customer" button; (3) section "Pairs": a row per Pair with name, Tier, Tag and a state (Waiting, Photographed, Not collected); (4) for a Delivery, "Amount due: R450.00"; (5) buttons.
- **Pickup buttons:** primary "Mark as collected" (greyed until every Pair is done and at least 1 is Photographed; when every Pair is Not collected the same button reads "Close job – nothing collected", BR6); secondary "Photograph pairs" → S11; secondary "Customer not available" (BR14), shown only while every Pair is still Waiting.
- **Delivery buttons:** primary "Start delivery" when Ready for delivery; primary "Confirm delivery" when Out for delivery → M5.
- **States:** Normal; Loading: grey rows; Error and Offline: as S9, and action buttons disabled while offline; Success: toasts "Collected", "Job closed", "Marked as missed", "Delivery started"; not-assigned: "You can't do that."

#### S11 Capture Photos

- **Purpose:** Photograph one Pair for the Photo record. **Who can open it:** Logged in: Runner assigned to the job. **Comes from / goes to:** S10 → S11 → S10.
- **Layout:** (1) Header: back arrow, title "Pair 1 of 2 · SC-00001", and the Pair name; (2) tip: "Place the pair on a plain surface. Keep faces and other people out of the photo."; (3) four required photo tiles labelled Top, Outer side, Sole, Inside, each showing a camera icon until taken, then the thumbnail with a retake icon; (4) tile "Add damage photo" (up to 3, BR6); after taking a Damage photo the Runner can type a short note (optional, up to 60 characters, placeholder "e.g. Scuff mark on toe"), which shows on the tile; (5) primary button "Save pair", greyed with the text "Take all 4 photos to continue." until the 4 required photos are taken; (6) secondary button "Not collected", which shows a Reason dropdown (Customer kept it, Not handed over, Other) and a "Confirm" button.
- **States:** Normal; Loading: spinner on a tile while it uploads; Error: "Upload failed. Check your connection." with "Try again"; Offline: photos stay on the phone, banner shown; Permission refused: "Allow camera access in your phone settings to take photos." with "Open settings"; Success: a green tick on the Pair in S10.

#### Modals and bottom sheets

| ID | Content | Buttons (exact label → result) |
|---|---|---|
| M1 Delete Account | Title "Delete your account?"; text "This permanently deletes your profile, orders and photos. It can't be undone." | "Delete account" (danger) → deletes data, goes to S1; "Cancel" → closes. Blocked (no danger button, only "Close") with "You have an active order. You can delete your account after it is delivered." when BR3 applies, or "You have an open report. You can delete your account once it is resolved." when a Report is Open |
| M2 Cancel Order | Title "Cancel this pickup?"; text "Order #1001 will be cancelled." | "Cancel order" (danger) → status Cancelled, cancel_reason Customer cancelled, back to S5, toast "Order cancelled"; "Keep order" → closes. Too late: the message "It's too late to cancel this pickup." with only a "Close" button |
| M3 Report a Problem | Reason list (Still dirty, Damaged, Wrong pair, Missing item, Other); optional Details field (up to 300 characters, placeholder "Tell us what happened") | "Send report" (greyed until a reason is chosen) → saves, closes, toast "Thanks. We'll review this."; "Close" → closes |
| M4 Rate Service | Title "How was your clean?"; 5 star icons (48 × 48 px) with labels for screen readers; optional Comment (up to 200 characters, placeholder "Anything to add?") | "Submit" (greyed until a star is chosen) → saves, toast "Thanks for rating"; "Close" → closes |
| M5 Confirm Delivery | "Amount due: R450.00"; choice "Cash" or "EFT" | "Payment received and delivered" (greyed until a method is chosen) → Delivered and Paid, back to S9, toast "Delivered"; "Customer has not paid" → the sheet shows the warning "Delivery not completed. Payment is needed." and a "Back to job" button that closes it; the Order stays Out for delivery. When EFT is chosen, a hint shows "Only confirm after you've seen proof of payment with reference SOLE1002." (BR18) |
| M6 Photo Viewer | Dark #111827 background; one photo at full width with its caption (e.g. "Sole"), the Pair name, the Tag, and the note for a Damage photo. If the photo was deleted under BR15: "Photos are no longer stored." | "Close" (X icon, label "Close photo") → back to S7 |

### 8.3 Shared components

| Component | Used on | What it contains | How it behaves |
|---|---|---|---|
| Header | S2–S11 | Back arrow (where there is a previous screen), title, optional status chip and Late chip | Back arrow returns to the previous screen; title is one line, cut with "…" |
| Tab bar | S5, S8, S9 | Customer: Orders and Profile. Runner: Jobs and Profile. Icon plus text label on each tab | Active tab is teal and filled; red dot on Orders or Jobs when there is an unread update; sits above the phone's bottom gesture area |
| Primary button | All | Teal fill, white 16px semibold label | 48px high; greyed (#D1D5DB fill, #4B5563 text) when disabled; spinner replaces the label while loading |
| Secondary button | S6, S10, S11, M2–M5 | White fill, teal 1px border, teal label | Same size as primary |
| Danger button | S7, S8, M1, M2 | Red (#B91C1C) fill, white label | Always opens a confirmation first (M1 or M2) |
| Field | S2–S4, S6, S8, M3, M4 | Label above, input, helper or error text below | Focused: 2px teal border. Error: 2px red border, red icon and message below; the field keeps the user's text |
| Status chip | S5, S7, S9 | Icon plus text: Booked, Collected, Cleaning, Ready for delivery, Out for delivery, Delivered, Cancelled | Colour and icon both show meaning (never colour alone) |
| Late chip | S5, S7 | Warning colour (#B45309) icon plus text "Late" | Shown next to the status chip when is_late is Yes (BR9); not a status |
| Order card | S5 | Order number, status chip, Late chip, pairs and slot, total, latest unread update | Tap opens S7; red dot while the update is unread |
| Job card | S9 | Job type chip, date and slot, customer first name and suburb, pairs, "New" chip, latest unread update | Tap opens S10 |
| Pair row | S6, S7, S10 | Tag (when it exists), name, Tier, price or state | On S7 tapping a Photographed Pair expands the photo grid |
| Photo tile | S7, S11 | Square thumbnail with a caption (Top, Outer side, Sole, Inside, Damage) | On S7 tap opens M6; on S11 shows a camera icon until taken, then a retake icon |
| Toast | S3, S5, S7, S8, S9 | One line, dark background, white text | Disappears after 3 seconds |
| Offline banner | All logged-in screens | Grey bar: "You're offline. Changes will not be saved." | Save and action buttons are disabled while shown |
| Empty-state block | S5, S7, S9 | Line illustration, one sentence, optional button | Message and button tell the user what to do next |
| Loading placeholder | S5, S6, S7, S9 | Grey cards or bars | Shown until data loads |
| Confirmation pop-up | M1, M2 | Title, one sentence, danger button and cancel button | Tapping outside does not confirm |

### 8.4 Sample data set

| Record | Details |
|---|---|
| Customer: Lindiwe Zulu | lindiwe.zulu@example.com, 082 555 0142, 12 Jacaranda Road, Glenwood |
| Customer: Ayanda Mokoena | ayanda.mokoena@example.com, 083 555 0177, 8 Musgrave Road, Berea |
| Customer: Pieter van Wyk | pieter.vanwyk@example.com, 071 555 0123, 5 Essenwood Road, Berea. Has no Orders, so use him to test empty states |
| Runner: Sizwe Dlamini | sizwe.dlamini@example.com, 084 555 0199 |
| Order #1001 (Lindiwe) | Booked on Mon 26 Oct 2026 at 14:20 for Thu 29 Oct 2026, 08:00–11:00. EFT reference SOLE1001. SC-00001 White Air Force 1, Deep, R140.00; SC-00002 Grey New Balance 574, Basic, R90.00. Delivery R35.00. Total R265.00. Runner: Sizwe |
| Order #1002 (Ayanda) | Cleaning. Booked Sat 24 Oct 2026 at 10:15 for Mon 26 Oct, 08:00–11:00; Collected Mon 26 Oct at 09:30; Cleaning Tue 27 Oct at 08:00. For an Out for delivery sample: Ready for delivery Wed 28 Oct at 10:20, Out for delivery Wed 28 Oct at 11:45. SC-00003 Puma Suede, Premium, R220.00; SC-00004 Adidas Samba, Deep, R140.00; SC-00005 Vans Old Skool, Basic, R90.00. Delivery R0.00. Total R450.00. Runner: Sizwe |
| Order #1003 (Lindiwe) | Booked Wed 14 Oct 2026 at 18:00 for Fri 16 Oct, 08:00–11:00; Collected Fri 16 Oct at 09:10; Delivered Tue 20 Oct 2026 at 15:10 to 12 Jacaranda Road, Glenwood, paid by EFT. SC-00006 Jordan 1, Premium, R220.00. Delivery R35.00. Total R255.00. Runner: Sizwe |

Designs and seed data use only these records. Do not invent other customers, suburbs, slot times, prices or Tier names.

The seed script creates the Orders in the order shown, so the Tags follow that order. In real use Tags follow booking order (BR7).

---

## 9. Design direction

### 9.1 Look and brand

| Item | Your choice |
|---|---|
| Look and feel | Fresh, clean, trustworthy |
| Primary colour | Teal #0F766E (buttons, links, active tab; white text on it is above 4.5:1) |
| Secondary / accent colour | Light teal #CCFBF1 (chip backgrounds and highlights, never for text) |
| Background colour | White #FFFFFF, with cards on #F3F4F6 |
| Main text colour | Near-black #111827 |
| Secondary text colour | Grey #4B5563 |
| Error / success / warning colours | #B91C1C / #15803D / #B45309 |
| Dark mode | No (v1) |
| Font | Inter |
| Text sizes | Title 22px bold; heading 18px semibold; body 16px regular; small 12px regular |
| Spacing unit | 4px, so gaps are 4, 8, 16, 24 or 32px |
| Screen side margin | 16px |
| Corner radius | Cards 12px; inputs 8px; buttons 12px; chips fully rounded |
| Shadows | None; 1px #E5E7EB borders instead |
| Button height | 48px |
| Icon set | Lucide, outline; filled for the active tab |
| Logo | Wordmark "SoleCare" in Inter bold, teal #0F766E, with a small water-drop shape above the "o" |
| Images and illustrations | Simple line illustrations in teal for empty states; sneaker photos only from Runners; profile avatars show the first letter of the name in a grey circle |
| Reference apps | Bolt (a clear status timeline for a trip) and Takealot (an order page that shows each step of an order) |

**9.2 Tone of voice:** Short, friendly and reassuring. Example: "Pickup booked" instead of "Your pickup request has been successfully created."

**9.3 Platform rules**

- Android first, designed at 360 × 800 px.
- Content stays clear of the phone's status bar and bottom gesture area.
- Main buttons are at the bottom of the screen, within thumb reach.
- iPhone and web are future features, so no other layouts are designed in v1.

**9.4 Accessibility**

- Body text is 16px; small text is never below 12px.
- Text colours are chosen to reach a contrast of at least 4.5 to 1 and must be checked at webaim.org/resources/contrastchecker before approval (see 13.3).
- Everything tappable is at least 44 × 44 px.
- Colour is never the only signal: every status chip and the Late chip has an icon and words, and every error has a red border plus a message.
- Every icon-only button and every photo has a text label for screen readers (for example "Close photo", "Sole photo of SC-00001").

**9.5 Contrast check (WCAG 2.1 formula, minimum 4.5:1 for text)**

| Text / foreground | Background | Where used | Ratio | Pass? |
|---|---|---|---|---|
| White #FFFFFF | Teal #0F766E | Primary button, active tab | 5.47:1 | Yes |
| Teal #0F766E | White #FFFFFF | Links, secondary button label | 5.47:1 | Yes |
| Teal #0F766E | Card #F3F4F6 | Links on cards | 4.97:1 | Yes |
| Teal #0F766E | Light teal #CCFBF1 | Chip text | 4.86:1 | Yes |
| Near-black #111827 | White #FFFFFF | Main text | 17.74:1 | Yes |
| Near-black #111827 | Card #F3F4F6 | Main text on cards | 16.12:1 | Yes |
| Near-black #111827 | Light teal #CCFBF1 | Chip text | 15.74:1 | Yes |
| Grey #4B5563 | White #FFFFFF | Secondary text | 7.56:1 | Yes |
| Grey #4B5563 | Card #F3F4F6 | Secondary text on cards | 6.87:1 | Yes |
| Grey #4B5563 | Disabled #D1D5DB | Disabled button label | 5.13:1 | Yes |
| Red #B91C1C | White #FFFFFF | Error text | 6.47:1 | Yes |
| White #FFFFFF | Red #B91C1C | Danger button | 6.47:1 | Yes |
| Green #15803D | White #FFFFFF | Success text | 5.02:1 | Yes |
| Amber #B45309 | White #FFFFFF | Warning text, Late chip | 5.02:1 | Yes |
| Amber #B45309 | Card #F3F4F6 | Late chip on Order card | 4.56:1 | Yes (just) — do not use amber text on any darker background |

---

## 10. Data model

The field types are those allowed by the template. Every Order and Pair field shown on a screen in Section 8 is listed here.

### 10.1 Entities and fields

**Profile:** one person with an account, either a Customer or a Runner.

| Field | Type | Required? | Default | Unique? | Rules | If the linked record is deleted |
|---|---|---|---|---|---|---|
| id | ID | Yes | Auto | Yes | Same as the login account ID | — |
| email | — | — | — | — | Not copied into Profile: read only from the user's own login account (Supabase Auth), so no other user can ever read it | — |
| full_name | Text (60) | Yes | — | No | 2–60 characters | — |
| phone | Phone (+27) | Yes | — | No | BR13 and S2 rules | — |
| street | Text (80) | Yes (Customers); empty for Runners | — | No | 3–80 characters | — |
| suburb_id | Link to Suburb | Yes (Customers); empty for Runners | — | No | Active suburb (BR13) | Block the delete |
| delivery_notes | Text (150) | No | — | No | 0–150 characters; Customers only | — |
| role | Choice (Customer, Runner) | Yes | Customer | No | Runner can only be set by Admin | — |
| is_18_or_older | Yes/No | Yes | — | No | Must be Yes to sign up | — |
| created_at | Date-time | Yes | Now | No | — | — |

**Suburb:** one suburb in the service area. Fields: id (ID); name (Text 60, unique); is_active (Yes/No, default Yes).

**ClosedDate:** one date with no pickups. Fields: id (ID); closed_on (Date, unique); reason (Text 60, optional).

**PaymentSettings:** SoleCare's EFT bank details (exactly one record, BR18). Fields: id (ID); account_name (Text 60); bank_name (Text 60); account_number (Text 20); branch_code (Text 10); updated_at (Date-time). Read by any logged-in user; edited by Admin in the dashboard.

**Order:** one request to collect, clean and deliver Pairs.

| Field | Type | Required? | Default | Unique? | Rules | If the linked record is deleted |
|---|---|---|---|---|---|---|
| id | ID | Yes | Auto | Yes | — | — |
| order_number | Whole number | Yes | Next number from 1001 | Yes | Shown as "Order #1001" | — |
| customer_id | Link to Profile | Yes while the account exists | Current user | No | — | Clear the field and anonymise the Order (BR17) |
| runner_id | Link to Profile | No | — | No | Role must be Runner; set by Admin | Clear the field |
| pickup_date | Date | Yes | — | No | BR4; Admin can change it under BR14 | — |
| pickup_slot | Choice (08:00–11:00, 11:00–14:00, 14:00–17:00) | Yes | — | No | BR4; max 8 non-Cancelled Orders per date and slot | — |
| street | Text (80) | Yes | Copy of Profile | No | Copy at booking (BR13) | — |
| suburb_id | Link to Suburb | Yes | Copy of Profile | No | Copy at booking | Block the delete |
| delivery_notes | Text (150) | No | Copy of Profile | No | — | — |
| status | Choice (Booked, Collected, Cleaning, Ready for delivery, Out for delivery, Delivered, Cancelled) | Yes | Booked | No | BR8 | — |
| cancel_reason | Choice (Customer cancelled, Nothing collected, Missed pickups) | No | — | No | Required when status is Cancelled (BR5, BR6, BR14) | — |
| subtotal | Money (ZAR) | Yes | Sum of Pair prices | No | BR1; excludes Not collected Pairs | — |
| delivery_fee | Money (ZAR) | Yes | R35.00 or R0.00 | No | BR2 | — |
| total | Money (ZAR) | Yes | subtotal + delivery_fee | No | Recalculated under BR6 | — |
| payment_status | Choice (Unpaid, Paid) | Yes | Unpaid | No | BR10 | — |
| payment_method | Choice (Cash, EFT) | No | — | No | Set with Paid | — |
| is_late | Yes/No | Yes | No | No | Set by a scheduled job (BR9); not a status | — |
| missed_pickups | Whole number | Yes | 0 | No | BR14; at 2 the Order is cancelled | — |
| collected_at, cleaning_at, ready_at, out_for_delivery_at, delivered_at, cancelled_at | Date-time | No | — | No | Set when the status is reached; shown in the S7 timeline | — |
| created_at | Date-time | Yes | Now | No | Time the Order was Booked | — |

**Pair:** one pair of sneakers in an Order.

| Field | Type | Required? | Default | Unique? | Rules | If the linked record is deleted |
|---|---|---|---|---|---|---|
| id | ID | Yes | Auto | Yes | — | — |
| order_id | Link to Order | Yes | — | No | 1–6 Pairs per Order (BR3) | Delete this too |
| name | Text (40) | Yes | — | No | 1–40 characters | — |
| tier | Choice (Basic, Deep, Premium) | Yes | Basic | No | BR1 | — |
| price | Money (ZAR) | Yes | Price of the Tier | No | BR1 | — |
| tag | Text (8) | Yes | Next in sequence | Yes | "SC-" plus 5 digits (BR7) | — |
| pair_status | Choice (Waiting, Photographed, Not collected) | Yes | Waiting | No | BR6 | — |
| not_collected_reason | Choice (Customer kept it, Not handed over, Other) | No | — | No | Required when pair_status is Not collected | — |

**PairPhoto:** one photo in a Pair's Photo record. Fields: id (ID); pair_id (Link to Pair, delete this too); photo_type (Choice: Top, Outer side, Sole, Inside, Damage); photo (Image, 1080 px longest side, under 300 KB); damage_note (Text 60, optional, only for Damage photos); created_at (Date-time). Each of the 4 required types is allowed once per Pair; Damage is allowed up to 3 times (BR6).

**Report:** a customer's problem report. Fields: id (ID); order_id (Link to Order, delete this too, unique); customer_id (Link to Profile, delete this too); reason (Choice: Still dirty, Damaged, Wrong pair, Missing item, Other); details (Long text 300, optional); status (Choice: Open, Resolved, Dismissed; default Open); resolution_note (Long text 300, optional, set by Admin); compensation_amount (Money ZAR, optional, set by Admin under BR16); created_at (Date-time); closed_at (Date-time, set when status becomes Resolved or Dismissed; used by BR15).

**Rating:** a customer's rating. Fields: id (ID); order_id (Link to Order, delete this too, unique); customer_id (Link to Profile, delete this too); stars (Whole number, 1–5); comment (Long text 200, optional); created_at (Date-time).

**Notification:** one in-app update. Fields: id (ID); recipient_id (Link to Profile, delete this too); order_id (Link to Order, delete this too); text (Text 120); is_read (Yes/No, default No); created_at (Date-time). Created automatically by the database when an Order changes status, a Runner is assigned, an Order is rescheduled, a pickup is missed or a Report changes status (4.5).

### 10.2 Relationships

- One Profile (Customer) places many Orders.
- One Profile (Runner) is assigned many Orders.
- One Order has many Pairs (1 to 6).
- One Pair has many PairPhotos (4 required plus up to 3 Damage).
- One Order has at most one Report and at most one Rating.
- One Profile (Customer) has many Reports and many Ratings.
- One Profile has many Notifications, and each Notification belongs to one Order.
- Many Profiles and Orders link to one Suburb.

### 10.3 Status values and changes

| Entity.field | From | To | Caused by |
|---|---|---|---|
| Order.status | Booked | Cancelled | Customer (BR5); cancel_reason Customer cancelled |
| Order.status | Booked | Cancelled | Database, when the Runner closes a job with every Pair Not collected (BR6); cancel_reason Nothing collected |
| Order.status | Booked | Cancelled | Database, on the 2nd missed pickup (BR14); cancel_reason Missed pickups |
| Order.status | Booked | Collected | Runner, after every Pair is done and at least 1 is Photographed (BR6) |
| Order.status | Collected | Cleaning | Admin, in the dashboard |
| Order.status | Cleaning | Ready for delivery | Admin, in the dashboard |
| Order.status | Ready for delivery | Out for delivery | Runner ("Start delivery") |
| Order.status | Out for delivery | Delivered | Runner, after payment is recorded (BR10) |
| Order.pickup_date, pickup_slot | Old slot | New slot | Admin, in the dashboard, while Booked (BR14); the 8-Order limit applies |
| Order.missed_pickups | n | n + 1 | Runner ("Customer not available") (BR14) |
| Order.payment_status | Unpaid | Paid | Runner in M5 (BR10) |
| Order.is_late | No | Yes | Scheduled job when the 3rd working day passes (BR9) |
| Pair.pair_status | Waiting | Photographed or Not collected | Runner on S11 (BR6) |
| Report.status | Open | Resolved or Dismissed | Admin, in the dashboard |
| Notification.is_read | No | Yes | User opens the Order (S7) or job (S10) |

### 10.4 Reference and seed data

- **Reference data:** the Suburb list (launch suburbs: Glenwood and Berea, Durban, both active) and ClosedDate dates (public holidays). Admin maintains both in the Supabase dashboard.
- **Seed data:** the 4 people and 3 Orders in 8.4, with sample Photo records (free stock photos the author has the right to use), 1 Report on Order #1003 with status Open (so the delete-account block in T-US11-6 can be tested), 1 Rating on Order #1003, and 1 PaymentSettings record with placeholder bank details.
- **Test accounts:** 1 per app role. Customer: lindiwe.zulu@example.com. Runner: sizwe.dlamini@example.com. Admin has no app account (2.5). Test-only passwords are kept in the seed script's README, never in this document.

---

## 11. Tech stack and architecture

### 11.1 Stack

| Layer | Choice (with version) | Why |
|---|---|---|
| Frontend | React Native with Expo and Expo Router, current stable SDK when Phase 1 starts (the exact version is recorded in IMPLEMENTATION_PLAN.md) | Covered in the course; Android now, iPhone later from the same code |
| Styling | NativeWind | Tailwind-style classes |
| Backend / API | Supabase | Log-in, database, storage and scheduled jobs in one service |
| Database | PostgreSQL (Supabase) | Relations between Orders, Pairs and photos; Row-Level Security |
| Log-in (authentication) | Supabase Auth, email + password | Email verification and password reset built in |
| File / image storage | Supabase Storage, private bucket "pair-photos" | Stores Photo record images |
| Photo handling | expo-camera and expo-image-manipulator on the phone | Resizes, compresses and strips location data before upload (BR6) |
| Scheduled jobs | Supabase Cron: hourly, marks Late Orders (BR9); daily at 02:00 SAST, deletes photos under BR15, Notifications older than 30 days, and anonymised Orders older than 5 years (BR17) | Automatic changes over time |
| Hosting / how you share the demo | APK built with Expo EAS; Expo Go for daily testing | Testers can install the APK |
| Language and package manager | TypeScript, npm, Node.js 20 LTS | Fewer type bugs |
| Testing | Jest for BR1, BR2, BR4, BR5, BR6 (totals and nothing-collected cancel), BR8, BR9 and BR14; manual checklist for all T- criteria | Price, slot and status rules are the riskiest |
| Version control | GitHub repository | Save this PRD as docs/PRD.md and IMPLEMENTATION_PLAN.md in the root folder |

**11.2 Third-party services:** None beyond Supabase. Payments are cash or EFT paid to the Runner (BR10), so no payment service or key is needed in v1.

**11.3 How the parts connect:** The app talks to Supabase with the Supabase JavaScript client. Runners' photos are resized and compressed on the phone, uploaded to private Storage, and saved as PairPhoto rows with their file paths. Database triggers calculate Order totals, create Tags, enforce the 8-Order slot limit (for both app bookings and dashboard reschedules), cancel Orders under BR6 and BR14, and create Notifications. Row-Level Security policies enforce who can read and change each row.

### 11.4 Permissions (Row-Level Security)

| Entity | Action | Who is allowed | Extra rule |
|---|---|---|---|
| Profile | Read | Own profile; an assigned Runner reads a customer's name, phone, street, suburb and delivery notes | Never anyone's email; Customers never read a Runner's phone until the Order is Out for delivery |
| Profile | Update | Owner only | Users cannot change their own role; Runners can only change full_name and phone |
| Profile | Delete | Customer owner only, through account deletion | Blocked while the customer has an active Order or an Open Report (Section 5) |
| Suburb, ClosedDate | Read | Anyone (S2 needs the Suburb list before log-in) | Read only; Admin edits in the dashboard |
| Order | Create | Customer | Limits BR3 and BR4; prices and fee set by the database (BR1, BR2) |
| Order | Read | The owning Customer; the assigned Runner | — |
| Order | Update | Customer: cancel only (BR5). Runner: status steps, missed_pickups and payment (BR6, BR8, BR10, BR14) on assigned Orders. Admin: all, in the dashboard | Only the status changes in BR8; slot limit (BR4) enforced by a trigger for everyone |
| Order | Delete | Nobody in the app; account deletion anonymises Orders instead (BR17) | The scheduled job deletes anonymised Orders after 5 years |
| PaymentSettings | Read | Any logged-in user | Admin edits in the dashboard (BR18) |
| Pair | Read | The owning Customer; the assigned Runner | — |
| Pair | Update | Assigned Runner (pair_status, reason) while the Order is Booked | BR6 |
| PairPhoto | Create | Assigned Runner while the Order is Booked | Max 4 required plus 3 Damage per Pair |
| PairPhoto | Read | The owning Customer; the assigned Runner | No user can delete; only the scheduled job (BR15) or account deletion |
| Report | Create | Owning Customer | Delivered Order, within 48 hours, 1 per Order (BR11) |
| Report | Read | Owning Customer | Admin updates status in the dashboard |
| Rating | Create / read | Owning Customer (customer_id = current user) | Delivered Order, within 14 days, 1 per Order (BR12) |
| Notification | Read / update is_read | Recipient only | Created only by database triggers |
| Storage "pair-photos" | Upload | Assigned Runner | Inside a folder named with the Order ID |
| Storage "pair-photos" | Read | The owning Customer; the assigned Runner | Delete only by the scheduled job or account deletion |

### 11.5 Environment variables and secrets

| Name | What it is | Where to get it | Public or secret? |
|---|---|---|---|
| EXPO_PUBLIC_SUPABASE_URL | Project address | Supabase dashboard → Project Settings | Public |
| EXPO_PUBLIC_SUPABASE_ANON_KEY | Public (anon / publishable) key | Same | Public. Safe only because Row-Level Security is on for every table and bucket |
| SUPABASE_SERVICE_ROLE_KEY | Admin (service role / secret) key | Same | Secret. Used only by the seed script; never in the app |

Real values live in a .env file that is never uploaded to GitHub. A .env.example file with the same names and placeholder values is committed.

### 11.6 Folder structure

- `app/`: one file per screen (S1–S11); tabs in `app/(tabs)/`; modals in `app/modals/`
- `components/`: OrderCard, JobCard, PairRow, PhotoTile, StatusChip, LateChip, Toast, OfflineBanner, EmptyState
- `lib/`: Supabase client, photo resize and compress helper, price and slot helpers (BR1, BR2, BR4)
- `supabase/migrations/`: tables, triggers, Row-Level Security policies, cron jobs
- `supabase/seed/`: seed script, sample photos, README with test passwords
- `tests/`: Jest tests
- `docs/PRD.md` and `IMPLEMENTATION_PLAN.md` in the root

### 11.7 Testing plan

- Every T- criterion is tested manually on a real Android phone, using the checklist in IMPLEMENTATION_PLAN.md. Customer and Runner tests use two phones or two logins.
- BR1, BR2, BR4, BR5, BR6, BR8, BR9 and BR14 get automated Jest tests.
- Test accounts are listed in 10.4.
- 5-minute demo script:
  1. Log in as Lindiwe and show S5 with Orders #1001 and #1003.
  2. Book a pickup for 2 Pairs on S6 and show the price (R265.00) and the new Order.
  3. On a second phone, log in as Sizwe, open the Pickup, photograph both Pairs on S11 and tap "Mark as collected".
  4. Back on Lindiwe's phone, show the update on the Order card and the Photo record on S7.
  5. In the Supabase dashboard, set the Order to Cleaning and then Ready for delivery.
  6. As Sizwe, start the delivery, choose EFT in M5 and confirm. Show Lindiwe's "Rate this clean" and "Report a problem" buttons.

---

## 12. Quality, errors, security and privacy

### 12.1 Quality requirements

| Area | Requirement |
|---|---|
| Speed | Every screen shows content or grey placeholders within 3 seconds on mobile data, tested on my phone. Each photo uploads within 10 seconds on mobile data |
| Data usage | Photos under 300 KB; no video; lists load 20 items at a time |
| Offline | Customers: the last loaded Orders stay visible and the banner "You're offline. Changes will not be saved." shows; booking, cancelling, reporting and rating are disabled. Runners: photos stay on the phone until uploaded (edge cases, 6.2) |
| Devices | Android 10 or newer, screens from 360px wide |
| Language and region | English (South Africa); dates like Thu 29 Oct 2026; 24-hour time; SAST; currency R265.00; phone numbers +27 |
| Accessibility | As in Section 9.4 |
| Scale | Pilot of 100 customers, 300 Orders and 2 Runners |
| Abuse limits | 3 active Orders per customer (BR3); 1 report and 1 rating per Order (BR11, BR12); 2 missed pickups then auto-cancel (BR14); 5 wrong passwords then a 15-minute lock |

### 12.2 Error messages used everywhere

| Situation | Exact message | What happens next |
|---|---|---|
| No internet | "You're offline. Changes will not be saved." | Save and action buttons disabled |
| Server or unknown error | "Something went wrong. Try again." | "Try again" button |
| Wrong log-in details | "Incorrect email or password." | Fields keep their text |
| Logged out because the session expired | "Please log in again." | Go to S3; booking drafts and photos stay on the phone |
| Not allowed (wrong role or owner) | "You can't do that." | Go back |
| Upload failed | "Upload failed. Check your connection." | "Try again" button; photos kept |
| Form field error | Red border and a message under the field | Field keeps the user's text |

### 12.3 Security

- Passwords are handled only by Supabase Auth, never stored by my own code.
- The service role key is never in the app or on GitHub (11.5).
- Every "Cannot do" in 2.4 and every rule in 11.4 is enforced by the database or server.
- The Photo record bucket is private. Photos are only readable by the owning customer and the assigned Runner.
- A customer's address and phone are only readable by the Runner assigned to that Order.
- Location data (GPS) is removed from every photo when it is resized (BR6).

### 12.4 Privacy and POPIA

| Personal information | Why you need it | Who can see it | Where it is stored | How long you keep it | How the user deletes it |
|---|---|---|---|---|---|
| Email | Log-in and account emails | The user and Admin | Supabase (country of the chosen region) | Until the account is deleted | S8 → M1 |
| Full name and cell number | Contact for Pickup and Delivery | The user, Admin, and the assigned Runner | Same | Until the account is deleted | S8 → M1 (Runners: ask Admin) |
| Address | Pickup and Delivery | The user, Admin, and the assigned Runner | Same | Until the account is deleted | S8 → M1 |
| Photo record | Proof of condition and settling disputes | The owning customer, the assigned Runner and Admin | Same (private bucket) | 90 days after delivery, or after a report is closed (BR15) | Deleted automatically; or S8 → M1 (not while a Report is Open) |
| Orders, payment method and amount | Running the service; tax records | The user, the assigned Runner and Admin | Same | Until the account is deleted; then kept for 5 years without name, phone or address (BR17) | S8 → M1 removes the personal details |
| Reports and ratings | Quality and disputes | The user and Admin | Same | Until the account is deleted | S8 → M1 (not while a Report is Open) |

- **Consent:** on S2, the unticked checkbox "I agree to the Privacy Notice" with a link to the notice. The notice is also linked on S8.
- **Privacy Notice:** a simple web page, kept in the repo (`public/privacy.html`) and served with the web version at https://solecare-three.vercel.app/privacy.html (changed from Google Sites on 8 Dec 2026), that says what is collected, why, who sees it and how to delete it, and names the country of the Supabase region.
- **Under-18 users:** not allowed in v1 (Section 5).
- **Data outside South Africa:** if the Supabase region is outside South Africa, the Privacy Notice says so.
- **People in photos:** Runners are told on S11 to keep faces and other people out of photos.

---

## 13. Assumptions, risks, open questions and milestones

### 13.1 Assumptions

- People will pay R90–R220 per pair plus a R35 delivery fee. How I will check: a short survey of 20 people in the launch community.
- Cash or EFT on delivery is acceptable to customers. How I will check: ask the same survey group.
- A Runner can photograph a Pair from 4 angles in under 2 minutes. How I will check: time 5 test pairs.
- A cleaning partner can return a Pair within 3 working days. How I will check: agree the turnaround with the partner and clean 5 test pairs before the pilot.

### 13.2 Risks

| Risk | Likelihood | Impact | What you will do about it |
|---|---|---|---|
| A Pair is damaged or lost | Medium | High | Photo record and Tag at Pickup; reports within 48 hours; Admin checks each Pair before setting Ready for delivery; compensation capped at R1,000 per Pair and shared with the cleaning partner (BR16) |
| Delivery costs are too high | Medium | Medium | Fixed pickup slots, slot limit of 8, free delivery from R300 (BR2), auto-cancel after 2 missed pickups (BR14) |
| Cleaning quality is uneven | Medium | High | Test pairs before launch; ratings and reports show problems early |
| Few customers book at first | High | Medium | Pilot offers and community marketing in one neighbourhood |
| Photos show people or private places | Medium | Medium | Tip on S11, location data removed, 90-day retention |

### 13.3 Open questions

This list must be empty before the status can become Approved.

None. All open questions are closed, so the status can become Approved after peer review and sign-off (Section 15).

Closed:

- ~~Confirm the prices and delivery fee~~ → Confirmed: Basic R90, Deep R140, Premium R220, delivery R35, free from R300 (BR1, BR2) (closed 8 Nov 2026).
- ~~Compensation policy if a Pair is damaged or lost~~ → BR16 (closed 8 Nov 2026).
- ~~Expo SDK version to lock in Phase 1~~ → Use the latest stable Expo SDK on the day Phase 1 starts and record the exact number in IMPLEMENTATION_PLAN.md. On 8 Nov 2026 the newest release listed on expo.dev is SDK 58 (closed 8 Nov 2026).
- ~~Where the Privacy Notice page is hosted~~ → Google Sites (closed 8 Nov 2026).
- ~~Confirm the milestone dates~~ → All dates in 13.4 confirmed (closed 8 Nov 2026).

- ~~Name of the launch community and the first active suburbs~~ → Glenwood and Berea, Durban (closed 8 Nov 2026).
- ~~Check every text colour pair in 9.1~~ → All pairs pass 4.5:1 (see 9.5) (closed 8 Nov 2026).

### 13.4 Milestones (proposed dates)

| Milestone | What is finished | Where to find it | Target date |
|---|---|---|---|
| M0: Idea submitted | SoleCare App Concept Document | Concept document | Done |
| M1: PRD approved | This PRD, Status = Approved, signed off | docs/PRD.md | 13 Nov 2026 |
| M2: Design ready | Style guide and every screen in 8.1 generated and checked | Link: ________ | 27 Nov 2026 |
| M3: IMPLEMENTATION_PLAN.md ready | Generated and checked against this PRD | IMPLEMENTATION_PLAN.md | 4 Dec 2026 |
| M4: MVP built | All Must features working on a real Android phone | Links: ________ | 12 Feb 2027 |
| M5: Tested and demoed | Every T- test passed; demo script presented | Test checklist in IMPLEMENTATION_PLAN.md | 26 Feb 2027 |

---

## 14. Using the PRD with AI

Section 14 (the AI prompts) and Section 16 (the glossary) are the same in every PRD, so they are not repeated here. They are used only after this PRD is Approved.

---

## 15. Submission checklist and sign-off

**Status:** Draft. Traceability check (every feature has stories, screens and rules):

| Feature | Stories | Screens | Rules |
|---|---|---|---|
| F1 Account | US1, US2, US11 | S1–S4, S8, M1 | BR13, BR17 |
| F2 Book a pickup | US3 | S5, S6, M2 | BR1–BR5, BR7, BR13 |
| F3 Pickup with Photo record | US4, US5, US6 | S7, S9, S10, S11, M6 | BR6, BR7, BR14, BR15 |
| F4 Track order | US7 | S5, S7 | BR8, BR9 |
| F5 Delivery and payment record | US4, US8 | S7, S9, S10, M5 | BR8, BR10, BR18 |
| F6 Report a problem | US9 | S7, M3 | BR11, BR16 |
| F7 Rate the service | US10 | S7, M4 | BR12 |

Every screen in 8.1 now appears in at least one written flow (Flows 1–6).

**Peer review**

| Reviewer name | Date | Their one-sentence summary of your app |
|---|---|---|
| ________ | ________ | ________ |
