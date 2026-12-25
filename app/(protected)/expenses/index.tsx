import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ExpensesGallaScreen } from '@/features/expenses/screens/ExpensesGallaScreen';

export default function ExpensesRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string; addExpense?: string }>();
  const initialTab = params.tab === 'expenses' ? 'expenses' : 'galla';
  const autoOpenAdd = params.addExpense === '1';

  return (
    <ExpensesGallaScreen
      onBack={() => router.back()}
      initialTab={initialTab}
      autoOpenAdd={autoOpenAdd}
    />
  );
}
