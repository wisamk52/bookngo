import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '../../theme';
import { getInitials, stringToNumber } from '../../utils/strings';

const FALLBACK_COLORS = [
  '#EFF6FF',
  '#EDE9FE',
  '#FEF3C7',
  '#DCFCE7',
  '#FCE7F3',
  '#E2E8F0',
];

const Avatar = ({
  uri,
  label = '',
  size = 48,
  shape = 'circle',
  style,
  textStyle,
  imageStyle,
  backgroundColor,
  textColor = colors.primaryDark,
  accessibilityLabel,
  testID,
  children,
}) => {
  const initials = useMemo(() => getInitials(label), [label]);

  const fallbackBackground = useMemo(() => {
    if (backgroundColor) {
      return backgroundColor;
    }

    const paletteIndex = stringToNumber(label) % FALLBACK_COLORS.length;
    return FALLBACK_COLORS[paletteIndex];
  }, [backgroundColor, label]);

  const borderRadius = shape === 'rounded' ? size / 4 : size / 2;

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || label || 'Avatar'}
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius,
          backgroundColor: uri ? colors.surface : fallbackBackground,
        },
        style,
      ]}
      testID={testID}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={[
            styles.image,
            {
              width: size,
              height: size,
              borderRadius,
            },
            imageStyle,
          ]}
        />
      ) : (
        <Text
          style={[
            styles.initials,
            {
              color: textColor,
              fontSize: Math.max(Math.round(size * 0.42), 12),
            },
            textStyle,
          ]}
        >
          {initials}
        </Text>
      )}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    resizeMode: 'cover',
  },
  initials: {
    ...typography.title,
    textAlign: 'center',
    includeFontPadding: false,
  },
});

export default Avatar;
