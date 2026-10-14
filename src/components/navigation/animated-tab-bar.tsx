import React from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
  withTiming,
  useSharedValue,
  useDerivedValue,
  interpolate,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { getFocusedRouteNameFromRoute } from 'expo-router/react-navigation';
import * as Haptics from 'expo-haptics';
import { Home, ShoppingCart, Package, MoreHorizontal, Plus, LucideIcon } from 'lucide-react-native';
import { useColorScheme } from 'nativewind';
import { useTabBarStore } from '@/stores/tabBarStore';
import { useTranslation, type TranslationKey } from '@/lib/i18n';
import { Icon } from '@/components/ui/icon';
import { QuickActionSheet } from './quick-action-sheet';

type BottomTabBarProps = any;

const DOCK_HEIGHT = 58;
const CENTER_BTN_SIZE = 52;
const SPRING_CONFIG = { damping: 18, stiffness: 220, mass: 0.6 } as const;

// Haptics throws on web — guard every call through this helper.
const hapticImpact = (style: Haptics.ImpactFeedbackStyle) => {
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(style);
  }
};

const formatBadge = (count: number) => (count > 99 ? '99+' : String(count));

type TabRouteName = 'index' | 'sales' | 'products' | 'more';

const TAB_CONFIG: Record<TabRouteName, { labelKey: TranslationKey; icon: LucideIcon }> = {
  index: { labelKey: 'nav.home', icon: Home },
  sales: { labelKey: 'nav.sales', icon: ShoppingCart },
  products: { labelKey: 'nav.products', icon: Package },
  more: { labelKey: 'nav.more', icon: MoreHorizontal },
};

// ---------------------------------------------------------------------------
// Standard nav tab (Home / Sales / Products / More)
// ---------------------------------------------------------------------------
type TabButtonProps = {
  routeName: TabRouteName;
  isFocused: boolean;
  badgeCount: number;
  onPress: () => void;
};

const TabButton = React.memo(function TabButton({
  routeName,
  isFocused,
  badgeCount,
  onPress,
}: TabButtonProps) {
  const { t } = useTranslation();
  const { icon: IconComponent, labelKey } = TAB_CONFIG[routeName];
  const label = t(labelKey);

  const scale = useSharedValue(1);

  React.useEffect(() => {
    scale.value = withSpring(isFocused ? 1.08 : 1, SPRING_CONFIG);
  }, [isFocused]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      hitSlop={6}
      className="flex-1 items-center justify-center h-full active:opacity-85"
    >
      <View className="items-center justify-center px-3 py-1">
        <View className="relative items-center justify-center">
          <Animated.View style={iconStyle}>
            <Icon as={IconComponent} size={19} className={isFocused ? 'text-primary' : 'text-muted-foreground'} strokeWidth={isFocused ? 2.2 : 1.9} />
          </Animated.View>

          {badgeCount > 0 && (
            <View className="absolute -top-1.5 -right-2.5 bg-destructive rounded-full min-w-[15px] h-[15px] items-center justify-center px-1 border border-card">
              <Text className="text-[8px] font-bold text-white leading-none">
                {formatBadge(badgeCount)}
              </Text>
            </View>
          )}
        </View>

        <Text
          className={`text-[9px] mt-0.5 tracking-tight ${isFocused ? 'font-bold text-primary' : 'font-medium text-muted-foreground'}`}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
});

type CenterActionButtonProps = {
  isActionSheetOpen: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

function CenterActionButton({ isActionSheetOpen, onPress, onLongPress }: CenterActionButtonProps) {
  const { t } = useTranslation();
  const scale = useSharedValue(1);
  const openProgress = useDerivedValue(
    () => withTiming(isActionSheetOpen ? 1 : 0, { duration: 200 }),
    [isActionSheetOpen],
  );

  const btnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(openProgress.value, [0, 1], [0, 45])}deg` }],
  }));

  const handlePressIn = () => {
    // eslint-disable-next-line
    scale.value = withTiming(0.92, { duration: 50 });
  };

  const handlePressOut = () => {
    // eslint-disable-next-line
    scale.value = withSpring(1, SPRING_CONFIG);
  };

  const handlePress = () => {
    hapticImpact(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  const handleLongPress = () => {
    hapticImpact(Haptics.ImpactFeedbackStyle.Heavy);
    onLongPress();
  };

  return (
    <View className="flex-1 items-center justify-center">
      <Animated.View style={btnStyle}>
        <Pressable
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          onLongPress={handleLongPress}
          delayLongPress={200}
          accessibilityRole="button"
          accessibilityLabel={t('dashboard.newSale')}
          accessibilityHint={t('common.quickActionsSubtitle')}
          hitSlop={8}
          style={{ width: CENTER_BTN_SIZE, height: CENTER_BTN_SIZE, marginTop: -12 }}
          className="bg-primary rounded-full items-center justify-center shadow-lg elevation-8 border-2 border-card active:opacity-95"
        >
          <Animated.View style={iconStyle}>
            <Icon as={Plus} size={26} className="text-primary-foreground" strokeWidth={2.8} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function AnimatedTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [isActionSheetOpen, setActionSheetOpen] = React.useState(false);

  const salesBadge = useTabBarStore((s) => s.salesBadge);
  const productsBadge = useTabBarStore((s) => s.productsBadge);

  const handleCenterPress = () => {
    router.navigate('/(tabs)/sales/new-walkin');
  };

  const handleCenterLongPress = () => {
    setActionSheetOpen(true);
  };

  const currentRoute = state.routes[state.index];
  const focusedSubRoute = getFocusedRouteNameFromRoute(currentRoute);
  const currentDescriptorOptions = descriptors[currentRoute.key]?.options;
  const isExplicitlyHidden = (currentDescriptorOptions?.tabBarStyle as any)?.display === 'none';

  const isSubRouteHidden = focusedSubRoute && !['index', 'history'].includes(focusedSubRoute);

  if (isExplicitlyHidden || isSubRouteHidden) {
    return null;
  }

  const bottomInset = Math.max(insets.bottom, 10);

  return (
    <>
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', bottom: bottomInset, left: 0, right: 0 }}
        className="z-50 items-center px-4"
      >
        <View
          style={{ height: DOCK_HEIGHT }}
          className="w-full max-w-md flex-row items-center justify-between bg-card border border-border rounded-3xl shadow-2xl elevation-12 px-1.5"
        >
          {state.routes.map((route: any, index: number) => {
            const isFocused = state.index === index;

            if (route.name === 'quick-sale') {
              return (
                <CenterActionButton
                  key={route.key}
                  isActionSheetOpen={isActionSheetOpen}
                  onPress={handleCenterPress}
                  onLongPress={handleCenterLongPress}
                />
              );
            }

            const badgeCount =
              route.name === 'sales' ? salesBadge : route.name === 'products' ? productsBadge : 0;

            const onPress = () => {
              hapticImpact(Haptics.ImpactFeedbackStyle.Light);

              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (isFocused) {
                // If tab is already focused, reset stack to index screen
                navigation.navigate(route.name, { screen: 'index' });
              } else if (!event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <TabButton
                key={route.key}
                routeName={route.name as TabRouteName}
                isFocused={isFocused}
                badgeCount={badgeCount}
                onPress={onPress}
              />
            );
          })}
        </View>
      </View>

      <QuickActionSheet visible={isActionSheetOpen} onClose={() => setActionSheetOpen(false)} />
    </>
  );
}