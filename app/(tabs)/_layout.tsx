import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { AnimatedTabBar } from '@/components/navigation/animated-tab-bar';
import { SubscriptionGraceBanner } from '@/components/shared/subscription-grace-banner';
import { useTranslation } from '@/lib/i18n';

export default function TabsLayout() {
  const { t } = useTranslation();

  return (
    <View className="flex-1 bg-background">
      <SubscriptionGraceBanner />
      <Tabs
        tabBar={(props) => <AnimatedTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: t('nav.home'),
          }}
        />
        <Tabs.Screen
          name="sales"
          options={{
            title: t('nav.sales'),
          }}
        />
        <Tabs.Screen
          name="quick-sale"
          options={{
            title: t('nav.pos'),
          }}
        />
        <Tabs.Screen
          name="products"
          options={{
            title: t('nav.products'),
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: t('nav.more'),
          }}
        />
      </Tabs>
    </View>
  );
}
