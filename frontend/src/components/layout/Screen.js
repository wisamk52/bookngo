import React, { forwardRef, useMemo } from 'react';
import { FlatList, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderHeight } from '@react-navigation/elements';

import { colors, spacing } from '../../theme';

const defaultEdges = ['top', 'left', 'right'];

const Screen = ({
  children,
  style,
  backgroundColor = colors.background,
  edges = defaultEdges,
  contentStyle,
  testID,
}) => {
  const insets = useSafeAreaInsets();
  const appliedEdges = edges?.length ? edges : defaultEdges;
  const includeBottom = appliedEdges.includes('bottom');
  const includeTop = appliedEdges.includes('top');
  const headerHeight = useHeaderHeight();

  const containerStyle = useMemo(
    () => [
      styles.safeArea,
      { backgroundColor },
      style,
      includeBottom ? { paddingBottom: insets.bottom } : null,
    ],
    [backgroundColor, includeBottom, insets.bottom, style]
  );

  const contentPaddingStyle = useMemo(
    () =>
      includeTop && headerHeight
        ? { paddingTop: headerHeight }
        : null,
    [headerHeight, includeTop]
  );

  return (
    <SafeAreaView
      testID={testID}
      edges={appliedEdges}
      style={containerStyle}
    >
      <View style={[styles.content, contentPaddingStyle, contentStyle]}>{children}</View>
    </SafeAreaView>
  );
};

const ScreenScroll = forwardRef(({ children, contentContainerStyle, style, ...props }, ref) => {
  const insets = useSafeAreaInsets();
  const scrollContent = useMemo(
    () => [
      styles.scrollContent,
      { paddingBottom: spacing.xxxl + insets.bottom },
      contentContainerStyle,
    ],
    [contentContainerStyle, insets.bottom]
  );

  return (
    <ScrollView
      ref={ref}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="always"
      keyboardDismissMode={Platform.select({ ios: 'interactive', default: 'none' })}
      style={style}
      contentContainerStyle={scrollContent}
      automaticallyAdjustContentInsets
      contentInsetAdjustmentBehavior="automatic"
      {...props}
    >
      {children}
    </ScrollView>
  );
});

Screen.Scroll = ScreenScroll;

const ScreenFlatList = forwardRef(
  ({ contentContainerStyle, style, keyboardShouldPersistTaps = 'handled', ...props }, ref) => {
    const insets = useSafeAreaInsets();
    const listContent = useMemo(
      () => [
        styles.scrollContent,
        { paddingBottom: spacing.xxxl + insets.bottom },
        contentContainerStyle,
      ],
      [contentContainerStyle, insets.bottom]
    );

    return (
      <FlatList
        ref={ref}
        style={style}
        contentContainerStyle={listContent}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        keyboardDismissMode={Platform.select({ ios: 'interactive', default: 'on-drag' })}
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustContentInsets
        {...props}
      />
    );
  }
);

Screen.FlatList = ScreenFlatList;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxxl,
  },
});

export default Screen;
