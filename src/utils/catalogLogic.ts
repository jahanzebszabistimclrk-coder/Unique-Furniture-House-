import type { OwnerSettings, Product, ProductCategory } from '../types';

export const SHOP_NAME = 'Unique Furniture House';
export const SHOP_SUBTITLE = 'Larkana';
export const SHOP_LOCATION = 'Larkana, Sindh, Pakistan';
export const OWNER_NAME = 'Muhammad Yaseen Qureshi';
export const SHOP_PHONE = '0333-7550588';
export const SHOP_PHONE_TEL = 'tel:03337550588';
export const WHATSAPP_NUMBER = '923337550588';

export const DEFAULT_PIN = '1234';
export const MAX_PIN_ATTEMPTS = 5;
export const PIN_LOCK_DURATION_MS = 60_000;
export const NEW_BADGE_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_EXTRA_IMAGES = 3;

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Bed',
  'Door',
  'Table',
  'Chair',
  'Wardrobe',
  'Dressing Table',
  'Dining Set',
  'Sofa',
  'Mattress',
  'Foam',
  'Other',
];

export type CategoryFilter = 'All' | ProductCategory;

export function inferCategoryFromName(name: string): ProductCategory {
  const lower = name.toLowerCase();
  if (lower.includes('door')) return 'Door';
  if (lower.includes('dressing')) return 'Dressing Table';
  if (lower.includes('dining')) return 'Dining Set';
  if (lower.includes('table') || lower.includes('desk')) return 'Table';
  if (lower.includes('wardrobe') || lower.includes('cupboard') || lower.includes('almirah') || lower.includes('cabinet')) {
    return 'Wardrobe';
  }
  if (lower.includes('chair') || lower.includes('stool')) return 'Chair';
  if (lower.includes('mattress')) return 'Mattress';
  if (lower.includes('sofa') || lower.includes('settee') || lower.includes('cushion') || lower.includes('pillow')) {
    return 'Sofa';
  }
  if (lower.includes('bed')) return 'Bed';
  if (lower.includes('foam') || lower.includes('sheet')) return 'Foam';
  return 'Other';
}

export function normalizeProductCategory(raw: unknown, fallbackName = ''): ProductCategory {
  if (typeof raw === 'string' && (PRODUCT_CATEGORIES as string[]).includes(raw)) {
    return raw as ProductCategory;
  }
  return inferCategoryFromName(fallbackName);
}

