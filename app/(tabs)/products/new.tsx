import * as React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { X } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { ProductForm, productToFormValues, type ProductFormValues } from '@/components/products/product-form';
import { useCreateProduct, useNextSku } from '@/hooks/useProducts';

export default function NewProduct() {
  const createProduct = useCreateProduct();
  const { data: nextSku } = useNextSku();

  async function handleSubmit(values: ProductFormValues) {
    await createProduct.mutateAsync({
      name: values.name.trim(),
      categoryId: values.categoryId,
      sku: values.sku.trim() || nextSku || null,
      barcode: values.barcode.trim() || null,
      unit: values.unit,
      costPrice: parseFloat(values.costPrice) || 0,
      sellingPrice: parseFloat(values.sellingPrice) || 0,
      stockQuantity: parseFloat(values.stockQuantity) || 0,
      lowStockAlert: parseFloat(values.lowStockAlert) || 5,
      description: values.description.trim() || null,
      imagePath: values.imagePath,
      isActive: true,
    });
    router.back();
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">New Product</Text>
        <Pressable onPress={() => router.back()} className="p-2">
          <X size={20} color="#64748b" />
        </Pressable>
      </View>
      <ProductForm
        initial={productToFormValues()}
        suggestedSku={nextSku}
        onSubmit={handleSubmit}
        submitting={createProduct.isPending}
        submitLabel="Save Product"
      />
    </Screen>
  );
}
