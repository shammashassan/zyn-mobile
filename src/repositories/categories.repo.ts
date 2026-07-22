import { eq } from 'drizzle-orm';
import { db } from '@/db/client';
import { productCategories, type NewProductCategory } from '@/db/schema';
import { uuid } from '@/lib/uuid';

export async function getAllCategories() {
  return db.select().from(productCategories).orderBy(productCategories.name);
}

export async function getCategoryById(id: string) {
  return db.select().from(productCategories).where(eq(productCategories.id, id)).get();
}

export async function createCategory(data: Omit<NewProductCategory, 'id' | 'createdAt'>) {
  return db
    .insert(productCategories)
    .values({ id: uuid(), createdAt: Date.now(), ...data })
    .returning()
    .get();
}

export async function updateCategory(id: string, data: Partial<NewProductCategory>) {
  return db
    .update(productCategories)
    .set(data)
    .where(eq(productCategories.id, id))
    .returning()
    .get();
}

export async function deleteCategory(id: string) {
  return db.delete(productCategories).where(eq(productCategories.id, id)).run();
}
