/**
 * Admin Side only — fund deposit approval push notifications.
 * Registers FCM token with local ADMIN_APP_URL after admin login.
 */
import {
  AuthorizationStatus,
  getMessaging,
} from '@react-native-firebase/messaging';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {PermissionsAndroid, Platform} from 'react-native';
import {ADMIN_APP_URL} from '../global/constant';
import api, { ADMIN_PANEL_API_BASE } from './adminPanelApi';
import {ADMIN_TOKEN_KEY} from './adminTokenRefresh';
import {handleFundDepositNotification, handleFundWithdrawNotification} from '../admin/utils/adminNotificationNavigation';
import {ensureRemoteMessageRegistration} from './remoteMessageRegistration';

const ADMIN_DEVICE_TOKEN_KEY = 'admin_fcm_token';
const ADMIN_TOKEN_STORED_KEY = 'admin_token_stored';
const LOG = '[AdminFCM]';
const messaging = getMessaging();
let adminNotificationSyncPromise = null;

export const isAdminNotificationsEnabled = async () => {
  const stored = await AsyncStorage.getItem(ADMIN_TOKEN_STORED_KEY);
  return stored === 'Yes';
};

const requestNotificationPermission = async () => {
  if (Platform.OS === 'android') {
    if (Platform.Version < 33) {
      return true;
    }

    const permission =
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS ||
      'android.permission.POST_NOTIFICATIONS';

    const alreadyGranted = await PermissionsAndroid.check(permission);
    if (alreadyGranted) {
      return true;
    }

    const result = await PermissionsAndroid.request(permission);
    // On some Android versions the request result can be stale while the
    // permission state has already changed. Confirm the actual state before
    // reporting a denial to the post-login prompt.
    const granted =
      result === PermissionsAndroid.RESULTS.GRANTED ||
      (await PermissionsAndroid.check(permission));
    if (!granted) {
      console.warn(LOG, 'Android POST_NOTIFICATIONS denied:', result);
    }
    return granted;
  }

  const authStatus = await messaging.requestPermission();
  const enabled =
    authStatus === AuthorizationStatus.AUTHORIZED ||
    authStatus === AuthorizationStatus.PROVISIONAL;

  if (!enabled) {
    console.warn(LOG, 'iOS notification permission denied');
  }
  return enabled;
};

export const registerAdminDeviceToken = async fcmToken => {
  if (!fcmToken) {
    console.warn(LOG, 'Skipped — empty FCM token');
    return {success: false, reason: 'no_token'};
  }

  const authToken = await AsyncStorage.getItem(ADMIN_TOKEN_KEY);
  if (!authToken) {
    console.warn(LOG, 'Skipped — log in to Admin Side first');
    return {success: false, reason: 'not_logged_in'};
  }

  const url = `${ADMIN_APP_URL}${ADMIN_PANEL_API_BASE}/notification/device-token`;
  console.log(LOG, 'POST', url);

  try {
    // Use the shared client: it adds the admin JWT and encrypts the JSON
    // body before setting x-payload-encrypted. A raw axios call here would
    // send {token} as plaintext and trigger PAYLOAD_ENCRYPTION_MISMATCH.
    const result = await api.post(
      `${ADMIN_PANEL_API_BASE}/notification/device-token`,
      {token: fcmToken},
      {timeout: 15000},
    );

    await AsyncStorage.setItem(ADMIN_TOKEN_STORED_KEY, 'Yes');
    await AsyncStorage.setItem(ADMIN_DEVICE_TOKEN_KEY, fcmToken);
    console.log(LOG, 'Registered OK:', result.status, result.data);
    return {success: true, data: result.data};
  } catch (err) {
    console.error(
      LOG,
      'Register FAILED:',
      err.response?.status,
      err.response?.data || err.message,
    );
    return {
      success: false,
      reason: 'api_error',
      status: err.response?.status,
      message: err.response?.data?.error || err.message,
    };
  }
};

const syncAdminFcmTokenOnce = async () => {
  console.log(LOG, 'sync started | backend:', ADMIN_APP_URL);
  try {
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) {
      return {success: false, reason: 'permission_denied'};
    }

    await ensureRemoteMessageRegistration(messaging);
    const fcmToken = await messaging.getToken();

    if (!fcmToken) {
      console.warn(LOG, 'getToken returned empty');
      return {success: false, reason: 'no_fcm_token'};
    }

    console.log(LOG, 'token:', fcmToken.slice(0, 24) + '...');
    const result = await registerAdminDeviceToken(fcmToken);
    return {...result, tokenPrefix: fcmToken.slice(0, 24)};
  } catch (err) {
    console.error(LOG, 'sync error:', err?.message || err);
    return {success: false, reason: 'error', message: err?.message || String(err)};
  }
};

/**
 * Share one in-flight permission/token request across all admin lifecycle
 * callers. Login, session restore, and AppState activation can fire together;
 * only one native permission request should ever run at a time.
 */
export const syncAdminFcmToken = () => {
  if (adminNotificationSyncPromise) {
    return adminNotificationSyncPromise;
  }

  adminNotificationSyncPromise = syncAdminFcmTokenOnce().finally(() => {
    adminNotificationSyncPromise = null;
  });

  return adminNotificationSyncPromise;
};

export const setupAdminNotificationHandlers = (onDepositNotification, lastMessageIdRef) => {
  const handleMessage = remoteMessage => {
    const type = remoteMessage?.data?.type;
    const isDeposit = type === 'fund_deposit_pending';
    const isWithdraw = type === 'fund_withdraw_pending';

    if (isDeposit) {
      console.log(LOG, 'Fund deposit push:', remoteMessage?.notification?.title);
      handleFundDepositNotification(remoteMessage);
      onDepositNotification?.(remoteMessage);
    } else if (isWithdraw) {
      console.log(LOG, 'Fund withdraw push:', remoteMessage?.notification?.title);
      handleFundWithdrawNotification(remoteMessage);
      onDepositNotification?.(remoteMessage);
    }
  };

  const onMessage = remoteMessage => {
    if (remoteMessage.messageId === lastMessageIdRef?.current) {
      return;
    }
    if (lastMessageIdRef) {
      lastMessageIdRef.current = remoteMessage.messageId;
    }
    handleMessage(remoteMessage);
  };

  const unsubscribe = messaging.onMessage(onMessage);

  messaging.onNotificationOpenedApp(remoteMessage => {
    console.log(LOG, 'Opened from background');
    onMessage(remoteMessage);
  });

  messaging.getInitialNotification().then(remoteMessage => {
    if (remoteMessage) {
      console.log(LOG, 'Opened from quit');
      onMessage(remoteMessage);
    }
  });

  const unsubscribeRefresh = messaging.onTokenRefresh(async newToken => {
    console.log(LOG, 'Token refreshed — re-registering with local backend');
    await registerAdminDeviceToken(newToken);
    await AsyncStorage.setItem(ADMIN_DEVICE_TOKEN_KEY, newToken);
  });

  return () => {
    unsubscribe();
    unsubscribeRefresh();
  };
};
