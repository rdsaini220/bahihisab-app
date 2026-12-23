import React, { useEffect } from 'react';
import { initFirebase } from '@/core/firebase/init';

interface FirebaseProviderProps {
  children: React.ReactNode;
}

export const FirebaseProvider: React.FC<FirebaseProviderProps> = ({ children }) => {
  useEffect(() => {
    initFirebase();
  }, []);

  return <>{children}</>;
};
