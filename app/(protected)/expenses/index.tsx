import React from 'react';
import { useRouter } from 'expo-router';
import { ExpensesGallaScreen } from '@/features/expenses/screens/ExpensesGallaScreen';

export default function ExpensesRoute() {
  const router = useRouter();
  return <ExpensesGallaScreen onBack={() => router.back()} />;
}
