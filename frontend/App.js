import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { Platform, ScrollView, FlatList, SectionList } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { enableScreens } from 'react-native-screens';
import { AuthProvider } from './src/context/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';

const defaultKeyboardDismissMode = Platform.OS === 'ios' ? 'interactive' : 'none';

enableScreens();

const ensurePersistentKeyboard = () => {
  const components = [ScrollView, FlatList, SectionList];

  components.forEach((Component) => {
    if (!Component?.defaultProps) {
      Component.defaultProps = {};
    }

    if (!Component.defaultProps.keyboardShouldPersistTaps) {
      Component.defaultProps.keyboardShouldPersistTaps = 'always';
    }

    if (!Component.defaultProps.keyboardDismissMode) {
      Component.defaultProps.keyboardDismissMode = defaultKeyboardDismissMode;
    }
  });
};

ensurePersistentKeyboard();

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="auto" />
          <AppNavigator />
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
