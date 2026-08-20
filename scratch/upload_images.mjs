import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const supabaseUrl = 'https://dnmlpmwjvbnpgrxwimvp.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRubWxwbXdqdmJucGdyeHdpbXZwIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzExMjg5MSwiZXhwIjoyMDg4Njg4ODkxfQ.NeQCme5vGOnSZ2PtQx3YHbahKIw3SChMLewC5P4ieL4';
const BUCKET_NAME = 'product-images';

const supabase = createClient(supabaseUrl, serviceKey);

function b64ToBuffer(dataUrl) {
  const parts = dataUrl.split(',');
  const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/webp';
  const b64 = parts[1];
  return { buffer: Buffer.from(b64, 'base64'), mime };
}

async function run() {
  console.log('1. Checking bucket...');
  const { data: buckets } = await supabase.storage.listBuckets();
  const exists = buckets?.some(b => b.name === BUCKET_NAME);
  
  if (!exists) {
    console.log('Creating bucket product-images...');
    const { error } = await supabase.storage.createBucket(BUCKET_NAME, {
      public: true,
      fileSizeLimit: 2048 * 1024,
      allowedMimeTypes: ['image/webp', 'image/jpeg', 'image/png']
    });
    if (error) {
      console.error('Failed to create bucket:', error.message);
      return;
    }
    console.log('Bucket created successfully!');
  } else {
    console.log('Bucket already exists.');
  }

  console.log('2. Reading backup file...');
  const backupPath = path.resolve('apollo-v2.4.6-backup-2026-06-02.json');
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf-8'));
  
  const toUpload = backup.filter(p => p.image && p.image.startsWith('data:image'));
  console.log(`Found ${toUpload.length} products with base64 images to upload.`);

  let success = 0;
  for (const p of toUpload) {
    try {
      const { buffer, mime } = b64ToBuffer(p.image);
      const ext = mime.split('/')[1] || 'webp';
      const fileName = `products/${crypto.randomUUID()}.${ext}`;
      
      console.log(`Uploading image for ${p.name}...`);
      const { error: uploadError } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(fileName, buffer, { contentType: mime, upsert: true });
        
      if (uploadError) {
        console.error('Upload error:', uploadError.message);
        continue;
      }
      
      const { data: publicUrlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(fileName);
      const publicUrl = publicUrlData.publicUrl;
      
      console.log(`Updating DB for ${p.name} with URL...`);
      const { error: dbError } = await supabase.from('products').update({ image: publicUrl, updatedAt: Date.now() }).eq('id', p.id);
      
      if (dbError) {
        console.error('DB update error:', dbError.message);
      } else {
        success++;
      }
    } catch (e) {
      console.error(`Exception on ${p.name}:`, e.message);
    }
  }
  
  console.log(`Done! Successfully processed ${success}/${toUpload.length} images.`);
}

run();
