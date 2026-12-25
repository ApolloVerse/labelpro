import { createContext } from 'react';
import type { Product } from '../types';

export interface Observation {
  id: string;
  text: string;
  timestamp: number;
  date: string;
}

export interface ProductContextType {
  products: Product[];
  isLoading: boolean;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateProduct: (id: string, product: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  importProducts: (products: Product[]) => Promise<void>;
  clearProducts: () => Promise<void>;
  isOnline: boolean;
  syncData: () => Promise<void>;
  isDeveloper: boolean;
  loginAsDeveloper: (password: string) => Promise<boolean>;
  logoutDeveloper: () => Promise<void>;
  syncPendingImages: () => Promise<{ success: number; failed: number }>;
}

export const ProductContext = createContext<ProductContextType | undefined>(undefined);
