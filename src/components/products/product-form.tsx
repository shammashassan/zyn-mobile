import * as React from 'react';
import { useState, useEffect } from 'react';
import { View, Pressable, Image, ScrollView, KeyboardAvoidingView, Platform, Keyboard, Modal } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Camera, ScanLine, X, Image as ImageIcon } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Combobox } from '@/components/ui/combobox';
import { useCategories, useCreateCategory } from '@/hooks/useCategories';
import { BarcodeScannerModal } from '@/components/shared/barcode-scanner-modal';
import { CameraCaptureModal } from '@/components/shared/camera-capture-modal';
import { AlertModal } from '@/components/shared/alert-modal';
import { cn } from '@/lib/utils';
import type { Product } from '@/db/schema';
import { calculateMarginPercent } from './product-health';
import { withLockSuppression } from '@/stores/appLockStore';
import { useTranslation } from '@/lib/i18n';

const UNITS = ['piece', 'kg', 'liter', 'box', 'meter', 'dozen', 'other'];

export interface ProductFormValues {
  name: string;
  categoryId: string | null;
  sku: string;
  barcode: string;
  unit: string;
  costPrice: string;
  sellingPrice: string;
  stockQuantity: string;
  lowStockAlert: string;
  description: string;
  imagePath: string | null;
}

export function productToFormValues(p?: Product): ProductFormValues {
  return {
    name: p?.name ?? '',
    categoryId: p?.categoryId ?? null,
    sku: p?.sku ?? '',
    barcode: p?.barcode ?? '',
    unit: p?.unit ?? 'piece',
    costPrice: p?.costPrice ? String(p.costPrice) : '',
    sellingPrice: p?.sellingPrice ? String(p.sellingPrice) : '',
    stockQuantity: p?.stockQuantity !== undefined ? String(p.stockQuantity) : '',
    lowStockAlert: p?.lowStockAlert !== undefined && p?.lowStockAlert !== null ? String(p.lowStockAlert) : '5',
    description: p?.description ?? '',
    imagePath: p?.imagePath ?? null,
  };
}

