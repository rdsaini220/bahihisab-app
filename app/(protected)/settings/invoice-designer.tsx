import React from 'react';
import { useRouter } from 'expo-router';
import { routes } from '@/core/navigation/routes';
import { InvoiceDesignerScreen } from '@/features/invoice-designer/screens/InvoiceDesignerScreen';

export default function InvoiceDesignerRoute() {
  const router = useRouter();
  return (
    <InvoiceDesignerScreen
      onSaved={() => (router.canGoBack() ? router.back() : router.replace(routes.tabs.settings))}
    />
  );
}
