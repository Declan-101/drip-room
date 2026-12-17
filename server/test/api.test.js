import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import supertest from 'supertest';
import { createApp } from '../src/app.js';
import { User } from '../src/models.js';

// Declare Shared Testing Variables
let app, a, b, ta, tb, dbName;

// Generate Test Session Secret
const secret = 'test-only-secret-'.repeat(4);

// ========================================
// TEST ENVIRONMENT SETUP
// ========================================

before(async () => {

  // Create Temporary Test Database
  dbName = `drip_api_test_${Date.now()}`;

  const mongoUrl = 'mongodb://127.0.0.1:27017/' + dbName;

  // Connect to MongoDB
  await mongoose.connect(mongoUrl);

  // Initialise User Model
  await User.init();

  // Create Test Application
  app = createApp({
    mongoUrl,
    secret
  });

  // Create Two Independent Test Users
  a = supertest.agent(app);
  b = supertest.agent(app);

  // Retrieve CSRF Tokens for Both Sessions
  ta = (await a.get('/api/auth/session')).body.csrf;
  tb = (await b.get('/api/auth/session')).body.csrf;
});

// Clean Up Test Environment
after(async () => {

  // Close Session Store
  await app.locals.sessionStore.close();

  // Remove Temporary Test Database
  await mongoose.connection.dropDatabase();

  // Disconnect MongoDB
  await mongoose.disconnect();
});

// Generate Sample Clothing Item for Testing
const item = (id, category) => ({
  id,
  name: 'Test ' + category,
  category,
  color: '#ffffff',
  photo: ''
});

// ========================================
// CSRF AND REQUEST SECURITY TESTS
// ========================================

test('sessions require CSRF and reject cross-origin signup', async () => {

  // Reject Signup Without CSRF Token
  assert.equal(
    (await a.post('/api/auth/signup')
      .send({})).status,
    403
  );

  // Reject Signup From Unauthorised Origin
  assert.equal(
    (await a.post('/api/auth/signup')
      .set('X-CSRF-Token', ta)
      .set('Origin', 'https://other.example')
      .send({})).status,
    403
  );
});

// ========================================
// USER REGISTRATION TESTS
// ========================================

test('signup hashes passwords and regenerates the session; duplicate emails and weak passwords fail', async () => {

  // Retrieve Original Session Cookie
  const old = (await a.get('/api/auth/session'))
    .headers['set-cookie'];

  // Register First Test Account
  const response = await a.post('/api/auth/signup')
    .set('X-CSRF-Token', ta)
    .send({
      name: 'Test A',
      email: 'a@example.test',
      password: 'long-test-password'
    });

  // Verify Successful Registration
  assert.equal(response.status, 201);

  // Update CSRF Token After Session Regeneration
  ta = response.body.csrf;

  // Verify Session Cookie Security Settings
  assert.ok(
    response.headers['set-cookie'].some(value =>
      value.includes('HttpOnly') &&
      value.includes('SameSite=Lax')
    )
  );

  // Verify Session Cookie Was Regenerated
  assert.notEqual(response.headers['set-cookie'], old);

  // Retrieve Stored User Account
  const saved = await User.findOne({
    email: 'a@example.test'
  }).select('+passwordHash');

  // Verify Password Is Hashed Before Storage
  assert.notEqual(
    saved.passwordHash,
    'long-test-password'
  );

  // Verify Password Hash Is Not Returned to Client
  assert.ok(!response.body.user.passwordHash);

  // Reject Duplicate Email Registration
  assert.equal(
    (await b.post('/api/auth/signup')
      .set('X-CSRF-Token', tb)
      .send({
        name: 'Test',
        email: 'a@example.test',
        password: 'long-test-password'
      })).status,
    409
  );

  // Reject Passwords That Do Not Meet Requirements
  assert.equal(
    (await b.post('/api/auth/signup')
      .set('X-CSRF-Token', tb)
      .send({
        name: 'Test',
        email: 'b@example.test',
        password: 'short'
      })).status,
    400
  );

  // Register Second Test Account
  const second = await b.post('/api/auth/signup')
    .set('X-CSRF-Token', tb)
    .send({
      name: 'Test B',
      email: 'b@example.test',
      password: 'long-test-password'
    });

  // Verify Second Account Registration
  assert.equal(second.status, 201);

  // Update Second Account CSRF Token
  tb = second.body.csrf;
});

// ========================================
// WARDROBE MANAGEMENT TESTS
// ========================================

