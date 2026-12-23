import { create } from 'zustand';
import { AppContact } from './contact.store';
import { GroupItem, MyGroupItem } from '@/features/groups/types';

// Use a combined type for selections that can be either contacts or groups
export type SelectedItemType = AppContact | GroupItem | MyGroupItem;

interface SelectionState {
    tempSelectedContacts: AppContact[];
    setTempSelectedContacts: (contacts: AppContact[]) => void;
    clearTempSelectedContacts: () => void;
    
    // For more generic item selections (e.g. TransactionMemberSearch)
    selectedItems: SelectedItemType[];
    setSelectedItems: (items: SelectedItemType[]) => void;
}

export const useSelectionStore = create<SelectionState>((set) => ({
    tempSelectedContacts: [],
    setTempSelectedContacts: (contacts) => set({ tempSelectedContacts: contacts }),
    clearTempSelectedContacts: () => set({ tempSelectedContacts: [] }),
    
    selectedItems: [],
    setSelectedItems: (items) => set({ selectedItems: items })
}));
