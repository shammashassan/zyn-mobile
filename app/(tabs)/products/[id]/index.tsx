import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, Image } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import {
  ChevronLeft,
  ChevronRight,
  Package,
  SlidersHorizontal,
  Barcode,
  Tag,
  DollarSign,
  TrendingUp,
  History,
  Trash2,
  Pencil,
} from 'lucide-react-native';
import { ScrollScreen } from '@/components/shared/screen';
import { Text } from '@/components/ui/text';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { StockBadge } from '@/components/products/stock-badge';
import { StockAdjustmentPanel } from '@/components/products/stock-adjustment-panel';
import { AlertModal } from '@/components/shared/alert-modal';
import { useProduct, useStockMovements, useDeactivateProduct } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { useSettings } from '@/hooks/useSettings';
import { useTranslation } from '@/lib/i18n';
import { formatMoney } from '@/lib/currency';
import { calculateMarginPercent } from '@/components/products/product-health';
import { format } from 'date-fns';
import { PageHeader } from '@/components/shared/page-header';
import { useRoleStore } from '@/stores/roleStore';
import { OwnerPinModal } from '@/components/shared/owner-pin-modal';

export default function ProductDetail() {
  const { t } = useTranslation();
  const { isCashierMode, isOwnerUnlocked } = useRoleStore();
  const isRestricted = isCashierMode && !isOwnerUnlocked;
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: product } = useProduct(id);
  const { data: movements } = useStockMovements(id);
  const { data: categories } = useCategories();
  const { data: settings } = useSettings();
  const deactivateProduct = useDeactivateProduct();
  const [showAdjust, setShowAdjust] = useState(false);
  const [showDeactivateModal, setShowDeactivateModal] = useState(false);
  const [pinModalVisible, setPinModalVisible] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [movementPage, setMovementPage] = useState(1);

  function runWithProtection(action: () => void) {
    if (isRestricted) {
      setPendingAction(() => action);
      setPinModalVisible(true);
    } else {
      action();
    }
  }

  const symbol = settings?.currency_symbol ?? '₹';
  const category = categories?.find((c) => c.id === product?.categoryId);
  const margin = product ? calculateMarginPercent(product.costPrice, product.sellingPrice) : 0;

  const PAGE_SIZE = 8;
  const totalMovements = movements?.length ?? 0;
  const totalPages = Math.ceil(totalMovements / PAGE_SIZE) || 1;
  const paginatedMovements = React.useMemo(() => {
    if (!movements) return [];
    const start = (movementPage - 1) * PAGE_SIZE;
    return movements.slice(start, start + PAGE_SIZE);
  }, [movements, movementPage]);

  function getMovementLabel(type: string, qty: number) {
    const absQty = Math.abs(qty);
    switch (type) {
      case 'sale':
        return t('products.movementSale', { qty: absQty });
      case 'purchase':
        return t('products.movementPurchase', { qty: absQty });
      case 'adjustment':
        return t('products.movementAdjustment', { qty: absQty });
      case 'return':
        return t('products.movementReturn', { qty: absQty });
      case 'opening':
        return t('products.movementOpening', { qty: absQty });
      default:
        return type;
    }
  }

  if (!product) {
    return (
      <ScrollScreen>
        <Text className="text-muted-foreground text-center mt-10">
          {t('products.loadingDetails')}
        </Text>
      </ScrollScreen>
    );
  }

  async function handleDeactivate() {
    await deactivateProduct.mutateAsync(product!.id);
    setShowDeactivateModal(false);
    router.back();
  }

  return (
    <ScrollScreen contentContainerClassName="px-4 pt-2 pb-8">
      <PageHeader
        title={product.name}
        subtitle={`${category?.name ?? t('products.catalogItem')} · ${t('products.sku')}: ${product.sku || t('common.na')}`}
        showBack
        onBack={() => router.back()}
        actionIcon={Pencil}
        actionVariant="outline"
        actionLabel={t('products.editProduct')}
        onAction={() => runWithProtection(() => router.push(`/(tabs)/products/${product.id}/edit`))}
        className="px-0 pb-3"
      />

      {/* Compact Product Image Card */}
      {product.imagePath && (
        <View className="self-center my-3 h-32 w-32 items-center justify-center rounded-3xl bg-card border border-border overflow-hidden p-2 shadow-sm">
          <Image
            source={{ uri: product.imagePath }}
            className="h-full w-full rounded-2xl"
            resizeMode="contain"
          />
        </View>
      )}

      {/* Product Hero Overview Card */}
      <Card className="my-3 rounded-3xl border border-border bg-card p-5 shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center gap-3.5 flex-1 pr-2">
            <View className="h-15 w-15 rounded-2xl bg-primary/10 items-center justify-center overflow-hidden">
              {product.imagePath ? (
                <Image source={{ uri: product.imagePath }} className="h-15 w-15 rounded-2xl" resizeMode="cover" />
              ) : (
                <Icon as={Package} size={28} className="text-primary" />
              )}
            </View>
            <View className="flex-1">
              <Text className="font-extrabold text-lg text-foreground" numberOfLines={1}>
                {product.name}
              </Text>
              <Text className="text-xs font-medium text-muted-foreground mt-0.5">
                {category?.name ?? t('products.generalCategory')} · {t('products.sku')}: {product.sku || t('common.na')}
              </Text>
            </View>
          </View>
          <StockBadge product={product} />
        </View>

        {(product.barcode || product.sku) && (
          <View className="flex-row flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
            {product.sku && (
              <View className="flex-row items-center gap-1.5 min-w-[100px] flex-shrink flex-1">
                <Icon as={Tag} size={13} className="text-muted-foreground" />
                <Text className="text-xs font-medium text-muted-foreground" numberOfLines={1}>
                  {t('products.sku')}: <Text className="font-bold text-foreground">{product.sku}</Text>
                </Text>
              </View>
            )}
            {product.barcode && (
              <View className="flex-row items-center gap-1.5 min-w-[100px] flex-shrink flex-1">
                <Icon as={Barcode} size={13} className="text-muted-foreground" />
                <Text className="text-xs font-medium text-muted-foreground" numberOfLines={1}>
                  {t('products.barcode')}: <Text className="font-bold text-foreground">{product.barcode}</Text>
                </Text>
              </View>
            )}
          </View>
        )}
      </Card>

      {/* Financial Metrics Card */}
      <Card className="mb-4 rounded-3xl p-4 border border-border bg-card">
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
          {t('products.financialAndMargin')}
        </Text>

        <View className={!isRestricted ? "flex-row items-center justify-between mb-3 pb-2 border-b border-border" : "flex-row items-center justify-between"}>
          <View className="flex-row items-center gap-2">
            <Icon as={DollarSign} size={16} className="text-muted-foreground" />
            <Text className="text-xs font-medium text-muted-foreground">{t('products.sellingPrice')}</Text>
          </View>
          <Text className="text-base font-extrabold text-primary">
            {formatMoney(product.sellingPrice, symbol)}
          </Text>
        </View>

        {!isRestricted && (
          <>
            <View className="flex-row items-center justify-between mb-3 pb-2 border-b border-border">
              <View className="flex-row items-center gap-2">
                <Icon as={Tag} size={16} className="text-muted-foreground" />
                <Text className="text-xs font-medium text-muted-foreground">{t('products.costPrice')}</Text>
              </View>
              <Text className="text-sm font-bold text-foreground">
                {formatMoney(product.costPrice, symbol)}
              </Text>
            </View>

            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Icon as={TrendingUp} size={16} className={margin >= 0 ? 'text-primary' : 'text-destructive'} />
                <Text className="text-xs font-medium text-muted-foreground">{t('products.grossMarginLabel')}</Text>
              </View>
              <View className={margin >= 0 ? 'rounded-full px-2.5 py-0.5 bg-primary/10' : 'rounded-full px-2.5 py-0.5 bg-destructive/10'}>
                <Text className={margin >= 0 ? 'text-xs font-bold text-primary' : 'text-xs font-bold text-destructive'}>
                  {margin}%
                </Text>
              </View>
            </View>
          </>
        )}
      </Card>

      {/* Stock Level & Adjustment Card */}
      <Card className="mb-4 rounded-3xl p-4 border border-border bg-card">
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">
              {t('products.currentInventory')}
            </Text>
            <Text className="text-3xl font-extrabold text-foreground">
              {product.stockQuantity} <Text className="text-sm font-medium text-muted-foreground">{product.unit}</Text>
            </Text>
          </View>
          <StockBadge product={product} />
        </View>

        <Pressable
          onPress={() => runWithProtection(() => setShowAdjust((s) => !s))}
          className="flex-row items-center justify-center gap-2 mt-2 py-3 rounded-2xl bg-muted active:scale-98"
        >
          <Icon as={SlidersHorizontal} size={16} className="text-primary" />
          <Text className="text-xs font-bold text-primary">
            {showAdjust ? t('products.closeAdjustment') : t('products.adjustStock')}
          </Text>
        </Pressable>
      </Card>

      {showAdjust && (
        <View className="mb-4">
          <StockAdjustmentPanel productId={product.id} onDone={() => setShowAdjust(false)} />
        </View>
      )}

      {/* Movement History */}
      <View className="flex-row items-center justify-between mt-4 mb-2">
        <View className="flex-row items-center gap-2">
          <Icon as={History} size={18} className="text-primary" />
          <Text className="text-base font-bold text-foreground">{t('products.stockMovements')}</Text>
        </View>
        <Text className="text-xs font-medium text-muted-foreground">
          {t('products.recordsCount', { count: movements?.length ?? 0 })}
        </Text>
      </View>

      <Card className="mb-6 rounded-3xl p-4 border border-border bg-card shadow-sm">
        {(totalMovements === 0) && (
          <Text className="text-xs text-muted-foreground text-center py-4">
            {t('products.noMovements')}
          </Text>
        )}
        {paginatedMovements.map((m, idx) => (
          <View
            key={m.id}
            className={
              idx < paginatedMovements.length - 1
                ? 'flex-row items-center justify-between py-2.5 border-b border-border'
                : 'flex-row items-center justify-between py-2.5'
            }
          >
            <View>
              <Text className="font-bold text-sm text-foreground">
                {getMovementLabel(m.type, m.quantityChange)}
              </Text>
              <Text className="text-[11px] font-medium text-muted-foreground">
                {format(m.createdAt, 'dd MMM, h:mm a')}
              </Text>
            </View>
            <Text
              className={
                m.quantityChange >= 0
                  ? 'text-sm font-extrabold text-primary'
                  : 'text-sm font-extrabold text-destructive'
              }
            >
              {m.quantityChange >= 0 ? '+' : ''}
              {m.quantityChange} {product.unit}
            </Text>
          </View>
        ))}

        {totalPages > 1 && (
          <View className="flex-row items-center justify-between pt-3 mt-1 border-t border-border">
            <Pressable
              accessibilityRole="button"
              disabled={movementPage <= 1}
              onPress={() => setMovementPage((p) => Math.max(1, p - 1))}
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-card disabled:opacity-40 active:scale-95"
            >
              <Icon as={ChevronLeft} size={14} className="text-foreground" />
              <Text className="text-xs font-bold text-foreground">{t('common.prev')}</Text>
            </Pressable>
            <Text className="text-xs font-semibold text-muted-foreground">
              {t('common.pageOf', { current: movementPage, total: totalPages })}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={movementPage >= totalPages}
              onPress={() => setMovementPage((p) => Math.min(totalPages, p + 1))}
              className="flex-row items-center gap-1 px-3 py-1.5 rounded-xl border border-border bg-card disabled:opacity-40 active:scale-95"
            >
              <Text className="text-xs font-bold text-foreground">{t('common.next')}</Text>
              <Icon as={ChevronRight} size={14} className="text-foreground" />
            </Pressable>
          </View>
        )}
      </Card>

      {/* Deactivate Action */}
      <Button
        variant="outline"
        onPress={() => runWithProtection(() => setShowDeactivateModal(true))}
        loading={deactivateProduct.isPending}
        className="min-h-[48px] py-3 rounded-2xl border-destructive/30 bg-destructive/10"
      >
        <View className="flex-row items-center gap-2">
          <Icon as={Trash2} size={16} className="text-destructive" />
          <Text className="font-bold text-destructive text-center" numberOfLines={2}>{t('products.deactivateProduct')}</Text>
        </View>
      </Button>

      <AlertModal
        visible={showDeactivateModal}
        title={t('products.deactivateTitle')}
        message={t('products.deactivateMessage', { name: product.name })}
        type="danger"
        confirmText={t('products.deactivateConfirm')}
        cancelText={t('common.cancel')}
        onConfirm={handleDeactivate}
        onCancel={() => setShowDeactivateModal(false)}
      />

      <OwnerPinModal
        visible={pinModalVisible}
        onClose={() => {
          setPinModalVisible(false);
          setPendingAction(null);
        }}
        onSuccess={() => {
          setPinModalVisible(false);
          if (pendingAction) {
            pendingAction();
            setPendingAction(null);
          }
        }}
        title={t('settings.cashierMode')}
        subtitle={t('settings.cashierModeSub')}
      />
    </ScrollScreen>
  );
}
