import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Lock,
  LogOut,
  Pin,
  Plus,
  QrCode,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { BackupPayload, OwnerSettings, Product, ProductCategory } from '../../types';
import {
  evaluatePinAttempt,
  inferCategoryFromName,
  isProductNew,
  MAX_EXTRA_IMAGES,
  moveProductOrder,
  parseBackupJson,
  PRODUCT_CATEGORIES,
  SHOP_NAME,
  stripFileExtensionToName,
} from '../../utils/catalogLogic';
import { compressProductImage } from '../../utils/imageCompression';
import { ShopLogoMark } from '../WhatsAppIcon';
import { OwnerQrModal } from './OwnerQrModal';

const SESSION_UNLOCK_KEY = 'uffh_owner_unlocked';

interface OwnerPanelProps {
  products: Product[];
  settings: OwnerSettings;
  onUpdateProducts: (nextProducts: Product[]) => Promise<void>;
  onUpdateSettings: (nextSettings: OwnerSettings) => Promise<void>;
}

interface ProductDraft {
  id: string | null;
  name: string;
  category: ProductCategory;
  description: string;
  mainImage: string;
  extraImages: string[];
  inStock: boolean;
}

const EMPTY_DRAFT: ProductDraft = {
  id: null,
  name: '',
  category: 'Bed',
  description: '',
  mainImage: '',
  extraImages: [],
  inStock: true,
};

