# Drip Room — Project 3 frontend prototype

Initial React/SASS implementation based on the submitted Drip Room proposal and three core screens: Home, My Wardrobe, and Outfit Builder.

## Current milestone

- Responsive SPA routes for the three screens.
- Wardrobe form with required name, category, and colour; category filter, editing, and removal.
- Outfit builder selects a top, bottom, and shoes and saves a named combination. Saved outfits can be edited without creating duplicates.
- Local browser storage preserves prototype items/outfits after reload. Starter pieces use colour swatches, not uploaded photos.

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
3. Clothing image handling. Saved-outfit editing is complete in the browser prototype.
4. Installable PWA, HTTPS hosting, and live server URL.
5. Full security, accessibility, mobile, and end-to-end checks; publish final repository and site links.

The lab Book List app is a separate project. Project 3 proposal/specifications remain in the parent folder.

## December 3 lab milestone

Added wardrobe and saved-outfit editing with cancel controls. Existing IDs are retained. Saved outfits contain snapshots; removing or changing a wardrobe piece does not silently alter saved looks. Editing a look whose pieces were removed or reclassified requires choosing valid replacements. Browser checks passed for clothing and outfit edits after reload, cancellation, and required fields. Production build passed.
