import fs from 'fs';
import path from 'path';

const dbUrl = process.env.DATABASE_URL || '';
if (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) {
  const schemaPath = path.resolve('prisma', 'schema.prisma');
  const current = fs.readFileSync(schemaPath, 'utf8');
  const updated = current.replace('provider = "sqlite"', 'provider = "postgresql"');
  if (updated !== current) {
    fs.writeFileSync(schemaPath, updated, 'utf8');
    console.log('Prisma schema switched to postgresql for deployment.');
  }
}
