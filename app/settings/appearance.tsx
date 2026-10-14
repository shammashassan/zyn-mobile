import * as React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Sun, Moon, Monitor, Globe, Check, Palette } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { PageHeader } from '@/components/shared/page-header';
import { useThemeStore } from '@/stores/themeStore';
import { useTranslation } from '@/lib/i18n';
import { cn } from '@/lib/utils';

export default function AppearanceSettingsScreen() {
  const { mode, setMode } = useThemeStore();
  const { language, setLanguage, supportedLanguages, t } = useTranslation();

  const modes: { key: 'light' | 'dark' | 'system'; label: string; icon: typeof Sun }[] = [
    { key: 'light', label: t('settings.themeLight'), icon: Sun },
    { key: 'dark', label: t('settings.themeDark'), icon: Moon },
    { key: 'system', label: t('settings.themeSystem'), icon: Monitor },
  ];

  return (
    <Screen>
      <PageHeader
        title={t('settings.appearance')}
        subtitle={t('settings.appearanceSub')}
        showBack
      />

      <ScrollView
        className="flex-1 px-4"
        contentContainerStyle={{ paddingBottom: 60 }}
      >
        {/* Theme Mode Card */}
        <Card className="p-4 rounded-card bg-card border border-border mt-1 mb-4 shadow-sm">
          <View className="flex-row items-center gap-2 mb-2">
            <Icon as={Palette} size={18} className="text-primary" />
            <Text className="text-sm font-bold text-foreground">
              {t('settings.themeMode')}
            </Text>
          </View>
          <Text className="text-xs text-muted-foreground mb-4">
            {t('settings.themeModeSubtitle')}
          </Text>

          <View className="flex-row gap-2.5">
            {modes.map((m) => {
              const IconComp = m.icon;
              const active = mode === m.key;
              return (
                <Pressable
                  key={m.key}
                  onPress={() => setMode(m.key)}
                  className={cn(
                    'flex-1 p-3.5 rounded-xl border items-center justify-center gap-2 active:scale-95 transition-all',
                    active
                      ? 'border-primary bg-primary/10 shadow-xs'
                      : 'border-border bg-card'
                  )}
                >
                  <Icon
                    as={IconComp}
                    size={20}
                    className={active ? 'text-primary' : 'text-muted-foreground'}
                  />
                  <Text
                    className={cn(
                      'text-xs font-bold',
                      active ? 'text-primary' : 'text-muted-foreground'
                    )}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Language Selection Card */}
        <Card className="p-4 rounded-card bg-card border border-border mb-4 shadow-sm">
          <View className="flex-row items-center gap-2 mb-1">
            <Icon as={Globe} size={18} className="text-primary" />
            <Text className="text-sm font-bold text-foreground">
              {t('settings.selectLanguage')}
            </Text>
          </View>
          <Text className="text-xs text-muted-foreground mb-3.5">
            {t('settings.selectLanguageSub')}
          </Text>

          <View className="gap-2.5">
            {supportedLanguages.map((item) => {
              const isSelected = language === item.code;
              return (
                <Pressable
                  key={item.code}
                  onPress={() => setLanguage(item.code)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  className={cn(
                    'flex-row items-center justify-between rounded-xl p-3.5 border transition-all active:scale-[0.99]',
                    isSelected
                      ? 'border-primary bg-primary/10 shadow-xs'
                      : 'border-border bg-card'
                  )}
                >
                  <View className="flex-row items-center gap-3">
                    <Text className="text-2xl">{item.flag}</Text>
                    <View>
                      <Text
                        className={cn(
                          'text-sm font-bold',
                          isSelected ? 'text-primary' : 'text-foreground'
                        )}
                      >
                        {item.nativeLabel}
                      </Text>
                      <Text className="text-xs text-muted-foreground">
                        {item.label}
                      </Text>
                    </View>
                  </View>

                  {isSelected && (
                    <View className="h-6 w-6 rounded-full bg-primary items-center justify-center">
                      <Icon as={Check} size={14} className="text-primary-foreground" strokeWidth={3} />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}