export function ProductForm({
  initial,
  suggestedSku,
  onSubmit,
  submitting,
  submitLabel,
  isEdit,
}: {
  initial: ProductFormValues;
  suggestedSku?: string;
  onSubmit: (values: ProductFormValues) => void;
  submitting?: boolean;
  submitLabel: string;
  isEdit?: boolean;
}) {
  const [values, setValues] = useState<ProductFormValues>(initial);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [showRemoveImageModal, setShowRemoveImageModal] = useState(false);
  const [showPickerModal, setShowPickerModal] = useState(false);
  const [showCameraModal, setShowCameraModal] = useState(false);

  const { data: categories } = useCategories();
  const createCategory = useCreateCategory();
  const { t } = useTranslation();

  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function handleOpenInAppCamera() {
    setShowPickerModal(false);
    setShowCameraModal(true);
  }

  async function pickImageFromGallery() {
    setShowPickerModal(false);
    await withLockSuppression(async () => {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        const manipulated = await ImageManipulator.manipulateAsync(
          result.assets[0].uri,
          [{ resize: { width: 600 } }],
          { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
        );
        set('imagePath', manipulated.uri);
      }
    });
  }

  async function handleCapturedCameraPhoto(uri: string) {
    try {
      const manipulated = await ImageManipulator.manipulateAsync(
        uri,
        [{ resize: { width: 600 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG }
      );
      set('imagePath', manipulated.uri);
    } catch {
      set('imagePath', uri);
    }
  }

  async function addCategory() {
    if (!newCategoryName.trim()) return;
    const category = await createCategory.mutateAsync({ name: newCategoryName.trim() });
    set('categoryId', category.id);
    setNewCategoryName('');
    setShowNewCategory(false);
  }

  const cost = parseFloat(values.costPrice) || 0;
  const selling = parseFloat(values.sellingPrice) || 0;
  const margin = calculateMarginPercent(cost, selling);

  function handleSubmit() {
    if (!values.name.trim()) {
      setError(t('products.nameRequired'));
      return;
    }
    if (!values.costPrice || !values.sellingPrice) {
      setError(t('products.pricesRequired'));
      return;
    }
    setError(null);
    onSubmit(values);
  }

  function confirmRemoveImage() {
    setShowRemoveImageModal(true);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      className="flex-1"
    >
      <ScrollView className="flex-1 px-4" contentContainerClassName="pb-12" keyboardShouldPersistTaps="handled">
        {/* Product Image Selector */}
        <View style={{ alignSelf: 'center', marginVertical: 16, width: 112, height: 112 }}>
          <Pressable
            onPress={() => setShowPickerModal(true)}
            accessibilityLabel={t('products.addPhoto')}
            className="h-full w-full items-center justify-center rounded-3xl bg-muted border border-dashed border-border active:scale-95 overflow-hidden"
          >
            {values.imagePath ? (
              <View pointerEvents="none" className="h-full w-full">
                <Image source={{ uri: values.imagePath }} className="h-full w-full rounded-3xl p-1" resizeMode="contain" />
              </View>
            ) : (
              <View className="items-center justify-center px-2">
                <Icon as={Camera} size={26} className="text-muted-foreground" />
                <Text className="text-[10px] font-semibold text-muted-foreground mt-1 text-center">{t('products.addPhoto')}</Text>
              </View>
            )}
          </Pressable>

          {values.imagePath && (
            <Pressable
              onPress={confirmRemoveImage}
              style={{ position: 'absolute', top: -8, right: -8, zIndex: 50 }}
              className="h-7 w-7 bg-destructive rounded-full items-center justify-center border-2 border-card active:scale-90 shadow-sm"
              accessibilityLabel={t('products.removeImage')}
            >
              <Icon as={X} size={14} className="text-destructive-foreground" strokeWidth={3} />
            </Pressable>
          )}
        </View>

        <AlertModal
          visible={showRemoveImageModal}
          title={t('products.removeImage')}
          message={t('products.removeImageConfirm')}
          type="danger"
          confirmText={t('common.remove')}
          cancelText={t('common.cancel')}
          onConfirm={() => { setShowRemoveImageModal(false); set('imagePath', null); }}
          onCancel={() => setShowRemoveImageModal(false)}
        />

        {/* Basic Info Section */}
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('products.productDetails')}
        </Text>
        <Input
          accessibilityLabel={t('products.productName')}
          value={values.name}
          onChangeText={(v) => set('name', v)}
          placeholder={t('products.productNamePlaceholder')}
          className="mb-4 h-12 rounded-2xl bg-card border border-border text-sm font-medium"
        />

        {/* Category Combobox */}
        <Combobox
          label={t('products.category')}
          placeholder={t('products.selectCategoryPlaceholder')}
          searchPlaceholder={t('products.typeCategoryNamePlaceholder')}
          value={values.categoryId}
          items={categories ?? []}
          getItemValue={(c) => c.id}
          getItemLabel={(c) => c.name}
          onSelect={(c) => set('categoryId', c?.id ?? null)}
          emptyText={t('products.noMatchingCategory')}
          quickAddLabel={t('products.createCategory')}
          onQuickAdd={() => setShowNewCategory(true)}
        />

        {showNewCategory && (
          <View className="flex-row items-center gap-2 mb-4 p-3 rounded-2xl bg-muted border border-border">
            <Input
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              placeholder={t('products.categoryNamePlaceholder')}
              className="flex-1 h-11 rounded-xl"
            />
            <Button className="h-11 rounded-xl bg-primary px-4" onPress={addCategory} loading={createCategory.isPending}>
              <Text className="font-bold text-primary-foreground">{t('common.add')}</Text>
            </Button>
          </View>
        )}

        {/* SKU & Barcode Section */}
        <View className="flex-row gap-3 mb-4">
          <View className="flex-1">
            <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 px-1">
              {t('products.sku')}
            </Text>
            <Input
              value={values.sku}
              onChangeText={(v) => set('sku', v)}
              placeholder={suggestedSku ?? 'SKU-001'}
              className="h-12 rounded-2xl bg-card border border-border text-sm font-medium"
            />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1 px-1">
              {t('products.barcode')}
            </Text>
            <View className="flex-row items-center gap-2">
              <Input
                value={values.barcode}
                onChangeText={(v) => set('barcode', v)}
                placeholder={t('products.scanOrTypePlaceholder')}
                className="flex-1 h-12 rounded-2xl bg-card border border-border text-sm font-medium"
              />
              <Button
                variant="outline"
                size="icon"
                onPress={() => setShowScanner(true)}
                accessibilityLabel={t('common.scanBarcode')}
                className="h-12 w-12 rounded-2xl border-border bg-card shadow-sm active:scale-95"
              >
                <Icon as={ScanLine} size={20} className="text-primary" />
              </Button>
            </View>
          </View>
        </View>

        {/* Unit Selector */}
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('products.unitOfMeasurement')}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          <View className="flex-row items-center gap-2">
            {UNITS.map((u) => {
              const isSelected = values.unit === u;
              return (
                <Pressable
                  key={u}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => set('unit', u)}
                  className={
                    isSelected
                      ? 'min-h-9 rounded-xl bg-primary px-3.5 flex-row items-center justify-center active:scale-95 capitalize'
                      : 'min-h-9 rounded-xl border border-border bg-card px-3.5 flex-row items-center justify-center active:scale-95 capitalize'
                  }
                >
                  <Text
                    className={
                      isSelected
                        ? 'text-xs font-bold text-primary-foreground'
                        : 'text-xs font-bold text-muted-foreground'
                    }
                  >
                    {t(`products.unit.${u}`)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        {/* Pricing & Margin Section */}
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('products.pricingAndProfitability')}
        </Text>
        <View className="flex-row gap-3 mb-1">
          <View className="flex-1">
            <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('products.costPrice')} *</Text>
            <Input
              value={values.costPrice}
              onChangeText={(v) => set('costPrice', v)}
              keyboardType="decimal-pad"
              placeholder="0.00"
              className="h-12 rounded-2xl bg-card border border-border text-sm font-medium"
            />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('products.sellingPrice')} *</Text>
            <Input
              value={values.sellingPrice}
              onChangeText={(v) => set('sellingPrice', v)}
              keyboardType="decimal-pad"
              placeholder="0.00"
              className="h-12 rounded-2xl bg-card border border-border text-sm font-medium"
            />
          </View>
        </View>
        {selling > 0 && (
          <View className="mt-1 mb-4 px-1">
            <Text className={cn('text-xs font-bold', margin >= 0 ? 'text-primary' : 'text-destructive')}>
              {t('products.estimatedMargin')}: {margin}%
            </Text>
          </View>
        )}

        {/* Stock & Thresholds Section */}
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('products.stockThresholds')}
        </Text>
        <View className="flex-row gap-3 mb-4">
          {!isEdit && (
            <View className="flex-1">
              <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('products.openingStock')}</Text>
              <Input
                value={values.stockQuantity}
                onChangeText={(v) => set('stockQuantity', v)}
                keyboardType="decimal-pad"
                placeholder="0"
                className="h-12 rounded-2xl bg-card border border-border text-sm font-medium"
              />
            </View>
          )}
          <View className="flex-1">
            <Text className="text-xs font-medium text-muted-foreground mb-1 px-1">{t('products.lowStockAlert')}</Text>
            <Input
              value={values.lowStockAlert}
              onChangeText={(v) => set('lowStockAlert', v)}
              keyboardType="decimal-pad"
              placeholder="5"
              className="h-12 rounded-2xl bg-card border border-border text-sm font-medium"
            />
          </View>
        </View>
        {isEdit && (
          <Text className="text-xs text-muted-foreground mb-4 px-1">
            {t('products.updateStockNote')}
          </Text>
        )}

        {/* Description Section */}
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2 px-1">
          {t('products.descriptionAndNotes')}
        </Text>
        <Input
          value={values.description}
          onChangeText={(v) => set('description', v)}
          placeholder={t('products.descriptionPlaceholder')}
          multiline
          numberOfLines={3}
          className="h-20 py-3 rounded-2xl bg-card border border-border text-sm font-medium mb-6"
        />

        {error && <Text className="text-destructive text-xs font-bold mb-4 px-1">{error}</Text>}
      </ScrollView>

      <View className="px-4 pb-6 pt-3 border-t border-border bg-background">
        <Button onPress={handleSubmit} loading={submitting} className="min-h-[56px] py-4 rounded-2xl bg-primary">
          <Text className="text-base font-bold text-primary-foreground text-center" numberOfLines={2}>{submitLabel}</Text>
        </Button>
      </View>

      <BarcodeScannerModal
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onScanned={(code) => set('barcode', code)}
      />

      {/* Photo Option Modal */}
      <Modal visible={showPickerModal} transparent animationType="fade" onRequestClose={() => setShowPickerModal(false)}>
        <Pressable onPress={() => setShowPickerModal(false)} className="flex-1 bg-black/50 items-center justify-end p-4">
          <View className="w-full rounded-3xl bg-card p-5 border border-border">
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-base font-bold text-foreground">{t('products.addPhoto')}</Text>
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
              onPress={pickImageFromGallery}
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
        onCaptured={handleCapturedCameraPhoto}
      />
    </KeyboardAvoidingView>
  );
}
