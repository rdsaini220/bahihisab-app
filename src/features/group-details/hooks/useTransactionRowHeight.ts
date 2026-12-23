import { useWindowDimensions } from 'react-native';

/** Three one-line labels plus vertical spacing, honoring Text's 1.2 font-scale cap. */
export const useTransactionRowHeight = () => {
  const { fontScale } = useWindowDimensions();
  return Math.ceil(24 + 56 * Math.min(Math.max(fontScale, 1), 1.2));
};
