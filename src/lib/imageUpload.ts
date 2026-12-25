import { supabase } from './supabase';

const BUCKET_NAME = 'product-images';

export async function uploadImage(file: File): Promise<string | null> {
  try {
    const ext = file.name.split('.').pop() || 'webp';
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const filePath = `products/${fileName}`;

    // Upload directly to the existing public bucket without calling listBuckets()
    // (listBuckets() returns [] under anon/publishable key due to RLS even when the bucket exists)
    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, file, {
        cacheControl: '31536000',
        contentType: file.type || 'image/webp',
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
