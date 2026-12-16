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


## Physical iPhone checks — December 10, 2026

Tested the live site in Safari through iPhone Mirroring.

- Passed: home and wardrobe render at phone width; navigation and search work (jeans returns 1 of 7 pieces).
- Passed: Choose photo opens the native Photo Library / Take Photo / Choose File menu. No private photo was selected or uploaded.
- Found and fixed: inherited 11px form text triggered Safari focus zoom and cropped the form. Mobile inputs/selects now use 16px. Build passed, commit a495ea0 pushed, and Render deployment dep-dcdio0tg1s2s738lv6vg succeeded. After reloading on the iPhone, focusing the item-name field kept the form within the viewport.
- Incomplete: text entry through Mirroring was unreliable (dropped or absent characters), so phone clothing/outfit create-edit-delete flows were not verified. No test item was saved on the phone.
- Incomplete: actual camera-roll upload, phone account synchronization, Home Screen installation, and offline behavior still require device checks. The earlier API checks do not establish that these phone UI flows pass.


## Edit and persistence follow-up — December 16, 2026

- All 7 server tests passed; all 14 client tests passed after adding two edit regression tests (21 total). Production build passed.
- Live authenticated browser: created a temporary item, edited its name, and verified persistence after refresh. Search returned the edited item.
- Uploaded a repository sample image through the item edit form; saved it, refreshed, and verified the private image loaded at 667 × 1000 pixels.
- Created a temporary outfit, edited its name and shoes, and verified both changes after refresh.
- Safari through iPhone Mirroring loaded the same account and, after reload, updated from 9 to 10 pieces. Direct phone edit and photo rendering were not established: Mirroring disconnected and reported the iPhone was in use.
- With the owner's explicit approval, removed both temporary live records. Refresh restored the original nine clothing items; existing owner records were preserved.
- Found an edit usability issue: clicking Edit populated an off-screen form without bringing it into view. Both clothing and outfit Edit now scroll to the populated form and focus its name field. Local production-preview browser checks verified this behavior; automated regressions verify editing updates existing records and preserves item photos.
- Actual phone camera-roll upload, Home Screen installation, and full offline behavior remain unverified. The phone must be available in Mirroring to finish these checks.

- Deployed fix `2f9b54a` to Render successfully (`dep-dchglku1egvs73d4voo0`, December 16 at 2:04 PM PST). Accepted the app's update prompt and verified the live desktop Edit button focuses the populated name field; Cancel returned to Add a piece without changing the owner record.
- Phone received and accepted the new-version reload prompt. Mirroring subsequently closed repeatedly during scrolling, including after reconnecting; direct phone edit, camera-roll upload, installation, and offline checks remain blocked by the device-control connection. Do not interpret these interruptions as an app edit/save failure or as a passed test.


## Assignment review follow-up — December 16, 2026

- Opened the existing installed desktop PWA as its own application and navigated to the signed-in wardrobe; nine saved pieces displayed. This verifies actual desktop installation/launch, not iPhone Home Screen installation.
- Re-ran PWA shell/cache checks successfully. Both client and production server dependency audits reported zero vulnerabilities.
- Replaced the outdated completion tracker with a requirement-by-requirement review of the original assignment and prepared SUBMISSION.md. Hosting/Atlas configuration are complete; GAP submission remains outstanding.
