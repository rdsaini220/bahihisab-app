import * as SecureStore from 'expo-secure-store';
import { StateStorage } from 'zustand/middleware';
import { APP_CONSTANTS } from '@/core/constants/app.constants';
import { storage } from '@/core/lib/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

type PersistedState = { state: Record<string, unknown>; version?: number };

export const authMultiplexStorage: StateStorage = {
    getItem: async (name: string): Promise<string | null> => {
        let mmkvDataStr = storage.getString(name);
        
        // Fallback for Expo Go where MMKV mock returns undefined
        if (mmkvDataStr === undefined) {
            mmkvDataStr = await AsyncStorage.getItem(name) ?? undefined;
        }

        const secureDataStr = await SecureStore.getItemAsync(name + '_secure');
        
        if (!mmkvDataStr && !secureDataStr) return null;
        
        let parsedMmkv: PersistedState = { state: {}, version: 0 };
        if (mmkvDataStr) {
            try { parsedMmkv = JSON.parse(mmkvDataStr); } catch (e) {}
        }
        
        let parsedSecure: PersistedState = { state: {} };
        if (secureDataStr) {
            try { parsedSecure = JSON.parse(secureDataStr); } catch (e) {}
        }
        
        return JSON.stringify({
            state: {
                ...(parsedMmkv.state || {}),
                ...(parsedSecure.state || {})
            },
            version: parsedMmkv.version ?? 0
        });
    },
    setItem: async (name: string, value: string): Promise<void> => {
        let parsed: PersistedState;
        try {
            parsed = JSON.parse(value);
        } catch (e) {
            return;
        }
        
        const state = parsed.state || {};
        
        const secureState = {
            userToken: state.userToken,
            refreshToken: state.refreshToken,
        };
        
        const mmkvState = {
            ...state,
            userToken: undefined,
            refreshToken: undefined
        };
        
        await SecureStore.setItemAsync(name + '_secure', JSON.stringify({ state: secureState }));
        
        const stringifiedMmkvState = JSON.stringify({ state: mmkvState, version: parsed.version });
        storage.set(name, stringifiedMmkvState);
        // Fallback for Expo Go:
        await AsyncStorage.setItem(name, stringifiedMmkvState);
    },
    removeItem: async (name: string): Promise<void> => {
        await SecureStore.deleteItemAsync(name + '_secure');
        storage.delete(name);
        // Fallback for Expo Go:
        await AsyncStorage.removeItem(name);
    }
};

export const getTokenManual = async () => {
    const secureDataStr = await SecureStore.getItemAsync(APP_CONSTANTS.STORAGE_KEYS.AUTH_STORAGE + '_secure');
    if (secureDataStr) {
        try {
            const parsed = JSON.parse(secureDataStr);
            return parsed?.state?.userToken ?? null;
        } catch (e) {
            return null;
        }
    }
    return null;
};
