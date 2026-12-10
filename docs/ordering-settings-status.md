# Ordering setup: settings status after engineering review

Prototype: `prototype/ordering-setup.html` (rebuild with `python3 prototype/setup/build.py`; editable sources are in `prototype/setup/`).
Legend: **Closed** = designed, ready for build. **Open** = needs a decision or input.

## 1. What changed (feedback → prototype)

| # | Feedback | Status | Where |
|---|---|---|---|
| 1 | "Import with Google" button vs Google branding | **Closed** | See §2 |
| 2 | Review screen: title on top, no Sources tab, no Add item, floating progress, count pills, one search | **Closed** | Menu → review |
| 3 | No publishing with blockers; flag only what we need | **Closed** (list in §3) | Publish button, "What blocks publishing?" |
| 4 | List view, not grid; info and actions visible on every screen size | **Closed** | Items list and modifiers list; grid and split views removed |
| 5 | Stock vs availability; POS is read only | **Closed** (model in §4), **Open**: confirm against today's on/off dashboard | Menu → Stock & availability |
| 6 | Zones as cards; taxes full page; reuse existing taxes | **Closed** | Settings → Pickup & delivery, Taxes |
| 7 | Study Foodics | **Open** (checklist in §6) | – |
| 8 | Payments: Stripe first, fraud rules as advanced, admit pickup | **Closed** except Stripe go-live and agent support | Settings → Payments |
| 9 | Ordering cutoff vs real pre-orders | **Closed** | Settings → Advanced settings |
| 10 | Settings frozen to a point | See §7 | – |

## 2. "Import with Google" and Google's branding

