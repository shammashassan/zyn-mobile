import * as React from 'react';
import { useState } from 'react';
import { View, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useColorScheme } from 'nativewind';
import { Search, ChevronDown, ChevronUp, Check, X, Plus } from 'lucide-react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/lib/i18n';

export interface ComboboxProps<T> {
  label?: string;
  placeholder?: string;
  searchPlaceholder?: string;
  value: string | null;
  items: T[];
  getItemLabel: (item: T) => string;
  getItemValue: (item: T) => string;
  getItemSubtitle?: (item: T) => string | undefined;
  getItemBadge?: (item: T) => string | undefined;
  onSelect: (item: T | null) => void;
  onSearchChange?: (query: string) => void;
  searchQuery?: string;
  emptyText?: string;
  disabled?: boolean;
  quickAddLabel?: string;
  onQuickAdd?: () => void;
  className?: string;
}

export function Combobox<T>({
  label,
  placeholder,
  value,
  items,
  getItemLabel,
  getItemValue,
  getItemSubtitle,
  getItemBadge,
  onSelect,
  onSearchChange,
  searchQuery: externalSearchQuery,
  emptyText,
  disabled = false,
  quickAddLabel,
  onQuickAdd,
  className,
}: ComboboxProps<T>) {
  const { t } = useTranslation();
  const effectivePlaceholder = placeholder ?? t('common.search');
  const effectiveEmptyText = emptyText ?? t('common.noMatchingItems');
  useColorScheme();
  const [open, setOpen] = useState(false);
  const [userQuery, setUserQuery] = useState<string | null>(null);

  const selectedItem = items.find((i) => getItemValue(i) === value);
  const selectedLabel = selectedItem ? getItemLabel(selectedItem) : '';

  // Determine display text and filter query
  const displayValue = selectedItem && userQuery === null
    ? selectedLabel
    : userQuery ?? externalSearchQuery ?? '';

  const filterQuery = userQuery !== null ? userQuery : (externalSearchQuery ?? '');

  function handleInputChange(text: string) {
    setUserQuery(text);
    onSearchChange?.(text);
    setOpen(true);
    if (value) {
      onSelect(null);
    }
  }

  function handleFocus() {
    setOpen(true);
  }

  function handleClear() {
    setUserQuery('');
    onSelect(null);
    onSearchChange?.('');
    setOpen(true);
  }

  function handleSelectItem(item: T) {
    onSelect(item);
    setUserQuery(null);
    setOpen(false);
  }

  // Filter items: if query is empty or matches selected item label, show all items
  const filteredItems = items.filter((item) => {
    if (!filterQuery.trim() || (selectedItem && filterQuery === selectedLabel)) return true;
    const itemLabel = getItemLabel(item).toLowerCase();
    const itemSub = getItemSubtitle ? getItemSubtitle(item)?.toLowerCase() ?? '' : '';
    const q = filterQuery.toLowerCase().trim();
    return itemLabel.includes(q) || itemSub.includes(q);
  });

  return (
    <View className={cn('w-full mb-4', className)} style={{ zIndex: open ? 50 : 1, elevation: open ? 50 : 1 }}>
      {label && (
        <Text className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
          {label}
        </Text>
      )}

      {/* Input Row Wrapper */}
      <View style={{ position: 'relative', zIndex: 1000 }}>
        <View className="flex-row items-center gap-2">
          <View className="flex-1 flex-row items-center h-12 rounded-2xl border border-border bg-card px-3.5 shadow-sm overflow-hidden">
            {/* Search Icon with explicit wrapper margin for guaranteed spacing */}
            <View style={{ marginRight: 12 }}>
              <Icon as={Search} size={18} className="text-muted-foreground" />
            </View>
            
            {/* Inner Input with explicit transparent border/background overrides so it doesn't cut the outer container border */}
            <Input
              editable={!disabled}
              value={displayValue}
              onChangeText={handleInputChange}
              onFocus={handleFocus}
              placeholder={effectivePlaceholder}
              numberOfLines={1}
              className="flex-1 border-0 bg-transparent shadow-none px-0 text-base"
            />
            <View className="flex-row items-center gap-1.5 ml-2">
              {displayValue.length > 0 && (
                <Pressable
                  onPress={handleClear}
                  className="p-1 rounded-full active:bg-muted"
                  accessibilityLabel={t('common.remove')}
                >
                  <Icon as={X} size={16} className={selectedItem ? 'text-destructive' : 'text-muted-foreground'} />
                </Pressable>
              )}
              <Pressable
                onPress={() => setOpen((prev) => !prev)}
                className="p-1 rounded-full active:bg-muted"
              >
                {open ? (
                  <Icon as={ChevronUp} size={18} className="text-muted-foreground" />
                ) : (
                  <Icon as={ChevronDown} size={18} className="text-muted-foreground" />
                )}
              </Pressable>
            </View>
          </View>

          {onQuickAdd && (
            <Pressable
              disabled={disabled}
              onPress={onQuickAdd}
              accessibilityRole="button"
              accessibilityLabel={quickAddLabel || t('common.add')}
              className="h-12 w-12 items-center justify-center rounded-2xl bg-primary shadow-sm active:opacity-90"
            >
              <Icon as={Plus} size={20} className="text-primary-foreground" />
            </Pressable>
          )}
        </View>

        {open && (
          <>
            <Pressable
              style={styles.outsideBackdrop}
              onPress={() => setOpen(false)}
            />
            <View
              style={{
                position: 'absolute',
                top: 54, // Explicitly 54px from top of input row wrapper (below the 48px height)
                left: 0,
                right: 0,
                zIndex: 9999,
                elevation: 10,
              }}
              className="max-h-60 rounded-2xl bg-card border border-border shadow-2xl overflow-hidden"
            >
              <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled className="max-h-60">
                {filteredItems.length > 0 ? (
                  filteredItems.map((item, idx) => {
                    const itemVal = getItemValue(item);
                    const itemLabel = getItemLabel(item);
                    const itemSub = getItemSubtitle ? getItemSubtitle(item) : undefined;
                    const itemBadge = getItemBadge ? getItemBadge(item) : undefined;
                    const isSelected = itemVal === value;

                    return (
                      <Pressable
                        key={itemVal || String(idx)}
                        onPress={() => handleSelectItem(item)}
                        className={cn( 'p-3 flex-row items-center justify-between border-b border-border active:bg-muted', isSelected && 'bg-primary/10' )}
                      >
                        <View className="flex-1 pr-2">
                          <Text
                            className={cn( 'text-sm font-bold', isSelected ? 'text-primary' : 'text-foreground' )}
                          >
                            {itemLabel}
                          </Text>
                          {itemSub && (
                            <Text className="text-xs text-muted-foreground mt-0.5" numberOfLines={1}>
                              {itemSub}
                            </Text>
                          )}
                        </View>

                        <View className="flex-row items-center gap-2">
                          {itemBadge && (
                            <View className="px-2 py-0.5 rounded-full bg-muted">
                              <Text className="text-[10px] font-semibold text-muted-foreground">
                                {itemBadge}
                              </Text>
                            </View>
                          )}
                          {isSelected && <Icon as={Check} size={18} className="text-primary" />}
                        </View>
                      </Pressable>
                    );
                  })
                ) : (
                  <View className="p-4 items-center justify-center">
                    <Text className="text-xs font-medium text-muted-foreground text-center mb-2">
                      {effectiveEmptyText}
                    </Text>
                    {onQuickAdd && quickAddLabel && (
                      <Pressable
                        onPress={() => {
                          setOpen(false);
                          onQuickAdd();
                        }}
                        className="flex-row items-center gap-1 px-3 py-1.5 rounded-xl bg-primary active:opacity-90"
                      >
                        <Icon as={Plus} size={14} className="text-primary-foreground" />
                        <Text className="text-xs font-bold text-primary-foreground">{quickAddLabel}</Text>
                      </Pressable>
                    )}
                  </View>
                )}
              </ScrollView>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outsideBackdrop: {
    position: 'absolute',
    top: -2000,
    bottom: -2000,
    left: -2000,
    right: -2000,
    zIndex: 900,
    backgroundColor: 'transparent',
  },
});
