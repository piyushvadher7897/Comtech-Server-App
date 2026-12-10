import QuickCrypto from 'react-native-quick-crypto';
import { Buffer } from 'buffer';
import { PAYLOAD_ENCRYPTION_KEY } from '../global/constant';

const getKey = () => {
  const key = Buffer.from(String(PAYLOAD_ENCRYPTION_KEY || ''), 'utf8');
  if (key.length !== 32) {
    throw new Error('PAYLOAD_ENCRYPTION_KEY must be exactly 32 bytes');
  }
  return key;
};

export const isEncryptedEnvelope = value => Boolean(
  value &&
    typeof value === 'object' &&
    typeof value.encryptedData === 'string' &&
    value.encryptedData &&
    typeof value.iv === 'string' &&
    value.iv &&
    typeof value.tag === 'string' &&
    value.tag,
);

export const encryptPayload = data => {
  if (!data) {
    return data;
  }

  const iv = QuickCrypto.randomBytes(12);
  const cipher = QuickCrypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const json = typeof data === 'string' ? data : JSON.stringify(data);
  const encrypted = Buffer.concat([
    cipher.update(json, 'utf8'),
    cipher.final(),
  ]).toString('base64');

  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    tag: cipher.getAuthTag().toString('hex'),
  };
};

export const decryptPayload = (encryptedData, hexIv, hexTag) => {
  const iv = Buffer.from(hexIv, 'hex');
  const tag = Buffer.from(hexTag, 'hex');
  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error('Invalid encrypted payload');
  }

  const decipher = QuickCrypto.createDecipheriv('aes-256-gcm', getKey(), iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(encryptedData, 'base64')),
    decipher.final(),
  ]).toString('utf8');

  try {
    return JSON.parse(plaintext);
  } catch (_) {
    return plaintext;
  }
};
