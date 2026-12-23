import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';

interface AddOfflineFriendCardProps {
  onPress: () => void;
  primaryColor: string;
  chevronColor: string;
}

export const AddOfflineFriendCard: React.FC<AddOfflineFriendCardProps> = ({
  onPress,
  primaryColor,
  chevronColor,
}) => {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      className="flex-row items-center bg-card p-4 rounded-md border border-dashed border-border mb-3"
    >
      <View className="w-10 h-10 rounded-xl bg-primary/10 border border-dashed border-primary/20 items-center justify-center">
        <Ionicons name="person-add" size={18} color={primaryColor} />
      </View>
      <View className="flex-1 ml-3">
        <Text className="text-foreground font-bold text-sm">Add New Friend</Text>
        <Text className="text-muted-foreground text-xs">Add offline user without number</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={chevronColor} />
    </TouchableOpacity>
  );
};

