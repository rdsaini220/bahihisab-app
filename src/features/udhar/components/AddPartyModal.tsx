import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/atoms/Button';
import { Input } from '@/components/ui/atoms/Input';
import { Text } from '@/components/ui/atoms/Text';
import { toast } from '@/components/primitives/toast';
import { useSafeAreaPadding } from '@/core/hooks/useSafeAreaPadding';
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
  const { colors, isDark } = useTheme();
  const { footerBottomPadding } = useSafeAreaPadding();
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

  const isCustomerMode = partyType === 'customer' || partyType === 'both';

  const handleSave = async () => {
    const cleanName = name.trim();
    const phoneDigits = phone.replace(/\D/g, '');
    if (!cleanName) {
      toast.error('Please enter party name.');
      return;
    }
    if (isCustomerMode && phoneDigits.length < 10) {
      toast.error('Customer Udhar ke liye 10-digit mobile number zaroori hai.');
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
        style={{ backgroundColor: isDark ? 'rgba(0,0,0,0.78)' : 'rgba(0,0,0,0.55)' }}
        className="flex-1 justify-end">
        <Pressable className="flex-1" onPress={handleClose} />
        <View
          style={{ paddingBottom: Math.max(footerBottomPadding, 20) }}
          className="rounded-t-3xl border-t border-border bg-card px-5 pt-4">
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
              <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                Party Name *
              </Text>
              <Input
                value={name}
                onChangeText={setName}
                placeholder="e.g. Sunita Devi or Sharma Traders"
                leftIcon="person-outline"
              />
            </View>

            <View>
              <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                {isCustomerMode ? 'Mobile Number * (Required for Udhar)' : 'Mobile Number (Optional)'}
              </Text>
              <Input
                value={phone}
                onChangeText={setPhone}
                placeholder={isCustomerMode ? '10-digit mobile *' : '98765 43210'}
                keyboardType="phone-pad"
                maxLength={14}
                leftIcon="call-outline"
              />
            </View>

            <View>
              <Text size="c1" variant="muted" className="mb-1.5 font-semibold">
                Address / Note (Optional)
              </Text>
              <Input
                value={address}
                onChangeText={setAddress}
                placeholder="Main Market, Shop #4"
                leftIcon="location-outline"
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
