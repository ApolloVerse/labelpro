import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dnmlpmwjvbnpgrxwimvp.supabase.co';
const supabaseAnonKey = 'sb_publishable_C32nMmu0OZdzKfSJo384UQ_UFJpfsoN';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 1. Check if we can read from the table
console.log('--- Testing read ---');
const { data: readData, error: readError } = await supabase
  .from('products')
  .select('id, name')
  .limit(3);

if (readError) {
  console.error('READ ERROR:', readError);
} else {
  console.log('Read OK. Count:', readData?.length, 'Sample:', readData?.[0]);
}

// 2. Check table columns by reading one full row
console.log('\n--- Checking columns ---');
const { data: fullRow, error: fullError } = await supabase
  .from('products')
  .select('*')
  .limit(1);

if (fullError) {
  console.error('FULL ROW ERROR:', fullError);
} else if (fullRow && fullRow.length > 0) {
  const cols = Object.keys(fullRow[0]);
  console.log('Table columns:', cols);
  // Show sample values (truncate image)
  const sample = { ...fullRow[0] };
  if (sample.image) sample.image = sample.image.substring(0, 40) + '...';
  if (sample.observations) sample.observations = `[${(sample.observations || []).length} items]`;
  console.log('Sample row:', sample);
} else {
  console.log('Table is empty');
}

// 3. Try a test upsert with a minimal product
console.log('\n--- Testing upsert ---');
const testProduct = {
  id: 'test-diagnostic-' + Date.now(),
  name: 'TEST_DIAGNOSTIC',
  speed: '100',
  repetition: '50',
  perimeter: '999',
  cut: '-100',
  chagrim: 'SIM',
  paperType: 'COUCHÊ',
  image: '',
  observations: [{ id: 'obs-1', text: 'TEST', timestamp: Date.now(), date: '02/06/26' }],
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

const { data: upsertData, error: upsertError } = await supabase
  .from('products')
  .upsert([testProduct], { onConflict: 'id' })
  .select();

if (upsertError) {
  console.error('UPSERT ERROR:', JSON.stringify(upsertError, null, 2));
} else {
  console.log('Upsert OK:', upsertData?.[0]?.id);
  // Clean up
  await supabase.from('products').delete().eq('id', testProduct.id);
  console.log('Cleaned up test product');
}
