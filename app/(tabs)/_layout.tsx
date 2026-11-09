// Tab bar (PRD 7.2, 8.3): customers see Orders + Profile; Runners see Jobs + Profile.
// Red dot on Orders/Jobs while there is an unread update.
import { Redirect, useFocusEffect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { ClipboardList, Package, User } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/hooks/auth';
import { supabase } from '@/lib/supabase';
import { colors } from '@/lib/theme';

function useUnreadCount(userId: string | undefined) {
  const [count, setCount] = useState(0);
  const load = useCallback(async () => {
    if (!userId) return;
    const { count: c } = await supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('is_read', false);
    setCount(c ?? 0);
  }, [userId]);
  useFocusEffect(useCallback(() => void load(), [load]));
  useEffect(() => {
    const t = setInterval(load, 30000);
    return () => clearInterval(t);
  }, [load]);
  return count;
}

function Dot() {
  return <View accessibilityLabel="Unread update" className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-danger" />;
}

export default function TabsLayout() {
  const { ready, session, profile } = useAuth();
  const unread = useUnreadCount(session?.user.id);

  if (ready && !session) return <Redirect href="/welcome" />;
  const isRunner = profile?.role === 'runner';

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.teal,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: 'Inter_500Medium', fontSize: 12 },
        tabBarStyle: { borderTopColor: colors.line, minHeight: 60 },
        sceneStyle: { backgroundColor: '#FFFFFF' },
      }}
    >
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Orders',
          href: isRunner ? null : '/orders',
          tabBarIcon: ({ color, focused }) => (
            <View>
              <Package size={24} color={color} fill={focused ? colors.tealLight : 'none'} />
              {unread > 0 ? <Dot /> : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="jobs"
        options={{
          title: 'Jobs',
          href: isRunner ? '/jobs' : null,
          tabBarIcon: ({ color, focused }) => (
            <View>
              <ClipboardList size={24} color={color} fill={focused ? colors.tealLight : 'none'} />
              {unread > 0 ? <Dot /> : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, focused }) => <User size={24} color={color} fill={focused ? colors.tealLight : 'none'} />,
        }}
      />
    </Tabs>
  );
}
