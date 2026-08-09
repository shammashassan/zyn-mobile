import * as React from 'react';
import { View, Pressable, TextInput } from 'react-native';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Icon } from '@/components/ui/icon';
import { useCartStore, type CartItem } from '@/stores/cartStore';
import { formatMoney } from '@/lib/currency';

export function CartLine({ item, currencySymbol }: { item: CartItem; currencySymbol: string }) {
  const { incrementItem, decrementItem, setQuantity, removeItem } = useCartStore();
  const lineTotal = item.unitPrice * item.quantity;
  
  const [localQuantity, setLocalQuantity] = React.useState(item.quantity.toString());

  // Keep local state in sync if quantity changes from outside (+/- buttons)
  React.useEffect(() => {
    const localNum = parseFloat(localQuantity);
    if (isNaN(localNum) || localNum !== item.quantity) {
      setLocalQuantity(item.quantity.toString());
    }
  }, [item.quantity]);

  const handleQuantityChange = (text: string) => {
    setLocalQuantity(text);
    
    if (text === '' || text === '.') return;

    const num = parseFloat(text);
    if (!isNaN(num) && num > 0) {
      setQuantity(item.productId, num);
    }
  };

  const handleEndEditing = () => {
    const num = parseFloat(localQuantity);
    if (isNaN(num) || num <= 0) {
      // Revert if invalid on blur
      setLocalQuantity(item.quantity.toString());
    }
  };

  return (
    <View className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-2.5 py-2.5 mb-2 shadow-sm">
      <View className="flex-1 pr-1.5">
        <Text className="text-sm font-medium text-foreground" numberOfLines={1}>
          {item.productName}
        </Text>
        <Text className="text-[11px] text-muted-foreground">
          {formatMoney(item.unitPrice, currencySymbol)} / {item.unit}
        </Text>
      </View>

      <View className="flex-row items-center gap-1.5 mr-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${item.productName} quantity`}
          onPress={() => decrementItem(item.productId)}
          className="h-7 w-7 items-center justify-center rounded-lg bg-muted active:scale-95"
        >
          <Icon as={Minus} size={12} className="text-foreground" />
        </Pressable>
        
        <View className="w-14 h-8 border border-border bg-background rounded-md items-center justify-center overflow-visible">
          <TextInput
            value={localQuantity}
            onChangeText={handleQuantityChange}
            onEndEditing={handleEndEditing}
            onBlur={handleEndEditing}
            keyboardType="decimal-pad"
            selectTextOnFocus
            className="w-full text-center text-sm font-bold text-foreground absolute"
            style={{ height: 60, width: '100%' }}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${item.productName} quantity`}
          onPress={() => incrementItem(item.productId)}
          disabled={item.quantity >= item.availableStock}
          className="h-7 w-7 items-center justify-center rounded-lg bg-primary/10 active:scale-95 disabled:opacity-40"
        >
          <Icon as={Plus} size={12} className="text-primary" />
        </Pressable>
      </View>

      <Text className="shrink-0 text-right text-sm font-semibold text-foreground" numberOfLines={1}>
        {formatMoney(lineTotal, currencySymbol)}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.productName} from cart`}
        onPress={() => removeItem(item.productId)}
        className="ml-2 h-7 w-7 items-center justify-center rounded-lg bg-destructive/10 active:scale-95"
      >
        <Icon as={Trash2} size={13} className="text-destructive" />
      </Pressable>
    </View>
  );
}
