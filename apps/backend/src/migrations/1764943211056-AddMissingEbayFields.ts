import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMissingEbayFields1764943211056 implements MigrationInterface {
    name = 'AddMissingEbayFields1764943211056'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "listings" ADD "country" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "itemLocation" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "storeCategory" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "restockingFee" numeric(10,2)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "restockingFee"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "storeCategory"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "itemLocation"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "country"`);
    }

}
