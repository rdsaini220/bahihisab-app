import React, { useRef, useCallback, useEffect } from 'react';
import { StyleSheet, Pressable, View } from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SharedValue } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/core/hooks/useTheme';
import { colors as themeColors } from '@/core/theme/colors';

/**
 * Global tracker for the currently open swipeable row.
 * Ensures exclusive swipe (only one row open at a time) with zero React re-render overhead.
 */
let activeSwipeableRow: SwipeableMethods | null = null;

const SWIPE_ANIMATION = {
  mass: 1,
  damping: 32,
  stiffness: 220,
  velocity: 0,
  overshootClamping: true,
};

export const hasActiveSwipeableRow = (): boolean => {
  return activeSwipeableRow !== null;
};

export const closeActiveSwipeableRow = (): boolean => {
  if (activeSwipeableRow) {
    activeSwipeableRow.close();
    activeSwipeableRow = null;
    return true;
  }
  return false;
};

const LIGHT_CONTENT_STYLE = { backgroundColor: themeColors.card };
const DARK_CONTENT_STYLE = { backgroundColor: themeColors.dark.card };

interface SwipeableRowProps {
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
  onSettle?: () => void;
  enabled?: boolean;
  /** Stable data identity: reset gestures when FlashList recycles this row. */
  itemKey?: string;
}

interface SwipeableRowBaseProps extends SwipeableRowProps {
  isDark: boolean;
}

interface ActionButtonsProps {
  actionsWidth: number;
  onSettle?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  close: () => void;
  colors: ReturnType<typeof useTheme>['colors'];
}

const ActionButtons: React.FC<ActionButtonsProps> = ({
  actionsWidth,
  onSettle,
  onEdit,
  onDelete,
  close,
  colors,
}) => {
  return (
    <View style={[styles.actionsContainer, { width: actionsWidth }]}>
      {onSettle && (
        <Pressable
          onPress={() => {
            close();
            onSettle();
          }}
          hitSlop={4}
          className="bg-income-soft h-10.5 w-10.5 items-center justify-center overflow-hidden rounded-2xl active:scale-[0.98] active:opacity-70">
          <Ionicons name="checkmark-circle-outline" size={20} color={colors.finance.income} />
        </Pressable>
      )}

      {onEdit && (
        <Pressable
          onPress={() => {
            close();
            onEdit();
          }}
          hitSlop={4}
          className="bg-income-soft h-10.5 w-10.5 items-center justify-center overflow-hidden rounded-2xl active:scale-[0.98] active:opacity-70">
          <Ionicons name="create-outline" size={19} color={colors.primary} />
        </Pressable>
      )}

      {onDelete && (
        <Pressable
          onPress={() => {
            close();
            onDelete();
          }}
          hitSlop={4}
          className="bg-expense-soft h-10.5 w-10.5 items-center justify-center overflow-hidden rounded-2xl active:scale-[0.98] active:opacity-70">
          <Ionicons name="trash-outline" size={19} color={colors.finance.expense} />
        </Pressable>
      )}
    </View>
  );
};

/** Zero-Context swipeable row for high-frequency FlashList feeds. */
export const SwipeableRowBase: React.FC<SwipeableRowBaseProps> = ({
  children,
  onEdit,
  onDelete,
  onSettle,
  enabled = true,
  itemKey,
  isDark,
}) => {
  const swipeableRef = useRef<SwipeableMethods>(null);
  const wasDragged = useRef(false);
  const contentStyle = isDark ? DARK_CONTENT_STYLE : LIGHT_CONTENT_STYLE;

  const handleSwipeStartDrag = useCallback(() => {
    wasDragged.current = true;
    // A drag can still fail to open. Do not let a concurrent scroll callback
    // close this row while its horizontal gesture is being recognized.
    if (activeSwipeableRow && activeSwipeableRow !== swipeableRef.current) {
      closeActiveSwipeableRow();
    }
  }, []);

  const handleSwipeWillOpen = useCallback(() => {
    wasDragged.current = true;
    if (activeSwipeableRow === swipeableRef.current) return;
    if (activeSwipeableRow && activeSwipeableRow !== swipeableRef.current) {
      activeSwipeableRow.close();
    }
    activeSwipeableRow = swipeableRef.current;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  }, []);

  const handleSwipeClose = useCallback(() => {
    wasDragged.current = false;
    if (activeSwipeableRow === swipeableRef.current) {
      activeSwipeableRow = null;
    }
  }, []);

  useEffect(() => {
    const current = swipeableRef.current;
    // Most recycled rows were never swiped. Avoid scheduling four shared-value writes
    // on the UI thread for every item in an ordinary vertical fling.
    if (wasDragged.current) {
      current?.reset();
      wasDragged.current = false;
    }
    if (activeSwipeableRow === current) activeSwipeableRow = null;
    return () => {
      if (activeSwipeableRow === current) {
        activeSwipeableRow = null;
      }
    };
  }, [itemKey, enabled]);

  const buttonCount = (onSettle ? 1 : 0) + (onEdit ? 1 : 0) + (onDelete ? 1 : 0);
  const actionsWidth = buttonCount * 42 + Math.max(0, buttonCount - 1) * 8 + 18;

  const renderRightActions = useCallback(
    (
      _progress: SharedValue<number>,
      _translation: SharedValue<number>,
      swipeableMethods: SwipeableMethods
    ) => {
      if (buttonCount === 0) return null;

      return (
        <ActionButtons
          actionsWidth={actionsWidth}
          onSettle={onSettle}
          onEdit={onEdit}
          onDelete={onDelete}
          close={swipeableMethods.close}
          colors={themeColors}
        />
      );
    },
    [buttonCount, actionsWidth, onSettle, onEdit, onDelete]
  );

  return (
    <ReanimatedSwipeable
      ref={swipeableRef}
      friction={2}
      rightThreshold={actionsWidth * 0.4}
      dragOffsetFromLeftEdge={16}
      dragOffsetFromRightEdge={16}
      overshootLeft={false}
      overshootRight={false}
      animationOptions={SWIPE_ANIMATION}
      enabled={enabled && buttonCount > 0}
      renderRightActions={buttonCount > 0 ? renderRightActions : undefined}
      onSwipeableOpenStartDrag={handleSwipeStartDrag}
      onSwipeableWillOpen={handleSwipeWillOpen}
      onSwipeableClose={handleSwipeClose}
      containerStyle={styles.container}
      childrenContainerStyle={contentStyle}>
      {children}
    </ReanimatedSwipeable>
  );
};

export const SwipeableRow: React.FC<SwipeableRowProps> = (props) => {
  const { isDark } = useTheme();
  return <SwipeableRowBase {...props} isDark={isDark} />;
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  actionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
    paddingLeft: 10,
    paddingRight: 8,
  },
});
