import * as React from 'react';
import { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { Search, Plus, ScanLine, Tag } from 'lucide-react-native';

import { BarcodeScannerModal } from '@/components/shared/barcode-scanner-modal';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useCategories } from '@/hooks/useCategories';
import { useProducts } from '@/hooks/useProducts';
import { formatMoney } from '@/lib/currency';
import { getProductByBarcode } from '@/repositories/products.repo';
import { useCartStore } from '@/stores/cartStore';
import { useUiStore } from '@/stores/uiStore';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';

export function ProductPicker({ currencySymbol, hideHeader = false }: { currencySymbol: string; hideHeader?: boolean }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const { data: allProducts } = useProducts({ stockFilter: 'all' });
  const { data: categories } = useCategories();
  const addProduct = useCartStore((s) => s.addProduct);
  const showToast = useUiStore((s) => s.showToast);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (allProducts ?? []).filter((product) => {
      const inCategory = !categoryId || product.categoryId === categoryId;
      const matchesSearch =
        !term ||
        product.name.toLowerCase().includes(term) ||
        product.sku?.toLowerCase().includes(term) ||
        product.barcode?.toLowerCase().includes(term);
      return inCategory && matchesSearch;
    });
  }, [allProducts, categoryId, search]);

  async function handleScanned(code: string) {
    const product = await getProductByBarcode(code);
    if (!product) {
      setSearch(code);
      showToast(t('pos.noProductFoundForBarcode'), 'error');
      return;
    }
    if (product.stockQuantity <= 0) {
      showToast(t('pos.productIsOutOfStock', { name: product.name }), 'error');
      return;
    }
    addProduct(product);
    showToast(t('pos.productAddedToCart', { name: product.name }), 'success');
  }

  return (
    <View>
      {!hideHeader && (
        <View className="mb-4">
          <Text className="text-[11px] font-bold uppercase tracking-[1.4px] text-muted-foreground">
            {t('pos.productBrowser')}
          </Text>
          <Text className="text-2xl font-bold tracking-tight text-foreground mt-1">
            {t('pos.whatAreYouSelling')}
          </Text>
        </View>
      )}

      <View className="flex-row items-center gap-2 mb-4">
        <View className="flex-1 flex-row items-center rounded-2xl border border-border bg-card px-3.5">
          <Icon as={Search} size={17} className="mr-3 text-muted-foreground" />
          <Input
            accessibilityLabel={t('products.searchPlaceholder')}
            placeholder={t('products.searchPlaceholder')}
            value={search}
            onChangeText={setSearch}
            className="h-12 flex-1 border-0 bg-transparent p-0"
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('pos.scanBarcode')}
          onPress={() => setShowScanner(true)}
          className="h-12 w-12 items-center justify-center rounded-2xl bg-primary active:scale-95"
        >
          <Icon as={ScanLine} size={20} className="text-primary-foreground" />
        </Pressable>
      </View>

      <View className="flex-row items-center gap-2 mb-5">
        <View className="h-9 w-9 items-center justify-center rounded-xl bg-muted">
          <Icon as={Tag} size={15} className="text-muted-foreground" />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
          <View className="flex-row items-center gap-2">
            <CategoryChip label={t('products.allCategories')} active={!categoryId} onPress={() => setCategoryId(null)} />
            {(categories ?? []).map((category) => (
              <CategoryChip key={category.id} label={category.name} active={categoryId === category.id} onPress={() => setCategoryId(category.id)} />
            ))}
          </View>
        </ScrollView>
      </View>

      <View className="flex-row flex-wrap justify-between gap-y-3">
        {filtered.map((product) => {
          const outOfStock = product.stockQuantity <= 0;
          return (
            <Pressable
              key={product.id}
              accessibilityRole="button"
              accessibilityLabel={`Add ${product.name} to cart`}
              disabled={outOfStock}
              onPress={() => addProduct(product)}
              className={cn( 'w-[48.5%] overflow-hidden rounded-3xl border border-border bg-card p-2.5 active:scale-[0.98]', outOfStock && 'opacity-45', )}
            >
              <View className="h-[72px] rounded-2xl bg-primary/10 items-center justify-center overflow-hidden">
                {product.imagePath ? (
                  <Image source={{ uri: product.imagePath }} className="h-[72px] w-full" resizeMode="cover" />
                ) : (
                  <Text className="text-xl font-bold text-primary">{product.name.slice(0, 1).toUpperCase()}</Text>
                )}
              </View>
              <Text className="mt-2 text-sm font-bold text-foreground" numberOfLines={1}>{product.name}</Text>
              <Text className={outOfStock ? 'mt-0.5 text-[11px] font-medium text-destructive' : 'mt-0.5 text-[11px] font-medium text-muted-foreground'}>
                {outOfStock ? t('products.outOfStock') : `${product.stockQuantity} ${t(`products.unit.${product.unit}` as any)} ${t('pos.available')}`}
              </Text>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="text-sm font-bold text-primary">{formatMoney(product.sellingPrice, currencySymbol)}</Text>
                <View className="h-7 w-7 items-center justify-center rounded-xl bg-primary">
                  <Icon as={Plus} size={14} className="text-primary-foreground" />
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      {filtered.length === 0 && (
        <View className="items-center px-6 py-14">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-muted">
            <Icon as={Search} size={20} className="text-muted-foreground" />
          </View>
          <Text className="mt-3 font-semibold text-foreground">{t('products.noProductsFound')}</Text>
          <Text className="mt-1 text-center text-sm text-muted-foreground">{t('pos.scanBarcodeHint')}</Text>
        </View>
      )}

      <BarcodeScannerModal visible={showScanner} onClose={() => setShowScanner(false)} onScanned={handleScanned} />
    </View>
  );
}

function CategoryChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className={cn( 'min-h-9 rounded-xl px-3.5 flex-row items-center justify-center active:scale-95', active ? 'bg-primary' : 'border border-border bg-card' )}
    >
      <Text className={cn('text-xs font-bold', active ? 'text-primary-foreground' : 'text-muted-foreground')}>
        {label}
      </Text>
    </Pressable>
  );
}
