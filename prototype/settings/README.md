# Settings module (fork)

`settings-module.html` is a stand-alone copy of the dashboard, so Settings and the outlet switcher can be
changed without touching the main prototype. Open it in a browser. It loads demo outlets (West Loop, Loop,
Lincoln Park, Logan Square) and lands on Settings. Add `?plain` to the address to start with one outlet.

Where things are in the file:
- Outlet switcher: search for `S.dd` and `OUTLETS` (the dropdown in the top of the left rail).
- Settings navigation: `SETNAV_ALL` and `SETNAV_ONE` (which sub-settings appear, per view), `SETIC` for icons.
- Settings pages: `SET[...]`, plus the "Settings v2" `<style>` and `<script>` at the end of the file
  (inheritance, overrides, Taxes, Payments, Advanced settings, Scheduled orders, Delivery area, Compare outlets).
- Sample data: `OUTLETS_ALL` and the `DB` seed; the demo-outlet setup is the last `<script>`.

The look is the original design only (the liquid glass styles were removed).
The main prototype is `../ordering-dashboard.html`; the bundle with onboarding is `../Ordering_1.html`.
