# Deploy Drip Room: Render + MongoDB Atlas

The repository is prepared for one Node web service serving both the React client and Express API. The database stores accounts, sessions, wardrobes, outfit snapshots and photos. Local files are public sample images only; no persistent Render disk is required.

## Current deployment

- Live URL: https://drip-room-declan.onrender.com
- Render service: `drip-room-declan`, Node 24, Oregon, free plan.
- Atlas project/cluster: `Drip Room` / `DripRoom`, free plan, Oregon.
- Database: `drip_room`; user: `drip_room_app`, restricted read/write role.
- Atlas IP access: `74.220.48.0/24` and `74.220.56.0/24`, approved by the owner. These are shared Render outbound ranges; authentication and TLS remain required.
- APP_ORIGIN: `https://drip-room-declan.onrender.com`.
- Health check: `/api/health`.
- Session secret and database URI are private Render environment values. Never place them in this repository.
- The service was created using Render's public Git repository workflow. Push changes to GitHub, then use **Manual Deploy > Deploy latest commit** in Render; do not assume pushes automatically deploy.

## Recreate or maintain the deployment

1. Sign in to MongoDB Atlas and create/select a cluster. Use a dedicated database user with read/write access to the `drip_room` database. Keep the password and connection URI private.
2. In Atlas Network Access, permit only the outbound addresses listed for the Render service. Do not turn off database authentication or TLS verification.
3. Sign in to Render and create a Blueprint using `Declan-101/drip-room` and the included `render.yaml`. If asked to authorize GitHub, restrict access to this repository.
4. Supply `MONGODB_URI` in Render's secret environment settings: the Atlas connection URI using the `drip_room` database. Never put it in Git, screenshots or the client.
5. Set `APP_ORIGIN` to the exact HTTPS URL Render assigns, without a trailing slash, for example `https://YOUR-SERVICE.onrender.com`. Render generates SESSION_SECRET; keep it stable across restarts.
6. Deploy, wait for `/api/health` to report `ready: true`, then run the verification below. The configured blueprint requests the free plan; review the provider's plan before accepting anything paid.

The app refuses production startup without HTTPS APP_ORIGIN, MONGODB_URI and a sufficiently long SESSION_SECRET. Render handles the public TLS certificate. Secure session cookies are enabled in production behind the trusted proxy. The browser and API must use the same origin.

## Live verification before submission

- HTTPS loads on Home, My Wardrobe and Outfit Builder; refreshing a nested route works.
- Create an account manually, sign out and back in; passwords must not appear in responses or logs.
- Add clothing, upload a photo and save an outfit; reload and sign in on a second device to verify persistence.
- A second account cannot view the first account's wardrobe or its private photo URLs.
- Search, category/style filtering, optional layers, edit, cancel and delete work on a phone and laptop.
- Install the PWA if offered. Offline mode shows the public app/device demo and clearly requires a connection for account saves. Private API/photo responses must not appear in service-worker caches.
- Test a deliberately invalid file and an interrupted save. Errors should leave the previous saved data intact.
- Verify the public GitHub repository and live app links are accessible to the professor.

## Submission

Submit the GitHub repository URL and the verified HTTPS app URL. Hosting is not complete until the service has been deployed with your Atlas connection and the live checks above pass. No GAP submission is performed automatically.

## References

- Render Node/Express: https://render.com/docs/deploy-node-express-app
- Blueprint configuration: https://render.com/docs/blueprint-spec
- MongoDB Atlas setup: https://www.mongodb.com/docs/atlas/getting-started/
