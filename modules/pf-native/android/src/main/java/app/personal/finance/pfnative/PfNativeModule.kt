package app.personal.finance.pfnative

import android.os.Build
import io.github.expo.modules.v2.ExpoModule
import io.github.expo.modules.v2.JS
import io.github.expo.modules.v2.Module

/**
 * Android capabilities Expo does not cover, exposed behind typed ports in @pf/core (architecture.md § Ports and adapters).
 *
 * F-PLAT-09 grows this into: WorkManager unique jobs without a network constraint (R-06), persisted SAF tree access (R-03),
 * Keystore AES-GCM wrap/unwrap and PIN HMAC (R-05), and privacy-screen controls (FLAG_SECURE, recents screenshots).
 * Errors cross the bridge as stable codes (e.g. KEY_INVALIDATED, SAF_PERMISSION_LOST), never as raw exception text.
 */
@ExpoModule("PfNative")
class PfNativeModule : Module() {
  /** Bridge contract version. Bump it when a breaking change is made to any function signature. */
  @JS
  fun getBridgeVersion(): Int = BRIDGE_VERSION

  @JS
  fun getApiLevel(): Int = Build.VERSION.SDK_INT

  private companion object {
    const val BRIDGE_VERSION = 1
  }
}
