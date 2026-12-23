import React from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AuthLayout } from '../components/AuthLayout';
import { AuthTopBar } from '../components/AuthTopBar';
import { AuthHeader } from '../components/AuthHeader';
import { LoginWithOtpForm } from '../components/LoginWithOtpForm';

export const LoginWithOtpScreen: React.FC = () => {
  const router = useRouter();
  const params = useLocalSearchParams<{
    identifier?: string;
    skipRequest?: string;
    from?: string;
    fallbackTo?: string;
    name?: string;
    email?: string;
    phone?: string;
    countryIso?: string;
    agreedToTerms?: string;
  }>();
  const isFromRegister = params.from === 'register';
  const isEmailFallback = params.fallbackTo === 'email';

  return (
    <AuthLayout
      header={
        <AuthTopBar />
      }
    >
      <AuthHeader
        title={isEmailFallback ? "Verify Email Address" : isFromRegister ? "Verify Phone Number" : "Login with OTP"}
        subtitle={isEmailFallback ? "Enter the OTP sent to your email address" : isFromRegister ? "Enter the OTP sent to your phone number" : "Enter your email or phone to receive an OTP"}
      />

      <LoginWithOtpForm 
        initialIdentifier={params.identifier} 
        skipRequest={params.skipRequest === 'true'} 
        hideChangeIdentifier={false}
        onChangeIdentifierPress={isFromRegister ? () => router.replace({
          pathname: '/(auth)/register',
          params: {
            name: params.name || '',
            email: params.email || '',
            phone: params.phone || '',
            countryIso: params.countryIso || 'IN',
            agreedToTerms: params.agreedToTerms || 'true',
          },
        }) : undefined}
      />
    </AuthLayout>
  );
};
