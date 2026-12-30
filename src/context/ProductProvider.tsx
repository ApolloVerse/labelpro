import React, { useState, useEffect } from 'react';
import type { Product } from '../types';
import { supabase } from '../lib/supabase';
import { uploadImage, deleteImage } from '../lib/imageUpload';
import { ProductContext } from './ProductContext';

function sortByDate(list: Product[]): Product[] {
  return [...list].sort((a, b) => {
    const diff = (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    if (diff !== 0) return diff;
    return (a.name || '').localeCompare(b.name || '');
  });
}

function normalizeTimestamp(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const t = new Date(val).getTime();
    if (!isNaN(t)) return t;
  }
  return Date.now();
}

function normalizeProduct(p: Record<string, unknown>): Product {
  const obsRaw = Array.isArray(p.observations) ? p.observations : [];
  let meta: any = {};
  
  const cleanObs = obsRaw.map(obs => {
    if (typeof obs === 'string') return { id: crypto.randomUUID(), text: obs, timestamp: Date.now(), date: '' };
    const o = obs as any;
    if (o.id === 'SYS_METADATA') {
      try { meta = JSON.parse(o.text); } catch(e){}
      return null;
    }
    return o;
  }).filter(Boolean);

  return {
    id: (p.id as string) || crypto.randomUUID(),
    name: (p.name as string) || '',
    speed: (p.speed as string) || '',
    repetition: (p.repetition as string) || '',
    perimeter: (p.perimeter as string) || '',
    cut: (p.cut as string) || '',
    chagrim: (p.chagrim as string) || '',
    paperType: (p.paperType as string) || '',
    image: (p.image as string) || '',
    updatedAt: normalizeTimestamp(p.updatedAt),
    createdAt: normalizeTimestamp(p.createdAt),
    observations: cleanObs,
    ...meta
  } as Product;
}

const ADMIN_EMAIL = 'linobotelho2020@gmail.com';
const KNIFE_HISTORY_ID = '00000000-0000-0000-0000-00000000faca';

// Sanitize a product object for public 'products' table.
// IMPORTANT: Private user comments are stored ONLY in 'product_observations' (RLS-protected).
// Only SYS_METADATA (angles, sensor light, speeds, cutHistory) stays in public 'products.observations'.
function sanitizeForDb(product: Partial<Product>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  const allowedKeys = ['id', 'name', 'speed', 'repetition', 'perimeter', 'cut', 'chagrim', 'paperType', 'image', 'createdAt', 'updatedAt'];
  for (const key of allowedKeys) {
    if (key in product) {
      clean[key] = product[key as keyof Product];
    }
  }

  const meta = {
    nominalSpeed: product.nominalSpeed,
    maxSpeed: product.maxSpeed,
    alignment: product.alignment,
    alignmentAngle: product.alignmentAngle,
    cutHistory: product.cutHistory,
    cutSensorLight: product.cutSensorLight,
    paperWidth: product.paperWidth
  };
  Object.keys(meta).forEach(key => (meta as any)[key] === undefined && delete (meta as any)[key]);

  if (Object.keys(meta).length > 0) {
    clean.observations = [{ id: 'SYS_METADATA', text: JSON.stringify(meta), timestamp: Date.now(), date: '' }];
  } else if ('observations' in product || 'nominalSpeed' in product || 'alignment' in product || 'alignmentAngle' in product || 'cutSensorLight' in product || 'paperWidth' in product) {
    clean.observations = [];
  }

  // Never send base64 images to the DB (too large for Supabase row limit)
  if (typeof clean.image === 'string' && (clean.image as string).startsWith('data:image')) {
    clean.image = '';
  }
  return clean;
}

function stripPrivateObservations(obs: Product['observations']): Product['observations'] {
  if (!Array.isArray(obs)) return [];
  return obs.filter(o => o && o.id !== 'SYS_METADATA');
}

