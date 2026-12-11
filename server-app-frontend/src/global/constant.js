// ─── Server Side tab (prices, socket, server status, notifications) ───
// Always production — independent of Admin Side local dev settings.
const SERVER_PROD_URL = 'https://monitor.comtechgold.com';
// const SERVER_PROD_URL = 'http://192.168.1.7:5060';
const SERVER_SOCKET_PROD = 'https://monitor.comtechgold.com';
// Gold price Socket.IO feed uses the same production API host as cGold.
const SERVER_PRICE_SOCKET_PROD = 'https://appapi.comtechgold.com';
// const SERVER_SOCKET_LOCAL = 'ws://192.168.1.7:5081';

// ─── Admin Side tab (fund deposit approval — /api/appadmin/*) ───
const ADMIN_PROD_URL = 'https://demoapi.comtechgold.com';
const ADMIN_LOCAL_PORT = 5001; // match cgoldBack_new_transform/envs/local.env PORT

// Set Mac LAN IP when testing admin on a physical phone (e.g. '192.168.1.42')
const ADMIN_LOCAL_HOST = null;
// const ADMIN_LOCAL_HOST = '192.168.1.4';

// true = release APK also uses http://78.129.235.52:5056 for admin APIs.
// false = release APK uses https://appapi.comtechgold.com
const ADMIN_USE_REMOTE_TEST = false;

const getLocalAdminUrl = () => {
  if (ADMIN_LOCAL_HOST) {
    return `http://${ADMIN_LOCAL_HOST}:${ADMIN_LOCAL_PORT}`;
  }
  // Same remote admin host for Android and iOS
  return `http://78.129.235.52:${ADMIN_LOCAL_PORT}`;
};

// Server Side — always uses production/remote backend (prices, status socket, notifications)
export const SERVER_APP_URL = SERVER_PROD_URL;
export const Shoket_URL = SERVER_SOCKET_PROD;
export const SERVER_PRICE_SOCKET_URL = SERVER_PRICE_SOCKET_PROD;

// Admin Side — live users. Set ADMIN_USE_REMOTE_TEST = true to use the test host.
export const ADMIN_APP_URL = ADMIN_USE_REMOTE_TEST
  ? getLocalAdminUrl()
  : ADMIN_PROD_URL;

// Sent on all Admin Side API calls so backend can:
// 1) identify this as the internal Server App
// 2) bypass mobile app-version enforcement (okhttp UA looks like Android)
export const SERVER_APP_USER_AGENT = 'ComTechServer/1.0';
export const SERVER_APP_HEADERS = {
  'User-Agent': SERVER_APP_USER_AGENT,
  comtechserver: 'true',
  // The backend uses the same metadata gate for browser admin-panel and
  // Server App requests. Keep these values in the shared header object so
  // login, refresh, and every apiClient request pass that gate consistently.
  'x-cw1r7l': 'server-app',
  'x-cw8b0d': ADMIN_PROD_URL,
  'x-cw8f2a': 'server-app',
  'x-cw7k1p': 'server-app',
  'x-cw5h4r': 'server-app',
  'x-cw6n3q': 'server-app',
};

// Must match PAYLOAD_ENCRYPTION_KEY on the API and the mobile app.
// AES-256-GCM requires exactly 32 UTF-8 bytes.
export const PAYLOAD_ENCRYPTION_KEY = 'bzuLI4r5rM66ta8B+t55zMNiZsiZYtBR';

// Backward compatibility for server-side screens (HomeScreen socket, etc.)
export const APP_URL = SERVER_APP_URL;

// if (__DEV__ || ADMIN_USE_REMOTE_TEST) {
//   console.log('[Server Side] API:', SERVER_APP_URL);
//   console.log('[Server Side] Socket:', Shoket_URL);
//   console.log('[Admin Side]  API:', ADMIN_APP_URL);
// }
console.log('=== API ENVIRONMENT CONFIGURATION ===');
console.log('[Server Side] API URL:   ', SERVER_APP_URL);
console.log('[Server Side] Socket URL:', Shoket_URL);
console.log('[Admin Side]  API URL:   ', ADMIN_APP_URL);
console.log('======================================');
