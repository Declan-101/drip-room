import mongoose from 'mongoose';
import { z } from 'zod';

// Available Clothing Categories
export const categories = [
  'Top',
  'Bottom',
  'Shoes',
  'Outerwear',
  'Accessory'
];

// ========================================
// INPUT VALIDATION
// ========================================

// Validate Unique Identifiers
const id = z.string()
  .min(1)
  .max(100)
  .regex(/^[a-zA-Z0-9_-]+$/);

// Validate Sample and Uploaded Photo Paths
const photo = z.string()
  .max(700000)
  .refine(
    value =>
      !value ||
      /^\/sample-clothes\/[a-zA-Z0-9.-]+$/.test(value) ||
      /^\/api\/photos\/[a-f0-9]{24}$/.test(value),
    'Choose a valid uploaded photo.'
  );

// Validate Individual Clothing Items
export const itemInput = z.object({

  id,

  name: z.string()
    .trim()
    .min(1)
    .max(80),

  category: z.enum(categories),

  color: z.string()
    .regex(/^#[a-fA-F0-9]{6}$/),

  photo: photo
    .optional()
    .default(''),

  style: z.enum([
    'Casual',
    'Streetwear',
    'Formal',
    'Athletic',
    'Other'
  ])
    .optional()
    .default('Casual'),

  // Validate Approved External Image Sources
  source: z.string()
    .max(300)
    .refine(value =>
      /^https:\/\/(www\.pexels\.com|dummyjson\.com)\//.test(value)
    )
    .optional(),

  sample: z.boolean().optional()

}).strict();

// Validate Outfit Information
export const outfitInput = z.object({

  id,

  name: z.string()
    .trim()
    .min(1)
    .max(80),

  items: z.array(itemInput)
    .min(3)
    .max(5),

  example: z.boolean().optional()

}).strict().superRefine((value, ctx) => {

  // Collect Clothing Categories Within the Outfit
  const cats = value.items.map(item => item.category);

  // Require One Top, Bottom and Shoes Without Duplicate Categories
  if (
    new Set(cats).size !== cats.length ||
    !['Top', 'Bottom', 'Shoes'].every(cat => cats.includes(cat))
  ) {
    ctx.addIssue({
      code: 'custom',
      message: 'Choose one top, bottom and shoes, with optional layers.'
    });
  }
});

// Validate Complete Wardrobe Information
export const wardrobeInput = z.object({

  revision: z.number()
    .int()
    .min(0),

  items: z.array(itemInput)
    .max(200),

  outfits: z.array(outfitInput)
    .max(200)

}).strict().superRefine((value, ctx) => {

  // Prevent Duplicate Clothing and Outfit Identifiers
  for (const key of ['items', 'outfits']) {
    if (
      new Set(value[key].map(item => item.id)).size !==
      value[key].length
    ) {
      ctx.addIssue({
        code: 'custom',
        message: `Duplicate ${key} identifiers.`
      });
    }
  }
});

// ========================================
// CLOTHING ITEM SCHEMA
// ========================================

// Define Individual Clothing Item Structure
const itemSchema = new mongoose.Schema({

  id: {
    type: String,
    required: true
  },

  name: {
    type: String,
    required: true,
    maxLength: 80
  },

  category: {
    type: String,
    enum: categories,
    required: true
  },

  color: {
    type: String,
    required: true
  },

  photo: String,
  style: String,
  source: String,
  sample: Boolean

}, {
  _id: false
});

// ========================================
// OUTFIT SCHEMA
// ========================================

// Define Saved Outfit Structure
const outfitSchema = new mongoose.Schema({

  id: {
    type: String,
    required: true
  },

  name: {
    type: String,
    required: true,
    maxLength: 80
  },

  items: [itemSchema],

  example: Boolean

}, {
  _id: false
});

// ========================================
// USER MODEL
// ========================================

// Define User Account Information
export const User = mongoose.model(
  'User',
  new mongoose.Schema({

    name: {
      type: String,
      required: true,
      maxLength: 80
    },

    // Require a Unique Email Address
    email: {
      type: String,
      required: true,
      unique: true,
      index: true
    },

    // Store Password Hash and Exclude From Default Queries
    passwordHash: {
      type: String,
      required: true,
      select: false
    }

  }, {
    timestamps: true
  })
);

// ========================================
// WARDROBE MODEL
// ========================================

// Define User Wardrobe Storage
export const Wardrobe = mongoose.model(
  'Wardrobe',
  new mongoose.Schema({

    // Associate Each Wardrobe With a Unique User
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true
    },

    // Track Wardrobe Revisions
    revision: {
      type: Number,
      default: 0
    },

    // Store Clothing Items and Saved Outfits
    items: [itemSchema],
    outfits: [outfitSchema]

  }, {
    timestamps: true
  })
);

// ========================================
// PHOTO MODEL
// ========================================

// Define Uploaded Photo Storage
export const Photo = mongoose.model(
  'Photo',
  new mongoose.Schema({

    // Associate Uploaded Photo With Its Owner
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },

    // Store Binary Image Data
    data: {
      type: Buffer,
      required: true
    },

    // Automatically Remove Expired Photos
    expiresAt: {
      type: Date,
      index: {
        expireAfterSeconds: 0
      }
    },

    // Define Default Image Content Type
    contentType: {
      type: String,
      default: 'image/jpeg'
    },

    // Record Photo Creation Date
    createdAt: {
      type: Date,
      default: Date.now
    }

  })
);

// ========================================
// PUBLIC WARDROBE DATA
// ========================================

// Return Wardrobe Information for Client Application
export function publicWardrobe(doc) {
  return {
    revision: doc.revision,
    items: doc.items.map(item => item.toObject()),
    outfits: doc.outfits.map(outfit => outfit.toObject())
  };
}