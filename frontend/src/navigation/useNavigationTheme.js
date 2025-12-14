import { useColorScheme } from 'react-native';
import { DarkTheme, DefaultTheme } from '@react-navigation/native';

import { colors } from '../theme';

const lightNavigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  },
};

const darkNavigationTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primaryLight || colors.primary,
  },
};

const useNavigationTheme = () => {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkNavigationTheme : lightNavigationTheme;
};

export default useNavigationTheme;
