# Drip Room API

Requires Node 22+ and MongoDB. From server, run `npm ci`, copy `.env.example` to `.env`, replace SESSION_SECRET with a random secret, and run `npm start`. Build the client first (`npm run build --prefix client` from the repository root). The server serves the React build and API from one origin.

- GET /api/auth/session: session user and CSRF token.
- POST /api/auth/signup, /api/auth/login, /api/auth/logout: session account lifecycle.
- GET /api/wardrobe, PUT /api/wardrobe: read and atomically save the signed-in owner's wardrobe. PUT requires the latest revision and X-CSRF-Token; conflicts return 409.
- GET /api/health: database readiness.

Password hashing uses salted scrypt. MongoDB stores server sessions; cookies are HttpOnly and SameSite=Lax, and Secure in production. Every write requires CSRF validation and checks the Origin header when supplied. Account routes are rate-limited. Owner IDs are read from sessions, never accepted from the client. Production requires HTTPS APP_ORIGIN and MONGODB_URI; set a stable SESSION_SECRET and NODE_ENV=production behind a trusted TLS proxy.

Run `npm test` with local MongoDB available. Tests create and remove only databases beginning drip_api_test_ or drip_models_test_. No real account is created by these tests.

Photos: POST /api/photos accepts a prepared JPEG/PNG/WebP data URL and returns a private photo reference. GET /api/photos/:id requires the owning session. Sharp decodes, bounds dimensions, strips metadata and stores JPEG bytes in MongoDB, so persistent database hosting also persists images. Wardrobe writes validate photo ownership. Unreferenced photos expire after 24 hours; photos used in saved outfit snapshots remain. No uploads or private API responses are cached publicly. Account wardrobes can explicitly import the device demo without replacing existing IDs.

PWA: the client build generates a versioned service worker that caches only public files and sample images. Account API responses and uploaded photos are never cached by it. Offline access is the device demo; account saves require a connection. Install controls appear when the browser supports installation, and updates wait for explicit reload to avoid discarding in-progress forms. Run `node client/scripts/test-pwa.cjs` from the repository root after building.
