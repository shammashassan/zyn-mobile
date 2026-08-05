import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { X, Factory, User, Phone, MapPin } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { useCreateSupplier } from '@/hooks/useSuppliers';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { useTranslation } from '@/lib/i18n';
import { PageHeader } from '@/components/shared/page-header';

export default function NewSupplier() {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  useFormBackHandler('/more/suppliers');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const createSupplier = useCreateSupplier();

  async function submit() {
    if (!name.trim()) {
      setError(t('suppliers.nameRequired'));
      return;
    }
    setError(null);
    const supplier = await createSupplier.mutateAsync({
      name: name.trim(),
      phone: phone.trim() || null,
      contactPerson: contactPerson.trim() || null,
      address: address.trim() || null,
      email: null,
      notes: null,
    });
    router.replace(`/more/suppliers/${supplier.id}`);
  }

  function handleCancel() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/more/suppliers');
    }
  }

  return (
    <Screen>
      <PageHeader 
        title={t('suppliers.addSupplier')} 
        showBack={false}
        rightElement={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('suppliers.closeNewSupplierForm')}
            onPress={handleCancel}
            className="h-10 w-10 items-center justify-center rounded-xl bg-card border border-border active:scale-95"
          >
            <Icon as={X} size={20} className="text-muted-foreground" />
          </Pressable>
        }
      />

      <ScrollView className="flex-1" contentContainerClassName="px-4 pt-4 pb-8" keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('suppliers.vendorIdentityAndContact')}
        </Text>

        <Input
          accessibilityLabel={t('suppliers.supplierName')}
          value={name}
          onChangeText={setName}
          placeholder={t('suppliers.namePlaceholder')}
          className="h-12 rounded-2xl bg-card border border-border px-4 text-sm font-medium mb-4"
        />

        <View className="mb-4">
          <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('suppliers.contactPerson')}</Text>
          <View className="flex-row items-center rounded-2xl border border-border bg-card px-3">
            <Icon as={User} size={16} className="text-muted-foreground" />
            <Input
              value={contactPerson}
              onChangeText={setContactPerson}
              placeholder={t('suppliers.contactPersonPlaceholder')}
              className="border-0 bg-transparent flex-1 h-12 text-sm font-medium"
            />
          </View>
        </View>

        <View className="mb-4">
          <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('suppliers.phoneNumber')}</Text>
          <View className="flex-row items-center rounded-2xl border border-border bg-card px-3">
            <Icon as={Phone} size={16} className="text-muted-foreground" />
            <Input
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder={t('suppliers.phonePlaceholder')}
              className="border-0 bg-transparent flex-1 h-12 text-sm font-medium"
            />
          </View>
        </View>

        <View className="mb-6">
          <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('suppliers.vendorAddress')}</Text>
          <View className="flex-row items-center rounded-2xl border border-border bg-card px-3">
            <Icon as={MapPin} size={16} className="text-muted-foreground" />
            <Input
              value={address}
              onChangeText={setAddress}
              placeholder={t('suppliers.addressPlaceholder')}
              className="border-0 bg-transparent flex-1 h-12 text-sm font-medium"
            />
          </View>
        </View>

        {error && <Text className="text-destructive text-xs font-bold mb-4 px-1">{error}</Text>}

        <Button
          onPress={submit}
          loading={createSupplier.isPending}
          className="min-h-[56px] py-3 rounded-2xl bg-primary"
        >
          <Text className="text-base font-bold text-primary-foreground text-center flex-shrink" numberOfLines={2}>{t('suppliers.saveProfile')}</Text>
        </Button>
      </ScrollView>
    </Screen>
  );
}
