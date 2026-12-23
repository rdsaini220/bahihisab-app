import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  Pressable,
  ScrollView,
  useWindowDimensions,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Keyboard,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FriendsScreen } from '@/features/friends/screens/FriendsScreen';
import { GroupsScreen } from '@/features/groups/screens/GroupsScreen';
import { Text } from '@/components/ui/atoms/Text';
import { useTheme } from '@/core/hooks/useTheme';
import { Header } from '@/components/ui/organisms/Header';
import { ScreenContainer } from '@/components/ui/templates/ScreenContainer';
import { Ionicons } from '@expo/vector-icons';

import { routes } from '@/core/navigation/routes';
import { SegmentedTabs, SegmentedTabItem } from '@/components/ui/molecules/SegmentedTabs';

const GROUP_FRIEND_TABS: readonly SegmentedTabItem<'groups' | 'friends'>[] = [
  { value: 'groups', label: 'Groups' },
  { value: 'friends', label: 'Friends' },
] as const;

export const GroupFriendScreen: React.FC = () => {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { tab } = useLocalSearchParams<{ tab?: 'groups' | 'friends' }>();

  const [activeTab, setActiveTab] = useState<'groups' | 'friends'>(tab || 'groups');
  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const { width: screenWidth } = useWindowDimensions();

  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true)
    );
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false)
    );

    return () => {
      keyboardDidHideListener.remove();
      keyboardDidShowListener.remove();
    };
  }, []);

  useEffect(() => {
    if (tab === 'groups' || tab === 'friends') {
      setActiveTab(tab);
      activeTabRef.current = tab;
    }
  }, [tab]);

  useEffect(() => {
    // Keep the selected page aligned after a resize, including a swiped-to tab.
    const timeout = setTimeout(() => {
      const index = activeTabRef.current === 'groups' ? 0 : 1;
      scrollViewRef.current?.scrollTo({ x: index * screenWidth, animated: false });
    }, 0);
    return () => clearTimeout(timeout);
  }, [tab, screenWidth]);

  const handleTabPress = (selectedTab: 'groups' | 'friends') => {
    Keyboard.dismiss();
    const index = selectedTab === 'groups' ? 0 : 1;
    scrollViewRef.current?.scrollTo({ x: index * screenWidth, animated: true });
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / screenWidth);
    const newTab = index === 0 ? 'groups' : 'friends';
    if (activeTab !== newTab) {
      setActiveTab(newTab);
    }
  };

  const handleAddPress = () => {
    if (activeTab === 'groups') {
      router.push(routes.group.create);
    } else {
      router.push(routes.contacts.list({ mode: 'addFriend' }));
    }
  };

  const rightActions = (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handleAddPress}
      className="bg-primary h-10 w-10 items-center justify-center rounded-full">
      <Ionicons
        name={activeTab === 'groups' ? 'add' : 'person-add'}
        size={activeTab === 'groups' ? 24 : 18}
        color={colors.white}
      />
    </TouchableOpacity>
  );

  return (
    <ScreenContainer>
      <Header
        variant="navigation"
        title={
          <View className="mx-2 max-w-[200px] flex-1">
            <SegmentedTabs<'groups' | 'friends'>
              tabs={GROUP_FRIEND_TABS}
              activeTab={activeTab}
              onChange={handleTabPress}
              layout="horizontal"
              shape="rounded-full"
              dismissKeyboard
            />
          </View>
        }
        showBackButton={false}
        rightActions={rightActions}
        className="border-0"
      />
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        scrollEnabled={!isKeyboardVisible}
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        className="bg-background flex-1">
        <View style={{ width: screenWidth }} className="flex-1">
          <GroupsScreen hideHeader />
        </View>
        <View style={{ width: screenWidth }} className="flex-1">
          <FriendsScreen hideHeader />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
};
