import React from 'react';
import { Tabs } from 'expo-router';
import MainTabs from '@/components/ui/organisms/MainTabs';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <MainTabs {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
        }}
      />
      <Tabs.Screen
        name="stock"
        options={{
          title: 'Stock',
        }}
      />
      <Tabs.Screen
        name="udhar"
        options={{
          title: 'Udhar',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'More',
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          href: null,
          title: 'Reports',
        }}
      />
      <Tabs.Screen
        name="error"
        options={{
          href: null,
          title: 'Error',
        }}
      />
    </Tabs>
  );
}