function b64ToBlob(dataUrl: string): File | null {
  try {
    const parts = dataUrl.split(',');
    const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/webp';
    const b64 = parts[1];
    const byteChars = atob(b64);
    const byteArr = new Uint8Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) byteArr[i] = byteChars.charCodeAt(i);
    const blob = new Blob([byteArr], { type: mime });
    return new File([blob], 'image.webp', { type: 'image/webp' });
  } catch {
    return null;
  }
}

export function ProductProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem('factory-app-products-v2');
      return saved ? sortByDate(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });

  const [isLoading, setIsLoading] = useState(true);

  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    try {
      return (localStorage.getItem('app-theme') as 'light' | 'dark') || 'light';
    } catch {
      return 'light';
    }
  });

  const [isDeveloper, setIsDeveloper] = useState(false);

  // Real Supabase Auth session listener (replaces old frontend hash lock)
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      const isAdmin = session?.user?.email?.toLowerCase() === ADMIN_EMAIL;
      setIsDeveloper(isAdmin);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const isAdmin = session?.user?.email?.toLowerCase() === ADMIN_EMAIL;
      setIsDeveloper(isAdmin);
      if (!isAdmin) {
        try { localStorage.removeItem('apollo_knife_history_v1'); } catch { /* ignore */ }
      }
      // Refresh data when auth state changes so private observations load/clear immediately
      void syncData();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginAsDeveloper = async (password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: ADMIN_EMAIL,
        password,
      });
      if (error || !data.session) {
        setIsDeveloper(false);
        return false;
      }
      const isAdmin = data.session.user?.email?.toLowerCase() === ADMIN_EMAIL;
      setIsDeveloper(isAdmin);
      if (isAdmin) {
        await syncData();
      }
      return isAdmin;
    } catch {
      setIsDeveloper(false);
      return false;
    }
  };

  const logoutDeveloper = async () => {
    try {
      await supabase.auth.signOut();
    } catch { /* ignore */ }
    setIsDeveloper(false);
    try { localStorage.removeItem('apollo_knife_history_v1'); } catch { /* ignore */ }
    setProducts(prev => {
      const cleared = prev.map(p => ({ ...p, observations: [] }));
      saveToLocal(cleared);
      return cleared;
    });
  };

  const setTheme = (newTheme: 'light' | 'dark') => {
    setThemeState(newTheme);
    localStorage.setItem('app-theme', newTheme);
  };

  const saveToLocal = (data: Product[]) => {
    try {
      localStorage.setItem('factory-app-products-v2', JSON.stringify(data));
    } catch {
      try { localStorage.removeItem('factory-app-products-v2'); } catch { /* ignore */ }
    }
  };

  // Try to upload image to Supabase Storage. If it fails, return the original base64.
  async function tryUploadImage(base64Data: string): Promise<string> {
    if (!base64Data || !base64Data.startsWith('data:image')) {
      return base64Data;
    }

    const file = b64ToBlob(base64Data);
    if (!file) return base64Data;

    try {
      const uploadedUrl = await uploadImage(file);
      if (uploadedUrl) {
        return uploadedUrl;
      }
    } catch (e) {
      console.warn('Image upload failed, keeping base64:', e);
    }

    return base64Data;
  }

  const syncData = async (): Promise<void> => {
    if (!navigator.onLine) {
      setIsLoading(false);
      return;
    }

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const isAdmin = sessionData?.session?.user?.email?.toLowerCase() === ADMIN_EMAIL;

      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('updatedAt', { ascending: false });

      if (!error && data) {
        // Load private observations ONLY when authenticated as admin (enforced by RLS on Supabase too)
        const privateObsMap = new Map<string, Product['observations']>();
        if (isAdmin) {
          const { data: obsData, error: obsError } = await supabase
            .from('product_observations')
            .select('product_id, observations');
          if (!obsError && obsData) {
            for (const row of obsData) {
              privateObsMap.set(
                row.product_id as string,
                Array.isArray(row.observations) ? row.observations : []
              );
            }
          }
        }

        // Read local cache to preserve base64 images that are stripped from Supabase
        let localCache: Product[] = [];
        try {
          const saved = localStorage.getItem('factory-app-products-v2');
          localCache = saved ? JSON.parse(saved) : [];
        } catch { /* ignore */ }

        const pendingLocalUploads: { id: string; base64: string }[] = [];

        const normalized = data
          .filter(p => {
            const rec = p as Record<string, unknown>;
            return rec.id !== KNIFE_HISTORY_ID && rec.name !== '__APOLLO_KNIFE_HISTORY__';
          })
          .map(p => {
          const norm = normalizeProduct(p as Record<string, unknown>);
          // Merge private observations for admin; always empty for visitors
          norm.observations = isAdmin ? (privateObsMap.get(norm.id) || []) : [];
          // If Supabase has no image, keep the local base64 image and queue it for automatic upload
          if (!norm.image) {
            const local = localCache.find(lp => lp.id === norm.id);
            if (local?.image) {
              norm.image = local.image;
              if (local.image.startsWith('data:image') && isAdmin) {
                pendingLocalUploads.push({ id: norm.id, base64: local.image });
              }
            }
          }
          return norm;
        });
        const sorted = sortByDate(normalized);
        setProducts(sorted);
        saveToLocal(sorted);
        setIsOnline(true);

        // Automatically upload any local base64 photos that were previously trapped on this device
        if (pendingLocalUploads.length > 0) {
          void (async () => {
            let anyUpdated = false;
            const updatedProducts = [...sorted];
            for (const item of pendingLocalUploads) {
              try {
                const uploadedUrl = await tryUploadImage(item.base64);
                if (uploadedUrl && uploadedUrl.startsWith('http')) {
                  const { error: imgErr } = await supabase
                    .from('products')
                    .update({ image: uploadedUrl })
                    .eq('id', item.id);
                  if (!imgErr) {
                    const idx = updatedProducts.findIndex(p => p.id === item.id);
                    if (idx !== -1) {
                      updatedProducts[idx] = { ...updatedProducts[idx], image: uploadedUrl };
                      anyUpdated = true;
                    }
                  }
                }
              } catch (err) {
                console.warn('Auto-upload pending image failed:', err);
              }
            }
            if (anyUpdated) {
              setProducts(updatedProducts);
              saveToLocal(updatedProducts);
            }
          })();
        }
      } else {
        if (error) console.warn('Sync error (using local data):', error.message);
        setIsOnline(navigator.onLine);
      }
    } catch (e) {
      console.warn('Sync exception (using local data):', e);
      setIsOnline(navigator.onLine);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    syncData();

    const handleOnline = () => {
      setIsOnline(true);
      syncData();
    };
    const handleOffline = () => setIsOnline(false);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        syncData();
      }
    };
    const handleFocus = () => {
      if (navigator.onLine) syncData();
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const isSystemRow = (rec: Record<string, unknown> | undefined) =>
      rec?.id === '00000000-0000-0000-0000-00000000faca' || rec?.name === '__APOLLO_KNIFE_HISTORY__';

    const channel = supabase
      .channel('products_realtime_v2')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            if (isSystemRow(payload.new as Record<string, unknown>)) return;
            const incoming = normalizeProduct(payload.new as Record<string, unknown>);
            setProducts(prev => {
              if (prev.some(p => p.id === incoming.id)) return prev;
              const image = incoming.image || '';
              const next = sortByDate([...prev, { ...incoming, image }]);
              saveToLocal(next);
              return next;
            });
          } else if (payload.eventType === 'UPDATE') {
            if (isSystemRow(payload.new as Record<string, unknown>)) return;
            const incoming = normalizeProduct(payload.new as Record<string, unknown>);
            setProducts(prev => {
              const next = sortByDate(prev.map(p => {
                if (p.id !== incoming.id) return p;
                // CRITICAL: Supabase never stores base64 images (too large).
                // If the incoming update has no image, preserve the local base64.
                const image = incoming.image || p.image || '';
                return { ...incoming, image };
              }));
              saveToLocal(next);
              return next;
            });
          } else if (payload.eventType === 'DELETE') {
            const deletedId = (payload.old as { id: string }).id;
            setProducts(prev => {
              const next = prev.filter(p => p.id !== deletedId);
              saveToLocal(next);
              return next;
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') setIsOnline(true);
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const addProduct = async (product: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => {
    const now = Date.now();

    // Handle initial cut history
    if (product.cut) {
       const dateStr = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
       (product as any).cutHistory = [{ value: product.cut, date: dateStr, timestamp: now }];
    }

    const newProduct: Product = {
      ...product,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };

    // Optimistic local update with original image (may be base64)
    setProducts(prev => {
      const next = sortByDate([...prev, newProduct]);
      saveToLocal(next);
      return next;
    });

    // Try to upload image to Supabase Storage first
    const imageUrl = await tryUploadImage(product.image || '');
    newProduct.image = imageUrl;

    // Update local state with final image URL
    setProducts(prev => {
      const next = sortByDate(prev.map(p =>
        p.id === newProduct.id ? { ...p, image: imageUrl } : p
      ));
      saveToLocal(next);
      return next;
    });

    // Insert into Supabase: public specs in 'products', private comments in 'product_observations'
    try {
      const dbPayload = sanitizeForDb(newProduct);
      const { error } = await supabase.from('products').insert([dbPayload]);
      if (error) {
        console.warn('DB insert failed:', error.message);
      } else {
        const privateObs = stripPrivateObservations(newProduct.observations);
        await supabase.from('product_observations').upsert([{
          product_id: newProduct.id,
          observations: privateObs,
          updated_at: now,
        }], { onConflict: 'product_id' });
      }
    } catch (e) {
      console.warn('DB insert exception:', e);
    }

    // Bulk update cut for all products with same perimeter
    // REMOVED: As requested, we no longer update all products with the same perimeter.
    // We only update the specific product.
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    const product = products.find(p => p.id === id);
    if (!product) return;

    const now = Date.now();

    // Handle cutHistory
    if (updates.cut && updates.cut !== product.cut) {
       let newCutHistory = product.cutHistory || [];
       const dateStr = new Date(now).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
       newCutHistory = [{ value: updates.cut, date: dateStr, timestamp: now }, ...newCutHistory.filter(c => c.value !== updates.cut)];
       updates.cutHistory = newCutHistory;
    }

    let imageUrl = updates.image || product.image || '';
    imageUrl = await tryUploadImage(imageUrl);

    const updatedProduct = { ...product, ...updates, image: imageUrl, updatedAt: now };

    // Optimistic local update
    setProducts(prev => {
      const next = sortByDate(prev.map(p => {
        if (p.id === id) return updatedProduct;
        return p;
      }));
      saveToLocal(next);
      return next;
    });

    // Send public fields to 'products' and private comments to 'product_observations'
    try {
      const dbPayload = sanitizeForDb({ ...product, ...updates, image: imageUrl, updatedAt: now });
      const { error } = await supabase.from('products').update(dbPayload).eq('id', id);
      if (error) {
        console.warn('DB update failed:', error.message);
      } else if ('observations' in updates) {
        const privateObs = stripPrivateObservations(updates.observations);
        const { error: obsErr } = await supabase.from('product_observations').upsert([{
          product_id: id,
          observations: privateObs,
          updated_at: now,
        }], { onConflict: 'product_id' });
        if (obsErr) console.warn('DB private observations update failed:', obsErr.message);
      }
    } catch (e) {
      console.warn('DB update exception:', e);
    }

    // Delete old image from storage if replaced
    if (product.image && product.image !== imageUrl && product.image.startsWith('http')) {
      deleteImage(product.image);
    }
  };

  const deleteProduct = async (id: string) => {
    const product = products.find(p => p.id === id);

    setProducts(prev => {
      const next = prev.filter(p => p.id !== id);
      saveToLocal(next);
      return next;
    });

    try {
      if (product?.image && product.image.startsWith('http')) {
        deleteImage(product.image);
      }
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) console.warn('DB delete failed (deleted locally):', error.message);
    } catch (e) {
      console.warn('DB delete exception (deleted locally):', e);
    }
  };

  const importProducts = async (newProducts: Product[]) => {
    setIsLoading(true);
    try {
      if (newProducts.length > 0) {
        // Normalize all incoming products
        const normalizedProducts = newProducts.map(p => {
          const normalized = normalizeProduct(p as unknown as Record<string, unknown>);
          return {
            ...normalized,
            id: normalized.id || crypto.randomUUID(),
            createdAt: normalized.createdAt || Date.now(),
            updatedAt: normalized.updatedAt || normalized.createdAt || Date.now(),
          };
        });

        // Update local state
        setProducts(prev => {
          const updatedList = [...prev];
          normalizedProducts.forEach(newP => {
            const existingIndex = updatedList.findIndex(p => p.id === newP.id || (p.name && newP.name && p.name.toLowerCase() === newP.name.toLowerCase()));
            if (existingIndex !== -1) {
              updatedList[existingIndex] = { ...updatedList[existingIndex], ...newP };
            } else {
              updatedList.push(newP);
            }
          });
          const sorted = sortByDate(updatedList);
          saveToLocal(sorted);
          return sorted;
        });

        // Sanitize and upsert to Supabase in batches
        const BATCH_SIZE = 500;
        for (let i = 0; i < normalizedProducts.length; i += BATCH_SIZE) {
          const batch = normalizedProducts.slice(i, i + BATCH_SIZE);
          const dbBatch = batch.map(p => sanitizeForDb(p));
          try {
            const { error } = await supabase.from('products').upsert(dbBatch, { onConflict: 'id' });
            if (error) console.warn(`DB upsert batch ${i}-${i + batch.length} failed:`, error.message);
          } catch (e) {
            console.warn(`DB upsert batch ${i}-${i + batch.length} exception:`, e);
          }
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const clearProducts = async () => {
    const imagesToDelete = products.filter(p => p.image && p.image.startsWith('http')).map(p => p.image!);

    setProducts([]);
    saveToLocal([]);

    try {
      for (const url of imagesToDelete) {
        deleteImage(url);
      }

      const BATCH_SIZE = 1000;
      for (let offset = 0; offset < 10000; offset += BATCH_SIZE) {
        const { data, error: fetchError } = await supabase
          .from('products')
          .select('id')
          .range(offset, offset + BATCH_SIZE - 1);

        if (fetchError || !data || data.length === 0) break;

        const ids = data.map(p => p.id);
        const { error } = await supabase.from('products').delete().in('id', ids);
        if (error) {
          console.warn('DB clear error:', error.message);
          break;
        }
        if (data.length < BATCH_SIZE) break;
      }
    } catch (e) {
      console.warn('DB clear exception:', e);
    }
  };

  const syncPendingImages = async () => {
    setIsLoading(true);
    let success = 0;
    let failed = 0;
    try {
      // Find all products with a base64 image
      const productsWithLocalImages = products.filter(
        p => p.image && p.image.startsWith('data:image')
      );

      for (const product of productsWithLocalImages) {
        try {
          const uploadedUrl = await tryUploadImage(product.image!);
          if (uploadedUrl && uploadedUrl.startsWith('http')) {
            // Update local state
            setProducts(prev => {
              const next = sortByDate(prev.map(p =>
                p.id === product.id ? { ...p, image: uploadedUrl } : p
              ));
              saveToLocal(next);
              return next;
            });
            // Update Supabase
            await supabase.from('products').update({ image: uploadedUrl }).eq('id', product.id);
            success++;
          } else {
            failed++;
          }
        } catch (e) {
          console.warn('Failed to upload image for product', product.id, e);
          failed++;
        }
      }
    } finally {
      setIsLoading(false);
    }
    return { success, failed };
  };

  return (
    <ProductContext.Provider value={{
      products, isLoading, theme, setTheme, addProduct, updateProduct,
      deleteProduct, importProducts, clearProducts, isOnline, syncData,
      isDeveloper, loginAsDeveloper, logoutDeveloper, syncPendingImages
    }}>
      {children}
    </ProductContext.Provider>
  );
}
