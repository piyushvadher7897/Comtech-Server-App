import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import AdminDashboardScreen from '../admin/screens/AdminDashboardScreen';
import FundDepositListScreen from '../admin/screens/FundDepositListScreen';
import FundWithdrawListScreen from '../admin/screens/FundWithdrawListScreen';
import AdminApprovalsScreen from '../admin/screens/AdminApprovalsScreen';
import AdminProfileScreen from '../admin/screens/AdminProfileScreen';
import DepositDetailScreen from '../admin/screens/DepositDetailScreen';
import WithdrawDetailScreen from '../admin/screens/WithdrawDetailScreen';
import TakeActionScreen from '../admin/screens/TakeActionScreen';
import TakeWithdrawActionScreen from '../admin/screens/TakeWithdrawActionScreen';
import ApprovalSuccessScreen from '../admin/screens/ApprovalSuccessScreen';
import AdminTabBar from '../admin/components/AdminTabBar';
import AdminNotificationHandler from '../admin/components/AdminNotificationHandler';
import AdminDepositNotificationListener from '../admin/components/AdminDepositNotificationListener';
import AdminPostLoginNotificationPrompt from '../admin/components/AdminPostLoginNotificationPrompt';
import AdminDepositsScreen from '../admin/screens/AdminDepositsScreen';
import AdminSideDrawer from '../admin/components/AdminSideDrawer';
import { AdminDrawerProvider } from '../admin/context/AdminDrawerContext';
import UserListScreen from '../admin/screens/UserListScreen';
import { BuyGoldListScreen, SellGoldListScreen } from '../admin/screens/TradeListScreen';
import AuditListScreen from '../admin/screens/AuditListScreen';

const AdminStack = createNativeStackNavigator();
const AdminTabs = createBottomTabNavigator();

const AdminTabNavigator = () => (
  <>
    <AdminNotificationHandler />
    <AdminPostLoginNotificationPrompt />
    <AdminTabs.Navigator
      tabBar={props => <AdminTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0,
        },
      }}>
      <AdminTabs.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
        options={{ tabBarLabel: 'Home' }}
      />
      <AdminTabs.Screen
        name="AdminDeposits"
        component={AdminDepositsScreen}
        options={{ tabBarLabel: 'Funds' }}
      />
      <AdminTabs.Screen
        name="AdminApprovals"
        component={AdminApprovalsScreen}
        options={{ tabBarLabel: 'Approve' }}
      />
      <AdminTabs.Screen
        name="AdminProfile"
        component={AdminProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </AdminTabs.Navigator>
  </>
);

const AdminNavigator = () => {
  return (
    <>
      <AdminDepositNotificationListener />
      <AdminDrawerProvider>
        <AdminSideDrawer />
        <AdminStack.Navigator screenOptions={{ headerShown: false }}>
          <AdminStack.Screen name="AdminTabs" component={AdminTabNavigator} />
          <AdminStack.Screen name="UserList" component={UserListScreen} />
          <AdminStack.Screen name="FundDepositList" component={FundDepositListScreen} />
          <AdminStack.Screen name="FundWithdrawList" component={FundWithdrawListScreen} />
          <AdminStack.Screen name="BuyGoldList" component={BuyGoldListScreen} />
          <AdminStack.Screen name="SellGoldList" component={SellGoldListScreen} />
          <AdminStack.Screen name="AuditList" component={AuditListScreen} />
          <AdminStack.Screen name="DepositDetail" component={DepositDetailScreen} />
          <AdminStack.Screen name="WithdrawDetail" component={WithdrawDetailScreen} />
          <AdminStack.Screen name="TakeAction" component={TakeActionScreen} />
          <AdminStack.Screen name="TakeWithdrawAction" component={TakeWithdrawActionScreen} />
          <AdminStack.Screen
            name="ApprovalSuccess"
            component={ApprovalSuccessScreen}
            options={{ gestureEnabled: false }}
          />
        </AdminStack.Navigator>
      </AdminDrawerProvider>
    </>
  );
};

export default AdminNavigator;
