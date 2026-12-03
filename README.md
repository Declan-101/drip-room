# Drip Room — Project 3 frontend prototype

Initial React/SASS implementation based on the submitted Drip Room proposal and three core screens: Home, My Wardrobe, and Outfit Builder.

## Current milestone

- Responsive SPA routes for the three screens.
- Wardrobe form with required name, category, and colour; category filter, editing, and removal.
- Outfit builder selects a top, bottom, and shoes and saves a named combination. Saved outfits can be edited without creating duplicates.
- Local browser storage preserves prototype items/outfits after reload. Clothing cards accept uploaded photos, with colour swatches used in the outfit builder when no photo exists.

This is a **Task 3 frontend milestone**, not the final Project 3 delivery. No login or cloud account is simulated.

## Run

```sh
cd client
npm ci
PORT=3002 npm start
```

Open http://localhost:3002. Production build: `npm run build`.

## Next milestones required before final submission

1. Express/MongoDB/Mongoose API, per-user ownership, and form validation on the server.
2. Signup, login, logout, password hashing, authorization, sessions, and cookies.
3. Cloud image storage. Clothing photos and saved-outfit editing are complete in the browser prototype.
4. Installable PWA, HTTPS hosting, and live server URL.
5. Full security, accessibility, mobile, and end-to-end checks; publish final repository and site links.

The lab Book List app is a separate project. Project 3 proposal/specifications remain in the parent folder.

## December 3 lab milestone

Added wardrobe and saved-outfit editing with cancel controls. Existing IDs are retained. Saved outfits contain snapshots; removing or changing a wardrobe piece does not silently alter saved looks. Editing a look whose pieces were removed or reclassified requires choosing valid replacements. Browser checks passed for clothing and outfit edits after reload, cancellation, and required fields. Production build passed.

## Clothing photos

Drop one image on a wardrobe card to attach/replace its photo, or use Choose photo (including the system Photos library). The add/edit form accepts a photo too. Photos appear in the outfit builder and newly saved outfit snapshots. Existing saved snapshots are intentionally unchanged until edited and saved again.

JPG, PNG and WebP files up to 20 MB are decoded and resized to at most 1000 pixels, then saved as JPEG. HEIC must be exported as JPG first. Images stay in this browser's local storage, not a server or synced account. Storage failure preserves the previous saved state and displays an error.

Validation: production build passed; five automated tests cover resizing, invalid/oversized files, drag-and-drop, multiple-file rejection and storage failure. Real browser file selection, image display, reload persistence and removal were verified with a temporary sample image.

Run checks from client: `CI=true ./node_modules/.bin/react-scripts test --watchAll=false --runInBand`.

## Sample wardrobe

Seven sample pieces with bundled online photos cover tops, bottoms, shoes, outerwear and accessories. New browsers start with these pieces. Existing wardrobes can use Add sample clothes; existing items and edited samples are preserved, and repeated clicks do not duplicate entries. Photo source links appear on sample cards; provenance is recorded in SAMPLE-PHOTOS.md.

## Example outfits

Outfit Builder offers Add example outfits: four editable snapshots with photos, optional outerwear/accessory slots, and no duplicate example IDs. It also fills missing photos on the unchanged original Black jeans and Everyday sneakers items. Existing uploaded photos, renamed wardrobe items, and saved looks are preserved. Top, bottom and shoes remain required; layers are optional.

Verified: production build, nine automated checks, saved examples across reload and prefilled five-slot editing in Chrome.

## Visual direction

Restyled against the Task 1/2 proposal: bright lime, near-black/forest, bold Good Fits / Already Yours headline, clothing collage, subtle grid/gradient backgrounds and orbit artwork. Wardrobe and builder use matching rounded panels, photo cards and lime controls. Responsive layouts include stacked mobile cards and reduced-motion support. Production build passed; Chrome home, wardrobe and builder views inspected.
