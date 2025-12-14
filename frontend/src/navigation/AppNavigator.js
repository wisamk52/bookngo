import React from 'react';
import { Platform, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAuth } from '../context/AuthContext';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import SplashScreen from '../screens/SplashScreen';
import useNavigationTheme from './useNavigationTheme';

const Stack = createNativeStackNavigator();

const AppNavigator = () => {
  const { isInitializing, isAuthenticated } = useAuth();
  const navigationTheme = useNavigationTheme();

  if (isInitializing) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar
        barStyle={navigationTheme.dark ? 'light-content' : 'dark-content'}
        backgroundColor={
          Platform.OS === 'android' ? navigationTheme.colors.card : undefined
        }
      />
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: navigationTheme.colors.background },
        }}
      >
        {isAuthenticated ? (
          <Stack.Screen name="Main" component={MainNavigator} />
        ) : (
          <Stack.Screen name="Auth" component={AuthNavigator} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
