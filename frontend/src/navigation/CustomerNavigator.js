import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import CustomerHomeScreen from '../screens/customer/CustomerHomeScreen';
import SearchScreen from '../screens/customer/SearchScreen';
import SearchFiltersScreen from '../screens/customer/SearchFiltersScreen';
import BookingsScreen from '../screens/customer/BookingsScreen';
import CustomerProfileScreen from '../screens/customer/CustomerProfileScreen';
import ChatInboxScreen from '../screens/customer/ChatInboxScreen';
import BookingHistoryScreen from '../screens/customer/BookingHistoryScreen';
import FavoriteServicesScreen from '../screens/customer/FavoriteServicesScreen';
import FavoriteBusinessesScreen from '../screens/customer/FavoriteBusinessesScreen';
import NotificationPreferencesScreen from '../screens/customer/NotificationPreferencesScreen';
import LocationPreferencesScreen from '../screens/customer/LocationPreferencesScreen';
import PaymentPreferencesScreen from '../screens/customer/PaymentPreferencesScreen';

import NotificationsScreen from '../screens/shared/NotificationsScreen';
import SettingsScreen from '../screens/shared/SettingsScreen';
import ChatScreen from '../screens/shared/ChatScreen';
import { createStackScreenOptions, createTabNavigatorScreenOptions } from './navigationOptions';

const Tab = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();
const SearchStack = createNativeStackNavigator();
const BookingsStack = createNativeStackNavigator();
const MessagesStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();

const homeStackOptions = createStackScreenOptions({
  headerLargeTitle: true,
  animation: 'fade',
});

const largeTitleStackOptions = createStackScreenOptions({
  headerLargeTitle: true,
});

const customerTabIcons = {
  HomeTab: { active: 'home', inactive: 'home-outline' },
  SearchTab: { active: 'search', inactive: 'search-outline' },
  BookingsTab: { active: 'calendar', inactive: 'calendar-outline' },
  MessagesTab: { active: 'chatbubble', inactive: 'chatbubble-outline' },
  ProfileTab: { active: 'person', inactive: 'person-outline' },
};

const HomeStackNavigator = () => (
  <HomeStack.Navigator
    initialRouteName="Home"
    screenOptions={homeStackOptions}
  >
    <HomeStack.Screen
      name="Home"
      component={CustomerHomeScreen}
      options={{ title: 'BookNGo' }}
    />
    <HomeStack.Screen
      name="Notifications"
      component={NotificationsScreen}
      options={{ headerShown: false }}
    />
    <HomeStack.Screen
      name="Chat"
      component={ChatScreen}
      options={({ route }) => ({
        title: route.params?.otherUser?.name || 'Chat',
        animation: 'slide_from_right',
      })}
    />
  </HomeStack.Navigator>
);

const SearchStackNavigator = () => (
  <SearchStack.Navigator
    initialRouteName="Search"
    screenOptions={largeTitleStackOptions}
  >
    <SearchStack.Screen
      name="Search"
      component={SearchScreen}
      options={{ title: 'Explore' }}
    />
    <SearchStack.Screen
      name="SearchFilters"
      component={SearchFiltersScreen}
      options={{
        title: 'Filters',
        presentation: 'modal',
        animation: 'slide_from_bottom',
        headerLargeTitle: false,
      }}
    />
  </SearchStack.Navigator>
);

const BookingsStackNavigator = () => (
  <BookingsStack.Navigator
    initialRouteName="Bookings"
    screenOptions={largeTitleStackOptions}
  >
    <BookingsStack.Screen
      name="Bookings"
      component={BookingsScreen}
      options={{ title: 'My Bookings' }}
    />
    <BookingsStack.Screen
      name="Chat"
      component={ChatScreen}
      options={({ route }) => ({
        title: route.params?.otherUser?.name || 'Chat',
        animation: 'slide_from_right',
      })}
    />
  </BookingsStack.Navigator>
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
      component={CustomerProfileScreen}
      options={{ title: 'My Profile' }}
    />
    <ProfileStack.Screen
      name="BookingHistory"
      component={BookingHistoryScreen}
      options={{ title: 'Booking History' }}
    />
    <ProfileStack.Screen
      name="FavoriteServices"
      component={FavoriteServicesScreen}
      options={{ title: 'Favorite Services' }}
    />
    <ProfileStack.Screen
      name="FavoriteBusinesses"
      component={FavoriteBusinessesScreen}
      options={{ title: 'Favorite Businesses' }}
    />
    <ProfileStack.Screen
      name="Settings"
      component={SettingsScreen}
      options={{ headerShown: false }}
    />
    <ProfileStack.Screen
      name="NotificationPreferences"
      component={NotificationPreferencesScreen}
      options={{
        title: 'Notification Preferences',
        animation: 'slide_from_right',
      }}
    />
    <ProfileStack.Screen
      name="PaymentPreferences"
      component={PaymentPreferencesScreen}
      options={{
        title: 'Payment Preferences',
        animation: 'slide_from_right',
      }}
    />
    <ProfileStack.Screen
      name="LocationPreferences"
      component={LocationPreferencesScreen}
      options={{
        title: 'Location Preferences',
        animation: 'slide_from_right',
      }}
    />
  </ProfileStack.Navigator>
);

const CustomerNavigator = () => (
  <Tab.Navigator
    initialRouteName="HomeTab"
    screenOptions={createTabNavigatorScreenOptions({
      iconMap: customerTabIcons,
    })}
  >
    <Tab.Screen
      name="HomeTab"
      component={HomeStackNavigator}
      options={{ tabBarLabel: 'Home' }}
    />
    <Tab.Screen
      name="SearchTab"
      component={SearchStackNavigator}
      options={{ tabBarLabel: 'Explore' }}
    />
    <Tab.Screen
      name="BookingsTab"
      component={BookingsStackNavigator}
      options={{ tabBarLabel: 'Bookings' }}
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

export default CustomerNavigator;
