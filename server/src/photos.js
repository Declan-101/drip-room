import sharp from 'sharp';
import { z } from 'zod';
import { Photo } from './models.js';

// Validate Uploaded Image Format and Size
const input = z.object({

  photo: z.string()
    .max(700000)
    .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)

}).strict();

// ========================================
// SAVE UPLOADED PHOTO
// ========================================

export async function savePhoto(req, res) {

  // Validate Submitted Photo Data
  const { photo } = input.parse(req.body);

  // Check Account Photo Storage Limit
  if (
    await Photo.countDocuments({
      owner: req.session.userId
    }) >= 600
  ) {
    return res.status(409).json({
      error: 'Your account photo limit has been reached. Please remove unused photos and try again later.'
    });
  }

  try {

    // Convert Base64 Image Into a Binary Buffer
    const buffer = Buffer.from(
      photo.split(',')[1],
      'base64'
    );

    // Initialise Image Processing
    const image = sharp(buffer, {
      limitInputPixels: 20000000,
      animated: false
    });

    // Retrieve Image Metadata
    const metadata = await image.metadata();

    // Validate Supported Image Formats
    if (!['jpeg', 'png', 'webp'].includes(metadata.format)) {
      return res.status(400).json({
        error: 'Choose a JPG, PNG or WebP image.'
      });
    }

    // Rotate, Resize and Compress Uploaded Image
    const data = await image
      .rotate()
      .resize(1000, 1000, {
        fit: 'inside',
        withoutEnlargement: true
      })
      .flatten({
        background: '#ffffff'
      })
      .jpeg({
        quality: 80
      })
      .toBuffer();

    // Save Processed Image to MongoDB
    const saved = await Photo.create({
      owner: req.session.userId,
      data,
      contentType: 'image/jpeg',

      // Set Initial Photo Expiration to 24 Hours
      expiresAt: new Date(
        Date.now() + 24 * 60 * 60 * 1000
      )
    });

    // Return Uploaded Photo URL
    res.status(201).json({
      photo: `/api/photos/${saved.id}`
    });

  } catch (error) {

    // Forward Database Validation Errors
    if (error.name === 'ValidationError') {
      throw error;
    }

    // Handle Invalid or Unreadable Images
    res.status(400).json({
      error: 'This image could not be opened. Choose another photo.'
    });
  }
}

// ========================================
// RETRIEVE UPLOADED PHOTO
// ========================================

export async function getPhoto(req, res) {

  // Validate MongoDB Photo Identifier
  if (!/^[a-f0-9]{24}$/.test(req.params.id)) {
    return res.status(404).end();
  }

  // Retrieve Photo Belonging to Current User
  const photo = await Photo.findOne({
    _id: req.params.id,
    owner: req.session.userId
  });

  // Return Not Found if Photo Is Unavailable
  if (!photo) {
    return res.status(404).end();
  }

  // Return Image With Appropriate Security Headers
  res.type('image/jpeg')
    .set('X-Content-Type-Options', 'nosniff')
    .send(photo.data);
}