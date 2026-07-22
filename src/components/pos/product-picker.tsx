import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { Search, Plus, ScanLine } from 'lucide-react-native';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useProducts } from '@/hooks/useProducts';
import { useCartStore } from '@/stores/cartStore';
import { useUiStore } from '@/stores/uiStore';
import { BarcodeScannerModal } from '@/components/shared/barcode-scanner-modal';
import { getProductByBarcode } from '@/repositories/products.repo';
import { formatMoney } from '@/lib/currency';
import { cn } from '@/lib/utils';

export function ProductPicker({ currencySymbol }: { currencySymbol: string }) {
  const [search, setSearch] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const { data: allProducts } = useProducts({ stockFilter: 'all' });
  const addProduct = useCartStore((s) => s.addProduct);
  const showToast = useUiStore((s) => s.showToast);

  const filtered = (allProducts ?? []).filter((p) => {
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(term) ||
      p.sku?.toLowerCase().includes(term) ||
      p.barcode?.toLowerCase().includes(term)
    );
  });

  async function handleScanned(code: string) {
    const product = await getProductByBarcode(code);
    if (product) {
      if (product.stockQuantity <= 0) {
        showToast(`${product.name} is out of stock`, 'error');
        return;
      }
      addProduct(product);
      showToast(`Added ${product.name}`, 'success');
    } else {
      setSearch(code);
      showToast('No product found for that barcode', 'error');
    }
  }

  return (
    <View>
      <View className="flex-row items-center gap-2 mb-3">
        <View className="flex-1 flex-row items-center rounded-input border border-border dark:border-border-dark bg-white dark:bg-surface-dark px-3">
          <Search size={16} color="#64748b" />
          <Input
            placeholder="Search or scan barcode..."
            value={search}
            onChangeText={setSearch}
            className="border-0 bg-transparent flex-1 h-11"
          />
        </View>
        <Pressable
          onPress={() => setShowScanner(true)}
          className="h-11 w-11 items-center justify-center rounded-input bg-primary-light"
        >
          <ScanLine size={18} color="#2563eb" />
        </Pressable>
      </View>

      <ScrollView horizontal={false}>
        <View className="flex-row flex-wrap gap-2">
          {filtered.map((product) => {
            const outOfStock = product.stockQuantity <= 0;
            return (
              <Pressable
                key={product.id}
                disabled={outOfStock}
                onPress={() => addProduct(product)}
                className={cn(
                  'w-[48%] rounded-card border border-border dark:border-border-dark bg-white dark:bg-surface-dark p-3',
                  outOfStock && 'opacity-40',
                )}
              >
                <Text className="font-medium" numberOfLines={1}>
                  {product.name}
                </Text>
                <View className="flex-row items-center justify-between mt-2">
                  <Text className="text-primary font-semibold">
                    {formatMoney(product.sellingPrice, currencySymbol)}
                  </Text>
                  <View className="h-7 w-7 items-center justify-center rounded-full bg-primary-light">
                    <Plus size={14} color="#2563eb" />
                  </View>
                </View>
                {outOfStock && <Text className="text-danger text-xs mt-1">Out of stock</Text>}
              </Pressable>
            );
          })}
          {filtered.length === 0 && (
            <Text className="text-neutral-500 py-8 w-full text-center">No products found</Text>
          )}
        </View>
      </ScrollView>

      <BarcodeScannerModal visible={showScanner} onClose={() => setShowScanner(false)} onScanned={handleScanned} />
    </View>
  );
}
