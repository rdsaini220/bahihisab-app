import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Text } from '@/components/ui/atoms/Text';
import { toast } from '@/components/primitives/toast';
import { useTheme } from '@/core/hooks/useTheme';
import { useCreateParty } from '../api/useUdharApi';
import type { PartyType } from '../types';

interface AddPartyModalProps {
  visible: boolean;
  defaultType?: PartyType;
  onClose: () => void;
  onCreated?: () => void;
}

const TYPE_OPTIONS: Array<{ value: PartyType; label: string }> = [
  { value: 'customer', label: 'Customer (Lena)' },
  { value: 'supplier', label: 'Supplier (Dena)' },
  { value: 'both', label: 'Both' },
];

export const AddPartyModal: React.FC<AddPartyModalProps> = ({
  visible,
  defaultType = 'customer',
  onClose,
  onCreated,
}) => {
  const { colors } = useTheme();
  const createParty = useCreateParty();

  const [partyType, setPartyType] = useState<PartyType>(defaultType);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const handleClose = () => {
    setName('');
    setPhone('');
    setAddress('');
    onClose();
  };

  const handleSave = async () => {
    const cleanName = name.trim();
    if (!cleanName) {
      toast.error('Please enter party name.');
      return;
    }
    try {
      await createParty.mutateAsync({
        party_type: partyType,
        name: cleanName,
        phone: phone.trim() || null,
        address: address.trim() || null,
      });
      onCreated?.();
      handleClose();
    } catch {
      // handled by mutation toast
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 justify-end bg-black/50">
        <Pressable className="flex-1" onPress={handleClose} />
        <View className="rounded-t-3xl border-t border-border bg-card px-5 pb-8 pt-4">
          <View className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
          <View className="mb-4 flex-row items-center justify-between">
            <Text size="s2" className="font-bold text-foreground">
              Add New Party
            </Text>
            <Pressable
              onPress={handleClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-muted active:opacity-70">
              <Ionicons name="close" size={20} color={colors.foreground} />
            </Pressable>
          </View>

          {/* Party Type Selector */}
          <View className="mb-4 flex-row gap-2">
            {TYPE_OPTIONS.map((opt) => {
              const active = partyType === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => setPartyType(opt.value)}
                  className={`flex-1 items-center rounded-full border py-2 ${
                    active
                      ? 'border-secondary bg-secondary'
                      : 'border-border bg-background'
                  }`}>
                  <Text
                    size="c1"
                    className={`font-bold ${active ? 'text-white' : 'text-foreground'}`}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="gap-3">
            <View>
              <Text size="c1" variant="muted" className="mb-1 font-semibold">
                Party Name *
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="e.g. Sunita Devi or Sharma Traders"
                placeholderTextColor={colors.mutedForeground}
                className="min-h-12 rounded-xl border border-border bg-background px-4 text-base text-foreground"
              />
            </View>

            <View>
              <Text size="c1" variant="muted" className="mb-1 font-semibold">
                Mobile Number (for WhatsApp reminders)
              </Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="98765 43210"
                keyboardType="phone-pad"
                maxLength={14}
                placeholderTextColor={colors.mutedForeground}
                className="min-h-12 rounded-xl border border-border bg-background px-4 text-base text-foreground"
              />
            </View>

            <View>
              <Text size="c1" variant="muted" className="mb-1 font-semibold">
                Address / Note (Optional)
              </Text>
              <TextInput
                value={address}
                onChangeText={setAddress}
                placeholder="Main Market, Shop #4"
                placeholderTextColor={colors.mutedForeground}
                className="min-h-12 rounded-xl border border-border bg-background px-4 text-base text-foreground"
              />
            </View>

            <Button
              label={createParty.isPending ? 'Saving...' : 'Save Party'}
              onPress={() => void handleSave()}
              disabled={createParty.isPending}
              className="mt-2"
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
