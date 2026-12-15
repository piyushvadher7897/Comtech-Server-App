import {Platform} from 'react-native';

// Both Server Side and Admin Side use the same Firebase Messaging instance.
// Serialize APNs registration so two lifecycle callbacks cannot register at
// the same time (RNFirebase rejects overlapping registration attempts).
let registrationPromise = null;

export const ensureRemoteMessageRegistration = messaging => {
  if (Platform.OS !== 'ios' || messaging.isDeviceRegisteredForRemoteMessages) {
    return Promise.resolve();
  }

  if (!registrationPromise) {
    registrationPromise = messaging
      .registerDeviceForRemoteMessages()
      .finally(() => {
        registrationPromise = null;
      });
  }

  return registrationPromise;
};
