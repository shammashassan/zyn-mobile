import * as React from 'react';
import { useState } from 'react';
import { View, KeyboardAvoidingView, Platform, Pressable, Image } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Store } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { OnboardingProgress } from '@/components/shared/onboarding-progress';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useOnboardingStore } from '@/stores/onboardingStore';
import { cn } from '@/lib/utils';

const TYPES = ['Retail', 'Wholesale', 'Service'] as const;

export default function Step1() {
  const { businessName, businessType, logoPath, setField } = useOnboardingStore();
  const [error, setError] = useState<string | null>(null);

  async function pickLogo() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (!result.canceled && result.assets[0]) {
      setField('logoPath', result.assets[0].uri);
    }
  }

  function next() {
    if (!businessName.trim()) {
      setError('Business name is required');
      return;
    }
    setError(null);
    router.push('/onboarding/step-2');
  }

  return (
    <Screen>
      <OnboardingProgress step={1} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <View className="flex-1 px-6 pt-8">
          <Text className="text-3xl font-bold mb-1">Let&apos;s set up your shop</Text>
          <Text className="text-neutral-500 dark:text-neutral-400 mb-8">Tell us a bit about your business</Text>

          <Pressable
            onPress={pickLogo}
            className="self-center mb-8 h-24 w-24 items-center justify-center rounded-full bg-primary-light dark:bg-neutral-800 border border-dashed border-primary"
          >
            {logoPath ? (
              <Image source={{ uri: logoPath }} className="h-24 w-24 rounded-full" />
            ) : (
              <Store size={32} color="#2563eb" />
            )}
          </Pressable>

          <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Business Name *</Text>
          <Input
            placeholder="e.g. Ahmed's Grocery"
            value={businessName}
            onChangeText={(v) => setField('businessName', v)}
            className="mb-1"
          />
          {error && <Text className="text-danger text-sm mb-3">{error}</Text>}

          <Text className="text-sm font-medium mb-2 mt-5 text-neutral-700 dark:text-neutral-300">Business Type</Text>
          <View className="flex-row gap-2">
            {TYPES.map((t) => (
              <Pressable
                key={t}
                onPress={() => setField('businessType', t)}
                className={cn(
                  'flex-1 items-center rounded-btn border py-3',
                  businessType === t
                    ? 'border-primary bg-primary-light dark:bg-primary-dark/20'
                    : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
                )}
              >
                <Text className={businessType === t ? 'text-primary dark:text-blue-400 font-semibold' : 'text-neutral-700 dark:text-neutral-300'}>{t}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View className="px-6 pb-6">
          <Button onPress={next}>
            <Text>Continue</Text>
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
