/* ═══════════════════════════════════════════════════════════════════════════
   Pricing options for the Tringg prototype: A tiers · B metered · C per outcome.
   One file, injected into onboarding (go-live + checkout) and the dashboard (billing, gating).
   Edit prices and rules ONLY in PRICING_CONFIG and PLAN_RULES below.
   [PROPOSED] = a value we made up for this prototype; confirm before it ships.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';

/* ───────── prices (one object; no price string lives anywhere else) ───────── */
var PER_MINUTE_RATE = 0.15;   // [PROPOSED] option B, USD per billed minute after the included minutes
var PER_OUTCOME_RATE = 1;     // [example rate] option C, USD per reservation or order created through Tringg
var PRICING_CONFIG = {
  A: { tiers: {
        basic:   { name: 'Basic',   tag: 'Never miss a call.',               monthly: 149, yearly: 119 },  // [PROPOSED] $149 / $119
        plus:    { name: 'Plus',    tag: 'Book the table. Take the order.',  monthly: 249, yearly: 199, popular: true },
        premium: { name: 'Premium', tag: 'Built for the big nights.',        monthly: 399, yearly: 319 }   // [PROPOSED] $399 / $319
       },
       yearlyDiscount: 0.20 },                                                                              // [PROPOSED] yearly = 20% off
  B: { platformFee: 99, includedMinutes: 100, perMinute: PER_MINUTE_RATE,
       eventsAddOn: 49 },                                                                                   // [PROPOSED] $49 / month events add-on
  C: { platformFee: 99, perOutcome: PER_OUTCOME_RATE,
       eventsAddOn: 49 },                                                                                   // [PROPOSED] same add-on as B
  cap: { default: 300, /* per location */ alerts: [0.8, 1] },                                                                  // [PROPOSED] default monthly spending cap, alerts at 80% and 100%
  shortCallSeconds: 10,                                                                                     // [PROPOSED] calls under 10 s are "Not billed"
  names: { A: 'Tiers', B: 'Metered', C: 'Per outcome' }
};

/* ───────── what each plan includes (the single rules table; billing + gating read this) ───────── */
var PLAN_RULES = {
  order: { basic: 0, plus: 1, premium: 2 },
  // min = lowest tier that has it (option A). addon = in B and C it is the events add-on. no = not offered in B or C.
  features: [
    { id: 'answer', label: '24/7 answering',                                   min: 'basic' },
    { id: 'enq',    label: 'Hours, menu and FAQ answers',                      min: 'basic', module: 'enq' },
    { id: 'guard',  label: 'Custom guardrails and transfer rules',             min: 'basic' },
    { id: 'multi',  label: 'Multi-location dashboard',                         min: 'basic' },
    { id: 'rec',    label: 'Call recordings and transcripts',                  min: 'basic' },
    { id: 'num',    label: 'Keep your existing number',                        min: 'basic' },
    { id: 'res',    label: 'Reservations on the call',                         min: 'plus',    module: 'res' },
    { id: 'ord',    label: 'Takeout and delivery ordering',                    min: 'plus',    module: 'ord' },
    { id: 'pay',    label: 'Pay-by-text link',                                 min: 'plus' },
    { id: 'hol',    label: 'Holiday and special-day hours',                    min: 'plus' },
    { id: 'txt',    label: 'Text agent (iMessage, WhatsApp, Telegram)',        min: 'plus' },
    { id: 'evt',    label: 'Private event and large-party inquiries',          min: 'premium', module: 'events', addon: true },
    { id: 'spc',    label: 'Spaces, capacity and deposit rules on the call',   min: 'premium', addon: true },
    { id: 'tour',   label: 'Venue tour requests',                              min: 'premium', addon: true },
    { id: 'lead',   label: 'Qualified event leads emailed to your events manager', min: 'premium', addon: true },
    { id: 'prio',   label: 'Priority support',                                 min: 'premium', no: true }
  ],
  // the modules the dashboard can lock, and the plan name that unlocks them
  modules: { res: { label: 'Reservations', min: 'plus' }, ord: { label: 'Ordering', min: 'plus' }, events: { label: 'Private events', min: 'premium' } },
  usage: {   // the "minutes" row of the table
    A: 'Unlimited minutes', B: '100 minutes, then $' + PER_MINUTE_RATE.toFixed(2) + ' a minute', C: 'Unlimited inquiry calls'
  }
};

