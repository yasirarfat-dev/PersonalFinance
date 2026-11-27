import type { Brand } from '@pf/money';

/** UUIDs are stored in Crockford base32 (data-model.md § Identifiers). */
export type Uuid = Brand<string, 'Uuid'>;
declare const entity: unique symbol;
export type BookId = Uuid & { readonly [entity]: 'BookId' };
export type AccountId = Uuid & { readonly [entity]: 'AccountId' };
export type EntryId = Uuid & { readonly [entity]: 'EntryId' };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const UUID_BASE32_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;
const CROCKFORD_DIGITS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function isUuid(value: string): value is Uuid {
  return UUID_BASE32_PATTERN.test(value) || UUID_PATTERN.test(value);
}

/** RFC 9562 § 5.7. Supply 10 random bytes and a Unix millisecond timestamp through the platform ports. */
export function uuidV7(timeMs: number, random: Uint8Array): Uuid {
  if (!Number.isSafeInteger(timeMs) || timeMs < 0 || timeMs > 0xffff_ffff_ffff || random.length !== 10) {
    throw new RangeError('UUIDv7 needs a 48-bit timestamp and ten random bytes');
  }

  let bits = BigInt(timeMs);
  for (const [index, byte] of random.entries()) {
    let value = byte;
    if (index === 0) value = (byte & 0x0f) | 0x70;
    if (index === 2) value = (byte & 0x3f) | 0x80;
    bits = (bits << 8n) | BigInt(value);
  }

  let encoded = '';
  for (let digit = 0; digit < 26; digit += 1) {
    encoded = CROCKFORD_DIGITS.charAt(Number(bits & 31n)) + encoded;
    bits >>= 5n;
  }
  // Encoding 128 bits into 26 digits always produces a canonical Crockford UUID.
  return encoded as Uuid;
}