- Google's *Sign in with Google* guidelines apply to any button that starts Google sign-in. The button must use the colour "G" logo on white, Google's button styles (light: white fill, 1px stroke, #1F1F1F, Google Sans/Roboto 14px medium) and approved wording: "Sign in with Google", "Sign up with Google" or "Continue with Google". "Import with Google" is not approved wording. Google's own sign-in library renders a compliant button and is the safest route. Sources: [Sign in with Google branding guidelines](https://developers.google.com/identity/branding-guidelines), [Business Profile APIs policies](https://developers.google.com/my-business/content/policies) (attribution Google supplies must be shown as provided; unauthorised use of branding is prohibited).
- Prototype decision: the import action is our own button, **Import menu**. The only Google-styled control is **Continue with Google**, used to connect or switch the Google account. The Google card shows the real colour G.
- **Open:** confirm with Google (or at app verification) whether any extra attribution is required when we show Business Profile data. We could not read the full Business Profile branding section.

## 3. Blocking constraints (what stops Publish)

Only information the agent needs to take an order. Computed live, so they clear as the user fixes them.

| ID | Blocks publishing when | Why |
|---|---|---|
| B1 | An item has no price | Cannot quote or charge it |
| B2 | A size has no price | Would offer a size it cannot price |
| B3 | An add-on or choice option has a blank price ($0.00 is allowed) | Total would be wrong |
| B4 | A required choice has no options | Agent asks a question the caller cannot answer |
| B5 | A size or price we suggested (Google gives one price) is not confirmed | We guessed it |

**Never blocks** (shown as optional suggestions, not counted): description, veg / non-veg, allergens, possible duplicates, alcohol rules, photos.
**Open:** is B5 acceptable friction for every Google pizza, or should we only suggest sizes and leave prices blank? Aditya to decide.

## 4. Stock vs availability model

- **Out of stock** is per item per outlet. The item is off on every service at that outlet until it is back (back tomorrow, in 2 hours, or until turned on).
- **Availability** is per item per outlet per **service**: Delivery on/off and Takeaway on/off. Tring is the only source here, so there is no per-aggregator availability.
- Bulk action: choose **service** (delivery / takeaway / both) and **on/off** together, then outlets. Separate bulk actions exist for out of stock and back in stock.
- With a POS connected, the POS owns menu, stock and availability. Tring shows them read only and says where to change them.
- Google import is temporary: a basic menu so the agent can go live. Connecting a POS replaces it. Google items carry no POS item ids, so orders are not pushed to a POS and staff punch them in by hand until then.
- **Open:** we could not see the current product on/off dashboard. Someone with access should check it uses the same two controls (stock, then service level) before build.

## 5. Payments vs LimeTray (to verify)

Compare against LimeTray's live payment settings. This list is from general knowledge of restaurant ordering products and is **not verified**. Ask the agent to run the real comparison against LimeTray before build.

| Area | Tringg prototype | Likely in LimeTray | Needed? |
|---|---|---|---|
| Card gateway connect (Stripe) | Yes, first thing on the page; cards blocked until verified | Gateway setup | Required |
| Pickup: card link / pay at pickup / both | Yes | Pay online / pay at counter | Required |
| Delivery: cash on delivery rules (cap, repeat customers) | Yes, under Advanced | COD toggle, limits | Required, optional rules |
| Per-outlet override | Yes | Per-outlet gateway keys | Required |
| Convenience / service fee, tips | No | Often present | Decide |
| Partial or advance payment (deposit) for large orders | No | Often present | Decide |
| Refunds from dashboard | In orders, not settings | Present | Already designed in Orders |
| Wallets (Apple Pay, Google Pay) | Shown on the pay page preview | Gateway dependent | Via Stripe |
| Payment failure and retry rules | Unpaid delivery rule only | Present | Decide |

**Stripe connect:** the page now has the full path (Connect → verification pending → connected) and blocks "Payments look right" for card modes until connected. **Open:** real Stripe Connect account type, payout and verification states, owned by engineering.

**Admit pickup** (accept the order even if the pay link is unpaid; customer pays at pickup): **not built in the ordering agent yet.** Shown in settings as "Unpaid pickup: accept anyway · Planned". Add it to the ordering agent document as a missing capability.

## 6. Foodics study (run in parallel with the order dashboard)

Foodics is already integrated, so data and dashboard can be checked against a live account. Square is still in UAT.
- Menu: products, categories, modifiers, sizes, ids pushed with orders, price per branch.
- Availability: how stock and per-service availability are represented and synced (webhook or poll), delay, failure handling.
- Orders: injection format, status flow back to Tring, errors, retries.
- Guard rails: what Tring must not let staff edit when Foodics owns the menu; permissions per role.
- Output: a one-page data-flow diagram and a list of fields the dashboard must show.

## 7. Closed vs open for settings (freeze list)

**Closed**
- Settings live under the profile menu at the bottom of the primary nav (Profile → Settings). They open as a full page with the existing secondary nav listing every settings page. No settings dialogs; modals only once all dialog transitions are worked out. Every old "open settings dialog" shortcut (checklist, setup steps, Change buttons) now lands on the matching full page.
- Delivery zones: one card per zone showing reach, fee, minimum order and time. Outlet hours own pickup and delivery timings.
- Taxes: created at brand level, first outlet's taxes apply to all. Add tax is a full page with three steps (what it is, how much, where it applies). A second outlet sees "These taxes already exist for your brand" with **Reuse these taxes** or **Add a different tax**.
- Payments: Stripe first, payment options per service, fraud rules and unpaid-order rules under **Advanced**.
- Advanced settings: **Ordering cutoff** (stop X minutes before closing) is separate from **Pre-orders** (future day and time: services, days ahead, earliest notice, slot size, time windows).

**Open**
1. Taxes later import from the POS. Add tax should match LimeTray's structured flow: compare field by field.
2. Payments gaps in §5, real Stripe Connect states.
3. Admit pickup in the agent.
4. Pre-order capacity per slot and how the agent reads slots aloud.
5. Google branding attribution check (§2) and B5 decision (§3).
6. Today's on/off dashboard check (§4).
7. Foodics study (§6).

## 8. Next steps
- Aditya: confirm open items above, send this document to Puneet, review again tomorrow.
- Puneet: finish the order dashboard, then take settings (before menu).

## Puneet feedback (round 2)

- **Copy from another outlet** (Pickup & delivery, Taxes, Payments, Advanced): on a single-outlet view, once other outlets are set up, a card lets the user pick an outlet; the button then reads "Copy the taxes from this outlet" (taxes) or "Copy the settings from this outlet" (the rest), with a line saying what will be replaced. Copying makes it the outlet's own setting (taxes stay shared with the source outlet). Brand-level inheritance via "All outlets" is unchanged.
- **Applied everywhere message**: in All outlets view, any saved/toggled setting shows a toast and a banner "<Setting> applied to all N outlets" (plus how many outlets keep their own setting, for Pickup & delivery and Payments).
- **Add tax layout**: tab controls (type, value type, applied on, calculation) now sit on top of each section, inputs below.
- **Open**: design variations (about 5 per settings section, condensed to 2) are Aditya's to produce before freeze; final designs plus PRD go to Puneet after.
- Preview switcher has new "3 outlets" entries to see the copy card and the applied message.

## Chosen layouts (from the variations page)

- Pickup & delivery: **B**, one card per service with "Callers hear" preview.
- Delivery zones: **C**, map first, pick a ring to see its fee, minimum and time. Zone drawing still uses the existing "Change area" flow.
- Taxes: **A**, numbered full-page form, tabs above inputs (already in place).
- Payments: **A**, Stripe first, options below, Advanced collapsed (already in place).
- Advanced: **C**, summary cards that expand in place to edit.
- Also fixed: the Pickup toggle needed two clicks the first time (pre-existing).

## Liquid glass: where it is used, and the rules

One restrained system, defined once as tokens in `prototype/setup/fb.css` (`--glass-teal`, `--glass-clear`, `--glass-dark`).

**Use it on**: primary CTA (translucent teal), secondary CTA and unselected chips (clear frosted, hairline rim), selected tab or segment (smoked glass), switches (glass track and knob), floating overlays that sit over content (the fix-progress bar, toasts).

**Do not use it on**: cards, tables, inputs, sidebar, page backgrounds, text links, small status pills. Anything that holds content stays flat so the glass reads as "something you can press".

**Rules**: one soft top highlight, a hairline rim (no heavy black outlines), blur 10 to 14px, no more than one glass layer stacked on another, and a solid fallback when the user has "reduce transparency" on.

## Looks: Original and Liquid glass (switch in the prototype bar, bottom right)

The bar has a **Look** group (Original / Liquid glass) that switches onboarding and the dashboard together. The choice is remembered in the browser.

- **Original**: the design before the liquid glass pass (black hard-shadow buttons in onboarding, black selected tabs and pills in the dashboard).
- **Liquid glass**: glass only on things you press (buttons, chips, tabs, switches, nav selection, progress, step badge), in onboarding and the dashboard. Cards, inputs and page backgrounds stay flat, same as Original. A more expressive "Glass 2" variant (frosted cards, tinted backdrop) was tried and dropped.

Files: `glass.css` (dashboard), `ob-glass.css` (onboarding), `look.js` (switch). Original = sheet disabled. Run `python3 prototype/setup/build.py` after editing.

## Pricing options: A Tiers, B Metered, C Per outcome

Internal switcher in the prototype bar ("Internal: pricing option", or `?pricing=A|B|C`). It changes the go-live plan picker, checkout, Settings › Billing, the Subscribe modal and plan gating (locked Reservations, Ordering and Private events with an upgrade action). All prices and rules live in `prototype/setup/pricing.js` (`PRICING_CONFIG`, `PLAN_RULES`); styles in `pricing.css`. `build.py` also writes `prototype-pricing-A-tiers.html`, `-B-metered.html`, `-C-per-outcome.html` (same file, different default option). Values marked [PROPOSED] in `pricing.js` need sign-off.
