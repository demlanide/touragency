# Five Stans, globalnomad.tours

A flying carpet over Kazakhstan, Kyrgyzstan, Uzbekistan, Tajikistan and Turkmenistan. None of the trips on it runs yet: the site finds out which ones people would go on.

## What is where

- `site/` is the whole front end: plain HTML and scripts, no bundler. `m/` holds the 3D models and `t/` their textures, loaded piece by piece.
- `site/data.js` holds the trip ideas, prices and seasons; `site/booking.js` the catalogue, loom and form.
- `content/guides.mjs` holds the travel guides (`/almaty/things-to-do/` and the rest).
- `server/` serves `dist/` and the API, `lib/leads.js` decides what gets stored.

## Run it

```
npm install
npm run build
cp .env.example .env   # fill in MONGODB_URI and ADMIN_TOKEN
npm start              # http://localhost:3001
npm test
```

## The answers

- `POST /api/leads` saves a person's answer to the `leads` collection (the old site used the same one; new answers have `source: "five-stans"`).
- `POST /api/interest` counts page loads and opened trips per day in `interest`. No ids, cookies or addresses are kept.
- `/admin/` shows both and gives a CSV. It needs `ADMIN_TOKEN` in the server's environment.

## Deploy

A push to `main` builds `ghcr.io/demlanide/touragency:latest`. The container listens on 3001 and needs `MONGODB_URI`, `MONGODB_DB` and `ADMIN_TOKEN`.
