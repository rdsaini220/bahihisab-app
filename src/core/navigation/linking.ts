import { LinkingOptions } from '@react-navigation/native';
import * as Linking from 'expo-linking';
import { BRAND_CONFIG } from '@/core/config/brand';

const prefix = Linking.createURL('/');

export const linking: LinkingOptions<any> = {
  prefixes: [prefix, `${BRAND_CONFIG.scheme}://`, BRAND_CONFIG.websiteUrl],
  config: {
    screens: {
      auth: {
        screens: {
          login: 'login',
          'shop-setup': 'shop-setup',
        },
      },
      protected: {
        screens: {
          '(tabs)': {
            screens: {
              home: 'home',
              stock: 'stock',
              udhar: 'udhar',
              reports: 'reports',
              settings: 'settings',
            },
          },
          'billing/scan': 'scan',
          'billing/invoices': 'invoices',
        },
      },
    },
  },
};
