import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { AppModal } from '@/components/primitives/modal/AppModal';
import { FormInput } from '@/components/forms/FormInput';
import { FormPhoneInput } from '@/components/forms/FormPhoneInput';
import { Button } from '@/components/ui/atoms/Button';
import { AppContact } from '@/core/store/contact.store';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').trim(),
  phone: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface CreateVirtualUserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (contact: AppContact) => void;
  isLoading?: boolean;
}

export const CreateVirtualUserModal: React.FC<CreateVirtualUserModalProps> = ({
  isOpen,
  onClose,
  onCreated,
  isLoading = false,
}) => {
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', phone: '' },
  });

  const handleClose = () => {
    reset();
    onClose();
  };

  const onSubmit = (data: FormValues) => {
    const name = data.name.trim();
    const rawPhone = data.phone?.trim();
    // Fallback phone number for virtual users
    const phone = rawPhone || `virtual_${Date.now()}`;

    const contact: AppContact = {
      id: `virtual_${Date.now()}`,
      name,
      phone,
      label: 'Virtual User',
    };

    reset();
    onCreated(contact);
  };

  return (
    <AppModal visible={isOpen} onClose={handleClose} title="Add New Friend">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="space-y-4 pt-1">
          <FormInput
            control={control}
            name="name"
            label="Name"
            placeholder="Enter full name"
            autoCapitalize="words"
          />

          <FormPhoneInput
            control={control}
            name="phone"
            label="Phone (optional)"
            placeholder="Mobile number"
          />

          <View className="mt-4">
            <Button
              label="Add Contact"
              onPress={handleSubmit(onSubmit)}
              loading={isSubmitting || isLoading}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </AppModal>
  );
};
