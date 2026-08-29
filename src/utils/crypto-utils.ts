import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { env } from '../config/env';
import { ERROR_MESSAGES } from './error-messages';
import { throwError } from './errors-utils';

const ALGORITHM = 'aes-256-gcm';
const FORMAT_VERSION = 'v1';
const IV_LENGTH = 12;

const resolveKey = (hexKey: string): Buffer => {
  if (!/^[a-f0-9]{64}$/i.test(hexKey)) {
    throw new Error('Encryption key must be exactly 64 hexadecimal characters');
  }
  return Buffer.from(hexKey, 'hex');
};

/**
 * Encrypts provider token material using authenticated AES-256-GCM.
 */
export const encryptToken = (
  plaintext: string,
  hexKey: string = env.tokenEncryptionKey
): string => {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, resolveKey(hexKey), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    FORMAT_VERSION,
    iv.toString('hex'),
    authTag.toString('hex'),
    ciphertext.toString('hex'),
  ].join(':');
};

/**
 * Decrypts a versioned token and rejects modified ciphertext or auth tags.
 */
export const decryptToken = (
  encryptedValue: string,
  hexKey: string = env.tokenEncryptionKey
): string => {
  try {
    const [version, ivHex, authTagHex, ciphertextHex] = encryptedValue.split(':');
    if (
      version !== FORMAT_VERSION ||
      !ivHex ||
      !authTagHex ||
      !ciphertextHex
    ) {
      throw new Error('Unsupported encrypted token format');
    }

    const decipher = createDecipheriv(
      ALGORITHM,
      resolveKey(hexKey),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));

    return Buffer.concat([
      decipher.update(Buffer.from(ciphertextHex, 'hex')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    throw throwError(ERROR_MESSAGES.SERVER_ERRORS.TOKEN_DECRYPTION_FAILED);
  }
};
