# Live deployment verification

Verified December 10, 2026 against https://drip-room-declan.onrender.com, deployed commit `f62640f`.

## Passed on the live server

- HTTPS health endpoint returned 200 with `ready: true`, after Atlas connection and model initialization.
- Signup succeeded; session cookie uses Secure, HttpOnly and SameSite=Lax.
- Unauthenticated wardrobe access returned 401.
- Photo upload succeeded; the owner could read it, another account received 404, and an unauthenticated request received 401.
- Clothing and outfit snapshots persisted across new requests and logout/login.
- A second account could not read the first account's wardrobe.
- Stale-revision saves returned 409; edits saved correctly.
- Invalid photo bytes were rejected. An oversized unprocessed photo returned 413, as expected; the app normally resizes photos before upload.
- Test clothing/outfits were removed and test sessions signed out after verification.
- Home, wardrobe, search and outfit builder worked in the browser; search reduced seven pieces to the matching jeans. Four example outfits were added to the browser's device demo.
- Refreshing `/wardrobe` and `/builder` returned the SPA successfully.
- Public images loaded. Manifest with icons and service worker returned 200.

## Scope and remaining manual checks

API checks used generated verification credentials, not the owner's personal login. Six empty verification accounts remain from the check runs; no personal information or customer data was used. The uploaded verification image is unreferenced and expires automatically.

A physical second phone, actual PWA installation, and full offline browser behavior have not been verified in this deployment session. Existing automated tests cover related frontend and cache behavior. Device demo data is local to its browser; cross-device saving requires signing into an account.

Render's free plan sleeps when inactive. Allow startup time before a class presentation. No GAP submission was made.
