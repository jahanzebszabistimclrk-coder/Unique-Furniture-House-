import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGeneralWhatsAppUrl,
  buildProductWhatsAppUrl,
  DEFAULT_PIN,
  evaluatePinAttempt,
  filterVisibleProducts,
  inferCategoryFromName,
  isProductNew,
  MAX_PIN_ATTEMPTS,
  moveProductOrder,
  parseBackupJson,
  stripFileExtensionToName,
} from './catalogLogic.ts';
import type { OwnerSettings, Product } from '../types.ts';

function makeProduct(overrides: Partial<Product> & { id: string; name: string }): Product {
  return {
    category: 'Bed',
    description: '',
    mainImage: '/img.jpg',
    extraImages: [],
    inStock: true,
    hidden: false,
    sortOrder: 0,
    createdAt: 1000,
    ...overrides,
  };
}

test('WhatsApp URLs target 923337550588 with exact prefilled text and zero prices', () => {
  const gen = buildGeneralWhatsAppUrl();
  assert.ok(gen.startsWith('https://wa.me/923337550588?text='));
  assert.ok(decodeURIComponent(gen).includes('Assalam o Alaikum, I want to know about your products.'));

  const prod = buildProductWhatsAppUrl('Orthopedic Foam Mattress');
  const decoded = decodeURIComponent(prod);
  assert.ok(prod.startsWith('https://wa.me/923337550588?text='));
  assert.ok(decoded.includes('Assalam o Alaikum, I am interested in: Orthopedic Foam Mattress. Please share details.'));
  assert.equal(decoded.includes('PKR'), false);
  assert.equal(decoded.includes('Rs'), false);
});

test('inferCategoryFromName detects furniture categories like Bed, Door, Table, Wardrobe, Chair', () => {
  assert.equal(inferCategoryFromName('Solid Sheesham Door'), 'Door');
  assert.equal(inferCategoryFromName('Center Coffee Table'), 'Table');
  assert.equal(inferCategoryFromName('3-Door Wooden Wardrobe'), 'Door');
  assert.equal(inferCategoryFromName('Sliding Almirah Cupboard'), 'Wardrobe');
  assert.equal(inferCategoryFromName('Sheesham Dressing Set'), 'Dressing Table');
  assert.equal(inferCategoryFromName('6-Seater Dining Table'), 'Dining Set');
  assert.equal(inferCategoryFromName('Lounge Wooden Chair'), 'Chair');
});

test('filterVisibleProducts filters by hidden flag, category, and case-insensitive search', () => {
  const items: Product[] = [
    makeProduct({ id: '1', name: 'Sheesham Bed', category: 'Bed', description: 'King frame', sortOrder: 1, hidden: false }),
    makeProduct({ id: '2', name: 'Hidden Door', category: 'Door', sortOrder: 0, hidden: true }),
    makeProduct({ id: '3', name: 'Carved Main Door', category: 'Door', description: 'Solid wood door', sortOrder: 2, hidden: false }),
    makeProduct({ id: '4', name: 'Wooden Center Table', category: 'Table', description: 'Living room table', sortOrder: 3, hidden: false }),
  ];

  const allVisible = filterVisibleProducts(items, '', 'All');
  assert.deepEqual(
    allVisible.map((p) => p.id),
    ['1', '3', '4']
  );

  const byCategory = filterVisibleProducts(items, '', 'Door');
  assert.deepEqual(
    byCategory.map((p) => p.id),
    ['3']
  );

  const byDesc = filterVisibleProducts(items, 'KING', 'All');
  assert.deepEqual(
    byDesc.map((p) => p.id),
    ['1']
  );
});

test('moveProductOrder handles up, down, and pin-to-top accurately', () => {
  const items: Product[] = [
    makeProduct({ id: 'a', name: 'A', sortOrder: 0 }),
    makeProduct({ id: 'b', name: 'B', sortOrder: 1 }),
    makeProduct({ id: 'c', name: 'C', sortOrder: 2 }),
  ];

  const movedUp = moveProductOrder(items, 'b', 'up');
  assert.deepEqual(
    movedUp.map((p) => p.id),
    ['b', 'a', 'c']
  );

  const pinned = moveProductOrder(items, 'c', 'top');
  assert.deepEqual(
    pinned.map((p) => p.id),
    ['c', 'a', 'b']
  );
  assert.deepEqual(
    pinned.map((p) => p.sortOrder),
    [0, 1, 2]
  );

  const movedDown = moveProductOrder(items, 'a', 'down');
  assert.deepEqual(
    movedDown.map((p) => p.id),
    ['b', 'a', 'c']
  );
});

test('isProductNew marks items created within the last 7 days', () => {
  const now = 1_700_000_000_000;
  const twoDaysAgo = now - 2 * 24 * 60 * 60 * 1000;
  const tenDaysAgo = now - 10 * 24 * 60 * 60 * 1000;

  assert.equal(isProductNew(twoDaysAgo, now), true);
  assert.equal(isProductNew(tenDaysAgo, now), false);
});

test('evaluatePinAttempt unlocks on correct PIN and locks 60s after 5 wrong tries', () => {
  let settings: OwnerSettings = {
    pin: DEFAULT_PIN,
    failedAttempts: 0,
    lockedUntil: 0,
    seeded: true,
  };
  const t0 = 1_000_000;

  for (let i = 1; i < MAX_PIN_ATTEMPTS; i++) {
    const res = evaluatePinAttempt(settings, '9999', t0 + i * 100);
    assert.equal(res.unlocked, false);
    assert.equal(res.locked, false);
    assert.equal(res.remainingAttempts, MAX_PIN_ATTEMPTS - i);
    settings = res.nextSettings;
  }

  const fifth = evaluatePinAttempt(settings, '9999', t0 + 500);
  assert.equal(fifth.unlocked, false);
  assert.equal(fifth.locked, true);
  assert.equal(fifth.remainingLockSeconds, 60);
  settings = fifth.nextSettings;

  const duringLock = evaluatePinAttempt(settings, '1234', t0 + 30_000);
  assert.equal(duringLock.unlocked, false);
  assert.equal(duringLock.locked, true);

  const afterLock = evaluatePinAttempt(settings, '1234', t0 + 61_000);
  assert.equal(afterLock.unlocked, true);
  assert.equal(afterLock.nextSettings.failedAttempts, 0);
});

test('stripFileExtensionToName formats bulk upload file names cleanly', () => {
  assert.equal(stripFileExtensionToName('royal_sofa-set.webp'), 'Royal Sofa Set');
  assert.equal(stripFileExtensionToName('IMG_2026.jpg'), 'IMG 2026');
});

test('parseBackupJson imports valid backup payloads with category & description migration', () => {
  const raw = JSON.stringify({
    version: 1,
    exportedAt: '2026-12-04',
    products: [
      {
        id: 'p1',
        name: 'Custom Foam Block',
        description: 'High density foam',
        mainImage: 'data:image/webp;base64,AAA',
        extraImages: ['1', '2', '3', '4'],
        inStock: false,
        hidden: true,
        sortOrder: 3,
        createdAt: 5000,
      },
    ],
  });

  const parsed = parseBackupJson(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].name, 'Custom Foam Block');
  assert.equal(parsed[0].category, 'Foam');
  assert.equal(parsed[0].description, 'High density foam');
  assert.equal(parsed[0].extraImages.length, 3);
  assert.equal(parsed[0].inStock, false);
  assert.equal(parsed[0].hidden, true);
  assert.equal(parsed[0].sortOrder, 0);
});
