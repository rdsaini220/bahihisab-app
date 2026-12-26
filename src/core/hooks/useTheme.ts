import { useContext, useMemo } from 'react';
import { ThemeContext } from '../providers/ThemeProvider';
import { theme } from '../theme';

const { colors } = theme;

/**
 * Resolved dark palette keeps all static brand keys & `colors.dark`,
 * while swapping semantic surface/text/status tokens to exact Dark Mode values
 * (matching `global.css .dark` 1:1).
 */
const darkResolvedColors = {
  ...colors,
  background: colors.dark.background,
  foreground: colors.dark.foreground,
  card: colors.dark.card,
  cardForeground: colors.dark.cardForeground,
  popover: colors.dark.popover,
  popoverForeground: colors.dark.popoverForeground,
  muted: colors.dark.muted,
  mutedForeground: colors.dark.mutedForeground,
  mutedForegroundSoft: colors.dark.mutedForegroundSoft,
  border: colors.dark.border,
  input: colors.dark.input,
  ring: colors.dark.ring,
  emeraldSoft: colors.dark.emeraldSoft,
  successDark: colors.dark.successDark,
  warningDark: colors.dark.warningDark,
  errorDark: colors.dark.errorDark,
  infoDark: colors.dark.infoDark,
  successSoft: colors.dark.successSoft,
  warningSoft: colors.dark.warningSoft,
  errorSoft: colors.dark.errorSoft,
  infoSoft: colors.dark.infoSoft,
  tabActiveBg: colors.dark.tabActiveBg,
  topBorder: colors.dark.topBorder,
  scrim: colors.dark.scrim,
} as unknown as typeof colors;

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');

  const resolvedColors = useMemo(
    () => (context.isDark ? darkResolvedColors : colors),
    [context.isDark]
  );

  return {
    ...context,
    themeMode: context.theme,
    colors: resolvedColors,
    theme,
  };
};
