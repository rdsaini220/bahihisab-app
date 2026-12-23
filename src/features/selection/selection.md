# Reusable Selection Screen Feature

This feature houses a unified selection wizard for groups, friends, and contacts. It is designed to replace duplicate implementations across:
1. **Group Creation** (selecting members)
2. **Add Transaction** (selecting payees/participants)
3. **Add Friend** (selecting phone contacts)
4. **AI Chat Context** (selecting target conversations, groups, or friends)

## Parameters

| Parameter | Type | Description |
| :--- | :--- | :--- |
| `mode` | `groupMembers \| addFriend \| transactionMembers \| aiContext` | The target scenario determining default lists and confirm actions. |
| `limit` | `number` | Maximum allowed selections. When set to `1`, operates in single-selection mode. |
| `showGroups` | `boolean` | Display existing groups in selection list. |
| `showFriends` | `boolean` | Display backend friends in selection list. |
| `showContacts` | `boolean` | Display phone contacts. Triggers permission flow. |
| `showVirtualUserOption` | `boolean` | Allows adding offline virtual users/contacts. |

## Selection State Synchronization

- Selected state is managed via `useSelectionStore` located in `src/core/store/selection.store.ts`.
- In `groupMembers` mode, the final selection updates `tempSelectedContacts`.
- In all other modes, the selection updates the generic `selectedItems` array.

## Contact Permission Flow

1. If contacts are enabled and permission is undetermined, the screen requests it via `useContacts()`.
2. If permission is denied, a clean inline Card is displayed with a call-to-action to "Allow Permission" directly.
3. Once allowed, contacts sync in a background batch process without blocking the UI rendering thread.
