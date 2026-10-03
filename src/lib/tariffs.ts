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
