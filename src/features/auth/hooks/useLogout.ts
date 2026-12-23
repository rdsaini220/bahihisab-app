import { useAppMutation } from '@/core/hooks/useAppQuery';
import { useAuthStore } from '@/core/store/auth.store';

export const useLogout = () => {

  const logoutStore = useAuthStore((state) => state.logout);

  const { mutate: logoutApi, isPending } = useAppMutation<unknown, void>({
    endpoint: '/auth/logout',
    method: 'POST',
    mutationOptions: {
      onSettled: async () => {
        // logout() cancels in-flight requests and clears all user session state.
        logoutStore();
      },
    },
    showErrorToast: false,
  });

  const handleLogout = () => {
    logoutApi();
  };

  return {
    handleLogout,
    isPending,
  };
};
