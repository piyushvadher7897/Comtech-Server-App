import { io } from 'socket.io-client';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SERVER_PRICE_SOCKET_URL } from '../global/constant';
import { ADMIN_TOKEN_KEY } from './adminTokenRefresh';

const SOCKET_NAMESPACE = '/prices';
const SOCKET_URL = `${SERVER_PRICE_SOCKET_URL}${SOCKET_NAMESPACE}`;
const pollingOnly = Platform.OS === 'ios';
// The monitoring host exposes the WebSocket upgrade reliably, while its
// reverse proxy can reject the initial XHR polling handshake on Android.
const SOCKET_TRANSPORTS = pollingOnly ? ['polling'] : ['websocket', 'polling'];

let priceSocket = null;
let lastAuthToken = null;

function readStoredToken() {
  return AsyncStorage.getItem(ADMIN_TOKEN_KEY).then(stored =>
    stored ? String(stored).replace(/^Bearer\s+/i, '').trim() : '',
  );
}

const debugSocket = (...args) => {
  if (__DEV__) {
    console.log('[price-socket]', ...args);
  }
};

const getSocketDebugInfo = socket => ({
  url: socket?.io?.uri || SOCKET_URL,
  path: socket?.io?.opts?.path || '/socket.io',
  namespace: socket?.nsp,
  socketId: socket?.id || null,
  connected: Boolean(socket?.connected),
  transport: socket?.io?.engine?.transport?.name || null,
});

export function getPriceSocket() {
  if (priceSocket) {
    return priceSocket;
  }

  priceSocket = io(SOCKET_URL, {
    transports: SOCKET_TRANSPORTS,
    upgrade: !pollingOnly,
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    auth: {},
  });

  priceSocket.on('connect', () => {
    debugSocket('connected', getSocketDebugInfo(priceSocket));
  });
  priceSocket.on('disconnect', reason => {
    debugSocket('disconnected', { ...getSocketDebugInfo(priceSocket), reason });
  });
  priceSocket.on('connect_error', error => {
    debugSocket('connection error', {
      ...getSocketDebugInfo(priceSocket),
      message: error?.message,
      description: error?.description,
      data: error?.data,
      type: error?.type,
      stack: error?.stack,
    });
  });

  priceSocket.io.on('error', error => {
    debugSocket('manager error', {
      ...getSocketDebugInfo(priceSocket),
      message: error?.message,
      description: error?.description,
      data: error?.data,
    });
  });
  priceSocket.io.on('reconnect_attempt', attempt => {
    debugSocket('reconnect attempt', {
      ...getSocketDebugInfo(priceSocket),
      attempt,
    });
  });

  return priceSocket;
}

/** Connect with the current admin JWT. */
export async function connectPriceSocket() {
  const socket = getPriceSocket();
  let token = '';
  try {
    token = await readStoredToken();
  } catch (_) {
    token = '';
  }

  const tokenChanged = lastAuthToken !== token;
  lastAuthToken = token;
  // The Server Side feed is public, but sends the admin JWT when one exists.
  // This keeps monitoring available before an Admin Side login as well.
  // Keep the token property present for the monitoring server's handshake
  // validator; it accepts an empty token for the public Server Side feed.
  socket.auth = { token };

  if (tokenChanged && socket.connected) {
    socket.disconnect();
  }
  if (!socket.connected) {
    debugSocket('connecting', {
      ...getSocketDebugInfo(socket),
      transports: SOCKET_TRANSPORTS,
      hasToken: Boolean(token),
    });
    socket.connect();
  }
  return socket;
}

/** Backward-compatible name used by HomeScreen when returning to the tab. */
export function syncPriceSocketAuth() {
  return connectPriceSocket();
}

export function disconnectPriceSocket() {
  if (!priceSocket) return;
  priceSocket.auth = {};
  lastAuthToken = null;
  if (priceSocket.connected) {
    priceSocket.disconnect();
  }
}
