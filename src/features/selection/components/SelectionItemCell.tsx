import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Avatar } from '@/components/ui/atoms/Avatar';
import { Text } from '@/components/ui/atoms/Text';
import { UnifiedSelectionItem } from '../types';
import { AppContact } from '@/core/store/contact.store';
import { GroupItem, MyGroupItem } from '@/features/groups/types';
import { GROUP_TYPE_CONFIG } from '@/features/groups/components/GroupCard';
import { cn } from '@/utils/cn';
import { colors } from '@/core/theme/colors';

interface SelectionItemCellProps {
  item: UnifiedSelectionItem;
  isSelected: boolean;
  isMultiSelect: boolean;
  onPress: (item: AppContact | GroupItem | MyGroupItem, type: 'group' | 'friend' | 'contact') => void;
  colorsList: typeof colors;
}

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export const SelectionItemCell = React.memo<SelectionItemCellProps>(
  ({ item, isSelected, isMultiSelect, onPress, colorsList }) => {
    if (item.type === 'header') {
      return (
        <View className="bg-background py-2.5 pt-5 ml-1">
          <Text className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
            {item.title}
          </Text>
        </View>
      );
    }

    const isGroup = item.type === 'group';
    const cellData = item.data;

    const name = cellData.name;
    const totalMembers = isGroup ? (cellData as MyGroupItem | GroupItem).total_members : undefined;
    const avatar = isGroup ? (cellData as MyGroupItem | GroupItem).avatar?.url : (cellData as AppContact).avatar;

    // Group type config — fallback avatar palette
    const groupType = isGroup ? (cellData as GroupItem | MyGroupItem).group_type : null;
    const typeConfig = groupType ? (GROUP_TYPE_CONFIG[groupType] ?? null) : null;

    const isSelfGroup = isGroup && (totalMembers === undefined || totalMembers <= 1);
    const membersText =
      totalMembers !== undefined ? `${totalMembers} member${totalMembers !== 1 ? 's' : ''}` : '';

    const subtitle = isGroup
      ? (isSelfGroup ? 'Self' : membersText)
      : (cellData as AppContact).phone;

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => onPress(cellData, item.type as 'group' | 'friend' | 'contact')}
        className={cn(
          'p-3 rounded-md mb-0.5 flex-row justify-between items-center will-change-variable',
          isSelected ? 'bg-primary/10' : 'bg-muted border border-transparent'
        )}
      >
        <View className="flex-row items-center flex-1 mr-3">
          <Avatar
            source={avatar}
            name={name}
            size="lg"
            fallbackBg={typeConfig?.bg}
            fallbackTextColor={typeConfig?.text}
            initialsLength={1}
          />
          <View className="flex-1 ml-3.5">
            <Text className="text-foreground text-sm font-bold" numberOfLines={1}>
              {name}
            </Text>
            {!!subtitle && (
              <Text className="text-muted-foreground text-xs mt-0.5" numberOfLines={1}>
                {subtitle}
              </Text>
            )}
          </View>
        </View>

        {isMultiSelect ? (
          <View
            className={cn(
              'w-6 h-6 rounded-full border justify-center items-center will-change-variable',
              isSelected ? 'bg-primary border-primary' : 'border-border'
            )}
          >
            {isSelected && <Ionicons name="checkmark" size={14} color="white" />}
          </View>
        ) : (
          <Ionicons name="chevron-forward" size={16} color={colorsList.gray[400]} />
        )}
      </TouchableOpacity>
    );
  },
  (prevProps, nextProps) => {
    if (prevProps.isSelected !== nextProps.isSelected) return false;
    if (prevProps.isMultiSelect !== nextProps.isMultiSelect) return false;

    const prevItem = prevProps.item;
    const nextItem = nextProps.item;

    if (prevItem.type !== nextItem.type) return false;
    if (prevItem.type === 'header' && nextItem.type === 'header') {
      return prevItem.title === nextItem.title;
    }

    if (prevItem.type === 'header' || nextItem.type === 'header') return false;

    const prevDataId = prevItem.data.id || ('phone' in prevItem.data ? prevItem.data.phone : '') || '';
    const nextDataId = nextItem.data.id || ('phone' in nextItem.data ? nextItem.data.phone : '') || '';
    return prevDataId === nextDataId;
  }
);

