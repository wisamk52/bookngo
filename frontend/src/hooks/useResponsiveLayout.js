import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

import { spacing } from '../theme';

const BREAKPOINTS = {
  smallPhone: 360,
  compactPhone: 420,
  tablet: 768,
  desktop: 1024,
};

const TABLET_MAX_WIDTH = 840;
const DESKTOP_MAX_WIDTH = 1040;

const useResponsiveLayout = () => {
  const { width } = useWindowDimensions();

  return useMemo(() => {
    const isSmallPhone = width < BREAKPOINTS.smallPhone;
    const isCompactPhone = width < BREAKPOINTS.compactPhone;
    const isTablet = width >= BREAKPOINTS.tablet && width < BREAKPOINTS.desktop;
    const isDesktop = width >= BREAKPOINTS.desktop;

    const horizontalGutter = (() => {
      if (isDesktop) {
        return spacing.xxxl;
      }
      if (isTablet) {
        return spacing.xxxl;
      }
      if (isSmallPhone) {
        return spacing.md;
      }
      return spacing.xl;
    })();

    const verticalSpacing = isTablet || isDesktop ? spacing.xxxl : spacing.xxl;
    const sectionSpacing = isTablet || isDesktop ? spacing.xxl : spacing.xl;
    const contentMaxWidth = isDesktop
      ? DESKTOP_MAX_WIDTH
      : isTablet
        ? TABLET_MAX_WIDTH
        : undefined;

    return {
      width,
      isSmallPhone,
      isCompactPhone,
      isTablet,
      isDesktop,
      horizontalGutter,
      verticalSpacing,
      sectionSpacing,
      contentMaxWidth,
    };
  }, [width]);
};

export default useResponsiveLayout;
