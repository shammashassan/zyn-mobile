import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { X, UserPlus, Phone, Mail, MapPin, FileText } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useCreateCustomer } from '@/hooks/useCustomers';
import { useCartStore } from '@/stores/cartStore';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { useTranslation } from '@/lib/i18n';
import { PageHeader } from '@/components/shared/page-header';

export default function NewCustomer() {
  const { t } = useTranslation();
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const setCustomer = useCartStore((s) => s.setCustomer);
  useFormBackHandler('/more/customers');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createCustomer = useCreateCustomer();

  async function submit() {
    if (!name.trim()) {
      setError(t('customers.nameRequired'));
      return;
    }
    setError(null);
    const customer = await createCustomer.mutateAsync({
      name: name.trim(),
      phone: phone.trim() || null,
      email: email.trim() || null,
      address: address.trim() || null,
      notes: notes.trim() || null,
    });

    if (returnTo === 'b2b') {
      setCustomer(customer.id, customer.name);
      router.replace({ pathname: '/(tabs)/sales/new-b2b', params: { customerId: customer.id } });
    } else {
      router.replace(`/more/customers/${customer.id}`);
    }
  }

  function handleCancel() {
    if (returnTo === 'b2b') {
      router.replace('/(tabs)/sales/new-b2b');
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/more/customers');
    }
  }

  return (
    <Screen>
      <PageHeader
        title={t('customers.newCustomer')}
        showBack
        onBack={handleCancel}
        className="border-b border-border pb-3"
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 pt-4 pb-8" keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('customers.identityAndPrimaryContact')}
        </Text>

        <Input
          accessibilityLabel={t('customers.namePlaceholder')}
          value={name}
          onChangeText={setName}
          placeholder={t('customers.namePlaceholder')}
          className="h-12 rounded-2xl bg-card border border-border px-4 text-sm font-medium mb-4"
        />

        <View className="flex-row items-center gap-2 mb-4">
          <View className="flex-1">
            <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('customers.phoneNumber')}</Text>
            <View className="flex-row items-center rounded-2xl border border-border bg-card px-3">
              <Icon as={Phone} size={16} className="text-muted-foreground" />
              <Input
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder={t('customers.phonePlaceholder')}
                className="border-0 bg-transparent flex-1 h-12 text-sm font-medium"
              />
            </View>
          </View>
        </View>

        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('customers.additionalDetailsOptional')}
        </Text>

        <View className="mb-4">
          <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('customers.emailAddress')}</Text>
          <View className="flex-row items-center rounded-2xl border border-border bg-card px-3">
            <Icon as={Mail} size={16} className="text-muted-foreground" />
            <Input
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              placeholder={t('customers.emailPlaceholder')}
              className="border-0 bg-transparent flex-1 h-12 text-sm font-medium"
            />
          </View>
        </View>

        <View className="mb-4">
          <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('customers.billingAddress')}</Text>
          <View className="flex-row items-center rounded-2xl border border-border bg-card px-3">
            <Icon as={MapPin} size={16} className="text-muted-foreground" />
            <Input
              value={address}
              onChangeText={setAddress}
              placeholder={t('customers.addressPlaceholder')}
              className="border-0 bg-transparent flex-1 h-12 text-sm font-medium"
            />
          </View>
        </View>

        <View className="mb-6">
          <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('customers.internalNotes')}</Text>
          <View className="flex-row items-start rounded-2xl border border-border bg-card px-3 py-2">
            <Icon as={FileText} size={16} className="text-muted-foreground mt-2" />
            <Input
              value={notes}
              onChangeText={setNotes}
              placeholder={t('customers.notesPlaceholder')}
              multiline
              numberOfLines={3}
              className="border-0 bg-transparent flex-1 h-20 text-sm font-medium"
            />
          </View>
        </View>

        {error && <Text className="text-destructive text-xs font-bold mb-4 px-1">{error}</Text>}

        <Button
          onPress={submit}
          loading={createCustomer.isPending}
          className="min-h-[56px] py-3 rounded-2xl bg-primary"
        >
          <Text className="text-base font-bold text-primary-foreground text-center flex-shrink" numberOfLines={2}>{t('customers.saveCustomerProfile')}</Text>
        </Button>
      </ScrollView>
    </Screen>
  );
}
