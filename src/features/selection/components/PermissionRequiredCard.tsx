import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui/atoms/Text';

interface PermissionRequiredCardProps {
  onAllow: () => void;
  primaryColor: string;
}

export const PermissionRequiredCard: React.FC<PermissionRequiredCardProps> = ({
  onAllow,
  primaryColor,
}) => {
  return (
    <View className="bg-card border border-border p-5 rounded-lg items-center mb-4">
      <View className="w-12 h-12 rounded-2xl bg-primary/10 items-center justify-center mb-3">
        <Ionicons name="people-outline" size={24} color={primaryColor} />
      </View>
      <Text className="text-sm text-foreground font-bold text-center mb-1">
        Permission Required
      </Text>
      <Text className="text-xs text-muted-foreground text-center mb-4 px-2">
        BahiPen needs contact permissions to show friends from your contact list.
      </Text>
      <TouchableOpacity
        onPress={onAllow}
        className="bg-primary px-5 py-2.5 rounded-full active:opacity-90"
      >
        <Text className="text-primary-foreground text-xs font-bold">Allow Permission</Text>
      </TouchableOpacity>
    </View>
  );
};

