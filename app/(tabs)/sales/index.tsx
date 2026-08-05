import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowUpRight, FileText, History, Receipt, ShoppingBag } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { PageHeader } from '@/components/shared/page-header';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/lib/i18n';

export default function SalesIndex() {
  const { t } = useTranslation();

  return (
    <Screen>
      <PageHeader
        title={t('sales.sellWithIntent')}
        subtitle={t('sales.subtitle')}
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ flexGrow: 1 }}
        contentContainerClassName="px-4 pt-2 pb-28 justify-between"
      >
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('sales.quickSale')}
            onPress={() => router.push('/(tabs)/sales/new-walkin')}
            className="min-h-[160px] justify-between rounded-3xl bg-primary p-5 active:scale-[0.99] shadow-sm"
          >
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-primary-foreground/15">
              <Icon as={ShoppingBag} size={23} className="text-primary-foreground" />
            </View>
            <View className="flex-row items-end justify-between mt-4">
              <View className="flex-1 pr-3">
                <Text className="text-2xl font-bold text-primary-foreground">{t('sales.quickSale')}</Text>
                <Text className="mt-1 text-sm text-primary-foreground/80 font-medium">{t('sales.quickSaleSub')}</Text>
              </View>
              <View className="h-11 w-11 items-center justify-center rounded-full bg-primary-foreground/15">
                <Icon as={ArrowUpRight} size={21} className="text-primary-foreground" />
              </View>
            </View>
          </Pressable>

          <Text className="mt-6 mb-3 text-[11px] font-bold uppercase tracking-[1.5px] text-muted-foreground">{t('sales.moreWorkflows')}</Text>
          <View className="gap-3">
            <SalesRoute
              icon={FileText}
              title={t('sales.b2bInvoice')}
              subtitle={t('sales.b2bInvoiceSub')}
              onPress={() => router.push('/(tabs)/sales/new-b2b')}
            />
            <SalesRoute
              icon={History}
              title={t('sales.salesHistory')}
              subtitle={t('sales.salesHistorySub')}
              onPress={() => router.push('/(tabs)/sales/history' as never)}
            />
          </View>
        </View>

        <View className="mt-6 flex-row items-center gap-2.5 rounded-2xl bg-muted px-4 py-3.5 border border-border/50">
          <Icon as={Receipt} size={16} className="text-muted-foreground" />
          <Text className="flex-1 text-xs text-muted-foreground font-medium">{t('sales.autoUpdateNote')}</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

function SalesRoute({ icon, title, subtitle, onPress }: { icon: typeof FileText; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="flex-row items-center rounded-3xl border border-border bg-card p-4 active:scale-[0.99] shadow-sm"
    >
      <View className="h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
        <Icon as={icon} size={20} className="text-primary" />
      </View>
      <View className="ml-3 flex-1 pr-2">
        <Text className="font-bold text-foreground text-base">{title}</Text>
        <Text className="mt-0.5 text-xs text-muted-foreground font-medium">{subtitle}</Text>
      </View>
      <Icon as={ArrowUpRight} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}
