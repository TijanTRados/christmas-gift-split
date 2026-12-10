# CLAUDE.md: Christmas Gift Split

Context for Claude Code. Read this first.

## What this is
A small web app for a big family that shares the cost of Christmas presents. Each gift has a price, who it's for, who paid, and who chips in. The app works out **who owes whom in the fewest transfers**. Family members open a plain link, pick their name, and see their own payments. The organiser (admin) sees and manages everything.

Live: Netlify, auto-deploys on push to `main`. Repo: `TijanTRados/christmas-gift-split` (public, so **never commit secrets or family data**).

## How I like to work
- I'm Tijan, a C# / ASP.NET MVC dev learning modern web. **Pair-program with me**: explain the plan, let me write or approve the code, keep changes small and reviewable.
- Use emojis and keep the tone upbeat 🎄
- After changes: tell me exactly what to test, then I commit and push.

## Stack and layout
```
public/index.html        ← the whole app: HTML + CSS + vanilla JS in one file, no framework
public/config.js         ← GENERATED at build time, gitignored, never commit
scripts/make-config.mjs  ← Netlify build step: env vars → public/config.js
netlify.toml             ← build command + publish dir "public"
firestore.rules          ← only the doc gifts/state is readable/writable, everything else locked
.env.example             ← names of env vars
seed.json                ← LOCAL ONLY, gitignored: family gift data backup for import
```
- Firebase **compat** SDK 10.12.2 from gstatic (`firebase.firestore().doc('gifts/state')`, `onSnapshot`, `set`).
- Fonts: Young Serif (titles) + Inter (body) via Google Fonts.

## Config and admin
- Netlify env vars: `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`, `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, `ADMIN_CODE`.
- `make-config.mjs` writes `window.APP_CONFIG = { firebase: {...}, adminHash }`. Only the **SHA-256 of ADMIN_CODE** ships.
- Admin: open `/?admin=CODE` once. The page hashes it and compares it to `adminHash`, remembers it in `localStorage['xmas-admin-hash']`, and strips the query. `?admin=off` logs out (and turns off the localhost auto-admin so you can test the family view; any other `?admin=` turns it back on).
- Changing an env var needs **Deploys → Trigger deploy**.
- No config (or no network) → "local mode": state saved in `localStorage['xmas-gift-split']` only.

## Data model (one Firestore doc: `gifts/state`)
```js
{
  people:   ["Name", ...],
  settleVia: "",                 // "" = fewest transfers, or a person's name = everyone settles through them
  gifts: [{
    id, item, for, price,        // price in euros (number)
    payer,                       // person name
    split: ["Name", ...],        // who chips in, one entry per share: ["Lena","Lena","Saša"] = Lena pays 2 of 3 shares
    status: "idea" | "planned" | "ordered",   // UI: Speculation / Not ordered yet / Ordered
    link,                        // shop URL, https only rendered as a link
    included,                    // false = excluded from all totals (card shown faded)
    estimate,                    // true = price prediction, pink card
    hideFrom: ["Name", ...]      // those viewers see a "Secret gift for X" card instead
  }],
  payments: [{ id, from, to, amount, date }], // money already handed over
  links: { "Name": "token" },  // personal links ?k=token (see below)
  households: [{ id, members: ["Name", ...], name }]  // a person is in at most one; only for adding up, settling stays per person
}
```
- Whole doc is written with `ref.set(S)` (debounced 350ms). Last write wins. Fine for family scale.
- `norm()` deep-clones and sanitises incoming data (snapshot data can be frozen).

## Key logic (all in `public/index.html`)
- `compute()`: per person paid / share / net (cents). Payments adjust net. Settlement = exact pairs first, then greedy largest-debtor → largest-creditor (≤ n-1 transfers), or hub mode via `settleVia`. Non-admin viewers only see transfers involving themselves. **All gifts count for everyone**, even hidden ones, so numbers agree across viewers.
- `visible(g)`: admin view sees all; otherwise hidden if the viewer is in `g.hideFrom`.
- Viewer: `me` (localStorage `xmas-me`), admin can "Preview as" anyone (`previewAs`).
- Personal links: `?k=token` is stored in `localStorage['xmas-key']`; `keyName()` maps it to a person via `S.links` and locks the page to them. Once any link exists, a visitor without a valid key gets the gate screen instead of the name picker. Resolved at the top of `render()`, before `compute()`. Honour-system privacy only: the whole doc is still readable.
- Final prices: amounts are final when every counted gift (`included !== false`) is `ordered`. Until then: disclaimer, no "Paid" buttons, "Who owes whom" collapsed. `oweOpen` (null = automatic, true/false = toggled by hand) overrides it.
- Gifts per person: `perHtml()` groups by the free-text `for`. A non-admin viewer's own rows become one "surprise" row, always last and left out of the max.
- Households: `byHome(people)` groups names; used by the "By household" table and `homeHtml(g)` on cards. The editor (`#homes`) only rebuilds on a full render.
- Shares: chips are `shareChip()`; `data-inc` adds one share, `data-dec` removes one (`lastIndexOf` + splice).
- `render(full=true|false)`: **important**. Field edits call `save(false)`, which only patches card footers and list summaries and does NOT rebuild the cards. A full rebuild on blur wiped the next tap (an old bug). Keep that pattern.
- Views: grid (`card()`) and list (`row()` = summary button + expandable `card()`), stored in `localStorage['xmas-view']`.
- Sorting: `sorted()`, choice in `localStorage['xmas-sort']` (default `name`). The order is frozen until sort/view/language/viewer changes, so cards don't jump while being edited; new gifts go on top. Secret gifts sort by what the viewer sees.
- Search and filters: `F = {q, status[], person, forWho, hideOff}` (recipient = chips, involving = dropdown); `matches(g)`; accent-insensitive `fold()`.
- i18n: `T.en` / `T.hr` dictionaries, `t(key, ...args)`, static text via `data-i` / `data-ip` attributes, `Intl.NumberFormat` for € (hr-HR → `21,49 €`). Language in `localStorage['xmas-lang']`, defaults to hr if the browser is Croatian. **Every new UI string needs both languages.** Croatian plural: 1 osoba, 2–4 osobe, 5+ osoba.
- Notes and messages go through `note(key, ...args)` so they re-translate on language switch.
- Security: everything from data is escaped with `esc()` before joining HTML strings. Keep it that way.