export function buildGeneralWhatsAppUrl(): string {
  const message = 'Assalam o Alaikum, I want to know about your products.';
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function buildProductWhatsAppUrl(productName: string): string {
  const cleanName = productName.trim() || 'your furniture & foam products';
  const message = `Assalam o Alaikum, I am interested in: ${cleanName}. Please share details.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function isProductNew(createdAt: number, nowMs: number = Date.now()): boolean {
  if (!Number.isFinite(createdAt) || createdAt <= 0) return false;
  return nowMs - createdAt <= NEW_BADGE_WINDOW_MS && nowMs >= createdAt - 60_000;
}

export function sortProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) => a.sortOrder - b.sortOrder || b.createdAt - a.createdAt);
}

export function filterVisibleProducts(
  products: Product[],
  searchQuery: string,
  categoryFilter: CategoryFilter = 'All'
): Product[] {
  const needle = searchQuery.trim().toLowerCase();
  return sortProducts(products).filter((product) => {
    if (product.hidden) return false;
    if (categoryFilter !== 'All' && product.category !== categoryFilter) return false;
    if (!needle) return true;
    return (
      product.name.toLowerCase().includes(needle) ||
      product.description.toLowerCase().includes(needle) ||
      product.category.toLowerCase().includes(needle)
    );
  });
}

export function moveProductOrder(
  products: Product[],
  targetId: string,
  direction: 'up' | 'down' | 'top'
): Product[] {
  const ordered = sortProducts(products);
  const index = ordered.findIndex((p) => p.id === targetId);
  if (index === -1) return ordered;

  const next = [...ordered];
  const [item] = next.splice(index, 1);

  if (direction === 'top') {
    next.unshift(item);
  } else if (direction === 'up') {
    const newIndex = Math.max(0, index - 1);
    next.splice(newIndex, 0, item);
  } else {
    const newIndex = Math.min(next.length, index + 1);
    next.splice(newIndex, 0, item);
  }

  return next.map((p, idx) => ({ ...p, sortOrder: idx }));
}

export function stripFileExtensionToName(filename: string): string {
  const withoutExt = filename.replace(/\.[^.]+$/, '');
  const spaced = withoutExt.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!spaced) return 'New Product';
  return spaced.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export interface PinEvaluationResult {
  unlocked: boolean;
  locked: boolean;
  remainingLockSeconds: number;
  remainingAttempts: number;
  nextSettings: OwnerSettings;
}

export function evaluatePinAttempt(
  settings: OwnerSettings,
  enteredPin: string,
  nowMs: number = Date.now()
): PinEvaluationResult {
  if (settings.lockedUntil > nowMs) {
    const remainingLockSeconds = Math.max(1, Math.ceil((settings.lockedUntil - nowMs) / 1000));
    return {
      unlocked: false,
      locked: true,
      remainingLockSeconds,
      remainingAttempts: 0,
      nextSettings: settings,
    };
  }

  const trimmed = enteredPin.trim();
  if (trimmed === settings.pin) {
    return {
      unlocked: true,
      locked: false,
      remainingLockSeconds: 0,
      remainingAttempts: MAX_PIN_ATTEMPTS,
      nextSettings: {
        ...settings,
        failedAttempts: 0,
        lockedUntil: 0,
      },
    };
  }

  const prevAttempts = settings.lockedUntil > 0 && settings.lockedUntil <= nowMs ? 0 : settings.failedAttempts;
  const nextAttempts = prevAttempts + 1;

  if (nextAttempts >= MAX_PIN_ATTEMPTS) {
    const lockedUntil = nowMs + PIN_LOCK_DURATION_MS;
    return {
      unlocked: false,
      locked: true,
      remainingLockSeconds: Math.ceil(PIN_LOCK_DURATION_MS / 1000),
      remainingAttempts: 0,
      nextSettings: {
        ...settings,
        failedAttempts: nextAttempts,
        lockedUntil,
      },
    };
  }

  return {
    unlocked: false,
    locked: false,
    remainingLockSeconds: 0,
    remainingAttempts: MAX_PIN_ATTEMPTS - nextAttempts,
    nextSettings: {
      ...settings,
      failedAttempts: nextAttempts,
      lockedUntil: 0,
    },
  };
}

export function parseBackupJson(rawJson: string): Product[] {
  const parsed: unknown = JSON.parse(rawJson);
  const rawList: unknown = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { products?: unknown }).products)
      ? (parsed as { products: unknown[] }).products
      : null;

  if (!Array.isArray(rawList)) {
    throw new Error('Invalid backup file format.');
  }

  const validProducts: Product[] = [];
  rawList.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    const mainImage = typeof obj.mainImage === 'string' ? obj.mainImage.trim() : '';
    if (!name || !mainImage) return;

    const extraImages = Array.isArray(obj.extraImages)
      ? obj.extraImages
          .filter((img): img is string => typeof img === 'string' && img.trim().length > 0)
          .slice(0, MAX_EXTRA_IMAGES)
      : [];

    validProducts.push({
      id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `prod-${Date.now()}-${idx}`,
      name: name.slice(0, 120),
      category: normalizeProductCategory(obj.category, name),
      description: typeof obj.description === 'string' ? obj.description.trim().slice(0, 300) : '',
      mainImage,
      extraImages,
      inStock: typeof obj.inStock === 'boolean' ? obj.inStock : true,
      hidden: typeof obj.hidden === 'boolean' ? obj.hidden : false,
      sortOrder: typeof obj.sortOrder === 'number' && Number.isFinite(obj.sortOrder) ? obj.sortOrder : idx,
      createdAt:
        typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
          ? obj.createdAt
          : Date.now(),
    });
  });

  if (validProducts.length === 0 && rawList.length > 0) {
    throw new Error('No valid products found in backup file.');
  }

  return sortProducts(validProducts).map((p, i) => ({ ...p, sortOrder: i }));
}
