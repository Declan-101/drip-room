import { randomBytes, scrypt as derive, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt=promisify(derive);
export async function hashPassword(password) { const salt=randomBytes(16).toString('hex');const key=await scrypt(password,salt,64);return salt+':'+key.toString('hex'); }
export async function verifyPassword(password,hash) { const [salt,hex]=hash.split(':');const key=await scrypt(password,salt,64);const expected=Buffer.from(hex,'hex');return key.length===expected.length&&timingSafeEqual(key,expected); }
