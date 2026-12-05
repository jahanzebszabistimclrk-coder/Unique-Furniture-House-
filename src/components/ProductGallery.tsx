import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { Product } from '../types';
import {
  buildGeneralWhatsAppUrl,
  type CategoryFilter,
  filterVisibleProducts,
  PRODUCT_CATEGORIES,
} from '../utils/catalogLogic';
import { ProductCard } from './ProductCard';
import { ProductLightbox } from './ProductLightbox';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductGalleryProps {
  products: Product[];
  loading: boolean;
}

const CATEGORY_TABS: CategoryFilter[] = ['All', ...PRODUCT_CATEGORIES];

export const ProductGallery: React.FC<ProductGalleryProps> = ({ products, loading }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');
  const [lightboxProductId, setLightboxProductId] = useState<string | null>(null);

  const visibleCatalogCount = useMemo(
    () => products.filter((p) => !p.hidden).length,
    [products]
  );

  const filteredProducts = useMemo(
    () => filterVisibleProducts(products, searchQuery, selectedCategory),
    [products, searchQuery, selectedCategory]
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <h2 className="text-2xl sm:text-3xl font-bold text-[#8B5E3C]">Our Products</h2>

        <div className="relative w-full sm:w-80">
          <Search
            className="w-4 h-4 text-[#222222]/50 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products..."
            aria-label="Search products by name"
            className="w-full min-h-[48px] pl-10 pr-10 py-2.5 bg-white border border-[#8B5E3C]/25 rounded-xl text-sm text-[#222222] placeholder:text-[#222222]/50 focus:outline-none focus:border-[#8B5E3C]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#222222]/60 hover:text-[#222222] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter */}
      <div
        role="tablist"
        aria-label="Filter products by category"
        className="flex items-center gap-2 overflow-x-auto pb-2 mb-6"
      >
        {CATEGORY_TABS.map((category) => {
          const isActive = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedCategory(category)}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-[#8B5E3C] text-white shadow-xs'
                  : 'bg-white border border-[#8B5E3C]/20 text-[#222222] hover:border-[#8B5E3C]/50'
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-[#8B5E3C]/10 overflow-hidden"
            >
              <div className="aspect-[4/5] bg-[#EDE4D8] animate-pulse" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-[#EDE4D8] rounded animate-pulse w-3/4" />
                <div className="h-12 bg-[#EDE4D8] rounded-xl animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleCatalogCount === 0 ? (
        <div className="bg-white rounded-2xl border border-[#8B5E3C]/15 p-8 sm:p-12 text-center shadow-sm max-w-xl mx-auto">
          <p className="text-base sm:text-lg font-semibold text-[#222222]">
            Products coming soon. Message us on WhatsApp.
          </p>
          <a
            href={buildGeneralWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 min-h-[48px] px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <WhatsAppIcon className="w-5 h-5 shrink-0" />
            <span>Message on WhatsApp</span>
          </a>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#8B5E3C]/15 p-8 sm:p-12 text-center shadow-sm max-w-xl mx-auto">
          <p className="text-base sm:text-lg font-semibold text-[#222222]">
            No product found. Ask us on WhatsApp.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <a
              href={buildGeneralWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] px-6 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe5b] text-[#082914] text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <span>Ask on WhatsApp</span>
            </a>
            {(searchQuery || selectedCategory !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('All');
                }}
                className="min-h-[48px] px-5 py-3 rounded-xl border border-[#8B5E3C]/30 text-sm font-semibold text-[#8B5E3C] hover:bg-[#8B5E3C]/10 cursor-pointer"
              >
                Show All
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpenLightbox={(p) => setLightboxProductId(p.id)}
            />
          ))}
        </div>
      )}

      <ProductLightbox
        products={filteredProducts}
        activeProductId={lightboxProductId}
        onSelectProductId={setLightboxProductId}
        onClose={() => setLightboxProductId(null)}
      />
    </section>
  );
};