/* ───────── state: one object shared by onboarding and dashboard (it lives on the wrapper page) ───────── */
var ST = null;
try { if (parent && parent !== window && parent.__PR) ST = parent.__PR; } catch (e) {}
ST = ST || { opt: 'A', plan: 'plus', yearly: false, events: false, cap: null };   // cap null = the default, per location
var PR = window.PR = {};   // API is per iframe; the state below is shared with the other iframe through the wrapper
['opt', 'plan', 'yearly', 'events', 'cap'].forEach(function (k) { Object.defineProperty(PR, k, { get: function () { return ST[k]; }, set: function (v) { ST[k] = v; } }); });
window.PRICING_CONFIG = PRICING_CONFIG; window.PLAN_RULES = PLAN_RULES;
PR.cfg = PRICING_CONFIG; PR.rules = PLAN_RULES;

/* ───────── helpers ───────── */
function money(n) { return '$' + (Math.round(n) === n ? n.toLocaleString('en-US') : n.toFixed(2)); }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function locations() { return (window.TS && TS.cfg && TS.cfg.outlets) || 1; }
function tier(p) { return PRICING_CONFIG.A.tiers[p || PR.plan]; }
function tierPrice(p) { var t = tier(p); return PR.yearly ? t.yearly : t.monthly; }
var CK = '<i class="pr-ck"><svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg></i>';
function toast_(m) { try { if (window.toast) window.toast(m); } catch (e) {} }
function isDb() { return typeof window.renderRail === 'function'; }
function btn(kind, label, onclick, extra) {   // reuses the prototype's own buttons so the active Look applies
  var db = isDb(), c = db ? (kind === 'p' ? 'btn btn-dark' : 'btn btn-line') : (kind === 'p' ? 'ts-btn' : 'ts-btn line');
  return '<button class="' + c + ' ' + (extra || '') + '" onclick="' + onclick + '">' + label + '</button>';
}

/* ───────── gating ───────── */
PR.allows = function (m) {       // m = 'res' | 'ord' | 'events' (anything else is always allowed)
  var rule = PLAN_RULES.modules[m]; if (!rule) return true;
  if (PR.opt === 'A') return PLAN_RULES.order[PR.plan] >= PLAN_RULES.order[rule.min];
  if (m === 'events') return !!PR.events;
  return true;
};
PR.locked = function (m) { return !PR.allows(m); };
PR.lockReason = function (m) {
  var r = PLAN_RULES.modules[m], n = r.label;
  if (PR.opt === 'A') return n + ' ' + are(m) + ' on ' + tier(r.min).name + '. ' + tier(PR.plan).name + ' covers ' + (PR.plan === 'basic' ? 'answering, hours, menu and FAQs.' : 'answering, reservations and ordering.');
  return n + ' are an add-on. Turn them on in Billing.';
};
PR.actionLabel = function (m) { return PR.opt === 'A' ? 'Upgrade to ' + tier(PLAN_RULES.modules[m].min).name : 'Add Private Events'; };
PR.unlock = function (m) {
  if (PR.opt === 'A') { PR.upgrade(PLAN_RULES.modules[m].min); } else { PR.setEvents(true); }
};
PR.upgrade = function (p) {
  PR.plan = p; PR.refresh();
  toast_(tier(p).name + ' plan on. ' + (p === 'basic' ? 'Reservations and ordering are locked.' : p === 'plus' ? 'Reservations and ordering are unlocked.' : 'Everything is unlocked.'));
};
PR.setEvents = function (b) { PR.events = !!b; PR.refresh(); toast_(b ? 'Private events added.' : 'Private events removed.'); };
PR.lockView = function (m) {
  var r = PLAN_RULES.modules[m];
  return '<div class="scroll"><div class="page"><div class="pr-lock" role="status"><span class="pr-eb">' + (PR.opt === 'A' ? 'ON ' + tier(r.min).name.toUpperCase() : 'ADD-ON') + '</span>' +
    '<h2>' + esc(r.label) + ' ' + are(m) + ' not in your plan.</h2><p>' + esc(PR.lockReason(m)) + '</p>' +
    '<div class="pr-lock-a">' + btn('p', PR.actionLabel(m), "PR.unlock('" + m + "')") + btn('s', 'See Plans', "PR.goBilling()") + '</div></div></div></div>';
};
PR.lockCard = function (x) {      // a locked card in Settings > Services (x = [key, label, description])
  return '<div class="svc-card pr-lc"><span class="pr-lk">' + lockIc() + '</span><div class="h2">' + esc(x[1]) + '</div><div class="fh">' + esc(PR.lockReason(x[0])) + '</div><div class="pr-lc-a">' + btn('p', PR.actionLabel(x[0]), "PR.unlock('" + x[0] + "')", 'sm') + '</div></div>';
};
PR.lockChip = function (k) { return '<span class="small muted">Locked. ' + esc(PR.actionLabel(k)) + ' in <button class="u-link" onclick="PR.goBilling()">Billing</button>.</span>'; };
PR.offTag = function (m) { return PR.locked(m) ? '<span class="bdg off">' + (PR.opt === 'A' ? tier(PLAN_RULES.modules[m].min).name : 'Add-on') + '</span>' : '<span class="bdg off">Off</span>'; };
PR.servicesExtra = function () {   // banner + the events row at the top of Settings > Services
  var out = '', lk = ['res', 'ord'].filter(PR.locked);
  if (lk.length) out += '<div class="pr-banner">' + lockIc() + '<div><b>' + lk.map(function (k) { return PLAN_RULES.modules[k].label; }).join(' and ') + ' ' + (lk.length > 1 ? 'are' : are(lk[0])) + ' locked.</b> ' + esc(PR.lockReason(lk[0])) + '</div>' + btn('p', PR.actionLabel(lk[0]), "PR.unlock('" + lk[0] + "')", 'sm') + '</div>';
  var ev = PR.allows('events');
  out += '<div class="pr-evt ' + (ev ? 'on' : '') + '"><div>' + (ev ? CK : lockIc()) + '</div><div><b>Private events</b><span>' + (ev ? 'On. The agent takes event and large-party inquiries and emails qualified leads to your events manager.' : esc(PR.lockReason('events'))) + '</span></div>' +
    (ev ? '' : btn('s', PR.actionLabel('events'), "PR.unlock('events')", 'sm')) + '</div>';
  return out;
};
function are(m) { return m === 'ord' ? 'is' : 'are'; }
function lockIc() { return '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="10" height="7" rx="2"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2"/></svg>'; }

