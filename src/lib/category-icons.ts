import { Home, Zap, Truck, Wrench, Megaphone, MoreHorizontal, Tag, type LucideIcon } from 'lucide-react-native';

const ICON_MAP: Record<string, LucideIcon> = {
  home: Home,
  zap: Zap,
  truck: Truck,
  wrench: Wrench,
  megaphone: Megaphone,
  'more-horizontal': MoreHorizontal,
};

export function getCategoryIcon(iconName: string | null | undefined): LucideIcon {
  if (!iconName) return Tag;
  return ICON_MAP[iconName] ?? Tag;
}
