import React from 'react';
import { Tabs } from 'expo-router';
import MainTabs from '@/components/ui/organisms/MainTabs';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <MainTabs {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
        }}
      />
      <Tabs.Screen
        name="group-friend"
        options={{
          title: 'Groups',
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: 'Reports',
        }}
      />
      <Tabs.Screen
        name="ai"
        options={{
          title: 'BahiAI',
        }}
      />
      <Tabs.Screen
        name="activity"
        options={{
          href: null,
          title: 'Activity',
        }}
      />
      <Tabs.Screen
        name="friends"
        options={{
          href: null,
          title: 'Friends',
        }}
      />
      <Tabs.Screen
        name="groups"
        options={{
          href: null,
          title: 'Groups',
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          href: null,
          title: 'Profile',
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
