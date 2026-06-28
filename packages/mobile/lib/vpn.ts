/**
 * STC VPN Tunnel Manager
 *
 * Architecture:
 * - Android: Uses react-native-v2ray (wraps Xray-core Android AAR)
 *   or falls back to launching V2Ray/Xray via a background service via NativeModules
 * - iOS: NetworkExtension (requires Apple Dev account — not implemented yet)
 *
 * Until native module is installed:
 * - fetchConfig() downloads the Xray JSON config from your API
 * - start() / stop() call the native module (when available)
 * - status() returns current tunnel state
 *
 * To enable real VPN:
 *   bun add react-native-v2ray   (after ejecting Expo to bare workflow)
 *   Then run: npx expo prebuild && npx react-native run-android
 */

import { NativeModules, NativeEventEmitter, Platform } from "react-native";
import { fetchApi } from "./fetchApi";

// Try to load the native V2Ray module (available after ejecting + adding react-native-v2ray)
const V2Ray = NativeModules.V2Ray ?? null;
const V2RayEmitter = V2Ray ? new NativeEventEmitter(V2Ray) : null;

export type VpnStatus = "connected" | "connecting" | "disconnected" | "error";

export interface VpnState {
  status: VpnStatus;
  serverName?: string;
  connectedAt?: Date;
  error?: string;
}

let _state: VpnState = { status: "disconnected" };
let _listeners: Array<(state: VpnState) => void> = [];

function emit(state: VpnState) {
  _state = state;
  _listeners.forEach((fn) => fn(state));
}

/** Subscribe to VPN status changes */
export function onVpnStatus(fn: (state: VpnState) => void) {
  _listeners.push(fn);
  return () => {
    _listeners = _listeners.filter((l) => l !== fn);
  };
}

/** Get current VPN state */
export function getVpnState(): VpnState {
  return _state;
}

/**
 * Fetch Xray config from API for a given server
 */
export async function fetchServerConfig(serverId: number): Promise<any> {
  const res = await fetchApi<{ config: any }>(`/configs/${serverId}`);
  return res.config;
}

/**
 * Connect to a VPN server
 * @param serverId - DB server ID
 * @param serverName - Display name for the server
 */
export async function connectVpn(serverId: number, serverName: string): Promise<void> {
  if (Platform.OS === "ios") {
    throw new Error("iOS VPN not yet implemented. Requires Apple Developer account.");
  }

  emit({ status: "connecting", serverName });

  try {
    // 1. Fetch Xray config from API
    const config = await fetchServerConfig(serverId);

    // 2. If native module available, start real tunnel
    if (V2Ray) {
      const configJson = JSON.stringify(config);

      // react-native-v2ray API
      await V2Ray.startV2Ray(
        serverName,       // notification title
        configJson,       // xray config JSON string
        "",               // assets path (optional)
        "10808",          // socks port
        "10809",          // http port
      );

      // Listen for status updates from native
      V2RayEmitter?.addListener("V2RayStatusChanged", (event: { status: string }) => {
        if (event.status === "CONNECTED") {
          emit({ status: "connected", serverName, connectedAt: new Date() });
        } else if (event.status === "DISCONNECTED") {
          emit({ status: "disconnected" });
        }
      });
    } else {
      // Native module not installed yet — simulate for UI dev
      console.warn("[VPN] react-native-v2ray not installed. Running in UI-only mode.");
      await new Promise((r) => setTimeout(r, 1500)); // simulate connect delay
      emit({ status: "connected", serverName, connectedAt: new Date() });
    }
  } catch (err: any) {
    emit({ status: "error", error: err.message ?? "Connection failed" });
    throw err;
  }
}

/**
 * Disconnect from VPN
 */
export async function disconnectVpn(): Promise<void> {
  if (V2Ray) {
    await V2Ray.stopV2Ray();
  }
  emit({ status: "disconnected" });
}

/**
 * Check if VPN is currently connected
 */
export function isVpnConnected(): boolean {
  return _state.status === "connected";
}

/**
 * Instructions to enable real VPN tunnel on Android:
 *
 * 1. Eject Expo to bare workflow:
 *    npx expo prebuild
 *
 * 2. Install react-native-v2ray:
 *    bun add react-native-v2ray
 *
 * 3. Add to android/app/build.gradle:
 *    implementation project(':react-native-v2ray')
 *
 * 4. Add VPN permission to AndroidManifest.xml:
 *    <uses-permission android:name="android.permission.BIND_VPN_SERVICE" />
 *
 * 5. Request VPN permission at runtime (Android):
 *    import { requestVpnPermission } from 'react-native-v2ray'
 *    await requestVpnPermission()
 *
 * 6. Build:
 *    npx react-native run-android
 */
