import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Contacts from 'expo-contacts';
import { Alert } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CountryCode, parsePhoneNumberFromString } from 'libphonenumber-js/min';
import { APP_CONSTANTS } from '@/core/constants/app.constants';
import { logger } from '@/core/lib/logger';
import { isValidPhoneNumber } from '@/utils/validation';

// --- Types ---
export interface AppContact {
  id: string;
  name: string;
  phone: string;
  avatar?: string;
  originalPhone?: string;
  label?: string;
  normalizedPhone?: string; // Stored pre-parsed number for O(1) matching
}

interface ContactState {
  contacts: AppContact[];
  isSyncing: boolean;
  hasSynced: boolean;
  permissionGranted: boolean;
  lastSynced: number | null;
  syncContacts: (force?: boolean) => Promise<boolean>;
  checkPermission: () => Promise<boolean>;
  addContact: (contact: AppContact) => void;
}

export const useContactStore = create<ContactState>()(
  persist(
    (set, get) => ({
      contacts: [],
      isSyncing: false,
      hasSynced: false,
      permissionGranted: false,
      lastSynced: null,

      checkPermission: async () => {
        const { status } = await Contacts.getPermissionsAsync();
        const granted = status === 'granted';
        set({ permissionGranted: granted });
        return granted;
      },

      addContact: (newContact: AppContact) => {
        if (!newContact.phone || !isValidPhoneNumber(newContact.phone)) return;
        set((state) => {
          const exists = state.contacts.some(
            (c) => (newContact.phone && c.phone === newContact.phone) || c.id === newContact.id
          );
          if (exists) return state;
          return { contacts: [newContact, ...state.contacts] };
        });
      },

      syncContacts: async (force = false) => {
        // 1. Prevent Double Sync or Redundant Sync
        if (get().isSyncing) return false;
        if (!force && get().hasSynced) return true;
        set({ isSyncing: true });

        try {
          // 2. Permission Check
          let { status } = await Contacts.getPermissionsAsync();
          if (status !== 'granted') {
            const req = await Contacts.requestPermissionsAsync();
            status = req.status;
          }

          if (status !== 'granted') {
            set({ permissionGranted: false, isSyncing: false, hasSynced: true });
            Alert.alert('Permission Denied', 'Please enable contacts permission in settings.');
            return false;
          }
          set({ permissionGranted: true });

          // ✅ FIX: Simple Delay instead of InteractionManager
          // Ye 500ms ka wait karega taaki page khulne ka animation poora ho jaye
          // Isse app hang nahi hoga aur user ko turant "Loading..." dikhega
          await new Promise((resolve) => setTimeout(resolve, 500));

          // 3. Fetch Raw Contacts
          const { data } = await Contacts.getContactsAsync({
            fields: [Contacts.Fields.Name, Contacts.Fields.PhoneNumbers, Contacts.Fields.Image],
            sort: Contacts.SortTypes.FirstName,
          });

          if (!data || data.length === 0) {
            set({ contacts: [], isSyncing: false, hasSynced: true, lastSynced: Date.now() });
            return true;
          }

          // 4. Batch Processing
          const validContacts: AppContact[] = [];
          const seenNameNumbers = new Set<string>();
          const BATCH_SIZE = 500;

          // 🚀 START BATCH LOOP
          for (let i = 0; i < data.length; i += BATCH_SIZE) {
            const chunk = data.slice(i, i + BATCH_SIZE);

            chunk.forEach((contact) => {
              if (!contact.phoneNumbers || contact.phoneNumbers.length === 0) return;

              const contactName = contact.name || 'Unknown';
              const rawAvatarUri = contact.image?.uri;
              const avatar =
                rawAvatarUri &&
                !rawAvatarUri.startsWith('content://com.android.contacts') &&
                !rawAvatarUri.startsWith('content://contacts')
                  ? rawAvatarUri
                  : undefined;

              // Loop ALL numbers
              contact.phoneNumbers.forEach((phoneItem, index) => {
                const rawNumber = phoneItem.number;
                if (!rawNumber || !isValidPhoneNumber(rawNumber)) return;

                // Remove spaces, dashes, and parentheses to check for duplicates correctly
                const cleanNumber = rawNumber.replace(/[\s\-\(\)]/g, '');

                // Extract digits for better deduplication
                const digitsOnly = rawNumber.replace(/\D/g, '');
                // Use last 10 digits to handle cases with/without country codes like +91
                const uniquePhoneKey = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : digitsOnly;

                // Combine contact name and phone to allow the same number for different contacts,
                // but prevent duplicate numbers for the SAME contact (e.g. from WhatsApp/Telegram links)
                const uniqueKey = `${contactName.toLowerCase().trim()}_${uniquePhoneKey}`;

                if (!seenNameNumbers.has(uniqueKey)) {
                  seenNameNumbers.add(uniqueKey);

                  // Heavy parsing done ONCE in the background, not on render.
                  let normalized = digitsOnly;
                  try {
                    const pNumber = parsePhoneNumberFromString(rawNumber, 'IN' as CountryCode); // Assuming IN as fallback, can be injected
                    if (pNumber && pNumber.isValid()) {
                      normalized = pNumber.number;
                    }
                  } catch {}

                  validContacts.push({
                    id: contact.id ? `${contact.id}_${index}` : Math.random().toString(),
                    name: contactName,
                    phone: cleanNumber,
                    originalPhone: rawNumber,
                    avatar: avatar,
                    label: phoneItem.label,
                    normalizedPhone: normalized,
                  });
                }
              });
            });

            // 🛑 BREATHING SPACE
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
          // 🚀 END BATCH LOOP

          logger.info(`✅ Synced ${validContacts.length} contacts.`);

          set({
            contacts: validContacts,
            hasSynced: true,
            lastSynced: Date.now(),
            isSyncing: false,
          });

          // Async background sync of contact aliases to backend for BahiAI
          try {
            const aliasItems = validContacts
              .filter((c) => c.phone && c.name && c.name !== 'Unknown')
              .slice(0, 500)
              .map((c) => ({
                phone: c.normalizedPhone || c.phone,
                custom_name: c.name,
              }));
            if (aliasItems.length > 0) {
              import('@/core/config/api').then(({ api }) => {
                api.post('/users/me/contact-aliases', { aliases: aliasItems }).catch(() => {});
              }).catch(() => {});
            }
          } catch {}

          return true;
        } catch (error) {
          logger.info('Sync Error:', error);
          Alert.alert('Sync Error', 'Could not fetch contacts.');
          return false;
        } finally {
          set({ isSyncing: false, hasSynced: true });
        }
      },
    }),
    {
      name: APP_CONSTANTS.STORAGE_KEYS.CONTACT_STORAGE,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        contacts: state.contacts,
        lastSynced: state.lastSynced,
        hasSynced: state.hasSynced,
        permissionGranted: state.permissionGranted,
      }),
    }
  )
);
