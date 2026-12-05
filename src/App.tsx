import React, { lazy, Suspense, useEffect, useState } from 'react';
import type { OwnerSettings, Product } from './types';
import { DEFAULT_PIN } from './utils/catalogLogic';
import {
  loadCatalogData,
  saveOwnerSettings,
  saveProductsList,
} from './utils/catalogStore';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar } from './components/TopBar';
import { HeroSection } from './components/HeroSection';
import { ProductGallery } from './components/ProductGallery';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';

const OwnerPanel = lazy(() =>
  import('./components/owner/OwnerPanel').then((mod) => ({ default: mod.OwnerPanel }))
);

function isOwnerHashRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.toLowerCase();
  return hash === '#/owner' || hash.startsWith('#/owner/');
}

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<OwnerSettings>({
    pin: DEFAULT_PIN,
    failedAttempts: 0,
    lockedUntil: 0,
    seeded: false,
  });
  const [loading, setLoading] = useState(true);
  const [ownerRoute, setOwnerRoute] = useState<boolean>(isOwnerHashRoute);

  useEffect(() => {
    let active = true;
    loadCatalogData()
      .then((data) => {
        if (!active) return;
        setProducts(data.products);
        setSettings(data.settings);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      setOwnerRoute(isOwnerHashRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleUpdateProducts = async (nextProducts: Product[]) => {
    const saved = await saveProductsList(nextProducts);
    setProducts(saved);
  };

  const handleUpdateSettings = async (nextSettings: OwnerSettings) => {
    const saved = await saveOwnerSettings(nextSettings);
    setSettings(saved);
  };

  if (ownerRoute) {
    return (
      <ErrorBoundary>
        <Suspense
          fallback={
            <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center text-sm font-medium text-[#222222]/70">
              Loading Owner Panel...
            </div>
          }
        >
          <OwnerPanel
            products={products}
            settings={settings}
            onUpdateProducts={handleUpdateProducts}
            onUpdateSettings={handleUpdateSettings}
          />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#222222]">
        <TopBar logoImage={settings.logoImage} />
        <main className="flex-1">
          <HeroSection />
          <ProductGallery products={products} loading={loading} />
        </main>
        <Footer />
        <FloatingWhatsApp />
      </div>
    </ErrorBoundary>
  );
}
