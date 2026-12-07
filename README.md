# 🎄 Christmas Gift Split

A tiny web app for a big family that shares the cost of Christmas presents.
Pick who chips in on each gift, who paid, and the app works out **who owes whom in the fewest transfers**.

## Features
- Gift cards with price, recipient, payer, status (speculation / not ordered / ordered) and shop link
- Tap names to choose who chips in; per-person share updates live
- Settle-up in the fewest transfers, or everything routed through one person
- "Who are you?" view: each person sees their own payments
- Secret gifts: hide a gift's name from its recipient, while keeping the maths correct
- Real-time sync for everyone via Firebase Firestore
- Single HTML file, no framework, no build step beyond writing the config

## Stack
Vanilla HTML/CSS/JS · Firebase Firestore (compat SDK) · Netlify

## Setup
1. Create a Firebase project with a Firestore database and publish `firestore.rules`.
2. Register a Web app in Firebase and note its config values.
3. On Netlify, import this repo and set these environment variables:
   `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_STORAGE_BUCKET`,
   `FIREBASE_MESSAGING_SENDER_ID`, `FIREBASE_APP_ID`, `ADMIN_CODE`.
4. Deploy, then open `/?admin=YOUR_ADMIN_CODE` once on your device to unlock admin tools.

## Local development
```bash
cp .env.example .env   # fill in values
export $(cat .env | xargs) && node scripts/make-config.mjs
npx serve public
```
