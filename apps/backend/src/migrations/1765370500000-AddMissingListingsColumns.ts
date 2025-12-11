import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMissingListingsColumns1765370500000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check and add storeId column
        const storeIdExists = await queryRunner.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='listings' AND column_name='storeId'
        `);
        
        if (storeIdExists.length === 0) {
            await queryRunner.query(`ALTER TABLE "listings" ADD COLUMN "storeId" uuid`);
        }

        // Check and add other missing columns from the optimization system
        const columns = [
            { name: 'currentVersionId', type: 'character varying' },
            { name: 'publishStatus', type: 'character varying', default: "'draft'" },
            { name: 'healthState', type: 'character varying', default: "'healthy'" },
            { name: 'healthScore', type: 'double precision', default: '100' },
            { name: 'lastHealthCheckAt', type: 'TIMESTAMP' },
            { name: 'ebayListingId', type: 'character varying' },
            { name: 'ebayItemId', type: 'character varying' },
            { name: 'ebayOfferId', type: 'character varying' },
            { name: 'ebayInventoryItemId', type: 'character varying' },
            { name: 'ebayLastSyncedAt', type: 'TIMESTAMP' },
            { name: 'lastPriceChangeAt', type: 'TIMESTAMP' },
            { name: 'lastTitleChangeAt', type: 'TIMESTAMP' },
            { name: 'lastDescriptionChangeAt', type: 'TIMESTAMP' },
        ];

        for (const col of columns) {
            const exists = await queryRunner.query(`
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name='listings' AND column_name='${col.name}'
            `);
            
            if (exists.length === 0) {
                let sql = `ALTER TABLE "listings" ADD COLUMN "${col.name}" ${col.type}`;
                if (col.default) {
                    sql += ` DEFAULT ${col.default}`;
                }
                await queryRunner.query(sql);
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Optionally remove the columns
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "storeId"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "currentVersionId"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "publishStatus"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "healthState"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "healthScore"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "lastHealthCheckAt"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayListingId"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayItemId"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayOfferId"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayInventoryItemId"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "ebayLastSyncedAt"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "lastPriceChangeAt"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "lastTitleChangeAt"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "lastDescriptionChangeAt"`);
    }
}
