# Split Details Module - Business Logic & Rules

This folder contains the UI components and custom hooks for handling the "Paid By" and "Split With" sections of the Add Transaction screen. Below are the key business rules and conditions enforced in this module.

## 1. Settlement Transaction Rules (transactionType === 'SETTLEMENT')
Settlements have strict rules because they represent a direct 1-on-1 payment between two individuals to clear balances.

* **Strict 1-on-1 Constraint**: A settlement can only have 1 Payer and 1 Receiver. When a user is selected, they immediately replace any previously selected member in that section.
* **"Select All" Disabled**: To enforce the 1-on-1 rule, the "Select All" button is automatically hidden in both the `PaidBySection` and `SplitSection`.
* **Mutual Exclusion**: A single user cannot be both the Payer and the Receiver. 
  * If User A is selected in the "Paid By" section, and was previously selected in the "Split" section, they are automatically cleared from the Split section.
  * If User B is selected in the "Split" section, they are automatically removed from the "Paid By" section.
* **Self User Visibility**: The logged-in user (Self) is fully visible in both sections. This allows for both directions of settlements (e.g., "I paid my friend" vs "My friend paid me").

## 2. Split Methods (EQUAL, EXACT, PERCENTAGE)
* **"Select All" Availability**: The "Select All" button in the `SplitSection` is only shown when the split method is set to `EQUAL`. For `EXACT` and `PERCENTAGE`, it is hidden since splitting requires individual inputs.
* **Float Precision (Max 2 Decimals)**: In `SplitInput.tsx`, any calculated or entered value (whether Exact amount, Percentage, or Equal share) is formatted to a maximum of 2 decimal places (using `Number(value.toFixed(2))`). This prevents standard JavaScript floating-point errors (e.g., `33.3333333%` becomes `33.33%`) without forcefully appending `.00` to integers.

## 3. Architecture & State Management
* **Separation of Concerns**: UI rendering is strictly kept inside React components (`PaidBySection.tsx`, `SplitSection.tsx`), while all mutation constraints (like the mutual exclusion logic mentioned above) are contained entirely within `hooks/useSplitLogic.ts`.
* **Immutability**: All state updates to the `paidBy` and `splitDetails` arrays are done immutably to prevent unnecessary re-renders or state-desync issues.
