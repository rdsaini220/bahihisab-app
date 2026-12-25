import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryProvider } from './QueryProvider';
import { AppErrorBoundary } from '@/components/feedback/AppErrorBoundary';
import { ThemeProvider } from './ThemeProvider';
import { ToastProvider } from '@/components/primitives/toast/ToastProvider';
import { UpdateProvider } from '@/features/app-update';
import { SentryProvider } from '../sentry/SentryProvider';
import { AuthProvider } from '@/features/auth/providers/AuthProvider';
import { ShopProvider } from './ShopProvider';
import { FirebaseProvider } from './FirebaseProvider';
import { GlobalImageViewer } from '@/components/ui/modals/GlobalImageViewer';
import { AppAlertDialog } from '../alert-dialog/AppAlertDialog';
import { ConfettiBurst } from '@/components/feedback/ConfettiBurst';
import { registerFeatureStoreResets } from '@/core/session';

registerFeatureStoreResets();

interface AppProviderProps {
  children: React.ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryProvider>
          <AppErrorBoundary>
            <ThemeProvider>
              <KeyboardProvider>
                <ToastProvider>
                  <BottomSheetModalProvider>
                    <UpdateProvider>
                      <SentryProvider>
                        <FirebaseProvider>
                          <AuthProvider>
                            <ShopProvider>
                              {children}
                              <GlobalImageViewer />
                              <AppAlertDialog />
                              <ConfettiBurst />
                            </ShopProvider>
                          </AuthProvider>
                        </FirebaseProvider>
                      </SentryProvider>
                    </UpdateProvider>
                  </BottomSheetModalProvider>
                </ToastProvider>
              </KeyboardProvider>
            </ThemeProvider>
          </AppErrorBoundary>
        </QueryProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
};
