import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Trash2, Phone, Mail, MapPin, FileText } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { AlertModal } from '@/components/shared/alert-modal';
import { useCustomer, useUpdateCustomer, useDeleteCustomer } from '@/hooks/useCustomers';
import { useTranslation } from '@/lib/i18n';

export default function EditCustomer() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: customer } = useCustomer(id);
  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [initialised, setInitialised] = useState(false);

  // Pre-populate once data loads
  if (customer && !initialised) {
    setName(customer.name ?? '');
    setPhone(customer.phone ?? '');
    setEmail(customer.email ?? '');
    setAddress(customer.address ?? '');
    setNotes(customer.notes ?? '');
    setInitialised(true);
  }

  if (!customer) {
    return (
      <Screen>
        <Text className="text-muted-foreground text-center mt-10">
          {t('customers.loadingDetails')}
        </Text>
      </Screen>
    );
  }

  async function handleSave() {
    if (!name.trim()) {
      setError(t('customers.nameRequired'));
      return;
    }
    setError(null);
    await updateCustomer.mutateAsync({
      id: customer!.id,
      data: {
        name: name.trim(),
        phone: phone.trim() || null,
        email: email.trim() || null,
        address: address.trim() || null,
        notes: notes.trim() || null,
      },
    });
    router.back();
  }

  async function handleDelete() {
    await deleteCustomer.mutateAsync(customer!.id);
    setShowDeleteModal(false);
    router.replace('/more/customers');
  }

  return (
    <Screen>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 pt-2 pb-3 border-b border-border">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-xl bg-card border border-border active:scale-95"
        >
          <Icon as={ChevronLeft} size={20} className="text-foreground" />
        </Pressable>

        <Text className="text-base font-bold text-foreground">{t('customers.editCustomerTitle')}</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.delete')}
          onPress={() => setShowDeleteModal(true)}
          className="h-10 w-10 items-center justify-center rounded-xl bg-destructive/10 active:scale-95"
        >
          <Icon as={Trash2} size={18} className="text-destructive" />
        </Pressable>
      </View>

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
            <Icon as={FileText} size={16} className="text-muted-foreground" />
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

        {error && (
          <Text className="text-destructive text-xs font-bold mb-4 px-1">{error}</Text>
        )}

        <Button
          onPress={handleSave}
          loading={updateCustomer.isPending}
          className="h-14 rounded-2xl bg-primary"
        >
          <Text className="text-base font-bold text-primary-foreground">{t('customers.saveChanges')}</Text>
        </Button>
      </ScrollView>

      {/* Delete Confirmation Modal */}
      <AlertModal
        visible={showDeleteModal}
        title={t('customers.deleteModalTitle')}
        message={t('customers.deleteModalMessage')}
        type="danger"
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </Screen>
  );
}
