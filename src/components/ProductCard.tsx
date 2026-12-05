import React, { useState } from 'react';
import type { Product } from '../types';
import { buildProductWhatsAppUrl, isProductNew } from '../utils/catalogLogic';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductCardProps {
  product: Product;
  onOpenLightbox: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onOpenLightbox }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const showNewBadge = product.inStock && isProductNew(product.createdAt);

  return (
    <article className="group bg-white rounded-2xl shadow-sm hover:shadow-md transition-shadow duration-200 border border-[#8B5E3C]/10 overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => onOpenLightbox(product)}
        aria-label={`View ${product.name}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-[#F2ECE3] text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[#8B5E3C]"
      >
        {!imageLoaded && !imageError && (
          <div className="absolute inset-0 bg-[#EDE4D8] animate-pulse" aria-hidden="true" />
        )}

        {imageError ? (
          <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-xs font-medium text-[#222222]/50">
            Photo unavailable
          </div>
        ) : (
          <img
            src={product.mainImage}
            alt={product.name}
            loading="lazy"
            decoding="async"
            onLoad={() => setImageLoaded(true)}
            onError={() => {
              setImageLoaded(true);
              setImageError(true);
            }}
            className={`w-full h-full object-cover transition-all duration-300 ${
              imageLoaded ? 'opacity-100' : 'opacity-0'
            } ${
              product.inStock
                ? 'group-hover:scale-105'
                : 'opacity-45 grayscale-[30%]'
            }`}
          />
        )}

        {showNewBadge && (
          <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-[#8B5E3C] text-white text-[11px] font-semibold tracking-wide shadow-xs">
            New
          </span>
        )}
      </button>

      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] font-semibold">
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

          <h3 className="text-sm sm:text-base font-semibold text-[#222222] leading-snug line-clamp-2">
            {product.name}
          </h3>

          {product.description && (
            <p className="text-xs text-[#222222]/70 leading-relaxed line-clamp-2">
              {product.description}
            </p>
          )}
        </div>

        {product.inStock ? (
          <a
            href={buildProductWhatsAppUrl(product.name)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[48px] px-2 sm:px-3 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-[11px] sm:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-[#222222]"
          >
            <WhatsAppIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Order on WhatsApp</span>
          </a>
        ) : (
          <div className="w-full min-h-[48px] px-3 py-2.5 rounded-xl bg-neutral-100 text-neutral-600 text-xs sm:text-sm font-semibold flex items-center justify-center select-none">
            Out of stock
          </div>
        )}
      </div>
    </article>
  );
};
