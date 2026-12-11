import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import SplashScreen from './src/screens/SplashScreen';
import { AlertMessage } from './src/utils/AlertMessage';
import {
  initializeFirebaseMessaging,
  setupForegroundNotificationHandlers,
} from './src/services/firebaseMessaging';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MainTabNavigator from './src/navigation/MainTabNavigator';
import { AdminProvider, useAdmin } from './src/admin/context/AdminContext';
import AdminLoginScreen from './src/admin/screens/AdminLoginScreen';
import AdminOtpScreen from './src/admin/screens/AdminOtpScreen';
import AdminForgotPasswordScreen from './src/admin/screens/AdminForgotPasswordScreen';
import AdminForgotOtpScreen from './src/admin/screens/AdminForgotOtpScreen';
import AdminResetPasswordScreen from './src/admin/screens/AdminResetPasswordScreen';

const AuthGate = () => {
  const { user, pendingLogin, clearPendingLogin, restoreSession } = useAdmin();
  const lastMessageIdRef = useRef(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const [authStage, setAuthStage] = useState('login');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');

  useEffect(() => {
    let mounted = true;
    restoreSession().finally(() => {
      if (mounted) setIsRestoring(false);
    });
    return () => {
      mounted = false;
    };
  }, [restoreSession]);

  useEffect(() => {
    if (!user) return undefined;

    let cleanupMessaging = () => {};
    const setup = async () => {
      cleanupMessaging = await initializeFirebaseMessaging();
    };
    setup();

    const unsubscribe = setupForegroundNotificationHandlers(remoteMessage => {
      if (remoteMessage.messageId === lastMessageIdRef.current) return;
      if (remoteMessage?.data?.type === 'fund_deposit_pending') return;

      lastMessageIdRef.current = remoteMessage.messageId;
      const notify = remoteMessage.notification;
      if (!notify) return;

      AlertMessage({
        title: notify.title,
        message: notify.body,
        okText: 'Ok',
        okButton: () => {},
      });
    });

    return () => {
      cleanupMessaging();
      unsubscribe();
    };
  }, [user]);

  if (isRestoring) {
    return (
      <View style={styles.authLoading}>
        <ActivityIndicator size="large" color="#D4AF37" />
      </View>
    );
  }

  if (user) return <MainTabNavigator />;

  if (pendingLogin) {
    return (
      <AdminOtpScreen
        onBack={() => {
          clearPendingLogin();
          setAuthStage('login');
        }}
      />
    );
  }

  if (authStage === 'forgotEmail') {
    return (
      <AdminForgotPasswordScreen
        onBack={() => setAuthStage('login')}
        onOtpSent={email => {
          setForgotEmail(email);
          setForgotOtp('');
          setAuthStage('forgotOtp');
        }}
      />
    );
  }

  if (authStage === 'forgotOtp') {
    return (
      <AdminForgotOtpScreen
        email={forgotEmail}
        onBack={() => setAuthStage('forgotEmail')}
        onContinue={otp => {
          setForgotOtp(otp);
          setAuthStage('resetPassword');
        }}
      />
    );
  }

  if (authStage === 'resetPassword') {
    return (
      <AdminResetPasswordScreen
        email={forgotEmail}
        otp={forgotOtp}
        onBack={() => setAuthStage('forgotOtp')}
        onSuccess={() => {
          setForgotEmail('');
          setForgotOtp('');
          setAuthStage('login');
        }}
      />
    );
  }

  return <AdminLoginScreen onForgotPassword={() => setAuthStage('forgotEmail')} />;
};

const App = () => {
  const [isSplashVisible, setIsSplashVisible] = React.useState(true);

  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }}>
        {isSplashVisible ? (
          <SplashScreen onAnimationComplete={() => setIsSplashVisible(false)} />
        ) : (
          <NavigationContainer>
            <AdminProvider>
              <AuthGate />
            </AdminProvider>
          </NavigationContainer>
        )}
      </View>
    </SafeAreaProvider>
  );
};

const styles = StyleSheet.create({
  authLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#101010',
  },
});

export default App;
