# Ordering module: product spec for engineering

Status: draft v1 for dev handoff. Source of truth for behaviour is the clickable prototype in this folder (`index.html`). Where the prototype and this document disagree, raise it; both are meant to match.

## 1. Scope

**In scope**
- **Orders**: list, detail, lifecycle, payment state, accept / decline.
- **Menu**: categories, items, sizes, prices, modifier groups, availability and stock per outlet, and import from non-POS sources.
- **Ordering settings** (per outlet or for all outlets): Pickup & delivery (including delivery area), Taxes, Payments, Advanced settings (accepting orders, pre-orders, large orders and menu link).
- **Outlet context**: outlet switcher, an "All outlets" view, and a locked-outlet flow for outlets that are not set up yet.
- **Setup progress**: the Orders setup page and the sidebar "finish setup" card.

**Out of scope for this package**
- Any POS integration (Square, Toast, Clover and similar): connection, menu sync, order hand-off, status webhooks. Orders live only in Tringg.
- Reservations, calls, agents, voice guide, billing, users and roles, onboarding.
- A specific payment provider. The prototype says "payment provider"; engineering picks one. The module only needs: connect status, create a pay-by-text-link, refund.

## 2. How to use the prototype

- Open `index.html` in a browser. No server, no build, no network needed (fonts load from Google if online).
- The "Prototype" panel at the bottom of the left rail switches role, plan and sample data (`Owner · Live` and so on). It is not part of the product.
- Navigation: **Orders**, **Menu**, and the settings dialog (outlet switcher > settings, or the Orders setup page).
- The code is a reference prototype, not production code. Do not lift it. Read it for exact copy and edge cases.

## 3. The core rule: set once, inherit, override

One rule drives most of the module. It is the same for every setting and for the menu.

| Concept | Meaning |
|---|---|
| **All outlets** view | Edits the brand-wide default. Applies to every outlet that has not overridden that setting. |
| **Single outlet** view | Edits that outlet only. Saving here creates an **own setting** (an override) for that outlet. |
| **Same as all outlets** | Default state of an outlet for a setting. Shown as a tag. |
| **Own setting** | Outlet differs from the default. Shown as a tag. Stays when the default changes. |
| **Use all outlets** | Resets an outlet's override. It follows the default again. |
| **New outlet** | Copies the current defaults (menu, taxes, payments, pickup & delivery). Only the delivery area is outlet-specific, and can be copied from another outlet. |
| **Only one live outlet** | A save there also writes the brand default, so outlets set up later start from it. |

Per setting:

| Setting | Edited in All outlets | Edited in a single outlet | Always per outlet |
|---|---|---|---|
| Menu (items, categories, modifiers, prices) | Yes. Create and edit. | Import allowed when no menu exists. Otherwise availability, stock and outlet price groups only. | Availability, out of stock, price group |
| Pickup & delivery | Default plus a per-outlet table of distance, fee, minimum | Own setting (override) | **Delivery area** (drawn on a map per outlet) |
| Taxes | Shared taxes | Own taxes for that outlet | |
| Payments | Default | Own payment rules | |
| Accepting orders | Default plus exceptions list | Exception for that outlet | |
| Pre-orders, large orders, menu link | | | Per outlet |

A summary view in All outlets lists every outlet that has an override, with a "Use all outlets" action.

## 4. Orders

### 4.1 Lifecycle

```
AWAITING (online payment only)  ->  PLACED  ->  ACCEPTED  ->  PREPARED  ->  DISPATCHED  ->  DELIVERED   (delivery)
                                                                         ->  PICKED_UP                 (pickup)
Exits: CANCELLED, DECLINED, EXPIRED, PAYFAILED (returns to AWAITING on retry)
```

- **AWAITING / PAYFAILED**: the caller was sent a pay link and has not paid. The order is held and hidden from the kitchen view until paid.
- **PLACED**: needs approval (when auto-accept is off). Shows a countdown. If nobody accepts in time the order moves to **EXPIRED** and a paid order is refunded.
- **ACCEPTED** and later: kitchen progress, moved by staff in the dashboard. There is no external system moving the status.
- Delivery and pickup use different tails (see the diagram).
- **Refunded** is a payment tag, not a status.

### 4.2 Payment model on an order

| Field | Values |
|---|---|
| `pay` | `before` (card link sent on the call) or `after` (pay at the store) |
| `payState` | `charged`, `due`, `paid`, `refunded`, `unpaid` |

Rules from the prototype:
- Delivery orders are paid online by default. Cash on delivery is allowed only under the rules in Payments (section 6.3).
- A paid-online order skips approval.
- The pay link expires after 15 minutes. If unpaid, the order is cancelled, unless a fallback applies (section 6.3).
- The caller never gives card numbers on the call, and no tip is taken on the call.

