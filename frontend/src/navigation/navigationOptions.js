import React from 'react';
import { Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors, typography } from '../theme';

export const TAB_BAR_HEIGHT = Platform.select({
  ios: 82,
  android: 68,
  default: 68,
});

const baseTabBarStyle = {
  backgroundColor: colors.surface,
  borderTopWidth: 0,
  elevation: 8,
  shadowColor: 'rgba(15, 23, 42, 0.08)',
  height: TAB_BAR_HEIGHT,
  paddingBottom: Platform.OS === 'ios' ? 18 : 12,
  paddingTop: 12,
};

const resolveIconRenderer = (iconEntry) => {
  if (typeof iconEntry === 'function') {
    return (props) => iconEntry(props);
  }

  if (React.isValidElement(iconEntry)) {
    return ({ color, size }) =>
      React.cloneElement(iconEntry, {
        color,
        size,
      });
  }

  if (iconEntry && typeof iconEntry === 'object') {
    const { active, inactive, default: defaultIcon } = iconEntry;
    return ({ focused, color, size }) => {
      const iconName = focused
        ? active || defaultIcon || inactive
        : inactive || defaultIcon || active;
      return <Ionicons name={iconName || 'ellipse-outline'} size={size} color={color} />;
    };
  }

  if (typeof iconEntry === 'string') {
    return ({ color, size }) => <Ionicons name={iconEntry} size={size} color={color} />;
  }

  return ({ color, size }) => <Ionicons name="ellipse-outline" size={size} color={color} />;
};

export const createTabNavigatorScreenOptions = ({
  iconMap = {},
  tabBarStyle,
  labelStyle,
  sceneContainerStyle,
  extraOptions,
} = {}) => {
  return ({ route }) => {
    const renderIcon = resolveIconRenderer(iconMap[route.name]);

    return {
      headerShown: false,
      tabBarHideOnKeyboard: true,
      tabBarActiveTintColor: colors.primary,
      tabBarInactiveTintColor: colors.textMuted,
      tabBarLabelStyle: {
        fontFamily: typography.fontFamily,
        fontSize: 12,
        ...labelStyle,
      },
      tabBarStyle: {
        ...baseTabBarStyle,
        ...tabBarStyle,
      },
      tabBarIcon: renderIcon,
      sceneContainerStyle: {
        backgroundColor: colors.background,
        ...sceneContainerStyle,
      },
      ...(typeof extraOptions === 'function' ? extraOptions(route) : extraOptions),
    };
  };
};

export const createStackScreenOptions = (options = {}) => {
  const { headerLargeTitle = false, ...rest } = options;

  return {
    headerShadowVisible: false,
    headerTintColor: colors.primary,
    headerStyle: {
      backgroundColor: colors.surface,
    },
    headerTitleStyle: {
      fontFamily: typography.fontFamily,
      fontSize: 18,
      fontWeight: '600',
      color: colors.text,
    },
    contentStyle: {
      backgroundColor: colors.background,
    },
    ...(headerLargeTitle ? { headerLargeTitle: Platform.OS === 'ios' } : null),
    ...rest,
  };
};
