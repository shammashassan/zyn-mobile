import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, ScrollView, Keyboard } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Trash2, User, Phone, MapPin } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { AlertModal } from '@/components/shared/alert-modal';
import { useSupplier, useUpdateSupplier, useDeleteSupplier } from '@/hooks/useSuppliers';
import { useTranslation } from '@/lib/i18n';

export default function EditSupplier() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: supplier } = useSupplier(id);
  const updateSupplier = useUpdateSupplier();
  const deleteSupplier = useDeleteSupplier();
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [initialised, setInitialised] = useState(false);

  // Pre-populate once data loads
  if (supplier && !initialised) {
    setName(supplier.name ?? '');
    setContactPerson(supplier.contactPerson ?? '');
    setPhone(supplier.phone ?? '');
    setAddress(supplier.address ?? '');
    setInitialised(true);
  }

  if (!supplier) {
    return (
      <Screen>
        <Text className="text-muted-foreground text-center mt-10">
          {t('suppliers.loadingDetails')}
        </Text>
      </Screen>
    );
  }

  async function handleSave() {
    if (!name.trim()) {
      setError(t('suppliers.nameRequired'));
      return;
    }
    setError(null);
    await updateSupplier.mutateAsync({
      id: supplier!.id,
      data: {
        name: name.trim(),
        contactPerson: contactPerson.trim() || null,
        phone: phone.trim() || null,
        address: address.trim() || null,
      },
    });
    router.back();
  }

  async function handleDelete() {
    await deleteSupplier.mutateAsync(supplier!.id);
    setShowDeleteModal(false);
    router.replace('/more/suppliers');
  }

  return (
    <Screen>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-2 pb-3 border-b border-border">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('suppliers.backToProfile')}
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-xl bg-card border border-border active:scale-95"
        >
          <Icon as={ChevronLeft} size={20} className="text-foreground" />
        </Pressable>

        <Text className="text-base font-bold text-foreground">{t('suppliers.editSupplier')}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('suppliers.deleteSupplierRecord')}
          onPress={() => setShowDeleteModal(true)}
          className="h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 active:scale-95"
        >
          <Icon as={Trash2} size={18} className="text-destructive" />
        </Pressable>
      </View>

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

        {error && (
          <Text className="text-destructive text-xs font-bold mb-4 px-1">{error}</Text>
        )}

        <Button
          onPress={handleSave}
          loading={updateSupplier.isPending}
          className="h-14 rounded-2xl bg-primary"
        >
          <Text className="text-base font-bold text-primary-foreground">{t('suppliers.saveChanges')}</Text>
        </Button>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <AlertModal
        visible={showDeleteModal}
        title={t('suppliers.deleteTitle')}
        message={t('suppliers.deleteMessage')}
        type="danger"
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </Screen>
  );
}
