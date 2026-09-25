import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, ScrollView, Image, Modal, TextInput, Keyboard, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Check, Image as ImageIcon, Trash2, X, Building2, Phone } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Icon } from '@/components/ui/icon';
import { useExpenseCategories } from '@/hooks/useExpenses';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { getCategoryIcon } from '@/lib/category-icons';
import { cn } from '@/lib/utils';
import type { Expense } from '@/db/schema';
import { validateExpenseForm } from './expense-summary';
import { CameraCaptureModal } from '@/components/shared/camera-capture-modal';
import { AlertModal } from '@/components/shared/alert-modal';
import { withLockSuppression } from '@/stores/appLockStore';

const PAYMENT_METHODS = ['cash', 'card', 'transfer'] as const;

export interface ExpenseFormValues {
  amount: string;
  categoryId: string | null;
  description: string;
  date: number;
  paymentMethod: (typeof PAYMENT_METHODS)[number];
  supplierId: string | null;
  supplierName: string;
  receiptPath: string | null;
  notes: string;
}

export function expenseToFormValues(e?: Expense): ExpenseFormValues {
  return {
    amount: e?.amount ? String(e.amount) : '',
    categoryId: e?.categoryId ?? null,
    description: e?.description ?? '',
    date: e?.date ?? Date.now(),
    paymentMethod: (e?.paymentMethod as ExpenseFormValues['paymentMethod']) ?? 'cash',
    supplierId: e?.supplierId ?? null,
    supplierName: '',
    receiptPath: e?.receiptPath ?? null,
    notes: e?.notes ?? '',
  };
}

