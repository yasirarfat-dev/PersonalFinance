/** Cryptographic primitives. The implementation (typage on Hermes vs native age) is decided by R-02. */
export interface Crypto {
  randomBytes(length: number): Uint8Array;
  sha256(data: Uint8Array): Uint8Array;
  hkdf(ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number): Uint8Array;
  ageEncrypt(plaintext: AsyncIterable<Uint8Array>, passphrase: string): AsyncIterable<Uint8Array>;
  ageDecrypt(ciphertext: AsyncIterable<Uint8Array>, passphrase: string): AsyncIterable<Uint8Array>;
}