/* ───────── option switching ───────── */
PR.set = function (o) { PR.opt = o; try { localStorage.setItem('tringg-pricing', o); } catch (e) {} PR.refresh(); };
PR.pick = function (p) { PR.plan = p; PR.refresh(); };
PR.setYearly = function (b) { PR.yearly = !!b; PR.refresh(); };
PR.setCap = function (v) {
  var n = Math.round(parseFloat(String(v).replace(/[^0-9.]/g, '')));
  if (!(n >= 1)) { toast_('Enter a cap of at least $1.'); PR.refresh(); return; }
  PR.cap = n; PR.refresh(); toast_('Monthly cap set to ' + money(n) + '.');
};
function repaint() {
  try { if (window.TS && TS.redraw) TS.redraw(); } catch (e) {}
  try { if (isDb()) { syncMods(); render(); } } catch (e) {}
}
PR.refresh = function () {      // a change made here: repaint, then tell the other screen
  repaint();
  try { parent.postMessage({ tringg: 'pricing-sync' }, '*'); } catch (e) {}
};
PR.goBilling = function () { try { TS.close(); S.route = 'settings'; S.set = 'billing'; render(); } catch (e) {} };

/* ───────── copy ───────── */
PR.head = function () {
  return { A: 'Pick a plan. Change it anytime.', B: 'Pay for what you use.', C: 'Pay when we book or take an order.' }[PR.opt];
};
function header(extra) {
  return '<div class="pr-h"><span class="pr-eb">BILLING</span><h1>' + PR.head() + '</h1><p>Per location. No contract. Cancel anytime.</p>' + (extra || '') + '</div>';
}
function enterprise() {
  return '<div class="pr-ent"><div><b>Enterprise</b><span>Running several outlets? Get a custom price.</span></div>' + btn('s', 'Talk to Us', "PR.talk()") + '</div>';
}
PR.talk = function () { toast_('Prototype: this opens the sales form.'); };

