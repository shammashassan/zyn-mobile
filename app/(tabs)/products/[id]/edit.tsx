import * as React from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { X } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { ProductForm, productToFormValues, type ProductFormValues } from '@/components/products/product-form';
import { useProduct, useUpdateProduct } from '@/hooks/useProducts';

export default function EditProduct() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: product } = useProduct(id);
  const updateProduct = useUpdateProduct();

  if (!product) {
    return (
      <Screen>
        <Text className="text-neutral-500 text-center mt-10">Loading…</Text>
      </Screen>
    );
  }

  async function handleSubmit(values: ProductFormValues) {
    await updateProduct.mutateAsync({
      id: product!.id,
      data: {
        name: values.name.trim(),
        categoryId: values.categoryId,
        sku: values.sku.trim() || null,
        barcode: values.barcode.trim() || null,
        unit: values.unit,
        costPrice: parseFloat(values.costPrice) || 0,
        sellingPrice: parseFloat(values.sellingPrice) || 0,
        lowStockAlert: parseFloat(values.lowStockAlert) || 5,
        description: values.description.trim() || null,
        imagePath: values.imagePath,
      },
    });
    router.back();
  }

  return (
    <Screen>
      <View className="flex-row items-center justify-between px-4 pt-2 pb-2">
        <Text className="text-lg font-semibold">Edit Product</Text>
        <Pressable onPress={() => router.back()} className="p-2">
          <X size={20} color="#64748b" />
        </Pressable>
      </View>
      <ProductForm
        initial={productToFormValues(product)}
        onSubmit={handleSubmit}
        submitting={updateProduct.isPending}
        submitLabel="Save Changes"
        isEdit
      />
    </Screen>
  );
}
