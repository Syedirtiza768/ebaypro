import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1765049445305 implements MigrationInterface {
    name = 'InitialSchema1765049445305'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`COMMENT ON COLUMN "listings"."extraItemSpecifics" IS NULL`);
        await queryRunner.query(`COMMENT ON COLUMN "listings"."compatibleVehicles" IS NULL`);
        await queryRunner.query(`COMMENT ON COLUMN "listings"."clothingMeasurements" IS NULL`);
        await queryRunner.query(`COMMENT ON COLUMN "listings"."batchMetadata" IS NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`COMMENT ON COLUMN "listings"."batchMetadata" IS 'General metadata for batch processing workflows'`);
        await queryRunner.query(`COMMENT ON COLUMN "listings"."clothingMeasurements" IS 'Extended clothing measurements for thrift items'`);
        await queryRunner.query(`COMMENT ON COLUMN "listings"."compatibleVehicles" IS 'Vehicle compatibility data for motor parts'`);
        await queryRunner.query(`COMMENT ON COLUMN "listings"."extraItemSpecifics" IS 'Flexible item specifics storage for future eBay requirements'`);
    }

}