export function ExpenseForm({
  initial,
  onSubmit,
  submitting,
  submitLabel,
}: {
  initial: ExpenseFormValues;
  onSubmit: (values: ExpenseFormValues) => void;
  submitting?: boolean;
  submitLabel: string;
}) {
  const { t } = useTranslation();
  const { data: settings } = useSettings();
  const symbol = settings?.currency_symbol ?? '₹';

  const [values, setValues] = useState(initial);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: categories } = useExpenseCategories();
  const { data: suppliers } = useSuppliers({ search: supplierSearch });
  const selectedVendor = suppliers?.find((s) => s.id === values.supplierId);

  function set<K extends keyof ExpenseFormValues>(key: K, value: ExpenseFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function handleOpenInAppCamera() {
    setShowPickerModal(false);
    setShowCameraModal(true);
  }

  async function pickReceiptFromLibrary() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setShowPermissionModal(true);
        setError(t('expenses.permissionError'));
        return;
      }
      setShowPickerModal(false);

      await withLockSuppression(async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
          quality: 0.5,
          allowsEditing: false,
        });
        if (!result.canceled && result.assets && result.assets[0]) {
          set('receiptPath', result.assets[0].uri);
        }
      });
    } catch {
      setError(t('expenses.unableToOpenGallery'));
    }
  }

  function handleSubmit() {
    const validation = validateExpenseForm(
      {
        amount: values.amount,
        categoryId: values.categoryId,
        description: values.description,
      },
      t
    );

    if (!validation.valid) {
      setError(validation.reason ?? t('expenses.fillRequiredFields'));
      return;
    }
    setError(null);
    onSubmit(values);
  }

  // Calculate dynamic input width so currency symbol and numbers stay centered together
  const displayVal = values.amount || '0.00';
  const inputWidth = Math.max(80, displayVal.length * 24);

  return (
    <View className="flex-1">
      <ScrollView className="flex-1 px-4 pt-3" keyboardShouldPersistTaps="handled">
        {/* Centered Amount Hero Card */}
        <View className="items-center py-6 mb-4 rounded-3xl bg-card border border-border p-4 shadow-sm">
          <Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1 text-center">
            {t('expenses.outflowAmount')}
          </Text>
          <View className="w-full items-center justify-center">
            <View className="flex-row items-center justify-center">
              <Text className="text-3xl font-extrabold text-destructive mr-2">{symbol}</Text>
              <TextInput
                placeholder="0.00"
                value={values.amount}
                onChangeText={(v) => set('amount', v)}
                keyboardType="decimal-pad"
                autoFocus
                placeholderTextColor="#888"
                className="text-4xl font-extrabold text-foreground h-14 text-left p-0 m-0"
                style={{
                  width: inputWidth,
                  paddingVertical: 0,
                  paddingHorizontal: 0,
                }}
              />
            </View>
          </View>
        </View>

        {/* Section 1: Category & Description */}
        <Card className="mb-4 rounded-3xl p-4 border border-border bg-card">
          <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
            {t('expenses.categoryAndDetails')}
          </Text>

          <View className="flex-row flex-wrap gap-2 mb-4">
            {(categories ?? []).map((c) => {
              const CategoryIcon = getCategoryIcon(c.icon);
              const selected = values.categoryId === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => set('categoryId', c.id)}
                  className={cn( 'flex-row items-center gap-2 rounded-full border px-3.5 py-2.5', selected ? 'border-primary bg-primary' : 'border-border bg-muted' )}
                >
                  <Icon as={CategoryIcon} size={14} className={selected ? 'text-primary-foreground' : 'text-muted-foreground'} />
                  <Text
                    className={cn( 'text-xs font-semibold', selected ? 'text-primary-foreground font-bold' : 'text-foreground' )}
                  >
                    {c.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Input
            accessibilityLabel={t('common.description')}
            value={values.description}
            onChangeText={(v) => set('description', v)}
            placeholder={t('expenses.shortDescriptionPlaceholder')}
            className="h-12 rounded-2xl bg-muted text-sm font-medium px-4"
          />
        </Card>

        {/* Section 2: Payment Settlement */}
        <Card className="mb-4 rounded-3xl p-4 border border-border bg-card">
          <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
            {t('expenses.paymentSettlement')}
          </Text>
          <View className="flex-row gap-2">
            {PAYMENT_METHODS.map((m) => (
              <Pressable
                key={m}
                onPress={() => set('paymentMethod', m)}
                className={cn( 'flex-1 items-center justify-center rounded-2xl border py-3 px-1 capitalize', values.paymentMethod === m ? 'border-primary bg-primary/10' : 'border-border bg-muted' )}
              >
                <Text
                  className={cn( 'text-xs font-semibold text-center', values.paymentMethod === m ? 'text-primary font-bold' : 'text-muted-foreground' )}
                >
                  {m === 'cash' ? t('sales.cash') : m === 'card' ? t('sales.card') : t('salary.bankTransfer')}
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {/* Section 3: Vendor Link & Receipt Attachment */}
        <Card className="mb-6 rounded-3xl p-4 border border-border bg-card">
          <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
            {t('expenses.vendorLinkAndReceipt')}
          </Text>

          {/* Linked Vendor Selection / Vendor Card */}
          {values.supplierId && selectedVendor ? (
            <View className="mb-4">
              <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
                {t('expenses.linkedVendorLabel')}
              </Text>
              <Card className="p-3.5 rounded-2xl bg-muted/50 border border-border shadow-sm">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2.5 flex-1">
                    <View className="h-9 w-9 rounded-xl bg-primary/10 items-center justify-center">
                      <Icon as={Building2} size={18} className="text-primary" />
                    </View>
                    <View className="flex-1">
                      <Text className="font-bold text-sm text-foreground" numberOfLines={1}>
                        {selectedVendor.name}
                      </Text>
                      {selectedVendor.phone && (
                        <View className="flex-row items-center gap-1 mt-0.5">
                          <Icon as={Phone} size={12} className="text-muted-foreground" />
                          <Text className="text-xs font-medium text-muted-foreground">
                            {selectedVendor.phone}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <Pressable
                    onPress={() => set('supplierId', null)}
                    className="h-8 w-8 rounded-full bg-background border border-border items-center justify-center active:opacity-80 ml-2"
                    accessibilityLabel="Remove linked vendor"
                  >
                    <Icon as={X} size={16} className="text-muted-foreground" />
                  </Pressable>
                </View>
              </Card>
            </View>
          ) : (
            <Combobox
              label={t('expenses.linkedVendorLabel')}
              placeholder={t('expenses.searchVendorPlaceholder')}
              searchPlaceholder={t('expenses.typeVendorPlaceholder')}
              value={values.supplierId}
              items={suppliers ?? []}
              getItemValue={(s) => s.id}
              getItemLabel={(s) => s.name}
              getItemSubtitle={(s) => (s.phone ? `${t('common.phone')}: ${s.phone}` : undefined)}
              onSelect={(supplier) => set('supplierId', supplier?.id ?? null)}
              onSearchChange={setSupplierSearch}
              searchQuery={supplierSearch}
              emptyText={t('expenses.noMatchingVendors')}
            />
          )}

          {/* Receipt Attachment Photo */}
          <Text className="text-xs font-medium text-muted-foreground mb-2">{t('expenses.receiptAttachment')}</Text>
          {values.receiptPath ? (
            <View className="flex-row items-center gap-3">
              <Image source={{ uri: values.receiptPath }} className="h-20 w-20 rounded-2xl" resizeMode="cover" />
              <View className="gap-2">
                <Pressable
                  onPress={() => setShowPickerModal(true)}
                  className="px-3 py-1.5 rounded-xl bg-muted self-start"
                >
                  <Text className="text-xs font-semibold text-primary">{t('expenses.changePhoto')}</Text>
                </Pressable>
                <Pressable
                  onPress={() => set('receiptPath', null)}
                  className="px-3 py-1.5 rounded-xl bg-destructive/10 self-start flex-row items-center gap-1"
                >
                  <Icon as={Trash2} size={12} className="text-destructive" />
                  <Text className="text-xs font-semibold text-destructive">{t('common.remove')}</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable
              onPress={() => setShowPickerModal(true)}
              className="h-24 w-full items-center justify-center rounded-2xl bg-muted border border-dashed border-border active:scale-98"
            >
              <View className="flex-row items-center gap-2">
                <Icon as={Camera} size={20} className="text-primary" />
                <Text className="text-xs font-bold text-primary">{t('expenses.attachReceiptPhoto')}</Text>
              </View>
            </Pressable>
          )}
        </Card>

        {error && <Text className="text-xs font-bold text-destructive mb-4 px-1">{error}</Text>}
      </ScrollView>

      {/* Sticky Action Footer */}
      <View className="px-4 pb-6 pt-3 border-t border-border bg-background">
        <Button onPress={handleSubmit} loading={submitting} className="h-14 rounded-2xl bg-primary flex-row items-center justify-center gap-2">
          <Icon as={Check} size={18} className="text-primary-foreground" />
          <Text className="text-base font-bold text-primary-foreground">{submitLabel}</Text>
        </Button>
      </View>

      {/* Attachment Option Modal */}
      <Modal visible={showPickerModal} transparent animationType="fade">
        <Pressable onPress={() => setShowPickerModal(false)} className="flex-1 bg-black/50 items-center justify-end p-4">
          <View className="w-full rounded-3xl bg-card p-5 border border-border">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-base font-bold text-foreground">{t('expenses.attachBillOrReceipt')}</Text>
              <Pressable onPress={() => setShowPickerModal(false)} className="p-1">
                <Icon as={X} size={20} className="text-muted-foreground" />
              </Pressable>
            </View>

            <Pressable
              onPress={handleOpenInAppCamera}
              className="flex-row items-center gap-3 p-4 rounded-2xl bg-muted mb-3 active:scale-98"
            >
              <Icon as={Camera} size={20} className="text-primary" />
              <View>
                <Text className="font-bold text-sm text-foreground">{t('expenses.takeCameraPhoto')}</Text>
                <Text className="text-xs text-muted-foreground">{t('expenses.takeCameraSub')}</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={pickReceiptFromLibrary}
              className="flex-row items-center gap-3 p-4 rounded-2xl bg-muted active:scale-98"
            >
              <Icon as={ImageIcon} size={20} className="text-primary" />
              <View>
                <Text className="font-bold text-sm text-foreground">{t('expenses.chooseFromGallery')}</Text>
                <Text className="text-xs text-muted-foreground">{t('expenses.chooseFromGallerySub')}</Text>
              </View>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* In-App Camera View Modal */}
      <CameraCaptureModal
        visible={showCameraModal}
        onClose={() => setShowCameraModal(false)}
        onCaptured={(uri) => set('receiptPath', uri)}
      />

      <AlertModal
        visible={showPermissionModal}
        title={t('expenses.permissionRequired')}
        message={t('expenses.permissionSub')}
        type="warning"
        confirmText={t('common.ok')}
        onConfirm={() => setShowPermissionModal(false)}
      />
    </View>
  );
}
