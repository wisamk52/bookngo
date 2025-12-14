import React, { forwardRef, useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import useResponsiveLayout from '../../hooks/useResponsiveLayout';
import { spacing } from '../../theme';

const maxWidths = {
  narrow: 680,
  default: undefined,
};

const ResponsiveContainer = forwardRef(({
  children,
  maxWidth = 'default',
  align = 'stretch',
  stretch = false,
  includeTopSpacing = true,
  includeBottomSpacing = true,
  style,
  contentStyle,
  testID,
}, ref) => {
  const { horizontalGutter, verticalSpacing, contentMaxWidth } = useResponsiveLayout();
  const insets = useSafeAreaInsets();

  const resolvedMaxWidth = useMemo(() => {
    if (typeof maxWidth === 'number') {
      return maxWidth;
    }

    if (maxWidth === 'full') {
      return undefined;
    }

    if (maxWidth === 'narrow') {
      return Math.min(maxWidths.narrow, contentMaxWidth || maxWidths.narrow);
    }

    return contentMaxWidth;
  }, [contentMaxWidth, maxWidth]);

  const containerStyle = useMemo(
    () => [
      styles.container,
      {
        paddingHorizontal: horizontalGutter,
        paddingTop: includeTopSpacing ? verticalSpacing : spacing.lg,
        paddingBottom: includeBottomSpacing ? verticalSpacing + insets.bottom : 0,
      },
      style,
    ],
    [
      horizontalGutter,
      includeBottomSpacing,
      includeTopSpacing,
      insets.bottom,
      style,
      verticalSpacing,
    ],
  );

  const innerStyle = useMemo(
    () => [
      styles.inner,
      align === 'center' ? styles.alignCenter : styles.alignStretch,
      stretch ? styles.stretch : null,
      resolvedMaxWidth ? { maxWidth: resolvedMaxWidth } : null,
      contentStyle,
    ],
    [align, contentStyle, resolvedMaxWidth, stretch],
  );

  return (
    <View ref={ref} style={containerStyle} testID={testID}>
      <View style={innerStyle}>{children}</View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
  },
  stretch: {
    flexGrow: 1,
  },
  alignCenter: {
    alignItems: 'center',
  },
  alignStretch: {
    alignItems: 'stretch',
  },
});

export default ResponsiveContainer;
