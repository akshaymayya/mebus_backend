
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({
  path: path.resolve(process.cwd(), '../../.env'),
});

const { prisma } = await import('@mebus/database');
const argon2 = await import('argon2');

const organisationSlug = process.env.DEV_SEED_ORG_SLUG || 'mebus-dev';
const email = process.env.DEV_SEED_EMAIL?.trim().toLowerCase();
const password = process.env.DEV_SEED_PASSWORD;

if (!email || !password) {
  throw new Error(
    'Set DEV_SEED_EMAIL and DEV_SEED_PASSWORD in the root .env file.',
  );
}

if (password.length < 8) {
  throw new Error('Development password must be at least 8 characters.');
}

try {
  const passwordHash = await argon2.hash(password);

  const organisation = await prisma.organisation.upsert({
    where: { slug: organisationSlug },
    update: {},
    create: {
      name: 'MEBUS Development',
      slug: organisationSlug,
      status: 'ACTIVE',
    },
  });

  const user = await prisma.user.upsert({
    where: {
      organisationId_email: {
        organisationId: organisation.id,
        email,
      },
    },
    update: {},
    create: {
      organisationId: organisation.id,
      name: 'Development Admin',
      email,
      passwordHash,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      passwordChangedAt: new Date(),
    },
  });

  console.log('Development account ready:');
  console.log('Organisation:', organisation.slug);
  console.log('User:', user.email);
  console.log('Status:', user.status);
} finally {
  await prisma.$disconnect();
}
