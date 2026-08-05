import React from 'react';
import { View, Text, Pressable, Modal, TouchableWithoutFeedback } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ShoppingBag, FileText, ShoppingCart, CreditCard, UserPlus, X, Zap } from 'lucide-react-native';
import { useTranslation } from '@/lib/i18n';
import { Icon } from '@/components/ui/icon';

interface QuickActionSheetProps {
  visible: boolean;
  onClose: () => void;
}

export function QuickActionSheet({ visible, onClose }: QuickActionSheetProps) {
  const { t } = useTranslation();

  const handleAction = (route: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onClose();
    setTimeout(() => {
      router.navigate(route as any);
    }, 150);
  };

  if (!visible) return null;

  const actions = [
    {
      id: 'walkin',
      title: t('dashboard.newWalkin'),
      subtitle: t('dashboard.fastPosCheckout'),
      icon: Zap,
      route: '/(tabs)/sales/new-walkin',
      primary: true,
    },
    {
      id: 'b2b',
      title: t('dashboard.newB2B'),
      subtitle: t('dashboard.b2bInvoiceSubtitle'),
      icon: FileText,
      route: '/(tabs)/sales/new-b2b',
    },
    {
      id: 'purchase',
      title: t('purchases.newPurchase'),
      subtitle: t('dashboard.purchaseSubtitle'),
      icon: ShoppingCart,
      route: '/(tabs)/more/purchases/new',
    },
    {
      id: 'expense',
      title: t('expenses.recordExpense'),
      subtitle: t('dashboard.expenseSubtitle'),
      icon: CreditCard,
      route: '/(tabs)/more/expenses/new',
    },
    {
      id: 'customer',
      title: t('customers.addNew'),
      subtitle: t('dashboard.customerSubtitle'),
      icon: UserPlus,
      route: '/(tabs)/more/customers/new',
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 bg-black/60 justify-end">
          <TouchableWithoutFeedback>
            <View className="bg-card rounded-t-3xl border-t border-border px-5 pt-4 pb-8 shadow-2xl">
              {/* Handlebar & Header */}
              <View className="items-center mb-3">
                <View className="w-12 h-1.5 rounded-full bg-muted mb-3" />
                <View className="flex-row items-center justify-between w-full px-1 mb-1">
                  <View>
                    <Text className="text-lg font-bold text-foreground">{t('common.quickActions')}</Text>
                    <Text className="text-xs text-muted-foreground">{t('common.quickActionsSubtitle')}</Text>
                  </View>
                  <Pressable
                    onPress={onClose}
                    className="p-2 rounded-full bg-muted active:opacity-70"
                  >
                    <Icon as={X} size={18} className="text-foreground" />
                  </Pressable>
                </View>
              </View>

              {/* Action List */}
              <View className="gap-2.5 mt-2">
                {actions.map((act) => {
                  const IconComp = act.icon;
                  return (
                    <Pressable
                      key={act.id}
                      onPress={() => handleAction(act.route)}
                      className={`flex-row items-center p-3.5 rounded-2xl border active:scale-[0.98] ${
                        act.primary
                          ? 'bg-primary/10 border-primary/30'
                          : 'bg-card border-border'
                      }`}
                    >
                      <View className="p-2.5 rounded-xl bg-primary/10 mr-3.5">
                        <Icon as={IconComp} size={22} className="text-primary" />
                      </View>
                      <View className="flex-1">
                        <Text className="text-base font-semibold text-foreground">{act.title}</Text>
                        <Text className="text-xs text-muted-foreground mt-0.5">{act.subtitle}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
