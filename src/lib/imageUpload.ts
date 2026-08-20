import { supabase } from './supabase';

const BUCKET_NAME = 'product-images';

async function ensureBucketExists(): Promise<boolean> {
  try {
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    if (listError) {
      console.warn('Storage listBuckets failed:', listError.message);
      return false;
    }
    const exists = buckets?.some(b => b.name === BUCKET_NAME);
    if (!exists) {
      const { error } = await supabase.storage.createBucket(BUCKET_NAME, {
        public: true,
        fileSizeLimit: 512 * 1024,
        allowedMimeTypes: ['image/webp', 'image/jpeg', 'image/png'],
      });
      if (error) {
        console.warn('Storage createBucket failed:', error.message);
        return false;
      }
    }
    return true;
  } catch (e) {
    console.warn('Storage ensureBucketExists error:', e);
    return false;
  }
}

export async function uploadImage(file: File): Promise<string | null> {
  try {
    const ok = await ensureBucketExists();
    if (!ok) return null;

    const ext = file.name.split('.').pop() || 'webp';
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const filePath = `products/${fileName}`;

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        cacheControl: '31536000',
        upsert: false,
      });

    if (error) {
      console.warn('Upload error:', error.message);
      return null;
    }

    const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
    return data?.publicUrl ?? null;
  } catch (e) {
    console.warn('Upload exception:', e);
    return null;
  }
}

export async function deleteImage(url: string): Promise<void> {
  try {
    if (!url.startsWith('http')) return;
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split(`/object/public/${BUCKET_NAME}/`);
    if (pathParts.length === 2) {
      const filePath = decodeURIComponent(pathParts[1]);
      await supabase.storage.from(BUCKET_NAME).remove([filePath]);
    }
  } catch {
    // silently ignore
  }
}
