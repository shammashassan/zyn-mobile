import { db } from '@/db/client';
import { expenseCategories } from '@/db/schema';
import { uuid } from '@/lib/uuid';

const DEFAULTS: { name: string; icon: string; color: string }[] = [
  { name: 'Rent', icon: 'home', color: '#059669' },
  { name: 'Utilities', icon: 'zap', color: '#d97706' },
  { name: 'Transport', icon: 'truck', color: '#16a34a' },
  { name: 'Maintenance', icon: 'wrench', color: '#64748b' },
  { name: 'Marketing', icon: 'megaphone', color: '#dc2626' },
  { name: 'Miscellaneous', icon: 'more-horizontal', color: '#334155' },
];

export async function seedDefaultExpenseCategories() {
  const existing = await db.select().from(expenseCategories);
  if (existing.length > 0) return;

  const now = Date.now();
  await db.insert(expenseCategories).values(
    DEFAULTS.map((d) => ({
      id: uuid(),
      name: d.name,
      icon: d.icon,
      color: d.color,
      isDefault: true,
      createdAt: now,
    })),
  );
}
