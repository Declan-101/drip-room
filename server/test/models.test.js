import test from 'node:test';
import assert from 'node:assert/strict';
import { wardrobeInput } from '../src/models.js';

// Generate Sample Clothing Item for Testing
const item = (id, category) => ({
  id,
  name: 'Test',
  category,
  color: '#ffffff',
  photo: ''
});

// ========================================
// WARDROBE VALIDATION TESTS
// ========================================

test('validates complete outfits and rejects duplicate IDs, invalid colours, remote photo injection and incomplete looks', () => {

  // Create Sample Clothing Items
  const items = [
    item('top', 'Top'),
    item('bottom', 'Bottom'),
    item('shoe', 'Shoes')
  ];

  // Create Valid Wardrobe With Complete Outfit
  const value = {
    revision: 0,
    items,

    outfits: [
      {
        id: 'look',
        name: 'Weekend',
        items
      }
    ]
  };

  // Verify Valid Wardrobe Passes Validation
  assert.equal(
    wardrobeInput.safeParse(value).success,
    true
  );

  // Test Invalid Wardrobe Configurations
  for (const invalid of [

    // Duplicate Clothing Identifiers
    {
      ...value,
      items: [items[0], items[0]]
    },

    // Unauthorised External Photo URL
    {
      ...value,
      items: [
        {
          ...items[0],
          photo: 'https://tracking.example/photo.jpg'
        }
      ]
    },

    // Invalid Clothing Colour Format
    {
      ...value,
      items: [
        {
          ...items[0],
          color: 'red'
        }
      ]
    },

    // Incomplete Outfit With Missing Clothing Category
    {
      ...value,
      outfits: [
        {
          ...value.outfits[0],
          items: items.slice(0, 2)
        }
      ]
    }

  ]) {

    // Verify Invalid Wardrobe Fails Validation
    assert.equal(
      wardrobeInput.safeParse(invalid).success,
      false
    );
  }
});

// ========================================
// MONGODB WARDROBE STORAGE TESTS
// ========================================

test('MongoDB stores independent owner wardrobes and enforces one wardrobe per user', async () => {

  // Import MongoDB and Wardrobe Model
  const { default: mongoose } = await import('mongoose');
  const { Wardrobe } = await import('../src/models.js');

  // Create Temporary Test Database
  const dbName = `drip_models_test_${Date.now()}`;

  // Connect to MongoDB
  await mongoose.connect(
    'mongodb://127.0.0.1:27017/' + dbName
  );

  try {

    // Initialise Wardrobe Model and Database Indexes
    await Wardrobe.init();

    // Generate Two Independent User Identifiers
    const owner = new mongoose.Types.ObjectId();
    const second = new mongoose.Types.ObjectId();

    // Create Wardrobe for First User
    await Wardrobe.create({
      owner,
      items: [
        item('top', 'Top')
      ],
      outfits: []
    });

    // Create Empty Wardrobe for Second User
    await Wardrobe.create({
      owner: second,
      items: [],
      outfits: []
    });

    // Verify First User Wardrobe Contains One Item
    assert.equal(
      (await Wardrobe.findOne({ owner })).items.length,
      1
    );

    // Verify Second User Wardrobe Remains Empty
    assert.equal(
      (await Wardrobe.findOne({
        owner: second
      })).items.length,
      0
    );

    // Verify Duplicate Wardrobes Are Rejected
    await assert.rejects(
      Wardrobe.create({
        owner,
        items: [],
        outfits: []
      }),
      error => error.code === 11000
    );

  } finally {

    // Remove Temporary Test Database
    await mongoose.connection.dropDatabase();

    // Disconnect MongoDB
    await mongoose.disconnect();
  }
});