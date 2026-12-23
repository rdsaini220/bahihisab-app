import { useState, useEffect } from 'react';

export const useNetwork = () => {
  const [isConnected, setIsConnected] = useState<boolean | null>(true);

  useEffect(() => {
    setIsConnected(true);
  }, []);

  return { isConnected };
};
