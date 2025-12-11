import dataSource from '../config/typeorm.config';

async function addMissingColumns() {
  try {
    await dataSource.initialize();
    console.log('Connected to database');
    
    // Add storeId column
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "storeId" uuid`);
    console.log('Ensured storeId column');

    // Add currentVersionId column (quoted camelCase)
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "currentVersionId" varchar`);
    console.log('Ensured currentVersionId column');

    // Add other optimization columns (quoted camelCase)
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "publishStatus" varchar DEFAULT 'draft'`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "healthState" varchar DEFAULT 'healthy'`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "healthScore" double precision DEFAULT 100`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "lastHealthCheckAt" timestamp`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayListingId" varchar`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayItemId" varchar`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayOfferId" varchar`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayInventoryItemId" varchar`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "ebayLastSyncedAt" timestamp`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "lastPriceChangeAt" timestamp`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "lastTitleChangeAt" timestamp`);
    await dataSource.query(`ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "lastDescriptionChangeAt" timestamp`);

    console.log('All optimization columns ensured.');
    
    await dataSource.destroy();
    console.log('Done!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

addMissingColumns();
