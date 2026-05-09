import { createClient } from '@supabase/supabase-js';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) env[match[1]] = match[2];
});

const supabaseUrl = env['VITE_SUPABASE_URL'];
const supabaseKey = env['VITE_SUPABASE_ANON_KEY'];
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log("Wiping attendance...");
  await supabase.from('attendance').delete().neq('id', 0);
  console.log("Wiping sessions...");
  await supabase.from('sessions').delete().neq('id', 0);
  console.log("Wiping materials...");
  await supabase.from('materials').delete().neq('id', 0);
  console.log("Wiping logs...");
  await supabase.from('import_log').delete().neq('id', 0);
  console.log("Database reset successfully!");
}
run();
