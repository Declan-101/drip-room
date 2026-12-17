import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { User, Wardrobe, Photo } from './models.js';

// Configure Environment and MongoDB Connection
const production = process.env.NODE_ENV === 'production';

const mongoUrl = process.env.MONGODB_URI ||
  'mongodb://127.0.0.1:27017/drip_room';

// Validate Production Environment Variables
if (
  production &&
  (
    !process.env.MONGODB_URI ||
    !process.env.APP_ORIGIN?.startsWith('https://')
  )
) {
  throw new Error(
    'Production requires MONGODB_URI and an HTTPS APP_ORIGIN.'
  );
}

// Establish MongoDB Connection
await mongoose.connect(mongoUrl);

// Initialise Database Models and Indexes
await Promise.all([
  User.init(),
  Wardrobe.init(),
  Photo.init()
]);

// Configure Server Port
const port = Number(process.env.PORT || 3010);

// Create Express Application
const app = createApp({
  mongoUrl,
  secret: process.env.SESSION_SECRET,
  production,
  appOrigin: process.env.APP_ORIGIN ||
    `http://127.0.0.1:${port}`
});

// Start Express Server
const server = app.listen(port, () => {
  console.log(`Drip Room listening on port ${port}`);
});

// Gracefully Shut Down Server and Database Connections
async function shutdown() {

  server.close(async () => {

    // Close MongoDB Session Store
    await app.locals.sessionStore.close();

    // Disconnect MongoDB
    await mongoose.disconnect();

    // Exit Process Successfully
    process.exit(0);
  });

  // Force Shutdown if Connections Remain Open After 10 Seconds
  setTimeout(() => process.exit(1), 10000).unref();
}

// Handle Process Termination Signals
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);