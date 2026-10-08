/**
 * Tariff packages, read from and written to public.tariff_packages.
 *
 * The UI works in nested categories - a title and subtitle holding a list of
 * packages - while the table is flat, one row per package carrying its category
 * and two ordering columns. Flat storage keeps a package addressable by id so a
 * price edit is a single-row update, and makes the render order data rather
 * than array position. The nesting is rebuilt here on read.
 *
 * The 19 packages used to be a hardcoded INITIAL_TARIFFS array with a
 * localStorage cache, which meant the prices a consultant quoted were whatever
 * happened to be in their own browser.
 */

import { supabase, isSupabaseConfigured } from './supabase';

export interface TariffPackage {
  name: string;
  price: string;
  badge?: string;
  includes: string[];
}

export interface TariffCategory {
  title: string;
  subtitle: string;
  items: TariffPackage[];
}

export const fetchTariffs = async (): Promise<TariffCategory[]> => {
  if (!isSupabaseConfigured() || !supabase) return [];
  try {
    const { data, error } = await supabase
      .from('tariff_packages')
      .select('*')
      .eq('is_active', true)
      .order('category_order', { ascending: true })
      .order('item_order', { ascending: true });

    if (error) {
      console.error('[Tariffs] O‘qishda xatolik:', error.message);
      return [];
    }

    // Rebuild the nesting. Rows arrive already ordered, so first sight of a
    // category fixes its position and no re-sorting is needed.
    const byTitle = new Map<string, TariffCategory>();
    for (const row of data || []) {
      let cat = byTitle.get(row.category_title);
      if (!cat) {
        cat = { title: row.category_title, subtitle: row.category_subtitle || '', items: [] };
        byTitle.set(row.category_title, cat);
      }
      cat.items.push({
        name: row.name,
        price: row.price,
        badge: row.badge || undefined,
        includes: Array.isArray(row.includes) ? row.includes : [],
      });
    }
    return [...byTitle.values()];
  } catch (err) {
    console.error('[Tariffs] Istisno:', err);
    return [];
  }
};

/**
 * Updates one package in place, matched on its category and name - the pair the
 * UI actually knows about, since the nested shape never carries the row id.
 */
export const saveTariffPackage = async (
  categoryTitle: string,
  packageName: string,
  changes: Partial<TariffPackage>
): Promise<boolean> => {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (changes.price !== undefined) payload.price = changes.price;
    if (changes.badge !== undefined) payload.badge = changes.badge || null;
    if (changes.includes !== undefined) payload.includes = changes.includes;
    if (changes.name !== undefined) payload.name = changes.name;

    const { data, error } = await supabase
      .from('tariff_packages')
      .update(payload)
      .eq('category_title', categoryTitle)
      .eq('name', packageName)
      .eq('is_active', true)
      .select('id');

    if (error) {
      console.error('[Tariffs] Saqlashda xatolik:', error.message);
      return false;
    }
    // No error and no row means nothing matched (renamed elsewhere) or RLS
    // refused; either way the change did not land.
    return Array.isArray(data) && data.length > 0;
  } catch (err) {
    console.error('[Tariffs] Saqlash istisnosi:', err);
    return false;
  }
};

/**
 * Adds one package, either to an existing category or as the first package of
 * a new one. Returns null on success, otherwise a message for the operator.
 *
 * Orders are worked out from the table rather than from what the screen shows,
 * so the package lands last in its category and a new category lands last on
 * the page even if another browser added something meanwhile.
 */
export const createTariffPackage = async (
  category: { title: string; subtitle: string },
  pkg: TariffPackage
): Promise<string | null> => {
  if (!isSupabaseConfigured() || !supabase) return 'Ma’lumotlar bazasi ulanmagan.';
  try {
    const { data: rows, error: readErr } = await supabase
      .from('tariff_packages')
      .select('category_title, category_subtitle, category_order, item_order, name, is_active');
    if (readErr) return readErr.message;

    const all: {
      category_title: string;
      category_subtitle: string | null;
      category_order: number | null;
      item_order: number | null;
      name: string | null;
      is_active: boolean | null;
    }[] = rows || [];
    const inCategory = all.filter((r) => r.category_title === category.title);

    // saveTariffPackage finds a package by category + name, so a second
    // package with the same pair would make every later edit hit both.
    // Deleted (inactive) packages don't count, so a removed name can be reused.
    if (inCategory.some((r) => r.is_active !== false && (r.name || '').trim().toLowerCase() === pkg.name.trim().toLowerCase())) {
      return `"${category.title}" bo‘limida "${pkg.name}" nomli paket allaqachon bor.`;
    }

    const categoryOrder = inCategory.length
      ? inCategory[0].category_order ?? 0
      : all.reduce((max, r) => Math.max(max, r.category_order ?? 0), 0) + 1;
    const itemOrder = inCategory.reduce((max, r) => Math.max(max, r.item_order ?? 0), 0) + 1;

    const { error } = await supabase.from('tariff_packages').insert([
      {
        category_title: category.title,
        // An existing category keeps its own subtitle.
        category_subtitle: inCategory.length ? inCategory[0].category_subtitle : category.subtitle || null,
        category_order: categoryOrder,
        item_order: itemOrder,
        name: pkg.name,
        price: pkg.price,
        badge: pkg.badge || null,
        includes: pkg.includes,
        is_active: true,
      },
    ]);
    if (error) {
      console.error('[Tariffs] Yaratishda xatolik:', error.message);
      return error.message;
    }
    return null;
  } catch (err: any) {
    console.error('[Tariffs] Yaratish istisnosi:', err);
    return err?.message || 'Noma’lum xatolik';
  }
};

/**
 * Deletes a package for good. Nothing references the row: contracts keep the
 * package's name as plain text, so they are unaffected.
 */
export const deleteTariffPackage = async (categoryTitle: string, packageName: string): Promise<boolean> => {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { data, error } = await supabase
      .from('tariff_packages')
      .delete()
      .eq('category_title', categoryTitle)
      .eq('name', packageName)
      .eq('is_active', true)
      .select('id');
    if (error) {
      console.error('[Tariffs] O‘chirishda xatolik:', error.message);
      return false;
    }
    return Array.isArray(data) && data.length > 0;
  } catch (err) {
    console.error('[Tariffs] O‘chirish istisnosi:', err);
    return false;
  }
};