## Design rules (Emil Kowalski-style)
- Pine `#1c4a37`, cranberry `#d0383e`, soft greens. Light and dark via `light-dark()`.
- Easing: `--ease-out: cubic-bezier(.23,1,.32,1)`, `--ease-io: cubic-bezier(.77,0,.175,1)`. UI animations ≤ 300ms, animate transform and opacity only, never from `scale(0)`.
- Buttons: `scale(.97)` on `:active`. Hover only inside `@media (hover:hover) and (pointer:fine)`.
- Compact sizing (last block of the festive layer): about 34–40px controls, 16px inputs on phones (no iOS zoom), respect `prefers-reduced-motion`.
- Flags are inline SVG (Windows doesn't render flag emojis).

## Local dev
```bash
cp .env.example .env      # fill in values
export $(cat .env | xargs) && node scripts/make-config.mjs
npx serve public          # http://localhost:3000
```
Admin locally: `http://localhost:3000/?admin=YOUR_CODE`. No config on localhost → local mode, and you're admin automatically.
**Test data:** in local mode the empty list shows an Import box: paste the contents of `seed.json` (project root, gitignored) and tap Import. It's stored in this browser's localStorage. To reset, clear `xmas-gift-split` in DevTools → Application → Local Storage.

## Backlog / ideas
- [ ] Swipe a list row to mark a gift "Ordered"
- [ ] "Saved · Undo" toast, especially for delete
- [ ] Small 🎉 when a person's balance reaches zero
- [ ] Per-person stats ("You spend €X this Christmas")
- [ ] Real privacy: one shared family login (Firebase Auth email/password) + rules `request.auth != null`
- [ ] Split `index.html` into css/js files once it grows (optional; single file keeps deploys trivial)

## Known trade-offs
- Anyone with the link can read and edit (honour system). Hidden gifts are hidden in the UI, not cryptographically.
- Whole-doc writes: two people editing the same second can overwrite each other.
