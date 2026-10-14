import * as React from 'react';
import { useState } from 'react';
import { View, KeyboardAvoidingView, Platform, Pressable, Image, ScrollView } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Store, Database, ChevronLeft } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { OnboardingProgress } from '@/components/shared/onboarding-progress';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useOnboardingStore } from '@/stores/onboardingStore';
import { useQueryClient } from '@tanstack/react-query';
import { withLockSuppression } from '@/stores/appLockStore';
import * as backupService from '@/services/backup.service';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const TYPES = ['Retail', 'Wholesale', 'Service'] as const;

export default function Step1() {
  const { businessName, businessType, logoPath, setField } = useOnboardingStore();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const { t } = useTranslation();

  async function pickLogo() {
    await withLockSuppression(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (!result.canceled && result.assets[0]) {
        setField('logoPath', result.assets[0].uri);
      }
    });
  }

  function next() {
    if (!businessName.trim()) {
      setError(t('onboarding.businessNameRequired'));
      return;
    }
    setError(null);
    router.push('/onboarding/step-2');
  }

  async function handleRestore() {
    try {
      const result = await withLockSuppression(() => 
        DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true })
      );
      if (result.canceled || !result.assets[0]?.uri) return;
      
      setRestoring(true);
      const uri = result.assets[0].uri;
      const content = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.UTF8 });
      
      const backupData = JSON.parse(content);
      if (!backupService.validateBackup(backupData)) {
        throw new Error('Invalid backup schema');
      }
      await backupService.restoreBackup(backupData);
      
      // Update local state and bypass onboarding
      await queryClient.invalidateQueries();
      router.replace('/');
    } catch (e) {
      setError('Invalid backup file. Please try a different file.');
    } finally {
      setRestoring(false);
    }
  }

  return (
    <Screen>
      <OnboardingProgress step={1} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
        <ScrollView contentContainerClassName="flex-grow justify-between pb-6" keyboardShouldPersistTaps="handled">
          <View className="px-6 pt-4">
            <Pressable
              onPress={() => router.replace('/onboarding')}
              className="flex-row items-center gap-1 mb-4 self-start py-1 px-2 -ml-2 rounded-lg active:bg-muted"
            >
              <Icon as={ChevronLeft} size={16} className="text-muted-foreground" />
              <Text className="text-xs font-semibold text-muted-foreground">{t('welcome.backToWelcome')}</Text>
            </Pressable>
            <Text className="text-3xl font-black text-foreground mb-1">{t('onboarding.welcome')}</Text>
            <Text className="text-xs font-semibold text-muted-foreground mb-8">
              {t('onboarding.step1Subtitle')}
            </Text>

            {/* Logo Upload Card */}
            <Pressable onPress={pickLogo} className="self-center mb-8 active:opacity-90">
              <View className="h-28 w-28 items-center justify-center rounded-3xl bg-primary/10 border-2 border-dashed border-primary">
                {logoPath ? (
                  <Image source={{ uri: logoPath }} className="h-28 w-28 rounded-3xl" />
                ) : (
                  <View className="items-center">
                    <Icon as={Store} size={32} className="text-primary" />
                    <Text className="text-[10px] font-bold text-primary mt-1">{t('onboarding.uploadLogo')}</Text>
                  </View>
                )}
              </View>
            </Pressable>

            {/* Inputs Card */}
            <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
              <Text className="text-xs font-semibold text-muted-foreground mb-1.5">
                {t('settings.businessName')} <Text className="text-destructive">*</Text>
              </Text>
              <Input
                placeholder={t('onboarding.businessNamePlaceholder')}
                value={businessName}
                onChangeText={(v) => setField('businessName', v)}
                className="rounded-xl border border-border px-3.5 py-2.5 text-sm mb-1"
              />
              {error && <Text className="text-destructive text-xs font-semibold mt-1 mb-2">{error}</Text>}

              <Text className="text-xs font-semibold text-muted-foreground mb-2 mt-4">
                {t('onboarding.businessType')}
              </Text>
              <View className="flex-row gap-2">
                {TYPES.map((typeVal) => (
                  <Pressable
                    key={typeVal}
                    onPress={() => setField('businessType', typeVal)}
                    className={cn( 'flex-1 items-center rounded-xl border py-2.5 px-1 active:opacity-90', businessType === typeVal ? 'border-primary bg-primary/10' : 'border-border bg-muted', )}
                  >
                    <Text
                      className={cn( 'text-xs font-bold', businessType === typeVal ? 'text-primary' : 'text-muted-foreground', )}
                    >
                      {typeVal}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Card>
          </View>

          <View className="px-6 gap-3 mt-4">
            <Button onPress={next} className="rounded-2xl h-12 bg-primary shadow-sm">
              <Text className="font-bold text-primary-foreground text-base">{t('onboarding.continueToContact')}</Text>
            </Button>

            <Button 
              variant="ghost"
              onPress={handleRestore}
              loading={restoring}
              className="rounded-2xl h-12"
            >
              <View className="flex-row items-center gap-2">
                <Icon as={Database} size={16} className="text-muted-foreground" />
                <Text className="font-semibold text-muted-foreground">Restore from Backup</Text>
              </View>
            </Button>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
