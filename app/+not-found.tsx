import * as React from 'react';
import { Link, Stack } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/lib/i18n';

export default function NotFoundScreen() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Screen options={{ title: 'Oops!', headerShown: false }} />
      <View className="flex-1 items-center justify-center p-6 bg-background">
        <Text className="text-2xl font-black text-foreground mb-2">
          {t('common.error')}
        </Text>
        <Text className="text-sm text-muted-foreground text-center mb-6">
          This screen does not exist or could not be found.
        </Text>
        <Link href="/" asChild replace>
          <Button className="rounded-2xl px-6 h-12 bg-primary">
            <Text className="font-bold text-primary-foreground">
              {t('nav.home')}
            </Text>
          </Button>
        </Link>
      </View>
    </>
  );
}
