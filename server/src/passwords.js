import {
  randomBytes,
  scrypt as derive,
  timingSafeEqual
} from 'node:crypto';

import { promisify } from 'node:util';

// Convert Scrypt to a Promise-Based Function
const scrypt = promisify(derive);

// Generate Secure Password Hash
export async function hashPassword(password) {

  // Generate Random Salt
  const salt = randomBytes(16).toString('hex');

  // Derive Password Hash Using Scrypt
  const key = await scrypt(password, salt, 64);

  // Combine Salt and Password Hash
  return salt + ':' + key.toString('hex');
}

// Verify Submitted Password Against Stored Hash
export async function verifyPassword(password, hash) {

  // Extract Salt and Stored Password Hash
  const [salt, hex] = hash.split(':');

  // Derive Hash From Submitted Password
  const key = await scrypt(password, salt, 64);

  // Convert Stored Hash Into a Buffer
  const expected = Buffer.from(hex, 'hex');

  // Compare Hashes Using Timing-Safe Comparison
  return key.length === expected.length &&
    timingSafeEqual(key, expected);
}