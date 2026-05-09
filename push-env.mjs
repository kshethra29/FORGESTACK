import { spawn } from 'child_process';
import fs from 'fs';

const envFile = fs.readFileSync('.env.local', 'utf8');
const env = {};
envFile.split('\n').forEach(line => {
  const match = line.match(/^([^=]+)=(.*)$/);
  if (match) {
    env[match[1]] = match[2].trim();
  }
});

async function addEnv(key, value) {
  return new Promise((resolve, reject) => {
    console.log(`Pushing ${key}...`);
    const child = spawn('npx', ['vercel@33', 'env', 'add', key, 'production', 'preview', 'development'], { shell: true, stdio: ['pipe', 'inherit', 'inherit'] });
    
    child.stdin.write(value);
    child.stdin.end();
    
    child.on('close', (code) => {
      if (code === 0) {
        console.log(`Successfully added ${key}`);
        resolve();
      } else {
        console.error(`Failed to add ${key}`);
        resolve(); // Continue even if one fails
      }
    });
  });
}

async function run() {
  for (const [key, value] of Object.entries(env)) {
    if (value) {
      await addEnv(key, value);
    }
  }
  console.log('Finished pushing environment variables!');
}

run();
