import { colors } from './colors';
import { FONT_FAMILY } from './fonts';
import { radius } from './radius';

export const theme = {
  colors,
  radius,
  fontFamily: FONT_FAMILY,
};

export type AppTheme = typeof theme;
