export type ProductCategory =
  | 'Bed'
  | 'Door'
  | 'Table'
  | 'Chair'
  | 'Wardrobe'
  | 'Dressing Table'
  | 'Dining Set'
  | 'Sofa'
  | 'Mattress'
  | 'Foam'
  | 'Other';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  mainImage: string;
  extraImages: string[];
  inStock: boolean;
  hidden: boolean;
  sortOrder: number;
  createdAt: number;
}

export interface OwnerSettings {
  pin: string;
  failedAttempts: number;
  lockedUntil: number;
  seeded: boolean;
  logoImage?: string;
}

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  products: Product[];
}
