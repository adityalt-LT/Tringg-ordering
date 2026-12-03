# Orders module: product spec for engineering

Status: draft v1 for dev handoff. The clickable prototype in this folder (`index.html`, with sample data) is the reference for behaviour and copy. Where it and this document disagree, raise it.

## 1. Scope

**In scope: the Orders screen only**
- Orders list with tabs, search and filters, for one outlet or all outlets.
- Order detail with items, payment, delivery details, status history and the call it came from.
- Order lifecycle: accept, decline, advance, refund.
- Payment state on an order, including held (awaiting payment) and failed.
- Summary tiles and the auto-accept banner.
- Outlet scoping (the outlet switcher filters the whole screen).

**Out of scope (separate modules or later)**
- Setting up ordering: menu, pickup and delivery, taxes, payments, accepting-orders rules. This module only reads their results (see section 7).
- Any POS integration (Square, Toast, Clover and similar). No order is sent to or updated from a POS. Status changes are made by staff in this screen only.
- Reservations, calls, agents, billing, users and roles, onboarding.
- The payment provider. The prototype says "the payment provider". Engineering picks one.

## 2. The prototype

- Open `index.html` in a browser. No build, no server, no network required.
- It loads the "Live" sample data: 16 orders across 13 outlets, in every state.
- The panel at the bottom of the left rail (`Prototype · Owner · Live`) switches role and data set. It is not part of the product.
- The blue "Prototype only" banner and its two buttons ("Simulate: caller pays", "Simulate: link expires") stand in for the payment provider callback. In the product they are replaced by the real event. Staff never see this banner.
- Read the code for exact copy and edge cases. Do not lift it.

## 3. Screen layout

1. **Auto-accept banner**: tells the user whether orders skip approval at the selected outlet(s). In All outlets it says "Auto-accept is on at N of M outlets" and names the outlets that wait for approval.
2. **Tiles**: Orders today, Cancelled / declined / expired, Average time to ready, GMV today. Scoped to the selected outlet(s) and to today.
3. **Latest orders** (left) and **order detail** (right). On narrow screens the detail opens over the list.

### 3.1 Tabs

| Tab | Orders shown |
|---|---|
| Needs approval | `PLACED` |
| Awaiting payment | `AWAITING`, `PAYFAILED` |
| Active | `ACCEPTED`, `PREPARED`, `DISPATCHED` |
| Completed | `DELIVERED`, `PICKED_UP` |
| Cancelled | `CANCELLED`, `DECLINED`, `EXPIRED` |
| All | everything in scope |

Each tab shows a live count. The default tab is Needs approval; if it is empty the list opens on Active.

### 3.2 Search and filter
- Search: customer name, order number, phone.
- Filter: Fulfilment (All, Pickup, Delivery). Further filters (payment state, outlet) are suggested for the next round.

### 3.3 Order row
Avatar with initials, customer name, a status chip, order number, fulfilment, how they pay, outlet (in All outlets), a one-line item summary, placed time, total, and a countdown while the order waits for approval.

## 4. Order detail

Header: customer name, status chip, "Voice order #id", phone.

Sections, in order:
1. **Primary actions** (state dependent, section 5).
2. **Key facts**: fulfilment and outlet, time left to accept, amount and how it is paid.
3. **AI call label**: a one-line description the agent wrote for the call ("Pepperoni 18 inch thin + garlic knots, pickup"). Link to the call.
4. **Notices**: for example "Accept within 7:37 or the order expires. Nothing has been paid, so declining or expiring costs nothing." Pre-orders show "Pre-order for <time>".
5. **Items**: quantity, name, selected size and modifiers, price. Upsell items are marked.
6. **Totals**: items, delivery fee, tax, tip, total.
7. **Delivery address and special instructions**, when present.
8. **Payment**: state, method, events (charged, refunded and so on).
9. **Status history**: each status with time and who did it ("Agent", "Staff · name").

## 5. Lifecycle and actions

```
AWAITING (online payment only)  ->  PLACED  ->  ACCEPTED  ->  PREPARED  ->  DISPATCHED  ->  DELIVERED   (delivery)
                                                                         ->  PICKED_UP                 (pickup)
Exits: CANCELLED, DECLINED, EXPIRED, PAYFAILED
```

