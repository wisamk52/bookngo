import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import SettingsScreen from '../screens/shared/SettingsScreen';
import { createStackScreenOptions, createTabNavigatorScreenOptions } from './navigationOptions';

const Tab = createBottomTabNavigator();
const DashboardStack = createNativeStackNavigator();
const NotificationsStack = createNativeStackNavigator();
const SettingsStack = createNativeStackNavigator();

const largeTitleStackOptions = createStackScreenOptions({
  headerLargeTitle: true,
});

const adminTabIcons = {
  AdminDashboardTab: 'speedometer-outline',
  AdminNotificationsTab: 'notifications-outline',
  AdminSettingsTab: 'settings-outline',
};

const DashboardStackNavigator = () => (
  <DashboardStack.Navigator
    initialRouteName="AdminDashboard"
    screenOptions={largeTitleStackOptions}
  >
    <DashboardStack.Screen
      name="AdminDashboard"
      component={AdminDashboardScreen}
      options={{ title: 'Admin Overview' }}
    />
  </DashboardStack.Navigator>
);

const NotificationsStackNavigator = () => (
  <NotificationsStack.Navigator
    screenOptions={largeTitleStackOptions}
  >
    <NotificationsStack.Screen
      name="AdminNotifications"
      component={NotificationsScreen}
      options={{ title: 'Notifications' }}
    />
  </NotificationsStack.Navigator>
);

const SettingsStackNavigator = () => (
  <SettingsStack.Navigator
    screenOptions={largeTitleStackOptions}
  >
    <SettingsStack.Screen
      name="AdminSettings"
      component={SettingsScreen}
      options={{ title: 'Settings' }}
    />
  </SettingsStack.Navigator>
);

const AdminNavigator = () => (
  <Tab.Navigator
    initialRouteName="AdminDashboardTab"
    screenOptions={createTabNavigatorScreenOptions({
      iconMap: adminTabIcons,
    })}
  >
    <Tab.Screen
      name="AdminDashboardTab"
      component={DashboardStackNavigator}
      options={{ tabBarLabel: 'Dashboard' }}
    />
    <Tab.Screen
      name="AdminNotificationsTab"
      component={NotificationsStackNavigator}
      options={{ tabBarLabel: 'Notifications' }}
    />
    <Tab.Screen
      name="AdminSettingsTab"
      component={SettingsStackNavigator}
      options={{ tabBarLabel: 'Settings' }}
    />
  </Tab.Navigator>
);

export default AdminNavigator;