/* ───────── numbers behind the three options ───────── */
function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
var NAMES = ['Maria Lopez', 'Chris Donovan', 'Lisa Kowalski', 'Hannah Reyes', 'Dev Patel', 'Sam Okafor', 'Ana Ribeiro', 'Tom Becker', 'Grace Lin', 'Omar Haddad', 'Julia Moreau', 'Ben Carter', 'Nina Rossi', 'Luis Ortega', 'Priya Nair'];
var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function when(day, mins) { var d = new Date(); var h = Math.floor(mins / 60), m = mins % 60; return MON[d.getMonth()] + ' ' + day + ' · ' + ((h + 11) % 12 + 1) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM'); }
function cycleLabel() { var d = new Date(), e = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return MON[d.getMonth()] + ' 1 to ' + MON[d.getMonth()] + ' ' + e; }
var DATA = null;
function data() {
  if (DATA) return DATA;
  var r = rng(11), today = Math.max(3, new Date().getDate()), calls = [], outs = [], i;
  for (i = 0; i < 64; i++) {                       // option B: calls and billed minutes
    var spam = r() < 0.07, sec = spam ? 2 + Math.floor(r() * 7) : 28 + Math.floor(r() * r() * 300 + r() * 40);
    var day = 1 + Math.floor(r() * today), mins = 660 + Math.floor(r() * 600), kind = spam ? 'No answer or hang-up' : ['Order', 'Order', 'Reservation', 'Enquiry'][Math.floor(r() * 4)];
    calls.push({ day: day, mins: mins, num: '+1 (312) 555-0' + (100 + Math.floor(r() * 899)), sec: sec, kind: kind,
      billed: sec < PRICING_CONFIG.shortCallSeconds ? 0 : Math.ceil(sec / 60) });
  }
  calls.sort(function (a, b) { return b.day - a.day || b.mins - a.mins; });
  for (i = 0; i < 96; i++) {                       // option C: confirmed reservations and placed orders
    var isRes = r() < 0.4, d2 = 1 + Math.floor(r() * today);
    outs.push({ day: d2, mins: 660 + Math.floor(r() * 600), guest: NAMES[Math.floor(r() * NAMES.length)], type: isRes ? 'Reservation' : 'Order', id: isRes ? 'R-' + (3100 + i * 3) : '#' + (2000 + i) });
  }
  outs.sort(function (a, b) { return b.day - a.day || b.mins - a.mins; });
  return (DATA = { calls: calls, outs: outs });
}
PR.meter = function () {         // option B numbers
  var c = PRICING_CONFIG.B, L = locations(), d = data(), used = d.calls.reduce(function (a, x) { return a + x.billed; }, 0);
  var included = c.includedMinutes * L, over = Math.max(0, used - included), est = c.platformFee * L + over * c.perMinute + (PR.events ? c.eventsAddOn * L : 0);
  return { used: used, included: included, over: over, overCost: over * c.perMinute, fee: c.platformFee * L, addon: PR.events ? c.eventsAddOn * L : 0, est: est };
};
PR.outcomes = function () {      // option C numbers
  var c = PRICING_CONFIG.C, L = locations(), d = data(), res = d.outs.filter(function (x) { return x.type === 'Reservation'; }).length, ord = d.outs.length - res;
  var est = c.platformFee * L + (res + ord) * c.perOutcome + (PR.events ? c.eventsAddOn * L : 0);
  return { res: res, ord: ord, resCost: res * c.perOutcome, ordCost: ord * c.perOutcome, fee: c.platformFee * L, addon: PR.events ? c.eventsAddOn * L : 0, est: est };
};
function capState(est) {
  var cap = PR.cap || PRICING_CONFIG.cap.default * locations(), pct = est / cap, a = PRICING_CONFIG.cap.alerts;
  return { cap: cap, pct: pct, billed: Math.min(est, cap), level: pct >= a[1] ? 2 : pct >= a[0] ? 1 : 0 };
}

/* ───────── option A: tier cards ───────── */
function tierFeatures(p, onlyNew) {
  var ord = PLAN_RULES.order, base = p === 'basic' ? null : (p === 'plus' ? 'basic' : 'plus');
  return PLAN_RULES.features.filter(function (f) {
    if (f.no && p !== 'premium') return false;
    return onlyNew ? f.min === p : ord[f.min] <= ord[p];
  });
}
function tierCard(p, mode) {   // mode 'page' = billing grid card, 'row' = compact row for the go-live panel
  var t = tier(p), price = tierPrice(p), sel = PR.plan === p, pop = !!t.popular;
  var feats = tierFeatures(p, true), lead = p === 'basic' ? '' : '<li class="pr-ev">Everything in ' + tier(p === 'plus' ? 'basic' : 'plus').name + ', plus</li>';
  var list = '<ul class="pr-ul">' + lead + feats.map(function (f) { return '<li>' + CK + '<span>' + esc(f.label) + '</span></li>'; }).join('') + '</ul>';
  var yr = PR.yearly ? '<small>' + money(t.monthly) + ' monthly</small>' : '';
  if (mode === 'row') {
    return '<button class="pr-row ' + (sel ? 'on ' : '') + (pop ? 'pop' : '') + '" onclick="PR.pick(\'' + p + '\')" aria-pressed="' + sel + '">' +
      '<span class="pr-rd">' + (sel ? CK : '') + '</span><span class="pr-rm"><b>' + t.name + '</b>' + (pop ? '<em class="pr-tag">MOST POPULAR</em>' : '') + '<span>' + esc(t.tag) + '</span></span>' +
      '<span class="pr-rp"><b>' + money(price) + '</b><small>/ mo</small></span></button>';
  }
  var cta = sel ? '<button class="' + (isDb() ? 'btn btn-line' : 'ts-btn line') + '" disabled>Current Plan</button>' : btn(pop ? 'p' : 's', (PLAN_RULES.order[p] > PLAN_RULES.order[PR.plan] ? 'Upgrade to ' : 'Switch to ') + t.name, "PR.upgrade('" + p + "')");
  return '<div class="pr-card ' + (pop ? 'pop ' : '') + (sel ? 'cur' : '') + '"><div class="pr-ct"><span class="pr-tg">' + t.name.toUpperCase() + '</span>' + (pop ? '<em class="pr-tag">MOST POPULAR</em>' : '') + '</div>' +
    '<div class="pr-pr"><b>' + money(price) + '</b><span>/ mo per location</span></div>' + yr + '<p class="pr-tl">' + esc(t.tag) + '</p>' + cta + list + '</div>';
}
function yearToggle() {
  var off = Math.round(PRICING_CONFIG.A.yearlyDiscount * 100);
  return '<div class="pr-seg" role="group" aria-label="Billing period"><button class="' + (PR.yearly ? '' : 'on') + '" onclick="PR.setYearly(false)">Monthly</button><button class="' + (PR.yearly ? 'on' : '') + '" onclick="PR.setYearly(true)">Yearly <em>Save ' + off + '%</em></button></div>';
}

/* ───────── go-live panel body (onboarding + dashboard share it) ───────── */
PR.pickerHTML = function (N) {
  var o = PR.opt, c = PRICING_CONFIG, h = '';
  if (o === 'A') {
    h = '<div class="pr-pk"><div class="pr-pk-h"><b>Pick a plan.</b>' + yearToggle() + '</div>' + ['basic', 'plus', 'premium'].map(function (p) { return tierCard(p, 'row'); }).join('') +
      '<p class="pr-fine">Per location. Unlimited minutes. No contract. Cancel anytime.</p></div>';
  } else if (o === 'B') {
    h = '<div class="pr-pk"><div class="pr-pk-h"><b>Pay for what you use.</b></div><div class="pr-one"><div class="pr-pr"><b>' + money(c.B.platformFee) + '</b><span>/ month per location</span></div>' +
      '<p>Includes ' + c.B.includedMinutes + ' minutes. Then ' + money(c.B.perMinute).replace(/^\$0\./, '$0.') + ' a minute, charged at the end of the month.</p>' + includeList(true) + addonRow() +
      '<p class="pr-fine">You set a monthly spending cap. Calls keep being answered if you reach it.</p></div></div>';
  } else {
    h = '<div class="pr-pk"><div class="pr-pk-h"><b>Pay when we book or take an order.</b></div><div class="pr-one"><div class="pr-pr"><b>' + money(c.C.platformFee) + '</b><span>/ month per location</span></div>' +
      '<p>Covers unlimited inquiry calls and minutes. Then ' + money(c.C.perOutcome) + ' for each reservation or order Tringg creates.</p>' + includeList(true) + addonRow() +
      '<p class="pr-fine">You set a monthly spending cap. Calls keep being answered if you reach it.</p></div></div>';
  }
  return h + '<div class="pr-ent mini"><span>Running several outlets? Get a custom price.</span><button class="ts-link" onclick="PR.talk()">Talk to Us</button></div>';
};
function includeList(short) {
  var f = PLAN_RULES.features.filter(function (x) { return !x.addon && !x.no && (short ? ['res', 'ord', 'enq', 'txt', 'pay', 'hol'].indexOf(x.id) >= 0 : true); });
  return '<ul class="pr-ul two">' + f.map(function (x) { return '<li>' + CK + '<span>' + esc(x.label) + '</span></li>'; }).join('') + '</ul>';
}
function addonRow() {
  var c = PRICING_CONFIG[PR.opt];
  return '<button class="pr-add ' + (PR.events ? 'on' : '') + '" onclick="PR.setEvents(' + (!PR.events) + ')" aria-pressed="' + !!PR.events + '"><span class="pr-sw"><i></i></span><span><b>Private events</b><small>Event and large-party inquiries, deposit rules, tour requests and event leads. ' + money(c.eventsAddOn) + ' / month</small></span></button>';
}

/* ───────── checkout ───────── */
PR.checkoutData = function () {
  var L = locations(), o = PR.opt, c = PRICING_CONFIG, e = '';
  if (o === 'A') {
    var t = tier(), per = tierPrice(), yr = PR.yearly, due = yr ? per * 12 * L : per * L;
    return { due: due.toLocaleString('en-US') + '.00', main: due.toLocaleString('en-US') + '.00', label: t.name, per: yr ? 'per year' : 'per month', title: 'Tringg ' + t.name,
      sub: L + ' location' + (L > 1 ? 's' : '') + ' · billed ' + (yr ? 'yearly (' + money(per) + ' a month)' : 'monthly'), extra: '' };
  }
  var fee = c[o].platformFee * L, add = PR.events ? c[o].eventsAddOn * L : 0;
  e = add ? '<div class="co-item"><span class="co-ic"></span><div><b>Private events</b><span>Add-on · billed monthly</span></div><em>$' + add + '.00</em></div>' : '';
  var note = o === 'B' ? 'Minutes beyond ' + c.B.includedMinutes + ' are billed at ' + money(c.B.perMinute) + ' each at the end of the month.' : 'Each reservation or order Tringg creates is billed at ' + money(c.C.perOutcome) + ' at the end of the month.';
  return { due: (fee + add).toLocaleString('en-US') + '.00', main: fee.toLocaleString('en-US') + '.00', label: o === 'B' ? 'Metered' : 'Per outcome', per: 'per month', title: 'Tringg platform fee',
    sub: L + ' location' + (L > 1 ? 's' : '') + ' · billed monthly. ' + note, extra: e };
};
PR.modalText = function (n) {
  var d = PR.checkoutData();
  return n + ' location' + (n > 1 ? 's' : '') + ' on ' + d.label + '. ' + d.title + ': $' + d.due + ' ' + d.per + '. Nothing is billed until you subscribe, and you can cancel any time.';
};

/* ───────── billing page (Settings › Billing) ───────── */
function rulesTable() {
  var o = PR.opt, cols = o === 'A' ? ['basic', 'plus', 'premium'] : [null];
  var head = '<tr><th>What your plan includes</th>' + (o === 'A' ? cols.map(function (p) { return '<th class="' + (p === PR.plan ? 'cur' : '') + '">' + tier(p).name + '</th>'; }).join('') : '<th>Your plan</th>') + '</tr>';
  var rows = PLAN_RULES.features.map(function (f) {
    var cells;
    if (o === 'A') cells = cols.map(function (p) { return '<td class="' + (p === PR.plan ? 'cur' : '') + '">' + (PLAN_RULES.order[p] >= PLAN_RULES.order[f.min] ? CK : '<span class="muted">—</span>') + '</td>'; }).join('');
    else cells = '<td>' + (f.no ? '<span class="muted">Not offered</span>' : f.addon ? (PR.events ? CK : '<span class="pr-pl">Add-on</span>') : CK) + '</td>';
    return '<tr><td>' + esc(f.label) + '</td>' + cells + '</tr>';
  });
  var minutes = '<tr><td>Minutes</td>' + (o === 'A' ? cols.map(function (p) { return '<td class="' + (p === PR.plan ? 'cur' : '') + '">Unlimited</td>'; }).join('') : '<td>' + esc(PLAN_RULES.usage[o]) + '</td>') + '</tr>';
  var price = '<tr class="pr-pt"><td>Price per location</td>' + (o === 'A' ? cols.map(function (p) { return '<td class="' + (p === PR.plan ? 'cur' : '') + '"><b>' + money(tierPrice(p)) + '</b> / mo</td>'; }).join('') : '<td><b>' + money(PRICING_CONFIG[o].platformFee) + '</b> / mo' + (o === 'C' ? ' + ' + money(PRICING_CONFIG.C.perOutcome) + ' per booking' : ' + usage') + '</td>') + '</tr>';
  return '<div class="scard pr-sc"><div class="tblw"><table class="tbl pr-tbl"><thead>' + head + '</thead><tbody>' + price + minutes + rows.join('') + '</tbody></table></div></div>';
}
function capCard(est) {
  var s = capState(est), a = PRICING_CONFIG.cap.alerts, msg = '';
  if (s.level === 2) msg = '<div class="pr-al bad">' + lockIc() + '<div><b>You reached your cap.</b> Billing stops at ' + money(s.cap) + ' this cycle. Calls are still answered. We emailed you.</div></div>';
  else if (s.level === 1) msg = '<div class="pr-al warn">' + lockIc() + '<div><b>You used ' + Math.round(s.pct * 100) + '% of your cap.</b> We emailed you at 80%. Calls are still answered if you reach it.</div></div>';
  return '<div class="scard pr-sc"><div class="pr-cap"><div><div class="eyebrow">MONTHLY SPENDING CAP</div><p class="small muted" style="margin:6px 0 0">Calls keep being answered. Billing stops at the cap. We alert you at ' + Math.round(a[0] * 100) + '% and ' + Math.round(a[1] * 100) + '%.</p></div>' +
    '<label class="pr-capi"><span>$</span><input id="pr-cap" inputmode="numeric" value="' + s.cap + '" aria-label="Monthly spending cap in dollars" onkeydown="if(event.key===\'Enter\')PR.setCap(this.value)"></label>' +
    btn('s', 'Save Cap', "PR.setCap(document.getElementById('pr-cap').value)", 'sm') + '</div>' +
    '<div class="pr-bar" role="img" aria-label="' + Math.round(s.pct * 100) + ' percent of cap"><i style="width:' + Math.min(100, s.pct * 100) + '%" class="' + (s.level === 2 ? 'bad' : s.level === 1 ? 'warn' : '') + '"></i></div>' +
    '<div class="pr-barl"><span>Estimated bill ' + money(Math.round(est * 100) / 100) + '</span><span>Cap ' + money(s.cap) + '</span></div>' + msg + '</div>';
}
function planA() {
  var t = tier(), L = locations(), per = tierPrice(), yr = PR.yearly;
  return header() + '<div class="scard pr-sc pr-cur"><div class="pr-cur-t"><div><div class="eyebrow">YOUR PLAN</div><div class="pr-cur-n"><b>' + t.name + '</b> ' + (DB_subscribed() ? '<span class="pill p-green">Active</span>' : '<span class="pill p-amber">Not subscribed</span>') + '</div>' +
    '<p class="small muted" style="margin:4px 0 0">' + money(per) + ' a month per location' + (yr ? ', billed yearly (' + money(per * 12) + ')' : '') + ' · ' + L + ' location' + (L > 1 ? 's' : '') + ' · unlimited minutes</p></div>' + yearToggle() + '</div></div>' +
    '<div class="pr-grid">' + ['basic', 'plus', 'premium'].map(function (p) { return tierCard(p, 'page'); }).join('') + '</div>' + enterprise() + rulesTable();
}
function DB_subscribed() { try { return !!(DB.subscribed || (TS.get && TS.get().sub)); } catch (e) { return false; } }
function callRows(all) {
  var cs = data().calls, show = all ? cs : cs.slice(0, 8);
  return '<div class="tblw"><table class="tbl pr-tbl"><thead><tr><th>When</th><th>Caller</th><th>Type</th><th>Duration</th><th class="r">Billed</th></tr></thead><tbody>' + show.map(function (c) {
    var dur = Math.floor(c.sec / 60) + ':' + (c.sec % 60 < 10 ? '0' : '') + (c.sec % 60);
    return '<tr><td>' + when(c.day, c.mins) + '</td><td>' + c.num + '</td><td>' + c.kind + '</td><td>' + dur + '</td><td class="r">' + (c.billed ? c.billed + ' min' : '<span class="pr-pl">Not billed</span>') + '</td></tr>';
  }).join('') + '</tbody></table></div>' + (all || cs.length <= 8 ? '' : '<button class="u-link" style="margin-top:10px" onclick="PR.more=true;PR.refresh()">Show all ' + cs.length + ' calls</button>');
}
function planB() {
  var m = PR.meter(), c = PRICING_CONFIG.B, pct = Math.min(100, m.used / m.included * 100), cs = capState(m.est);
  return header() + '<div class="scard pr-sc"><div class="pr-cur-t"><div><div class="eyebrow">USAGE · ' + cycleLabel().toUpperCase() + '</div><div class="pr-use"><b>' + m.used + '</b><span> of ' + m.included + ' included minutes used</span></div></div>' +
    '<div class="pr-est"><small>ESTIMATED MONTH-END BILL</small><b>' + money(Math.round(cs.billed * 100) / 100) + '</b></div></div>' +
    '<div class="pr-bar"><i style="width:' + pct + '%"></i></div><div class="pr-barl"><span>0</span><span>' + m.included + ' min included</span></div>' +
    '<table class="tbl pr-tbl pr-sum"><tbody><tr><td>Platform fee (includes ' + c.includedMinutes + ' minutes)</td><td class="r">' + money(m.fee) + '</td></tr>' +
    '<tr><td>' + m.over + ' extra minute' + (m.over === 1 ? '' : 's') + ' × ' + money(c.perMinute).replace(/^\$0\./, '$0.') + '</td><td class="r">' + money(Math.round(m.overCost * 100) / 100) + '</td></tr>' +
    (m.addon ? '<tr><td>Private events add-on</td><td class="r">' + money(m.addon) + '</td></tr>' : '') +
    '<tr class="tot"><td>Estimated total</td><td class="r">' + money(Math.round(m.est * 100) / 100) + '</td></tr></tbody></table>' +
    '<p class="small muted" style="margin:12px 0 0">Minutes are rounded up per call. Usage updates once a day. Charged to the card on file at the end of the cycle.</p></div>' +
    capCard(m.est) + '<div class="scard pr-sc"><div class="eyebrow">ADD-ONS</div>' + addonRow() + '</div>' +
    '<div class="scard pr-sc"><div class="eyebrow" style="margin-bottom:10px">CALL HISTORY</div>' + callRows(!!PR.more) + '</div>' + enterprise() + rulesTable();
}
function outRows(all) {
  var os = data().outs, show = all ? os : os.slice(0, 10);
  return '<div class="tblw"><table class="tbl pr-tbl"><thead><tr><th>Date</th><th>Guest</th><th>Type</th><th>ID</th><th class="r">Billed</th></tr></thead><tbody>' + show.map(function (x) {
    return '<tr><td>' + when(x.day, x.mins) + '</td><td>' + esc(x.guest) + '</td><td>' + x.type + '</td><td>' + x.id + '</td><td class="r">' + money(PER_OUTCOME_RATE) + '</td></tr>';
  }).join('') + '</tbody></table></div>' + (all || os.length <= 10 ? '' : '<button class="u-link" style="margin-top:10px" onclick="PR.more=true;PR.refresh()">Show all ' + os.length + ' billed bookings</button>');
}
function planC() {
  var m = PR.outcomes(), c = PRICING_CONFIG.C, cs = capState(m.est);
  return header() + '<div class="scard pr-sc"><div class="pr-cur-t"><div><div class="eyebrow">THIS CYCLE · ' + cycleLabel().toUpperCase() + '</div><p class="pr-val">You pay when Tringg books a table or takes an order.</p></div>' +
    '<div class="pr-est"><small>ESTIMATED TOTAL</small><b>' + money(Math.round(cs.billed * 100) / 100) + '</b></div></div>' +
    '<table class="tbl pr-tbl pr-sum"><tbody><tr><td>Platform fee (unlimited inquiry calls and minutes)</td><td class="r">' + money(m.fee) + '</td></tr>' +
    '<tr><td>' + m.res + ' reservations × ' + money(c.perOutcome) + '</td><td class="r">' + money(m.resCost) + '</td></tr>' +
    '<tr><td>' + m.ord + ' orders × ' + money(c.perOutcome) + '</td><td class="r">' + money(m.ordCost) + '</td></tr>' +
    (m.addon ? '<tr><td>Private events add-on</td><td class="r">' + money(m.addon) + '</td></tr>' : '') +
    '<tr class="tot"><td>Estimated total</td><td class="r">' + money(m.est) + '</td></tr></tbody></table>' +
    '<p class="small muted" style="margin:12px 0 0">We count a booking only when a reservation is confirmed or an order is placed with a real ID. Charged to the card on file at the end of the cycle.</p></div>' +
    /* OPEN QUESTION for Puneet: is a reservation that is later cancelled still billed? Prototype bills it (counted when confirmed). */
    capCard(m.est) + '<div class="scard pr-sc"><div class="eyebrow">ADD-ONS</div>' + addonRow() + '</div>' +
    '<div class="scard pr-sc"><div class="eyebrow" style="margin-bottom:10px">BILLED BOOKINGS</div>' + outRows(!!PR.more) + '</div>' + enterprise() + rulesTable();
}
PR.billingPage = function () {
  return '<div class="pr-bp">' + (PR.opt === 'A' ? planA() : PR.opt === 'B' ? planB() : planC()) + '</div>';
};

/* ───────── prototype side-panel row: pick the plan or the add-on without opening Billing ───────── */
PR.protoHTML = function () {
  if (PR.opt === 'A') return '<div class="proto"><div class="proto-l">Plan (internal)</div><div class="proto-seg" style="grid-template-columns:repeat(3,1fr)">' +
    ['basic', 'plus', 'premium'].map(function (p) { return '<button class="' + (PR.plan === p ? 'on' : '') + '" onclick="PR.pick(\'' + p + '\')">' + tier(p).name + '</button>'; }).join('') + '</div></div>';
  return '<div class="proto"><div class="proto-l">Events add-on (internal)</div><div class="proto-seg" style="grid-template-columns:repeat(2,1fr)"><button class="' + (!PR.events ? 'on' : '') + '" onclick="PR.setEvents(false)">Off</button><button class="' + (PR.events ? 'on' : '') + '" onclick="PR.setEvents(true)">On</button></div></div>';
};

/* ───────── messages from the wrapper's "Internal: pricing option" switcher ───────── */
window.addEventListener('message', function (e) {
  var m = e.data; if (!m || m.tringg !== 'pricing') return;
  PR.more = false; repaint();
});
})();
