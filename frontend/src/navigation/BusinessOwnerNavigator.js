import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import BusinessDashboardScreen from '../screens/business/BusinessDashboardScreen';
import ServicesScreen from '../screens/business/ServicesScreen';
import AvailabilityScreen from '../screens/business/AvailabilityScreen';
import AppointmentsScreen from '../screens/business/AppointmentsScreen';
import BusinessProfileScreen from '../screens/business/BusinessProfileScreen';
import ChatInboxScreen from '../screens/business/ChatInboxScreen';

import NotificationsScreen from '../screens/shared/NotificationsScreen';
import SettingsScreen from '../screens/shared/SettingsScreen';
import ChatScreen from '../screens/shared/ChatScreen';
import { createStackScreenOptions, createTabNavigatorScreenOptions } from './navigationOptions';

const Tab = createBottomTabNavigator();
const DashboardStack = createNativeStackNavigator();
const ServicesStack = createNativeStackNavigator();
const AppointmentsStack = createNativeStackNavigator();
const MessagesStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();

const largeTitleStackOptions = createStackScreenOptions({
  headerLargeTitle: true,
});

const businessOwnerTabIcons = {
  DashboardTab: { active: 'analytics', inactive: 'analytics-outline' },
  ServicesTab: { active: 'reader', inactive: 'reader-outline' },
  AppointmentsTab: { active: 'calendar', inactive: 'calendar-outline' },
  MessagesTab: { active: 'chatbubble', inactive: 'chatbubble-outline' },
  ProfileTab: { active: 'briefcase', inactive: 'briefcase-outline' },
};

const DashboardStackNavigator = () => (
  <DashboardStack.Navigator
    initialRouteName="Dashboard"
    screenOptions={largeTitleStackOptions}
  >
    <DashboardStack.Screen
      name="Dashboard"
      component={BusinessDashboardScreen}
      options={{ title: 'Overview' }}
    />
    <DashboardStack.Screen
      name="Notifications"
      component={NotificationsScreen}
      options={{ title: 'Notifications' }}
    />
    <DashboardStack.Screen
      name="Chat"
      component={ChatScreen}
      options={({ route }) => ({
        title: route.params?.otherUser?.name || 'Chat',
        animation: 'slide_from_right',
      })}
    />
  </DashboardStack.Navigator>
);

const ServicesStackNavigator = () => (
  <ServicesStack.Navigator
    initialRouteName="Services"
    screenOptions={largeTitleStackOptions}
  >
    <ServicesStack.Screen
      name="Services"
      component={ServicesScreen}
      options={{ title: 'Services' }}
    />
    <ServicesStack.Screen
      name="Availability"
      component={AvailabilityScreen}
      options={{
        title: 'Availability',
        animation: 'slide_from_right',
      }}
    />
  </ServicesStack.Navigator>
);

const AppointmentsStackNavigator = () => (
  <AppointmentsStack.Navigator
    initialRouteName="Appointments"
    screenOptions={largeTitleStackOptions}
  >
    <AppointmentsStack.Screen
      name="Appointments"
      component={AppointmentsScreen}
      options={{ title: 'Appointments' }}
    />
    <AppointmentsStack.Screen
      name="Chat"
      component={ChatScreen}
      options={({ route }) => ({
        title: route.params?.otherUser?.name || 'Chat',
        animation: 'slide_from_right',
      })}
    />
  </AppointmentsStack.Navigator>
);

const MessagesStackNavigator = () => (
  <MessagesStack.Navigator
    initialRouteName="Inbox"
    screenOptions={largeTitleStackOptions}
  >
    <MessagesStack.Screen
      name="Inbox"
      component={ChatInboxScreen}
      options={{ title: 'Messages' }}
    />
    <MessagesStack.Screen
      name="Chat"
      component={ChatScreen}
      options={({ route }) => ({
        title: route.params?.otherUser?.name || 'Chat',
        animation: 'slide_from_right',
      })}
    />
  </MessagesStack.Navigator>
);

const ProfileStackNavigator = () => (
  <ProfileStack.Navigator
    initialRouteName="Profile"
    screenOptions={largeTitleStackOptions}
  >
    <ProfileStack.Screen
      name="Profile"
      component={BusinessProfileScreen}
      options={{ title: 'Business Profile' }}
    />
    <ProfileStack.Screen
      name="Settings"
      component={SettingsScreen}
      options={{ title: 'Settings' }}
    />
  </ProfileStack.Navigator>
);

const BusinessOwnerNavigator = () => (
  <Tab.Navigator
    initialRouteName="DashboardTab"
    screenOptions={createTabNavigatorScreenOptions({
      iconMap: businessOwnerTabIcons,
    })}
  >
    <Tab.Screen
      name="DashboardTab"
      component={DashboardStackNavigator}
      options={{ tabBarLabel: 'Dashboard' }}
    />
    <Tab.Screen
      name="ServicesTab"
      component={ServicesStackNavigator}
      options={{ tabBarLabel: 'Services' }}
    />
    <Tab.Screen
      name="AppointmentsTab"
      component={AppointmentsStackNavigator}
      options={{ tabBarLabel: 'Schedule' }}
    />
    <Tab.Screen
      name="MessagesTab"
      component={MessagesStackNavigator}
      options={{ tabBarLabel: 'Messages' }}
    />
    <Tab.Screen
      name="ProfileTab"
      component={ProfileStackNavigator}
      options={{ tabBarLabel: 'Profile' }}
    />
  </Tab.Navigator>
);

export default BusinessOwnerNavigator;
