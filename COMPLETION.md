# Project 3 requirements review

Reviewed December 16, 2026 against the original Project3.pdf (page 1), Project3-Task12.pdf, and the existing Drip Room proposal. The implementation meets the listed assignment feature and technology requirements. This is an evidence review, not a grading guarantee. Submission has not been performed.

## Required objectives

| Assignment objective | Implementation and evidence | Status |
| --- | --- | --- |
| Update and add information on the view | Wardrobe and outfit create/read/edit/delete; live edits and photos survive refresh. Edit now reveals and focuses the populated form. | Complete |
| Login with authentication | Signup/login/logout, hashed passwords and MongoDB sessions; API authentication and ownership tests. | Complete |
| Fill a form to post data with validation | Required/type/length checks in React forms; server Zod schemas, category validation, image validation and invalid-request tests. | Complete |
| View app on multiple devices | Responsive SASS layouts; desktop Chrome, installed desktop PWA and Safari through iPhone Mirroring loaded the app. Phone account reload reflected a desktop-created item count. | Complete; deeper phone scenarios limited below |

## Required technologies and delivery

| Requirement | Evidence | Status |
| --- | --- | --- |
| React JS | client/src/App.jsx; React Router implements Home, Wardrobe and Builder as SPA routes. | Complete |
| Express, MongoDB, Mongoose | server/src/app.js and models.js; real database API tests and live Atlas persistence. | Complete |
| SASS or LESS | client/src/App.scss compiled in the production build. | Complete |
| SSL | Live Render HTTPS origin, Secure cookies and production security headers. | Complete |
| Signup, login, logout; authentication and authorization | Server auth routes, ownership-scoped wardrobe/photo reads and writes, isolation tests. | Complete |
| Sessions and cookies | MongoDB session store, HttpOnly/Secure/SameSite cookie, CSRF protection and logout destruction. | Complete |
| PWA | Manifest/icons, versioned service worker, update prompt, installed desktop application opened and navigated to signed-in wardrobe. Offline shell/private-cache checks pass. | Complete; full manual offline scenario remains unverified |
| Push to GitHub | https://github.com/Declan-101/drip-room; verified changes committed and pushed. Repository previously verified public. | Complete |
| Present on a live server | https://drip-room-declan.onrender.com; latest code deployed as 2f9b54a and live Edit behavior checked. | Complete |

The technologies list also names CSS3, JSON/Ajax and Bootstrap 4/5: these are provided by App.scss, the fetch-based JSON API client, and the imported Bootstrap 5 stylesheet.

## Task 1 and Task 2 materials

The existing ten-slide Drip-Room-Tasks-1-and-2.pdf was visually reviewed. It includes the named cover/course/project, introduction, goals, audience, key features and technologies, plus three grayscale wireframes: Home, My Wardrobe and Outfit Builder. The editable PowerPoint and exported PDF already exist outside the code repository. No revision was needed for the listed Task 1/2 requirements.

## Verification results

- 14 client tests and 7 server tests passed (21 total); production build passed.
- PWA checks passed: private API bypass, offline navigation shell fallback and scoped cache cleanup.
- Client and production server dependency audits each reported zero vulnerabilities.
- Live authenticated item rename, outfit rename/shoe selection and sample-photo edit persisted after refresh.
- Both temporary live test records were removed with the owner's explicit approval; the original nine pieces and four outfits were retained.
- Installed desktop PWA opened and navigated successfully with the signed-in account and nine saved clothing items.
- Detailed chronology, deployments and limitations: LIVE-VERIFICATION.md.

## Remaining delivery action

- [ ] Post the GitHub URL and live URL in the Module 6 Project 3 Dropbox in GAP when the owner explicitly requests submission. SUBMISSION.md contains the exact two links.

## Optional follow-up verification (not additional assignment features)

Direct iPhone edit/save and phone-to-desktop persistence passed on retry. The original test item name was restored. iPhone Home Screen installation and standalone launch also passed after the owner opened the new icon. Camera-roll upload also passed: the owner selected the photo, the assistant saved the item on the phone, and a desktop reload decoded its private image successfully. Only a full manual physical-phone offline relaunch remains unverified; Mirroring scrolling remains unreliable. Desktop editing and the automated offline/cache checks passed. The assignment requires a PWA and viewing on multiple devices; it does not separately prescribe iPhone camera-roll or Home Screen test cases.

Account edits require an online connection by design. The public app shell and device demo are available offline after caching; private account API responses/photos are excluded from service-worker storage. Render's free service may take around a minute to wake before a presentation.
