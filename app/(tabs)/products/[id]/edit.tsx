import * as React from 'react';
import { useState } from 'react';
import { View, Pressable } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { ChevronLeft, Trash2 } from 'lucide-react-native';
import { Screen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { AlertModal } from '@/components/shared/alert-modal';
import { ProductForm, productToFormValues, type ProductFormValues } from '@/components/products/product-form';
import { useProduct, useUpdateProduct, useDeactivateProduct } from '@/hooks/useProducts';
import { useFormBackHandler } from '@/hooks/useFormBackHandler';
import { useTranslation } from '@/lib/i18n';
import { PageHeader } from '@/components/shared/page-header';

export default function EditProduct() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: product } = useProduct(id);
  const updateProduct = useUpdateProduct();
  const deactivateProduct = useDeactivateProduct();
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  useFormBackHandler('/(tabs)/products');

  if (!product) {
    return (
      <Screen>
        <Text className="text-muted-foreground text-center mt-10">
          {t('products.loadingDetails')}
        </Text>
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

  async function handleDeactivate() {
    await deactivateProduct.mutateAsync(product!.id);
    setShowDeactivateModal(false);
    router.replace('/(tabs)/products');
  }

  return (
    <Screen>
      <PageHeader
        title={t('products.editProduct')}
        showBack
        onBack={() => router.back()}
        actionIcon={Trash2}
        actionVariant="outline"
        actionLabel={t('products.deactivateProduct')}
        onAction={() => setShowDeactivateModal(true)}
        className="px-4 pb-3 border-b border-border"
      />

      <ProductForm
        initial={productToFormValues(product)}
        onSubmit={handleSubmit}
        submitting={updateProduct.isPending}
        submitLabel={t('products.saveChanges')}
        isEdit
      />

      <AlertModal
        visible={showDeactivateModal}
        title={t('products.deactivateTitle')}
        message={t('products.deactivateEditMessage')}
        type="danger"
        confirmText={t('products.deactivateConfirm')}
        cancelText={t('common.cancel')}
        onConfirm={handleDeactivate}
        onCancel={() => setShowDeactivateModal(false)}
      />
    </Screen>
  );
}
