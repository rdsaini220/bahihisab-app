export const financeColors = {
  /* =========================
   TRANSACTION TYPES
  ========================== */

  expense: '#F75555',
  expenseSoft: '#F755551A',

  income: '#00AF66',
  incomeSoft: '#00AF661A',

  investment: '#1A96F0',
  investmentSoft: '#1A96F01A',

  loan: '#FF981F',
  loanSoft: '#FF981F1A',

  settlement: '#00BCD4',
  settlementSoft: '#00BCD41A',

  transfer: '#00BCD4',
  transferSoft: '#00BCD41A',

  friend: '#616161',
  friendSoft: '#6161611A',

  group: '#673AB3',
  groupSoft: '#673AB31A',

  savings: '#12D18E',
  savingsSoft: '#12D18E1A',

  subscription: '#EA1E61',
  subscriptionSoft: '#EA1E611A',

  cash: '#4CAF50',
  cashSoft: '#4CAF501A',

  bank: '#235DFF',
  bankSoft: '#235DFF1A',

  card: '#009689',
  cardSoft: '#0096891A',

  wallet: '#F89300',
  walletSoft: '#F893001A',

  crypto: '#FACC15',
  cryptoSoft: '#FACC151A',

  stock: '#3F51B2',
  stockSoft: '#3F51B21A',

  emi: '#A4634D',
  emiSoft: '#A4634D1A',

  pending: '#FACC15',
  pendingSoft: '#FACC151A',

  completed: '#12D18E',
  completedSoft: '#12D18E1A',

  failed: '#F75555',
  failedSoft: '#F755551A',

  refunded: '#00BCD4',
  refundedSoft: '#00BCD41A',

  primarySoft: '#00AF661A',
} as const;

export const colors = {
  primary: '#00AF66',
  primaryForeground: '#FFFFFF',
  secondary: '#07382d',
  accent: '#00AF66',
  emeraldSoft: '#E6F7EF',
  highlight: '#A3E635',
  highlightForeground: '#07382D',

  success: '#12D18E',
  successDark: '#0B8057',
  successSoft: 'rgba(18, 209, 142, 0.1)',
  warning: '#FACC15',
  warningDark: '#866D0B',
  warningSoft: 'rgba(250, 204, 21, 0.14)',
  error: '#F75555',
  errorDark: '#C44343',
  errorSoft: 'rgba(247, 85, 85, 0.1)',
  info: '#00AF66',
  infoDark: '#1474BA',
  infoSoft: 'rgba(0, 175, 102, 0.1)',

  white: '#FFFFFF',
  black: '#000000',
  shadow: '#000000',

  // Light Theme Semantic Tokens (Exact 1:1 match with global.css :root)
  background: '#FFFFFF',
  foreground: '#09090B',
  card: '#F7F8FA',
  cardForeground: '#09090B',
  popover: '#FFFFFF',
  popoverForeground: '#09090B',
  muted: '#F1F3F5',
  mutedForeground: '#667085',
  mutedForegroundSoft: 'rgba(102, 112, 133, 0.12)',
  border: '#E6E8EC',
  input: '#FFFFFF',
  ring: '#00AF66',
  tabActiveBg: 'rgba(0, 175, 102, 0.14)',
  topBorder: 'rgba(15, 23, 42, 0.08)',
  scrim: 'rgba(0, 0, 0, 0.4)',

  dark: {
    1: '#111315', // Background
    2: '#1A1D21', // Card
    3: '#1E2227', // Popover
    4: '#24282E', // Muted
    5: '#2C3138', // Border
    // Dark Theme Semantic Tokens (Exact 1:1 match with global.css .dark)
    background: '#111315',
    foreground: '#FFFFFF',
    card: '#1A1D21',
    cardForeground: '#FFFFFF',
    popover: '#1E2227',
    popoverForeground: '#FFFFFF',
    primaryForeground: '#FFFFFF',
    secondary: '#07382d',
    secondaryForeground: '#FFFFFF',
    muted: '#24282E',
    mutedForeground: '#9CA3AF',
    mutedForegroundSoft: 'rgba(156, 163, 175, 0.2)',
    accent: '#00AF66',
    accentForeground: '#FFFFFF',
    emeraldSoft: 'rgba(0, 175, 102, 0.18)',
    highlight: '#A3E635',
    highlightForeground: '#07382D',
    border: '#2C3138',
    input: '#111315',
    ring: '#00AF66',
    shadow: '#000000',
    primarySoft: 'rgba(0, 175, 102, 0.25)',
    successDark: '#12D18E',
    warningDark: '#FACC15',
    errorDark: '#F75555',
    infoDark: '#1A96F0',
    successSoft: 'rgba(18, 209, 142, 0.22)',
    warningSoft: 'rgba(250, 204, 21, 0.22)',
    errorSoft: 'rgba(247, 85, 85, 0.25)',
    infoSoft: 'rgba(0, 175, 102, 0.25)',
    tabActiveBg: 'rgba(0, 175, 102, 0.22)',
    topBorder: 'rgba(255, 255, 255, 0.08)',
    scrim: 'rgba(0, 0, 0, 0.55)',
  },

  gray: {
    900: '#212121',
    800: '#424242',
    700: '#616161',
    600: '#757575',
    500: '#9E9E9E',
    400: '#BDBDBD',
    300: '#E0E0E0',
    200: '#EEEEEE',
    100: '#F5F5F5',
    50: '#FAFAFA',
  },
  finance: financeColors,
} as const;
