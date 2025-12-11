import { MigrationInterface, QueryRunner } from "typeorm";

export class AddStoreIdToListings1765370600000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add storeId column if it doesn't exist
        await queryRunner.query(`
            DO $$ 
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.columns 
                    WHERE table_name = 'listings' AND column_name = 'storeId'
                ) THEN
                    ALTER TABLE "listings" ADD COLUMN "storeId" uuid;
                END IF;
            END $$;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN IF EXISTS "storeId"`);
    }
}
