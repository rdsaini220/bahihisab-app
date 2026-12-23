import React from 'react';
import { View, TouchableOpacity, ActivityIndicator } from 'react-native';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { Text } from '@/components/ui/atoms/Text';
import { AppContact } from '@/core/store/contact.store';

interface AddFriendConfirmModalProps {
  visible: boolean;
  contact: AppContact | null;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}

export const AddFriendConfirmModal: React.FC<AddFriendConfirmModalProps> = ({
  visible,
  contact,
  onClose,
  onConfirm,
  isLoading,
}) => {
  if (!contact) return null;

  return (
    <AppModal
      visible={visible}
      onClose={onClose}
      title="Add Friend"
    >
      <View className="space-y-4">
        <Text className="text-foreground text-base font-bold">
          Add {contact.name} as friend?
        </Text>
        <Text className="text-muted-foreground text-sm mb-4">
          This will create a shared direct expense tracking group with {contact.name}.
        </Text>
        <View className="flex-row justify-end space-x-3">
          <TouchableOpacity
            onPress={onClose}
            className="px-4 py-2.5 rounded-full border border-border mr-2 active:opacity-75"
          >
            <Text className="text-muted-foreground text-sm font-bold">Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onConfirm}
            disabled={isLoading}
            className="px-5 py-2.5 rounded-full bg-primary justify-center items-center active:opacity-85"
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text className="text-primary-foreground text-sm font-bold">Add Friend</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </AppModal>
  );
};