export const OwnerPanel: React.FC<OwnerPanelProps> = ({
  products,
  settings,
  onUpdateProducts,
  onUpdateSettings,
}) => {
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinMessage, setPinMessage] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());

  const [statusBanner, setStatusBanner] = useState('');
  const [errorBanner, setErrorBanner] = useState('');

  // Form / Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [processingImage, setProcessingImage] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Two-tap inline delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const deleteConfirmTimerRef = useRef<number | null>(null);

  // Change PIN modal state
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinSaveError, setPinSaveError] = useState('');

  // QR & Copy link
  const [qrOpen, setQrOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Bulk upload ref
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const isLocked = settings.lockedUntil > nowTick;
  const remainingLockSeconds = isLocked
    ? Math.max(1, Math.ceil((settings.lockedUntil - nowTick) / 1000))
    : 0;

  useEffect(() => {
    if (!isLocked) return;
    const timer = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLocked]);

  useEffect(() => {
    return () => {
      if (deleteConfirmTimerRef.current !== null) {
        window.clearTimeout(deleteConfirmTimerRef.current);
      }
    };
  }, []);

  const showSuccess = (msg: string) => {
    setErrorBanner('');
    setStatusBanner(msg);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === msg ? '' : prev));
    }, 3500);
  };

  const publicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/` : '';

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = Date.now();
    setNowTick(now);
    const result = evaluatePinAttempt(settings, pinInput, now);

    if (result.unlocked) {
      try {
        sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
      } catch {
        // Ignore storage error
      }
      setUnlocked(true);
      setPinInput('');
      setPinMessage('');
    } else if (result.locked) {
      setPinMessage(`Too many wrong tries. Locked for ${result.remainingLockSeconds} seconds.`);
      setPinInput('');
    } else {
      setPinMessage(`Wrong PIN. ${result.remainingAttempts} tries left.`);
      setPinInput('');
    }

    await onUpdateSettings(result.nextSettings);
  };

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    } catch {
      // Ignore storage error
    }
    setUnlocked(false);
    setPinInput('');
    setPinMessage('');
  };

  // PIN GATE VIEW
  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-2xl shadow-md border border-[#8B5E3C]/20 p-6 sm:p-8">
          <div className="w-12 h-12 rounded-2xl bg-[#8B5E3C]/10 text-[#8B5E3C] flex items-center justify-center mx-auto mb-4">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#222222] text-center">{SHOP_NAME}</h1>
          <p className="text-sm text-[#222222]/70 text-center mt-1 mb-6">
            Enter Owner PIN to manage products
          </p>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div>
              <label htmlFor="owner-pin-input" className="block text-xs font-semibold text-[#222222]/80 mb-1.5">
                Numeric PIN
              </label>
              <input
                id="owner-pin-input"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={8}
                autoFocus
                disabled={isLocked}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter PIN"
                className="w-full min-h-[52px] px-4 py-3 text-center text-xl tracking-[0.3em] font-bold bg-[#FAF7F2] border border-[#8B5E3C]/30 rounded-xl focus:outline-none focus:border-[#8B5E3C] disabled:opacity-50"
              />
            </div>

            {(isLocked || pinMessage) && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium text-center">
                {isLocked
                  ? `Too many wrong tries. Wait ${remainingLockSeconds}s.`
                  : pinMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={isLocked || pinInput.length === 0}
              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-[#8B5E3C] hover:opacity-90 text-white text-base font-semibold transition-opacity disabled:opacity-50 cursor-pointer"
            >
              Unlock Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  // AUTHENTICATED OWNER DASHBOARD
  const totalCount = products.length;
  const inStockCount = products.filter((p) => p.inStock).length;
  const outOfStockCount = totalCount - inStockCount;

  const openAddForm = () => {
    setDraft(EMPTY_DRAFT);
    setErrorBanner('');
    setFormOpen(true);
  };

  const openEditForm = (product: Product) => {
    setDraft({
      id: product.id,
      name: product.name,
      category: product.category,
      description: product.description,
      mainImage: product.mainImage,
      extraImages: [...product.extraImages].slice(0, MAX_EXTRA_IMAGES),
      inStock: product.inStock,
    });
    setErrorBanner('');
    setFormOpen(true);
  };

  const handleMainImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessingImage(true);
    setErrorBanner('');
    try {
      const compressed = await compressProductImage(file);
      setDraft((prev) => ({ ...prev, mainImage: compressed }));
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setProcessingImage(false);
    }
  };

  const handleExtraImagesSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const slotsLeft = MAX_EXTRA_IMAGES - draft.extraImages.length;
    if (slotsLeft <= 0) return;

    setProcessingImage(true);
    setErrorBanner('');
    try {
      const picked = files.slice(0, slotsLeft);
      const compressedList: string[] = [];
      for (const file of picked) {
        compressedList.push(await compressProductImage(file));
      }
      setDraft((prev) => ({
        ...prev,
        extraImages: [...prev.extraImages, ...compressedList].slice(0, MAX_EXTRA_IMAGES),
      }));
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to process extra image.');
    } finally {
      setProcessingImage(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draft.name.trim();
    if (!cleanName) {
      setErrorBanner('Please enter a product name.');
      return;
    }
    if (!draft.mainImage) {
      setErrorBanner('Please add a main product picture.');
      return;
    }

    setSavingProduct(true);
    setErrorBanner('');
    try {
      const cleanDescription = draft.description.trim().slice(0, 300);
      if (draft.id) {
        const updated = products.map((p) =>
          p.id === draft.id
            ? {
                ...p,
                name: cleanName,
                category: draft.category,
                description: cleanDescription,
                mainImage: draft.mainImage,
                extraImages: draft.extraImages.slice(0, MAX_EXTRA_IMAGES),
                inStock: draft.inStock,
              }
            : p
        );
        await onUpdateProducts(updated);
        showSuccess('Product updated and saved.');
      } else {
        const newProduct: Product = {
          id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: cleanName,
          category: draft.category,
          description: cleanDescription,
          mainImage: draft.mainImage,
          extraImages: draft.extraImages.slice(0, MAX_EXTRA_IMAGES),
          inStock: draft.inStock,
          hidden: false,
          sortOrder: 0,
          createdAt: Date.now(),
        };
        const nextList = [
          newProduct,
          ...products.map((p, idx) => ({ ...p, sortOrder: idx + 1 })),
        ];
        await onUpdateProducts(nextList);
        showSuccess('Product saved.');
      }
      setFormOpen(false);
      setDraft(EMPTY_DRAFT);
    } catch {
      setErrorBanner('Could not save product. Please try again.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleStock = async (id: string) => {
    const next = products.map((p) => (p.id === id ? { ...p, inStock: !p.inStock } : p));
    await onUpdateProducts(next);
  };

  const handleToggleHidden = async (id: string) => {
    const next = products.map((p) => (p.id === id ? { ...p, hidden: !p.hidden } : p));
    await onUpdateProducts(next);
  };

  const handleReorder = async (id: string, direction: 'up' | 'down' | 'top') => {
    const next = moveProductOrder(products, id, direction);
    await onUpdateProducts(next);
  };

  const handleTwoTapDelete = async (productId: string) => {
    if (confirmDeleteId !== productId) {
      setConfirmDeleteId(productId);
      if (deleteConfirmTimerRef.current !== null) {
        window.clearTimeout(deleteConfirmTimerRef.current);
      }
      deleteConfirmTimerRef.current = window.setTimeout(() => {
        setConfirmDeleteId((curr) => (curr === productId ? null : curr));
      }, 4500);
      return;
    }

    if (deleteConfirmTimerRef.current !== null) {
      window.clearTimeout(deleteConfirmTimerRef.current);
      deleteConfirmTimerRef.current = null;
    }
    setConfirmDeleteId(null);
    const next = products.filter((p) => p.id !== productId);
    await onUpdateProducts(next);
    showSuccess('Product deleted.');
  };

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setProcessingImage(true);
    setErrorBanner('');
    try {
      const created: Product[] = [];
      const baseTime = Date.now();
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const productName = stripFileExtensionToName(file.name);
        const compressed = await compressProductImage(file);
        created.push({
          id: `prod-${baseTime}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          name: productName,
          category: inferCategoryFromName(productName),
          description: '',
          mainImage: compressed,
          extraImages: [],
          inStock: true,
          hidden: false,
          sortOrder: i,
          createdAt: baseTime,
        });
      }
      const next = [
        ...created,
        ...products.map((p, idx) => ({ ...p, sortOrder: created.length + idx })),
      ];
      await onUpdateProducts(next);
      showSuccess(`Added ${created.length} product${created.length > 1 ? 's' : ''}.`);
    } catch {
      setErrorBanner('Some photos could not be uploaded.');
    } finally {
      setProcessingImage(false);
    }
  };

  const handleCopyWebsiteLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      showSuccess(`Website link: ${publicUrl}`);
    }
  };

  const handleExportBackup = () => {
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      products,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unique-furniture-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showSuccess('Backup file downloaded.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorBanner('');
    try {
      const text = await file.text();
      const imported = parseBackupJson(text);
      await onUpdateProducts(imported);
      showSuccess(`Restored ${imported.length} products from backup.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Invalid backup file.');
    }
  };

  const handleSaveNewPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinSaveError('');
    if (!/^\d{4,8}$/.test(newPin)) {
      setPinSaveError('PIN must be 4 to 8 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinSaveError('Both PIN entries must match.');
      return;
    }
    await onUpdateSettings({
      ...settings,
      pin: newPin,
      failedAttempts: 0,
      lockedUntil: 0,
    });
    setPinModalOpen(false);
    setNewPin('');
    setConfirmPin('');
    showSuccess('Owner PIN updated.');
  };

  const handleLogoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessingImage(true);
    setErrorBanner('');
    try {
      const compressed = await compressProductImage(file, 400, 0.85);
      await onUpdateSettings({ ...settings, logoImage: compressed });
      showSuccess('Shop logo updated.');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to upload logo.');
    } finally {
      setProcessingImage(false);
    }
  };

  const handleResetLogo = async () => {
    await onUpdateSettings({ ...settings, logoImage: undefined });
    showSuccess('Default shop logo restored.');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-16">
      {/* Sticky Owner Header */}
      <header className="no-print sticky top-0 z-30 bg-white shadow-sm border-b border-[#8B5E3C]/15">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-bold text-[#222222] truncate">
              Owner Panel
            </h1>
            <p className="text-xs text-[#8B5E3C] truncate">{SHOP_NAME}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="#/"
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#8B5E3C]/30 text-xs sm:text-sm font-semibold text-[#8B5E3C] hover:bg-[#8B5E3C]/10 inline-flex items-center"
            >
              View Shop
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="no-print max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Simple Help Note & Shop Logo */}
        <div className="bg-white rounded-2xl border border-[#8B5E3C]/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-[#222222] font-medium">
            Add your products first, then send the website link to your customers. First login?
            Please change default PIN 1234 using &ldquo;Change PIN&rdquo;.
          </p>
          <div className="flex items-center gap-3 shrink-0">
            {settings.logoImage ? (
              <img
                src={settings.logoImage}
                alt="Shop logo"
                className="w-10 h-10 rounded-xl object-cover border border-[#8B5E3C]/20 bg-[#FAF7F2]"
              />
            ) : (
              <ShopLogoMark className="w-10 h-10 shrink-0" />
            )}
            <label className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#8B5E3C]/35 text-xs sm:text-sm font-semibold text-[#8B5E3C] hover:bg-[#8B5E3C]/10 inline-flex items-center gap-1.5 cursor-pointer">
              <ImagePlus className="w-4 h-4 shrink-0" />
              <span>{settings.logoImage ? 'Change Logo' : 'Upload Logo'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoSelect}
                className="hidden"
              />
            </label>
            {settings.logoImage && (
              <button
                type="button"
                onClick={handleResetLogo}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-neutral-200 text-xs font-semibold text-neutral-600 hover:bg-neutral-50 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Status / Error Banners */}
        {statusBanner && (
          <div
            role="status"
            className="p-4 rounded-2xl bg-[#25D366]/20 border border-[#25D366] text-[#082914] text-sm font-semibold flex items-center gap-2"
          >
            <Check className="w-5 h-5 shrink-0" />
            <span>{statusBanner}</span>
          </div>
        )}
        {errorBanner && (
          <div
            role="alert"
            className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold"
          >
            {errorBanner}
          </div>
        )}

        {/* 3 Counters */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-[#8B5E3C]/15 p-4 text-center shadow-xs">
            <div className="text-2xl sm:text-3xl font-bold text-[#222222]">{totalCount}</div>
            <div className="text-xs sm:text-sm font-medium text-[#222222]/70 mt-1">
              Total Products
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#8B5E3C]/15 p-4 text-center shadow-xs">
            <div className="text-2xl sm:text-3xl font-bold text-[#15803D]">{inStockCount}</div>
            <div className="text-xs sm:text-sm font-medium text-[#222222]/70 mt-1">In Stock</div>
          </div>
          <div className="bg-white rounded-2xl border border-[#8B5E3C]/15 p-4 text-center shadow-xs">
            <div className="text-2xl sm:text-3xl font-bold text-neutral-600">
              {outOfStockCount}
            </div>
            <div className="text-xs sm:text-sm font-medium text-[#222222]/70 mt-1">
              Out of Stock
            </div>
          </div>
        </div>

        {/* Primary Add + Utility Actions */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={openAddForm}
            className="w-full min-h-[54px] px-6 py-3.5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-base sm:text-lg font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            <span>+ Add New Product</span>
          </button>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <button
              type="button"
              disabled={processingImage}
              onClick={() => bulkInputRef.current?.click()}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-white border border-[#8B5E3C]/25 hover:border-[#8B5E3C] text-[#222222] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="w-4 h-4 text-[#8B5E3C] shrink-0" />
              <span>{processingImage ? 'Working...' : 'Bulk Upload'}</span>
            </button>
            <input
              ref={bulkInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleBulkUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleCopyWebsiteLink}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-white border border-[#8B5E3C]/25 hover:border-[#8B5E3C] text-[#222222] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {copiedLink ? (
                <Check className="w-4 h-4 text-[#15803D] shrink-0" />
              ) : (
                <Copy className="w-4 h-4 text-[#8B5E3C] shrink-0" />
              )}
              <span>{copiedLink ? 'Link Copied!' : 'Copy Website Link'}</span>
            </button>

            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-white border border-[#8B5E3C]/25 hover:border-[#8B5E3C] text-[#222222] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-[#8B5E3C] shrink-0" />
              <span>Shop QR Code</span>
            </button>

            <button
              type="button"
              onClick={handleExportBackup}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-white border border-[#8B5E3C]/25 hover:border-[#8B5E3C] text-[#222222] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#8B5E3C] shrink-0" />
              <span>Export Backup</span>
            </button>

            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-white border border-[#8B5E3C]/25 hover:border-[#8B5E3C] text-[#222222] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#8B5E3C] shrink-0" />
              <span>Import Backup</span>
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportBackup}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => {
                setPinSaveError('');
                setPinModalOpen(true);
              }}
              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-white border border-[#8B5E3C]/25 hover:border-[#8B5E3C] text-[#222222] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-[#8B5E3C] shrink-0" />
              <span>Change PIN</span>
            </button>
          </div>
        </div>

        {/* Product Management List */}
        {products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#8B5E3C]/15 p-10 text-center text-[#222222]/70">
            No products yet. Tap &ldquo;+ Add New Product&rdquo; above to add your first item.
          </div>
        ) : (
          <div className="space-y-3.5">
            {products.map((product, index) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-[#8B5E3C]/15 p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center gap-4"
              >
                <div className="flex items-center gap-3.5 flex-1 min-w-0">
                  <img
                    src={product.mainImage}
                    alt={product.name}
                    className={`w-20 h-20 rounded-xl object-cover shrink-0 bg-[#F2ECE3] ${
                      product.inStock ? '' : 'opacity-50'
                    }`}
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-[#222222] truncate">
                        {product.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#8B5E3C]/10 text-[#8B5E3C] text-[11px] font-semibold">
                        {product.category}
                      </span>
                    </div>
                    {product.description && (
                      <p className="text-xs text-[#222222]/70 line-clamp-1">
                        {product.description}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg ${
                          product.inStock
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-neutral-100 text-neutral-700 border border-neutral-200'
                        }`}
                      >
                        {product.inStock ? 'In Stock' : 'Out of stock'}
                      </span>
                      {product.hidden && (
                        <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                          Hidden from customers
                        </span>
                      )}
                      {isProductNew(product.createdAt) && (
                        <span className="px-2 py-0.5 rounded-lg bg-[#8B5E3C]/15 text-[#8B5E3C]">
                          New
                        </span>
                      )}
                      {product.extraImages.length > 0 && (
                        <span className="text-[#222222]/60">
                          +{product.extraImages.length} extra photo
                          {product.extraImages.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Big Touch Controls */}
                <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleStock(product.id)}
                    className="min-h-[44px] px-2.5 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-[#222222] whitespace-nowrap cursor-pointer"
                  >
                    {product.inStock ? 'Mark Out' : 'In Stock'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleHidden(product.id)}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-[#222222] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {product.hidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    <span>{product.hidden ? 'Show' : 'Hide'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditForm(product)}
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[#8B5E3C]/30 hover:bg-[#8B5E3C]/10 text-xs font-semibold text-[#8B5E3C] inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => handleReorder(product.id, 'top')}
                    title="Pin to top"
                    aria-label={`Pin ${product.name} to top`}
                    className="min-h-[44px] px-2.5 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-xs font-semibold text-[#222222] disabled:opacity-40 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Pin className="w-3.5 h-3.5" />
                    <span className="sm:hidden lg:inline">Pin</span>
                  </button>

                  <div className="flex items-center gap-1 justify-center">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleReorder(product.id, 'up')}
                      aria-label={`Move ${product.name} up`}
                      className="min-h-[44px] w-11 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-[#222222] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === products.length - 1}
                      onClick={() => handleReorder(product.id, 'down')}
                      aria-label={`Move ${product.name} down`}
                      className="min-h-[44px] w-11 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-[#222222] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTwoTapDelete(product.id)}
                    aria-label={
                      confirmDeleteId === product.id
                        ? `Confirm delete ${product.name}`
                        : `Delete ${product.name}`
                    }
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      confirmDeleteId === product.id
                        ? 'bg-red-800 hover:bg-red-900 ring-2 ring-red-300'
                        : 'bg-red-600 hover:bg-red-700'
                    }`}
                  >
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>
                      {confirmDeleteId === product.id ? 'Confirm Delete?' : 'Delete'}
                    </span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ADD / EDIT PRODUCT MODAL */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? 'Edit Product' : 'Add New Product'}
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl space-y-5 my-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#222222]">
                {draft.id ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close form"
                className="w-10 h-10 rounded-xl bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              {/* Main Picture Preview + Upload / Camera */}
              <div className="space-y-2">
                <span className="block text-sm font-semibold text-[#222222]">
                  Main Product Picture *
                </span>
                {draft.mainImage ? (
                  <div className="relative rounded-2xl overflow-hidden border border-[#8B5E3C]/20 aspect-[4/3] bg-[#FAF7F2]">
                    <img
                      src={draft.mainImage}
                      alt="Product preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-[#8B5E3C]/30 bg-[#FAF7F2] py-8 text-center text-sm text-[#222222]/60">
                    Choose a photo from your phone gallery or take one with the camera
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="min-h-[48px] px-3 py-2.5 rounded-xl border border-[#8B5E3C]/35 text-[#8B5E3C] hover:bg-[#8B5E3C]/10 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>Gallery</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleMainImageSelect}
                      className="hidden"
                    />
                  </label>

                  <label className="min-h-[48px] px-3 py-2.5 rounded-xl border border-[#8B5E3C]/35 text-[#8B5E3C] hover:bg-[#8B5E3C]/10 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
                    <Camera className="w-4 h-4 shrink-0" />
                    <span>Camera</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleMainImageSelect}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label htmlFor="main-image-url" className="block text-xs font-medium text-[#222222]/70 mb-1">
                    Or paste image link (URL)
                  </label>
                  <input
                    id="main-image-url"
                    type="url"
                    value={draft.mainImage.startsWith('data:') ? '' : draft.mainImage}
                    onChange={(e) => setDraft((prev) => ({ ...prev, mainImage: e.target.value }))}
                    placeholder="https://..."
                    className="w-full min-h-[42px] px-3 py-2 bg-[#FAF7F2] border border-[#8B5E3C]/25 rounded-xl text-sm text-[#222222] focus:outline-none focus:border-[#8B5E3C]"
                  />
                </div>
              </div>

              {/* Extra Pictures (Up to 3) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#222222]">
                    Extra Pictures (Optional, up to {MAX_EXTRA_IMAGES})
                  </span>
                  <span className="text-xs text-[#222222]/60">
                    {draft.extraImages.length} / {MAX_EXTRA_IMAGES}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {draft.extraImages.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative w-20 h-20 rounded-xl overflow-hidden border border-neutral-200"
                    >
                      <img src={src} alt="" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            extraImages: prev.extraImages.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label={`Remove extra picture ${idx + 1}`}
                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  {draft.extraImages.length < MAX_EXTRA_IMAGES && (
                    <label className="w-20 h-20 rounded-xl border-2 border-dashed border-[#8B5E3C]/30 bg-[#FAF7F2] hover:bg-[#F2ECE3] flex flex-col items-center justify-center text-xs font-semibold text-[#8B5E3C] cursor-pointer">
                      <Plus className="w-5 h-5" />
                      <span>Add</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleExtraImagesSelect}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Product Name */}
              <div>
                <label htmlFor="product-name-input" className="block text-sm font-semibold text-[#222222] mb-1.5">
                  Product Name *
                </label>
                <input
                  id="product-name-input"
                  type="text"
                  required
                  maxLength={120}
                  value={draft.name}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Solid Sheesham Double Bed"
                  className="w-full min-h-[48px] px-4 py-2.5 bg-[#FAF7F2] border border-[#8B5E3C]/30 rounded-xl text-base text-[#222222] focus:outline-none focus:border-[#8B5E3C]"
                />
              </div>

              {/* Category */}
              <div>
                <label htmlFor="product-category-select" className="block text-sm font-semibold text-[#222222] mb-1.5">
                  Category *
                </label>
                <select
                  id="product-category-select"
                  value={draft.category}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      category: e.target.value as ProductCategory,
                    }))
                  }
                  className="w-full min-h-[48px] px-4 py-2.5 bg-[#FAF7F2] border border-[#8B5E3C]/30 rounded-xl text-base text-[#222222] focus:outline-none focus:border-[#8B5E3C]"
                >
                  {PRODUCT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description */}
              <div>
                <label htmlFor="product-description-input" className="block text-sm font-semibold text-[#222222] mb-1.5">
                  Description (Optional)
                </label>
                <textarea
                  id="product-description-input"
                  rows={3}
                  maxLength={300}
                  value={draft.description}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Short product details (size, wood type, or foam density)"
                  className="w-full px-4 py-2.5 bg-[#FAF7F2] border border-[#8B5E3C]/30 rounded-xl text-sm text-[#222222] focus:outline-none focus:border-[#8B5E3C] resize-y"
                />
              </div>

              {/* Status */}
              <div>
                <span className="block text-sm font-semibold text-[#222222] mb-1.5">Status</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, inStock: true }))}
                    className={`min-h-[48px] rounded-xl border text-sm font-semibold cursor-pointer ${
                      draft.inStock
                        ? 'bg-[#25D366]/20 border-[#25D366] text-[#082914]'
                        : 'bg-white border-neutral-200 text-neutral-600'
                    }`}
                  >
                    In Stock
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, inStock: false }))}
                    className={`min-h-[48px] rounded-xl border text-sm font-semibold cursor-pointer ${
                      !draft.inStock
                        ? 'bg-neutral-200 border-neutral-400 text-[#222222]'
                        : 'bg-white border-neutral-200 text-neutral-600'
                    }`}
                  >
                    Out of stock
                  </button>
                </div>
              </div>

              {errorBanner && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
                  {errorBanner}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl border border-neutral-300 text-sm font-semibold text-[#222222] hover:bg-neutral-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || processingImage}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-sm font-bold disabled:opacity-50 cursor-pointer"
                >
                  {savingProduct ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}



      {/* CHANGE PIN MODAL */}
      {pinModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Change Owner PIN"
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#222222]">Change Owner PIN</h3>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                aria-label="Close change PIN modal"
                className="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveNewPin} className="space-y-3.5">
              <div>
                <label htmlFor="new-pin" className="block text-xs font-semibold text-[#222222]/80 mb-1">
                  New PIN (4–8 digits)
                </label>
                <input
                  id="new-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full min-h-[48px] px-4 py-2 bg-[#FAF7F2] border border-[#8B5E3C]/30 rounded-xl text-base tracking-widest font-bold"
                />
              </div>

              <div>
                <label htmlFor="confirm-pin" className="block text-xs font-semibold text-[#222222]/80 mb-1">
                  Confirm New PIN
                </label>
                <input
                  id="confirm-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={8}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                  className="w-full min-h-[48px] px-4 py-2 bg-[#FAF7F2] border border-[#8B5E3C]/30 rounded-xl text-base tracking-widest font-bold"
                />
              </div>

              {pinSaveError && (
                <div className="text-xs font-semibold text-red-600">{pinSaveError}</div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setPinModalOpen(false)}
                  className="min-h-[48px] rounded-xl border border-neutral-300 text-sm font-semibold text-[#222222] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[48px] rounded-xl bg-[#8B5E3C] text-white text-sm font-bold cursor-pointer"
                >
                  Save PIN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SHOP QR CODE MODAL */}
      <OwnerQrModal open={qrOpen} publicUrl={publicUrl} onClose={() => setQrOpen(false)} />
    </div>
  );
};
