import * as React from 'react';
import { View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { useColorScheme } from 'nativewind';
import { X, PackagePlus } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { ProductForm, productToFormValues, type ProductFormValues } from '@/components/products/product-form';
import { useCreateProduct, useNextSku } from '@/hooks/useProducts';
import { PageHeader } from '@/components/shared/page-header';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { useTranslation } from '@/lib/i18n';

export default function NewProduct() {
  const { t } = useTranslation();
  const createProduct = useCreateProduct();
  const { data: nextSku } = useNextSku();
  useFormBackHandler('/(tabs)/products');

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
    router.replace('/(tabs)/products');
  }

  return (
    <Screen>
      <PageHeader
        title={t('products.addNewProduct')}
        subtitle={t('products.newProductSubtitle')}
        showBack
        onBack={() => router.back()}
      />
      <ProductForm
        initial={productToFormValues()}
        suggestedSku={nextSku}
        onSubmit={handleSubmit}
        submitting={createProduct.isPending}
        submitLabel={t('products.saveAndPublish')}
      />
    </Screen>
  );
}
