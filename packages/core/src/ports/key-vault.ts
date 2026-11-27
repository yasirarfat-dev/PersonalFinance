/**
 * KeyVault: wraps and unwraps the database encryption key (DEK) and holds the PIN verifier (D-010, security-and-recovery.md § Encryption).
 * Device adapter: pf-native → Android Keystore (F-PLAT-09.AC3). Errors are normalised codes such as `KEY_INVALIDATED`.
 */
export interface KeyVault {
  wrapDataKey(dek: Uint8Array): Promise<Uint8Array>;
  unwrapDataKey(wrapped: Uint8Array): Promise<Uint8Array>;
  storeRecoveryKey(recoveryKey: string): Promise<void>;
  readRecoveryKey(): Promise<string | null>;
  setPinVerifier(pin: string): Promise<void>;
  verifyPin(pin: string): Promise<boolean>;
}
