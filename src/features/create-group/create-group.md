# Create Group Feature

This module provides a unified form wizard for creating expense sharing groups.

## User Flow & Features

1. **Group Basics**: Large input field for the group's name with standard Zod length and required validations.
2. **Group Type**: Select cards for types: `EXPENSE`, `INCOME`, `INVESTMENT`, or `LOAN`. 
   - Note: The `LOAN` group type is locked by default. Choosing this automatically clears any selected members.
3. **Members Selection**: Launches the Selection screen modal. Shows selected member count and stacked avatars.
4. **Description**: Multiline text input for details.
5. **Base Currency Settings**: Opens a bottom sheet displaying available currency selectors.

## API Integration

- Method: `POST`
- Endpoint: `/groups`
- Payload structure:
  ```json
  {
    "name": "string",
    "description": "string",
    "group_type": "EXPENSE | INCOME | INVESTMENT | LOAN | FRIEND",
    "currency": "string",
    "members": [{ "name": "string", "phone": "string" }]
  }
  ```
- Mutation uses `useAppMutation` hook. On success, it calls `updateCache` to prepopulate groups list, invalidates related group details, and routes to `/group/[id]`.
