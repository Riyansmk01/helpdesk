import fs from 'fs';
import path from 'path';

const dbUrl = process.env.DATABASE_URL || '';
const schemaPath = path.resolve('prisma', 'schema.prisma');
const current = fs.readFileSync(schemaPath, 'utf8');

if (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) {
  const updated = current.replace('provider = "sqlite"', 'provider = "postgresql"');
  if (updated !== current) {
    fs.writeFileSync(schemaPath, updated, 'utf8');
    console.log('Prisma schema switched to postgresql for deployment.');
  }
} else if (process.env.VERCEL) {
  console.warn(
    'WARNING: DATABASE_URL is not set to postgresql:// on Vercel; switching schema to postgresql for generate, but runtime DB calls require DATABASE_URL.'
  );
  const updated = current.replace('provider = "sqlite"', 'provider = "postgresql"');
  if (updated !== current) {
    fs.writeFileSync(schemaPath, updated, 'utf8');
  }
}
