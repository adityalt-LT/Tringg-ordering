# Ordering dashboard: handoff for engineering

Current prototype: `prototype/current/index.html` (one file, open in a browser). Everything else from earlier rounds is in `prototype/archive/` and should not be used. The Orders module on its own, with sample data and its own spec, is in `orders-module/`.

## Meeting notes this round
- 30 Nov, Cost Reduction and Pricing Experiments: https://notes.wisprflow.ai/shared/nE5M9JBS55OMzPhnbYQ45gbKi3um6pZhAf5x3ISqLBA
- 2 Dec, Menu Import and Outlet Setup: https://notes.wisprflow.ai/shared/wUdraybxmjdFePTWT1Y_lJJxpkjVVytMPuDXR5bf1Qc
- 2 Dec, Menu Import and Outlet Settings: https://notes.wisprflow.ai/shared/Hgh7jIwB4bXyJDBq48FRQmlo9u1ZFdFLXNktNCfvN2g
- Related, 2 Dec, Menu Import Preview and Review: https://notes.wisprflow.ai/shared/Z0cLp1Hoq69ax13Bu63uYelAkGezuq60yTloDJQWb3M
- Related, 2 Dec, Audit Dashboard Discussion: https://notes.wisprflow.ai/shared/v8lohhYfTDQ-lbbJk6G5syHHTjj7hhxE_tZHAKf4bGA

## How to look at each screen
Open the prototype, then use "Sample data" in the bar at the bottom right (expand it with the round button) to load a live restaurant. "Start over" resets.

| Screen | How to reach it |
|---|---|
| Orders | Sample data, then Orders (list, tabs, detail). The orders screen is rebuilt: panels fit the screen and scroll on their own, details open on the right. |
| Menu review | Menu import then wait for the draft: header "Review your menu", "End of review" card at the bottom. |
| Menu list and grid | Menu > Items, toggle List / Grid. Filters: Show row. |
| Add more (Popular, Out of stock, Suggested) | Menu > Items > pick a filter > Add more. |
| Availability | Menu > Availability. |
| Pickup & delivery | Settings (outlet view) > Pickup & delivery. After you save with delivery on, the zone editor opens. |
| Taxes, Payments, Advanced settings | Settings > Ordering pages. All edit in place, no second dialog. |
| Locked outlets and managers | Outlet switcher > Manage outlets and managers. Setting up an outlet: Set up. |
| Setup progress and "What next" | Orders page before going live, and the "Finish setup" card at the bottom of the left rail. |

## What changed, by feedback item
See the checklist in the PR or message that accompanied this file. The decisions that are still open are listed at the bottom.

## Shared components (use these, do not add new ones)
- **Primary button**: cyan fill, black text, 1px black outline, pill. On hover the button lifts 3px and a solid black block shows behind it. One primary per view.
- **Secondary button**: transparent, 1px black outline, pill.
- **Toggle / switch**: white with black outline when off, cyan when on, black knob. In lists the switch carries a word ("Available" / "Off").
- **Status chip**: soft pastel tint, always a word.
- **Tabs**: underlined text, for switching a screen (Items, Modifiers, Availability, Sources). **Filters**: outlined pills in a "Show" row, for narrowing a list.
- **Progress**: one component, "N of M steps done" with a thin bar (sidebar card, review header, setup panel, outlets dialog).
- **Empty state**: one centred layout, icon, title, one sentence, one action.
- **Edit in place**: nothing opens a dialog on top of another dialog. Add and edit expand in the page. The only full-screen exception is the delivery zone map editor, which replaces the settings dialog instead of stacking on it.

## Where the voice agent plugs in
Every screen sets `data-screen` on `#view` (for example `menu.review`, `settings.ord-svc`, `orders`). The empty `#agent-slot` element at the end of `body` is reserved for the agent's on-screen caption. The agent reads `data-screen` to decide what to say. Not designed yet.

## Where mobile or agent flows would differ (not designed)
- Setup through the agent over iMessage, without the dashboard: every step with a dashboard form needs an agent equivalent. Menu source choice, menu review (diff accept or decline), pickup and delivery values, tax name and rate, cash rules, manager invites, and the delivery area (needs a map or an address list instead).
- Mobile: the settings dialog becomes full screen pages; the menu table becomes stacked rows (already done below 900px); the zone editor needs a touch-first drawing mode or a simplified "radius and fee" fallback.

## Open decisions (need Aditya and Puneet)
1. Pickup and delivery timings: where they live (see the checklist).
2. When the "Fix" button appears per source, and whether publishing with open warnings is allowed.
3. Import branching: which sources are brand level and which are outlet level (Foodics, Square and so on).
4. Per-store pricing when copying the menu to another outlet.
5. Switching one channel (pickup or delivery) off for a single item or modifier.
6. What "use filters for what information is shown" means on the menu screen.
7. Whether a per-row quick action is wanted on the Orders list, like the reservation list.
