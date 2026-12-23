import { LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';

const prefix = Linking.createURL('/');

export const linking: LinkingOptions<any> = {
  prefixes: [prefix, 'bahipen://'],
  config: {
    screens: {
      auth: {
        screens: {
          login: 'login',
          register: 'register',
        },
      },
      app: {
        screens: {
          dashboard: 'dashboard',
          profile: 'profile',
        },
      },
    },
  },
};
