import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { Product } from '../types';
import { buildProductWhatsAppUrl } from '../utils/catalogLogic';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductLightboxProps {
  products: Product[];
  activeProductId: string | null;
  onSelectProductId: (id: string) => void;
  onClose: () => void;
}

export const ProductLightbox: React.FC<ProductLightboxProps> = ({
  products,
  activeProductId,
  onSelectProductId,
  onClose,
}) => {
  const activeIndex = products.findIndex((p) => p.id === activeProductId);
  const product = activeIndex >= 0 ? products[activeIndex] : null;
  const [photoIdx, setPhotoIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    setPhotoIdx(0);
  }, [activeProductId]);

  useEffect(() => {
    if (!product) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && products.length > 1) {
        const nextIdx = (activeIndex + 1) % products.length;
        onSelectProductId(products[nextIdx].id);
      } else if (e.key === 'ArrowLeft' && products.length > 1) {
        const prevIdx = (activeIndex - 1 + products.length) % products.length;
        onSelectProductId(products[prevIdx].id);
      }
    };

    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [product, activeIndex, products, onSelectProductId, onClose]);

  if (!product) return null;

  const allPhotos = [product.mainImage, ...product.extraImages].filter(Boolean);
  const currentPhoto = allPhotos[photoIdx] ?? product.mainImage;

  const goPrevProduct = () => {
    if (products.length <= 1) return;
    const prevIdx = (activeIndex - 1 + products.length) % products.length;
    onSelectProductId(products[prevIdx].id);
  };

  const goNextProduct = () => {
    if (products.length <= 1) return;
    const nextIdx = (activeIndex + 1) % products.length;
    onSelectProductId(products[nextIdx].id);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(diff) > 45) {
      if (diff < 0) goNextProduct();
      else goPrevProduct();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex flex-col justify-between p-3 sm:p-6"
      onClick={onClose}
    >
      {/* Top close bar */}
      <div
        className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="text-xs sm:text-sm text-white/75 font-medium">
          {products.length > 1 ? `${activeIndex + 1} / ${products.length}` : ''}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close viewer"
          className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Main Image + Prev/Next Product Navigation */}
      <div
        className="relative flex-1 max-w-5xl w-full mx-auto flex items-center justify-center my-2 min-h-0"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {products.length > 1 && (
          <button
            type="button"
            onClick={goPrevProduct}
            aria-label="Previous product"
            className="absolute left-1 sm:left-3 z-10 w-11 h-11 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        <img
          src={currentPhoto}
          alt={product.name}
          className={`max-h-[60vh] sm:max-h-[66vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl ${
            product.inStock ? '' : 'opacity-65'
          }`}
        />

        {products.length > 1 && (
          <button
            type="button"
            onClick={goNextProduct}
            aria-label="Next product"
            className="absolute right-1 sm:right-3 z-10 w-11 h-11 rounded-full bg-white/20 hover:bg-white/35 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* Bottom thumbnails + Product Info + WhatsApp CTA */}
      <div
        className="max-w-3xl w-full mx-auto bg-white rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {allPhotos.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {allPhotos.map((src, idx) => (
              <button
                key={`${product.id}-thumb-${idx}`}
                type="button"
                onClick={() => setPhotoIdx(idx)}
                aria-label={`View photo ${idx + 1} of ${product.name}`}
                className={`w-14 h-14 rounded-xl overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                  idx === photoIdx ? 'border-[#8B5E3C] scale-105' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="text-[#8B5E3C]">{product.category}</span>
              <span
                className={`px-2 py-0.5 rounded-md ${
                  product.inStock
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-neutral-100 text-neutral-600 border border-neutral-200'
                }`}
              >
                {product.inStock ? 'In stock' : 'Out of stock'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#222222] leading-snug">
              {product.name}
            </h2>
            {product.description && (
              <p className="text-xs sm:text-sm text-[#222222]/75 leading-relaxed">
                {product.description}
              </p>
            )}
          </div>

          {product.inStock ? (
            <a
              href={buildProductWhatsAppUrl(product.name)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
            >
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <span>Order on WhatsApp</span>
            </a>
          ) : (
            <span className="min-h-[48px] px-5 py-3 rounded-xl bg-neutral-100 text-neutral-600 text-sm font-semibold inline-flex items-center justify-center shrink-0">
              Out of stock
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