| State | Who moves it | Primary action |
|---|---|---|
| AWAITING | Payment event | none (held, hidden from kitchen views until paid) |
| PAYFAILED | Payment event | none; the caller can retry from the same link |
| PLACED | Staff or auto-accept | **Accept order** or **Decline** |
| ACCEPTED | Staff | **Mark prepared** |
| PREPARED | Staff | pickup: **Mark picked up** (shows "Collect $x" if unpaid); delivery: **Mark out for delivery** |
| DISPATCHED | Staff | **Mark delivered** |
| DELIVERED / PICKED_UP | | **Refund** (full or by items) |

Rules from the prototype:
- **Decline** asks for a reason: Kitchen too busy, Item unavailable, Closing soon, Outside delivery area, Other. If the order was already paid it is refunded in full automatically and the payment history records it.
- **Expiry**: an order not accepted in time becomes `EXPIRED` ("Nobody accepted within 10 min"). A paid order is refunded. The time limit comes from the outlet's accepting-orders setting (5, 10 or 15 minutes).
- **Auto-accept on**: new orders skip `PLACED` and go straight to `ACCEPTED` with the history line "Accepted for you".
- **Refund**: full, or choose items. A reason is required (default "Item unavailable"). Refunded is a payment tag on the order, not a status.
- After acceptance the caller cannot change or cancel by phone. The agent flags the request and connects them to the restaurant.
- Every action writes a status-history line with the staff member's name.

## 6. Payment on an order

| Field | Values |
|---|---|
| `pay` | `before` (card link sent on the call) or `after` (pay at the store) |
| `payState` | `charged`, `due`, `paid`, `refunded`, `unpaid` |

- **Delivery** orders are paid online by default. Cash on delivery only if the outlet's cash rules allow it (order total cap, repeat customers).
- **Online** orders are created as `AWAITING`. When the caller pays they become `PLACED` (or `ACCEPTED` if auto-accept is on). They are hidden from the kitchen until paid.
- The **pay link expires after 15 minutes**. Unpaid: the order is cancelled, unless a fallback applies (pickup switches to pay at pickup, or delivery switches to cash for callers who meet the cash rules).
- The caller never gives card details on the call. No tip is taken on the call.
- **Pay at store**: staff press Mark picked up and the screen shows the amount to collect; payment is marked paid.

## 7. Settings this module reads (owned elsewhere)

| Setting | Used for |
|---|---|
| Auto-accept default and per-outlet exceptions | The banner, and whether orders start at `PLACED` |
| Time to accept (5, 10, 15 min) | The countdown and expiry |
| Pickup and delivery on or off | Which fulfilment values can occur |
| Payment rules (online, at pickup, cash rules, fallbacks) | `pay`, `payState` and expiry fallbacks |
| Outlet name, region | Outlet switcher and row labels |

## 8. Outlet scope
- The switcher has "All outlets" plus each outlet, grouped by region.
- One outlet: only that outlet's orders, tiles and banner.
- All outlets: everything the user can see. Tiles are sums; average time to ready is across orders.

## 9. Roles (confirm before build)
From the earlier prototype, not yet re-validated:
- Owner: everything, including Refund.
- Manager: everything except settings it does not own; can Refund (buttons marked "mgr" in the prototype).
- Staff: view and move status; no refund.

## 10. Content and UI rules
- Sentence-case headings, short sentences, no exclamation marks. Operator vocabulary (rush, ticket, the line).
- One cyan primary pill button per view, outlined pills for the rest. Status chips are soft pastel tints and always carry a word, never colour alone.
- Accessibility baseline: 4.5:1 text contrast, visible focus ring, table and list semantics, toast and status changes announced, hit targets at least 24px.
- Responsive: list and detail stack on small screens.

## 11. Sample data in the prototype

Order ids `#2036` to `#2052`. Covers: needs approval (3, with countdowns), awaiting payment (1, delivery), active (7, pickup and delivery), completed (2), declined, expired and cancelled (3), pre-orders, a failed payment, a refunded order, orders with modifiers and special instructions, orders paid on the call and orders paid at pickup.

## 12. Open questions for the next round
1. New-order alert: sound, push, SMS, and printing tickets to the kitchen.
2. Who can refund, partial refund limits, and refund timing with the provider.
3. Edit an order after acceptance (add an item, change address) and its effect on payment.
4. Driver or courier assignment for delivery, and live tracking.
5. Search and filters beyond fulfilment (payment state, outlet, date range) and an export.
6. Capacity limits: auto-pause when the kitchen is overloaded.
7. Reporting: orders and revenue over time, out-of-stock events, decline reasons.
8. Roles and permissions (section 9).

## 13. Files in this folder

| File | Purpose |
|---|---|
| `index.html` | Clickable reference prototype of the Orders module with sample data. |
| `SPEC.md` | This document. |
