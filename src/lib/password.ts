import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback) as (
  password: string,
  salt: string,
  length: number,
) => Promise<Buffer>;

// scrypt is slow on purpose, so guessing passwords from a leaked table is slow too.
// The salt is random per password: two hosts with the same password get different hashes.
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64);
  return `${salt}:${hash.toString('hex')}`;
}

export async function isPasswordCorrect(password: string, stored: string): Promise<boolean> {
  const [salt, expected] = stored.split(':');
  const actual = await scrypt(password, salt, 64);
  // Compares in the same time whether the first or the last byte is wrong.
  return timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}
