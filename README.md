# Drip Room

Your closet. Your style. A responsive React wardrobe app with a lime/forest visual direction from the Project 3 Task 1/2 proposal.

## Features completed

- Clothing create, read, edit and delete; drag-and-drop or file-picker photos; category and style filtering, text search and colour selection.
- Outfit builder with a required top/bottom/shoes and optional outerwear/accessory. Save, edit, cancel or remove named outfit snapshots; four editable examples and sourced sample clothing.
- Signup, login and logout; salted scrypt password hashing; MongoDB-backed sessions and HttpOnly cookies; CSRF, request validation, rate limits and account ownership checks.
- Private MongoDB storage for wardrobes, outfits and resized JPEG photos. A signed-in account works across devices when connected to the same deployed server.
- Separate device demo with explicit import into an account. Old demo content is not silently mixed into a private wardrobe.
- Installable PWA assets, update notification and public offline app shell. Private API responses and account photos are never stored in the service-worker cache.
- SASS responsive styling, reduced-motion support, labelled forms, keyboard focus and live save/error notices.
- Automated frontend, real MongoDB API/security tests, PWA cache checks, clean dependency audits and GitHub Actions checks.

## Run locally

Requires Node 24 and a running local MongoDB service.

```sh
npm ci --prefix client --include=dev
npm ci --prefix server
npm run build --prefix client
cp server/.env.example server/.env
```

Edit `server/.env`: set a random SESSION_SECRET with at least 32 characters. Do not commit the real file. Defaults use `mongodb://127.0.0.1:27017/drip_room` and `http://127.0.0.1:3008`.

```sh
cd server
npm start
```

Open http://127.0.0.1:3008. For frontend editing, run `npm start --prefix client` from the repository root; Vite proxies API calls to port 3008. Production output is `client/build` and is served by Express.

## Verify

From the repository root, with local MongoDB available:

```sh
npm test --prefix client
npm test --prefix server
npm run build --prefix client
node client/scripts/test-pwa.cjs
npm audit --prefix client
npm audit --prefix server --omit=dev
```

Backend tests create and remove isolated `drip_api_test_*` and `drip_models_test_*` databases. They never create a real user account. They cover hashed passwords, cookies, login/logout, CSRF, cross-origin rejection, ownership isolation, revision conflicts, validation, image decoding/resizing and private photo access. Frontend checks include account switching and authenticated saves in addition to clothing/photo behaviour.

## Photo and storage behaviour

Choose JPG, PNG or WebP up to 20 MB. The browser reduces photos to at most 1000 pixels and the server validates/re-encodes account uploads. HEIC should be exported as JPG first. Account image bytes are stored in MongoDB; sample photos are bundled files with provenance in [SAMPLE-PHOTOS.md](SAMPLE-PHOTOS.md). No filesystem upload directory or paid image service is required.

The device demo stays in this browser and can run offline once the app shell is cached. Account changes require a connection; failed saves leave the previous state intact. Concurrent tab changes return a conflict instead of overwriting newer data. Saved outfits retain clothing snapshots: removing a wardrobe item does not delete the saved look; editing requires replacement pieces if the original is missing.

## Assignment readiness

The implementation has been checked against the original Project 3 assignment. See [COMPLETION.md](COMPLETION.md) for the requirement-by-requirement evidence and remaining manual-test limits, and [SUBMISSION.md](SUBMISSION.md) for the two submission links and presentation steps. Final GAP submission remains outstanding.

## Deployment and submission status

Live app: https://drip-room-declan.onrender.com

Deployed on Render's free Node service with a dedicated free MongoDB Atlas cluster on December 10, 2026. HTTPS and Secure session cookies are enabled. Atlas permits the two Render Oregon outbound ranges; the app database user has read/write access only to `drip_room`. Credentials remain in Render's private environment settings.

Live checks passed for database readiness, signup, secure session cookies, login/logout, persistent wardrobe/outfit saves, photo upload and private ownership, account isolation, conflict detection, editing, invalid image rejection, nested-route refreshes, image loading, manifest and service-worker delivery. See [LIVE-VERIFICATION.md](LIVE-VERIFICATION.md) for scope and limits.

Render's free instance sleeps when inactive, so the first request may take around a minute. Subsequent requests run normally. [DEPLOYMENT.md](DEPLOYMENT.md) documents configuration and maintenance.

Submission links are the public GitHub repository https://github.com/Declan-101/drip-room and the live URL above. No GAP submission has been performed.

Optional future improvements include password recovery/email verification, broader image formats and advanced outfit recommendations. These are separate from the requested class feature set.
