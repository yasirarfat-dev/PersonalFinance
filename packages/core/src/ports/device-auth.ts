/** Biometric / device-credential prompt and capability query (F-SEC-01, R-08). */
export type DeviceAuthLevel = 'none' | 'secret' | 'biometric-weak' | 'biometric-strong';

export type DeviceAuthOutcome = 'success' | 'cancelled' | 'lockout' | 'unavailable' | 'failed';

export interface DeviceAuth {
  enrolledLevel(): Promise<DeviceAuthLevel>;
  authenticate(reason: string): Promise<DeviceAuthOutcome>;
}