test('wardrobe creation update delete and revision conflicts are isolated by account', async () => {

  // Verify Initial Wardrobe Revision
  assert.equal(
    (await a.get('/api/wardrobe')).body.revision,
    0
  );

  // Initialise Second Account Wardrobe
  await b.get('/api/wardrobe');

  // Create Sample Wardrobe Data
  const data = {
    revision: 0,

    items: [
      item('top', 'Top'),
      item('bottom', 'Bottom'),
      item('shoe', 'Shoes')
    ],

    outfits: []
  };

  // Save Clothing Items to First Account
  const saved = await a.put('/api/wardrobe')
    .set('X-CSRF-Token', ta)
    .send(data);

  // Verify Successful Wardrobe Update
  assert.equal(saved.status, 200);
  assert.equal(saved.body.revision, 1);
  assert.equal(saved.body.items.length, 3);

  // Verify Wardrobes Are Isolated Between Accounts
  assert.equal(
    (await b.get('/api/wardrobe')).body.items.length,
    0
  );

  // Reject Updates With Outdated Revision Numbers
  assert.equal(
    (await a.put('/api/wardrobe')
      .set('X-CSRF-Token', ta)
      .send(data)).status,
    409
  );

  // Edit Existing Clothing Item and Remove Other Items
  const edit = await a.put('/api/wardrobe')
    .set('X-CSRF-Token', ta)
    .send({
      ...data,
      revision: 1,

      items: [
        {
          ...data.items[0],
          name: 'Updated top'
        }
      ]
    });

  // Verify Clothing Item Update and Removal
  assert.equal(edit.status, 200);
  assert.equal(edit.body.items.length, 1);
  assert.equal(edit.body.items[0].name, 'Updated top');

  // Reject Attempts to Modify Wardrobe Ownership
  assert.equal(
    (await a.put('/api/wardrobe')
      .set('X-CSRF-Token', ta)
      .send({
        ...data,
        revision: 2,
        owner: (await User.findOne({
          email: 'b@example.test'
        })).id
      })).status,
    400
  );

  // Reject Unauthenticated Wardrobe Requests
  assert.equal(
    (await supertest(app).get('/api/wardrobe')).status,
    401
  );
});

// ========================================
// LOGIN AND LOGOUT TESTS
// ========================================

test('logout invalidates the server session, and login restores the correct account', async () => {

  // Log Out First Test Account
  assert.equal(
    (await a.post('/api/auth/logout')
      .set('X-CSRF-Token', ta)).status,
    200
  );

  // Verify Logged-Out User Cannot Access Wardrobe
  assert.equal(
    (await a.get('/api/wardrobe')).status,
    401
  );

  // Retrieve New CSRF Token
  ta = (await a.get('/api/auth/session')).body.csrf;

  // Reject Incorrect Login Password
  assert.equal(
    (await a.post('/api/auth/login')
      .set('X-CSRF-Token', ta)
      .send({
        email: 'a@example.test',
        password: 'wrong-password'
      })).status,
    401
  );

  // Log In With Correct Credentials
  const login = await a.post('/api/auth/login')
    .set('X-CSRF-Token', ta)
    .send({
      email: 'A@example.test',
      password: 'long-test-password'
    });

  // Verify Successful Login With Case-Insensitive Email
  assert.equal(login.status, 200);

  // Update CSRF Token After Login
  ta = login.body.csrf;

  // Verify Previously Saved Wardrobe Is Restored
  assert.equal(
    (await a.get('/api/wardrobe')).body.items[0].name,
    'Updated top'
  );
});

// ========================================
// PHOTO UPLOAD AND SECURITY TESTS
// ========================================

test('uploaded photos are decoded, stored privately, preserved with outfits and denied to other users', async () => {

  // Import Sharp Image Processing Library
  const { default: sharp } = await import('sharp');

  // Generate Sample PNG Image
  const bytes = await sharp({
    create: {
      width: 1800,
      height: 1200,
      channels: 3,
      background: '#123456'
    }
  }).png().toBuffer();

  // Upload Sample Image
  const upload = await a.post('/api/photos')
    .set('X-CSRF-Token', ta)
    .send({
      photo: 'data:image/png;base64,' +
        bytes.toString('base64')
    });

  // Verify Successful Photo Upload
  assert.equal(upload.status, 201);

  // Retrieve Uploaded Photo
  const photo = await a.get(upload.body.photo);

  // Verify Photo Retrieval and JPEG Conversion
  assert.equal(photo.status, 200);
  assert.equal(photo.headers['content-type'], 'image/jpeg');

  // Verify Image Was Resized Correctly
  const meta = await sharp(photo.body).metadata();

  assert.equal(meta.width, 1000);

  // Prevent Other Accounts From Accessing Private Photos
  assert.equal(
    (await b.get(upload.body.photo)).status,
    404
  );

  // Prevent Unauthenticated Photo Access
  assert.equal(
    (await supertest(app).get(upload.body.photo)).status,
    401
  );

  // Reject Invalid Image Data
  assert.equal(
    (await a.post('/api/photos')
      .set('X-CSRF-Token', ta)
      .send({
        photo: 'data:image/png;base64,bm90YW5pbWFnZQ=='
      })).status,
    400
  );

  // Retrieve Current Wardrobe Data
  const before = (await a.get('/api/wardrobe')).body;

  // Create Clothing Items With Uploaded Photo
  const pieces = [
    {
      ...item('top', 'Top'),
      photo: upload.body.photo
    },

    item('bottom', 'Bottom'),
    item('shoe', 'Shoes')
  ];

  // Save Clothing Items and Outfit With Referenced Photo
  const saved = await a.put('/api/wardrobe')
    .set('X-CSRF-Token', ta)
    .send({
      ...before,

      items: pieces,

      outfits: [
        {
          id: 'photo-look',
          name: 'Photo outfit',
          items: pieces
        }
      ]
    });

  // Verify Successful Wardrobe Update
  assert.equal(saved.status, 200);

  // Import Photo Database Model
  const { Photo } = await import('../src/models.js');

  // Verify Referenced Photo No Longer Has an Expiration Date
  assert.equal(
    (await Photo.findById(
      upload.body.photo.split('/').pop()
    )).expiresAt,
    undefined
  );

  // Retrieve Second Account Wardrobe
  const second = (await b.get('/api/wardrobe')).body;

  // Prevent Other Accounts From Referencing Private Photos
  assert.equal(
    (await b.put('/api/wardrobe')
      .set('X-CSRF-Token', tb)
      .send({
        ...second,
        items: [pieces[0]]
      })).status,
    400
  );
});