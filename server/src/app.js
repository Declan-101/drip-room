import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  User,
  Wardrobe,
  Photo,
  wardrobeInput,
  publicWardrobe
} from './models.js';

import { savePhoto, getPhoto } from './photos.js';
import { hashPassword, verifyPassword } from './passwords.js';

// Login Input Validation
const loginInput = z.object({
  email: z.email()
    .max(254)
    .transform(value => value.toLowerCase()),

  password: z.string()
    .min(10)
    .max(128)
}).strict();

// Signup Input Validation
const signupInput = loginInput.extend({
  name: z.string()
    .trim()
    .min(1)
    .max(80)
});

// Return Public User Information
const person = user => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email
});

// Generate Secure CSRF Token
const newToken = () => randomBytes(32).toString('hex');

// Regenerate User Session
const regenerate = req => new Promise((resolve, reject) =>
  req.session.regenerate(error =>
    error ? reject(error) : resolve()
  )
);

// Save User Session
const saveSession = req => new Promise((resolve, reject) =>
  req.session.save(error =>
    error ? reject(error) : resolve()
  )
);

// Create and Configure Express Application
export function createApp({
  mongoUrl,
  secret,
  production = false,
  appOrigin = 'http://127.0.0.1:3010',
  clientDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../client/build'
  )
}) {

  // Validate Session Secret
  if (
    !secret ||
    secret.length < 32 ||
    secret.startsWith('replace-with-')
  ) {
    throw new Error(
      'SESSION_SECRET must contain at least 32 characters.'
    );
  }

  // Initialise Express
  const app = express();

  // Configure Production Proxy
  if (production) {
    app.set('trust proxy', 1);
  }

  // Hide Express Server Information
  app.disable('x-powered-by');

  // Configure Security Headers
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'blob:'],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          connectSrc: ["'self'"],
          upgradeInsecureRequests: production ? [] : null
        }
      },

      strictTransportSecurity: production ? undefined : false
    })
  );

  // Prevent API Responses From Being Cached
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // Configure General API Rate Limiting
  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 1000,
      standardHeaders: 'draft-8',
      legacyHeaders: false
    })
  );

  // Configure JSON Request Body Limit
  app.use(
    express.json({
      limit: '2mb'
    })
  );

  // Configure MongoDB Session Storage
  const store = MongoStore.create({
    mongoUrl,
    collectionName: 'sessions',
    ttl: 7 * 24 * 60 * 60
  });

  app.locals.sessionStore = store;

  // Configure User Sessions and Cookies
  app.use(
    session({
      name: 'drip.sid',
      secret,
      store,
      resave: false,
      saveUninitialized: false,
      unset: 'destroy',

      cookie: {
        httpOnly: true,
        secure: production,
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      }
    })
  );

  // Validate Request Origin and CSRF Token
  app.use('/api', (req, res, next) => {

    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {

      if (
        (req.get('Origin') && req.get('Origin') !== appOrigin) ||
        !req.session.csrf ||
        req.get('X-CSRF-Token') !== req.session.csrf
      ) {
        return res.status(403).json({
          error: 'Your session expired. Refresh the page and try again.'
        });
      }
    }

    next();
  });

  // Configure Authentication Rate Limiting
  const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 25,
    standardHeaders: 'draft-8',
    legacyHeaders: false
  });

  // Generate Dummy Password Hash for Login Verification
  const dummyHash = hashPassword(
    randomBytes(32).toString('hex')
  );

  // ========================================
  // HEALTH CHECK ROUTE
  // ========================================

  // Check MongoDB Connection Status
  app.get('/api/health', (_req, res) =>
    res.status(
      mongoose.connection.readyState === 1 ? 200 : 503
    ).json({
      ready: mongoose.connection.readyState === 1
    })
  );

  // ========================================
  // AUTHENTICATION ROUTES
  // ========================================

  // Retrieve Current User Session
  app.get('/api/auth/session', async (req, res) => {

    // Generate CSRF Token if Required
    req.session.csrf ||= newToken();

    // Retrieve Authenticated User
    const user = req.session.userId
      ? await User.findById(req.session.userId)
      : null;

    // Remove Invalid User Session
    if (!user) {
      delete req.session.userId;
    }

    res.json({
      user: user ? person(user) : null,
      csrf: req.session.csrf
    });
  });

  // Register New User
  app.post('/api/auth/signup', authLimit, async (req, res) => {

    // Validate Signup Information
    const input = signupInput.parse(req.body);

    // Create User With Hashed Password
    const user = await User.create({
      ...input,
      password: undefined,
      passwordHash: await hashPassword(input.password)
    });

    // Regenerate Session After Registration
    await regenerate(req);

    req.session.userId = user.id;
    req.session.csrf = newToken();

    await saveSession(req);

    // Return Registered User Information
    res.status(201).json({
      user: person(user),
      csrf: req.session.csrf
    });
  });

  // Authenticate Existing User
  app.post('/api/auth/login', authLimit, async (req, res) => {

    // Validate Login Information
    const input = loginInput.parse(req.body);

    // Find User by Email Address
    const user = await User.findOne({
      email: input.email
    }).select('+passwordHash');

    // Verify Submitted Password
    const valid = await verifyPassword(
      input.password,
      user?.passwordHash || await dummyHash
    );

    // Reject Invalid Login Credentials
    if (!user || !valid) {
      return res.status(401).json({
        error: 'Email or password is incorrect.'
      });
    }

    // Regenerate Session After Authentication
    await regenerate(req);

    req.session.userId = user.id;
    req.session.csrf = newToken();

    await saveSession(req);

    // Return Authenticated User Information
    res.json({
      user: person(user),
      csrf: req.session.csrf
    });
  });

  // Log Out Current User
  app.post('/api/auth/logout', async (req, res) => {

    // Destroy Existing User Session
    await new Promise((resolve, reject) =>
      req.session.destroy(error =>
        error ? reject(error) : resolve()
      )
    );

    // Clear Authentication Cookie
    res.clearCookie('drip.sid', {
      httpOnly: true,
      secure: production,
      sameSite: 'lax'
    });

    res.json({
      ok: true
    });
  });

  // Require Authentication for Protected API Routes
  app.use('/api', (req, res, next) =>
    req.session.userId
      ? next()
      : res.status(401).json({
          error: 'Sign in to access your wardrobe.'
        })
  );

  // ========================================
  // PHOTO ROUTES
  // ========================================

  // Upload Photo With Rate Limiting
  app.post(
    '/api/photos',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 100,
      standardHeaders: 'draft-8',
      legacyHeaders: false
    }),
    savePhoto
  );

  // Retrieve Uploaded Photo
  app.get('/api/photos/:id', getPhoto);

  // ========================================
  // WARDROBE ROUTES
  // ========================================

  // Retrieve or Initialise User Wardrobe
  app.get('/api/wardrobe', async (req, res) => {

    const doc = await Wardrobe.findOneAndUpdate(
      {
        owner: req.session.userId
      },
      {
        $setOnInsert: {
          items: [],
          outfits: [],
          revision: 0
        }
      },
      {
        upsert: true,
        returnDocument: 'after',
        setDefaultsOnInsert: true
      }
    );

    res.json(publicWardrobe(doc));
  });

  // Update User Wardrobe
  app.put('/api/wardrobe', async (req, res) => {

    // Validate Submitted Wardrobe Data
    const input = wardrobeInput.parse(req.body);

    // Collect Unique Referenced Photo IDs
    const photoIds = [
      ...new Set(
        [
          ...input.items,
          ...input.outfits.flatMap(outfit => outfit.items)
        ]
          .map(item => item.photo)
          .filter(value => value?.startsWith('/api/photos/'))
          .map(value => value.split('/').pop())
      )
    ];

    // Verify All Referenced Photos Belong to Current User
    if (
      photoIds.length &&
      await Photo.countDocuments({
        _id: {
          $in: photoIds
        },
        owner: req.session.userId
      }) !== photoIds.length
    ) {
      return res.status(400).json({
        error: 'One or more photos are unavailable to this account.'
      });
    }

    // Update Wardrobe and Increment Revision Number
    const doc = await Wardrobe.findOneAndUpdate(
      {
        owner: req.session.userId,
        revision: input.revision
      },
      {
        $set: {
          items: input.items,
          outfits: input.outfits
        },
        $inc: {
          revision: 1
        }
      },
      {
        returnDocument: 'after',
        runValidators: true
      }
    );

    // Prevent Conflicting Wardrobe Updates
    if (!doc) {
      return res.status(409).json({
        error: 'Your wardrobe changed in another tab. Reload to get the latest version before editing.'
      });
    }

    // Retain Referenced Photos and Outfit Snapshots
    await Photo.updateMany(
      {
        owner: req.session.userId,
        _id: {
          $in: photoIds
        }
      },
      {
        $unset: {
          expiresAt: 1
        }
      }
    );

    // Allow Abandoned and Removed Photos to Expire After One Day
    await Photo.updateMany(
      {
        owner: req.session.userId,
        _id: {
          $nin: photoIds
        },
        expiresAt: {
          $exists: false
        }
      },
      {
        $set: {
          expiresAt: new Date(
            Date.now() + 24 * 60 * 60 * 1000
          )
        }
      }
    );

    // Return Updated Wardrobe
    res.json(publicWardrobe(doc));
  });

  // ========================================
  // STATIC FILES AND CLIENT ROUTING
  // ========================================

  // Handle Unknown API Routes
  app.use('/api', (_req, res) =>
    res.status(404).json({
      error: 'Not found.'
    })
  );

  // Serve Production Client Files
  app.use(
    express.static(clientDir, {
      index: false,

      // Prevent Outdated Service Worker and HTML Caching
      setHeaders(res, file) {
        if (
          file.endsWith('sw.js') ||
          file.endsWith('index.html')
        ) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      }
    })
  );

  // Support React Client-Side Routing
  app.get('/{*path}', (req, res, next) => {

    // Continue if Request Does Not Accept HTML
    if (!req.accepts('html')) {
      return next();
    }

    // Serve Main React Application
    res.set('Cache-Control', 'no-cache')
      .sendFile(path.join(clientDir, 'index.html'));
  });

  // ========================================
  // ERROR HANDLING
  // ========================================

  // Handle Application Errors
  app.use((error, _req, res, _next) => {

    // Handle Input Validation Errors
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: error.issues
          .map(issue => issue.message)
          .join(' ')
      });
    }

    // Handle Duplicate Email Addresses
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'An account with this email already exists.'
      });
    }

    // Handle Oversized Uploads
    if (error.type === 'entity.too.large') {
      return res.status(413).json({
        error: 'This upload is too large.'
      });
    }

    // Handle Invalid Request Syntax
    if (
      error instanceof SyntaxError &&
      'body' in error
    ) {
      return res.status(400).json({
        error: 'Invalid request.'
      });
    }

    // Log Unexpected Server Errors
    console.error('Request failed:', error.name);

    // Return General Server Error
    res.status(500).json({
      error: 'Something went wrong. Please try again.'
    });
  });

  // Return Configured Express Application
  return app;
}