### 4.3 Orders list and detail
- Tabs: **Needs approval**, **Awaiting payment**, **Active**, **Completed**, **Cancelled**, **All**. Each shows a count.
- Detail: customer, phone, fulfilment, items with sizes and modifiers, special instructions, totals (items, tax, delivery fee), payment events, status history with who did it ("Agent", "Staff"), the source call.
- Actions depend on state: Accept, Decline (with a reason), advance status, mark paid (pay at store).
- Filters: outlet (All or one), fulfilment, payment, search.
- Pause (in the earlier prototype, not wired into this build, confirm before building): "Pause all ordering" for 15 min, 30 min, 60 min or until resumed, and pausing pickup or delivery separately. A paused outlet shows a banner with Resume.

## 5. Menu

### 5.1 Entities
- **Category**: name, optional parent (one level), order (drag to reorder), type hint.
- **Item**: name, spoken aliases, description, type (`veg`, `nonveg`, `none` = not set), category, popular flag, image optional, variants (sizes) list, price groups, modifier groups, per-outlet out-of-stock note.
- **Price group**: `outlet_ids`, `channel` (`both`, `pickup`, `delivery`), one price per variant. An item can have several groups, so outlets or channels can charge differently.
- **Modifier group**: name, min and max selections (min 0 = optional), options with their own prices and per-outlet availability, spoken question text for the agent.
- **Availability window**: named time windows (for example Lunch) scoped to all items, categories or items, and to outlets.

### 5.2 Rules
- The menu is **created and edited in All outlets**. In a single outlet you can import (when the menu is empty), set what the outlet sells, price groups and stock.
- A menu is **draft** until published. Imports always land as draft. Draft can be discarded. Published changes apply to the agent from the next call.
- An item is **ready for phone orders** when it has a veg / non-veg type, a description and at least one price. The page shows "N% ready" and a "Missing info" filter for the rest.
- Out of stock is per item or option per outlet, with an optional "back at" note. It hides the item at that outlet for the agent.
- Bulk actions on selected items: change price (percent or fixed, per outlet and channel), start or stop selling at outlets, move category, mark as checked.

### 5.3 Add your menu (sources, no POS)
Google Business Profile, restaurant website, delivery-app store page (PDF), photos or PDF, or build from scratch. The "build from scratch" option is hidden in a single-outlet view when more than one outlet exists.

### 5.4 Import validation (proposed)
Every imported item passes the common checks. Source-specific checks are on top. "Blocks" means the item is not sold by phone until fixed. "Warns" means flagged only.

| ID | Check | Severity |
|---|---|---|
| C1 | Name present, unique within its category | Blocks |
| C2 | At least one variant with price above 0 | Blocks |
| C3 | Item is in a category (otherwise Uncategorised and flagged) | Blocks |
| C4 | Veg / non-veg set | Warns |
| C5 | Description present | Warns |
| C6 | Modifier min not above max, options at or above 0 | Warns |

Google profile: G1 verified and owner, G2 matches outlet, G3 hours present (suggest only), G4 items have name and price (blocks), G5 no price ranges without variants, G6 sections map to categories, G7 owner-uploaded photos only, G8 edited in last 12 months (else confirm).
Website, PDF, photos: W1 readable (blocks), W2 extraction confidence at least 85% per item else review (blocks), W3 price found for every item, never guessed (blocks), W4 menu dated in last 90 days or confirmed, W5 merge duplicates, W6 flag sold-out and seasonal, W7 photo match at least 80%, W8 keep allergen text exactly as written.
The thresholds (85%, 90 days, 12 months, 80%) are proposals to tune on real menus.

## 6. Ordering settings

### 6.1 Pickup & delivery
- **Pickup**: on or off. "Ready in" minutes (minimum 5, default 20). The agent quotes this time once the order is accepted.
- **Delivery**: on or off. When on: distance (miles), delivery fee, minimum order, delivery time (minutes).
- **Delivery area** (per outlet, on the same page): choose **radius** (one circle around the outlet) or **zones** (polygons drawn on a map, each with name, colour, fee, minimum, time). Callers outside the area are offered pickup. If zones are used, fee, minimum and time come from the zone, not the page fields.
- In All outlets: a table with one row per outlet (distance, fee, minimum). Zone-based outlets show a read-only summary. A list below shows each outlet's area as Drawn or To do, with a link to that outlet.
- Guards:
  - At least one of pickup or delivery must be on.
  - Delivery cannot be turned on unless callers have a way to pay for it (online payments connected, or a cash rule). The page shows "Delivery can't be paid for yet" with a link to Payments.
  - Delivery is not live until an area exists.
- The delivery fields and the area section appear as soon as the Delivery toggle is on. The area needs the settings saved first.

