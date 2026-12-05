import { INITIAL_PRODUCTS } from '../data/initialProducts';
import type { OwnerSettings, Product } from '../types';
import { DEFAULT_PIN, normalizeProductCategory, sortProducts } from './catalogLogic';

const DB_NAME = 'uffh_catalog_db';
const DB_VERSION = 1;
const STORE_PRODUCTS = 'products';
const STORE_META = 'meta';
const META_KEY_SETTINGS = 'owner_settings';

const DEFAULT_SETTINGS: OwnerSettings = {
  pin: DEFAULT_PIN,
  failedAttempts: 0,
  lockedUntil: 0,
  seeded: false,
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not supported in this browser.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_PRODUCTS)) {
        db.createObjectStore(STORE_PRODUCTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open catalog database.'));
  });
}

function readAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error ?? new Error('Failed to read records.'));
  });
}

function readMeta<T>(db: IDBDatabase, key: string): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const store = tx.objectStore(STORE_META);
    const req = store.get(key);
    req.onsuccess = () => {
      const row = req.result as { key: string; value: T } | undefined;
      resolve(row ? row.value : null);
    };
    req.onerror = () => reject(req.error ?? new Error('Failed to read settings.'));
  });
}

function writeMeta<T>(db: IDBDatabase, key: string, value: T): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    const store = tx.objectStore(STORE_META);
    store.put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to save settings.'));
  });
}

export async function loadCatalogData(): Promise<{
  products: Product[];
  settings: OwnerSettings;
}> {
  try {
    const db = await openDatabase();
    try {
      let settings = await readMeta<OwnerSettings>(db, META_KEY_SETTINGS);
      let products = await readAllFromStore<Product>(db, STORE_PRODUCTS);

      if (!settings) {
        settings = { ...DEFAULT_SETTINGS, seeded: true };
        if (products.length === 0) {
          await replaceAllProductsInDb(db, INITIAL_PRODUCTS);
          products = INITIAL_PRODUCTS;
        }
        await writeMeta(db, META_KEY_SETTINGS, settings);
      }

      const migrated = products.map((p) => {
        const seedMatch = INITIAL_PRODUCTS.find((s) => s.id === p.id);
        return {
          ...p,
          category: normalizeProductCategory(p.category, p.name),
          description:
            typeof p.description === 'string' && p.description.trim()
              ? p.description
              : seedMatch?.description ?? '',
        };
      });

      return {
        products: sortProducts(migrated),
        settings,
      };
    } finally {
      db.close();
    }
  } catch {
    return {
      products: sortProducts(INITIAL_PRODUCTS),
      settings: { ...DEFAULT_SETTINGS, seeded: true },
    };
  }
}

function replaceAllProductsInDb(db: IDBDatabase, products: Product[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_PRODUCTS, 'readwrite');
    const store = tx.objectStore(STORE_PRODUCTS);
    store.clear();
    products.forEach((product, idx) => {
      store.put({ ...product, sortOrder: idx });
    });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Failed to write products.'));
  });
}

export async function saveProductsList(products: Product[]): Promise<Product[]> {
  const normalized = sortProducts(products).map((p, idx) => ({ ...p, sortOrder: idx }));
  const db = await openDatabase();
  try {
    await replaceAllProductsInDb(db, normalized);
    return normalized;
  } finally {
    db.close();
  }
}

export async function saveOwnerSettings(settings: OwnerSettings): Promise<OwnerSettings> {
  const db = await openDatabase();
  try {
    await writeMeta(db, META_KEY_SETTINGS, settings);
    return settings;
  } finally {
    db.close();
  }
}
