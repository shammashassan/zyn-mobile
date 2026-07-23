import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, Image, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { Camera, ScanLine } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useCategories, useCreateCategory } from '@/hooks/useCategories';
import { BarcodeScannerModal } from '@/components/shared/barcode-scanner-modal';
import { cn } from '@/lib/utils';
import type { Product } from '@/db/schema';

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

  const { data: categories } = useCategories();
  const createCategory = useCreateCategory();

  function set<K extends keyof ProductFormValues>(key: K, value: ProductFormValues[K]) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      // Compress to keep product images under ~200KB on disk per PRD §15.
      const manipulated = await ImageManipulator.manipulateAsync(
        result.assets[0].uri,
        [{ resize: { width: 600 } }],
        { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG },
      );
      set('imagePath', manipulated.uri);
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
  const margin = selling > 0 ? ((selling - cost) / selling) * 100 : 0;

  function handleSubmit() {
    if (!values.name.trim()) {
      setError('Product name is required');
      return;
    }
    if (!values.costPrice || !values.sellingPrice) {
      setError('Cost and selling price are required');
      return;
    }
    setError(null);
    onSubmit(values);
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      className="flex-1"
    >
      <ScrollView className="flex-1 px-4" contentContainerClassName="pb-12" keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={pickImage}
          className="self-center mb-6 h-28 w-28 items-center justify-center rounded-card bg-neutral-100 dark:bg-neutral-800 border border-dashed border-neutral-300 dark:border-neutral-700"
        >
          {values.imagePath ? (
            <Image source={{ uri: values.imagePath }} className="h-28 w-28 rounded-card" />
          ) : (
            <Camera size={26} color="#94a3b8" />
          )}
        </Pressable>

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Name *</Text>
        <Input value={values.name} onChangeText={(v) => set('name', v)} placeholder="Product name" className="mb-4" />

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          <View className="flex-row gap-2">
            {(categories ?? []).map((c) => (
              <Pressable
                key={c.id}
                onPress={() => set('categoryId', c.id)}
                className={cn(
                  'rounded-full border px-3.5 py-2',
                  values.categoryId === c.id
                    ? 'border-primary bg-primary'
                    : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
                )}
              >
                <Text className={values.categoryId === c.id ? 'text-white font-semibold' : 'text-neutral-700 dark:text-neutral-300'}>{c.name}</Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => setShowNewCategory((s) => !s)}
              className="rounded-full border border-dashed border-primary px-3.5 py-2 bg-primary-light/40 dark:bg-primary-light/10"
            >
              <Text className="text-primary font-medium">+ New</Text>
            </Pressable>
          </View>
        </ScrollView>
        {showNewCategory && (
          <View className="flex-row items-center gap-2 mb-4">
            <Input
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              placeholder="Category name"
              className="flex-1"
            />
            <Button className="h-10 sm:h-9 px-4" onPress={addCategory} loading={createCategory.isPending}>
              <Text>Add</Text>
            </Button>
          </View>
        )}

        <View className="flex-row gap-3 mb-4">
          <View className="flex-1">
            <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">SKU</Text>
            <Input
              value={values.sku}
              onChangeText={(v) => set('sku', v)}
              placeholder={suggestedSku ?? 'SKU-001'}
            />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Barcode</Text>
            <View className="flex-row items-center gap-2">
              <Input
                value={values.barcode}
                onChangeText={(v) => set('barcode', v)}
                placeholder="Scan or type"
                className="flex-1"
              />
              <Pressable
                onPress={() => setShowScanner(true)}
                className="h-10 w-10 items-center justify-center rounded-input bg-primary-light dark:bg-neutral-800 border border-primary/20"
              >
                <ScanLine size={18} color="#2563eb" />
              </Pressable>
            </View>
          </View>
        </View>

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Unit</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4">
          <View className="flex-row gap-2">
            {UNITS.map((u) => (
              <Pressable
                key={u}
                onPress={() => set('unit', u)}
                className={cn(
                  'rounded-full border px-3.5 py-2 capitalize',
                  values.unit === u
                    ? 'border-primary bg-primary'
                    : 'border-border dark:border-border-dark bg-white dark:bg-surface-dark',
                )}
              >
                <Text className={values.unit === u ? 'text-white font-semibold' : 'text-neutral-700 dark:text-neutral-300'}>{u}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>

        <View className="flex-row gap-3 mb-1">
          <View className="flex-1">
            <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Cost Price *</Text>
            <Input
              value={values.costPrice}
              onChangeText={(v) => set('costPrice', v)}
              keyboardType="decimal-pad"
              placeholder="0.00"
            />
          </View>
          <View className="flex-1">
            <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Selling Price *</Text>
            <Input
              value={values.sellingPrice}
              onChangeText={(v) => set('sellingPrice', v)}
              keyboardType="decimal-pad"
              placeholder="0.00"
            />
          </View>
        </View>
        {selling > 0 && (
          <Text className={cn('text-xs mb-4', margin >= 0 ? 'text-success' : 'text-danger')}>
            Margin: {margin.toFixed(0)}%
          </Text>
        )}

        <View className="flex-row gap-3 mb-4">
          {!isEdit && (
            <View className="flex-1">
              <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Opening Stock</Text>
              <Input
                value={values.stockQuantity}
                onChangeText={(v) => set('stockQuantity', v)}
                keyboardType="decimal-pad"
                placeholder="0"
              />
            </View>
          )}
          <View className="flex-1">
            <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Low Stock Alert</Text>
            <Input
              value={values.lowStockAlert}
              onChangeText={(v) => set('lowStockAlert', v)}
              keyboardType="decimal-pad"
              placeholder="5"
            />
          </View>
        </View>
        {isEdit && (
          <Text className="text-xs text-neutral-500 -mt-3 mb-4">
            To change stock quantity, use &quot;Adjust Stock&quot; from the product detail screen — this keeps
            the audit trail accurate.
          </Text>
        )}

        <Text className="text-sm font-medium mb-2 text-neutral-700 dark:text-neutral-300">Description (optional)</Text>
        <Input
          value={values.description}
          onChangeText={(v) => set('description', v)}
          placeholder="Notes about this product"
          multiline
          numberOfLines={3}
          className="h-20 py-2.5 mb-6"
        />

        {error && <Text className="text-danger text-sm mb-4">{error}</Text>}
      </ScrollView>

      <View className="px-4 pb-6 pt-3 border-t border-border dark:border-border-dark bg-background dark:bg-background-dark">
        <Button onPress={handleSubmit} loading={submitting}>
          <Text>{submitLabel}</Text>
        </Button>
      </View>

      <BarcodeScannerModal
        visible={showScanner}
        onClose={() => setShowScanner(false)}
        onScanned={(code) => set('barcode', code)}
      />
    </KeyboardAvoidingView>
  );
}