### 6.2 Taxes
- A tax: name, type, applies to (item), base (subtotal minus discount), calculation (additive), value as percent or fixed amount, channels (`both`, `delivery`, `pickup`), whether it also applies to the delivery fee, and the outlets it applies to.
- There is no suggested tax. An empty list says "No tax added yet" with **+ Add tax** or **We charge no tax**.
- Shared taxes apply to every outlet in `outlet_ids`. An outlet override is a tax with only that outlet. "Change for this outlet only" copies a shared tax and removes the outlet from the original.
- 0% is valid. The agent reads the total including tax back to the caller.

### 6.3 Payments
- **How customers pay**: pickup can be online (text link), at pickup, or both. Delivery is online unless a cash rule allows otherwise.
- **Card payments**: connect a payment provider (statuses: not connected, verifying, connected). Verification can take 1 to 3 business days; offline orders keep working meanwhile.
- **Cash on delivery rules** (either or both):
  - Cash up to an order total (default 30).
  - Cash for repeat customers who completed at least N orders at this outlet (default 1).
  - New callers always get a link. The page shows the resulting rule in one sentence.
- **If a pay link expires unpaid**:
  - Pickup: optionally switch to pay at pickup (needs pickup = both).
  - Delivery: optionally switch to cash, only for orders that already meet the cash rules. Others are cancelled, so a new caller cannot reach cash by letting the link expire.
- **Payment preview**: shows the texts the caller receives and the hosted payment page states (ready, failed, paid, expired). The page shows the restaurant's name, never Tringg's.
- Outlets can have their own payment rules (override).

### 6.4 Advanced settings
- **Accepting orders**: auto-accept on or off as the default, with a list of outlets that do the opposite. When off, staff accept each order, with a time limit (5, 10 or 15 minutes). After acceptance the caller cannot change or cancel by phone; the agent flags the request and connects them to the restaurant.
- **Pre-orders**: allow orders for later. Per service (pickup, delivery), shortest lead time, how many days ahead.
- **Large orders and menu link**: hand off orders above an amount to the restaurant (needs a fallback number on the outlet; if nobody answers, take a callback request). A menu link the agent can text.

### 6.5 Hours
Ordering hours default to the outlet's opening hours. They live under **Outlet hours**, not on Pickup & delivery. The module reads them; it does not need its own copy.

## 7. Setup progress and go-live

- Steps, in order: **Menu**, **Pickup & delivery**, **Taxes**, **Payments**, **Delivery area** (only if delivery is on).
- Done flags are derived from data (menu published, service saved, taxes confirmed, payments confirmed, area drawn), not stored separately.
- **Orders page** shows the setup hero until the outlet is live: progress pill ("2 of 5 steps done"), the next step, a primary button, and the step list.
- **Sidebar card** (only when a service is on and not yet live): "Ordering, N steps left, next: Add your menu, Continue". On the Menu page it focuses the first import button.
- Setup lives in outlet view. Settings pages are free of step counters.
- **Locked outlets**: the brand's other outlets are listed in the outlet switcher under "Added, not set up yet" with a **Set up** button. Setting one up shows what it will copy (menu, pickup and delivery, taxes, payments), then opens it. It only needs its delivery area.
- Going live also requires the ordering service to be on for that outlet.

## 8. Roles (confirm before build)
From the earlier prototype, not yet re-validated in this one:
- Owner: everything.
- Manager: everything except Taxes and Payments.
- Staff: view only; sees Pickup & delivery and hours.

## 9. Content and UI rules

- Sentence-case headings, short sentences, no exclamation marks. Operator vocabulary (covers, the rush, ticket).
- Primary action per view: one cyan pill button. Secondary: outlined pill. Status chips are soft pastel tints, never colour alone.
- Accessibility baseline: 4.5:1 text contrast, focus ring on every control, table headers marked up, toast messages announced, hit targets at least 24px.
- Responsive: the dialog layout collapses; the menu table becomes stacked rows below 900px.

## 10. Open questions for the next round

1. Payment provider choice and the hosted pay page ownership.
2. Roles and permissions (section 8), including whether Manager can see Payments.
3. Whether delivery zones need a real map provider and address geocoding, or the prototype's drawn polygons.
4. Refund flow detail and who can refund.
5. Menu versioning: how draft and published coexist across outlets.
6. Import thresholds (section 5.4) and who owns the rules.
7. Notifications for new orders (sound, push, SMS) and the printing story. Not covered in this package.
8. Scheduled pre-orders: capacity limits per time slot.
9. Reporting (orders, revenue, out-of-stock events).

## 11. Files in this folder

| File | Purpose |
|---|---|
| `index.html` | Clickable reference prototype of the module. |
| `SPEC.md` | This document. |
