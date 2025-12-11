import { MigrationInterface, QueryRunner } from "typeorm";

export class AddVerticalTypeSupport1764938314864 implements MigrationInterface {
    name = 'AddVerticalTypeSupport1764938314864'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "listing_fitment" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "listingId" uuid NOT NULL, "year" character varying, "make" character varying, "model" character varying, "trim" character varying, "engine" character varying, "submodel" character varying, "notes" text, "isVerified" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_5deeff3acbec28ead6901910d85" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."listing_measurements_unit_enum" AS ENUM('INCHES', 'CM')`);
        await queryRunner.query(`CREATE TABLE "listing_measurements" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "listingId" uuid NOT NULL, "unit" "public"."listing_measurements_unit_enum" NOT NULL DEFAULT 'INCHES', "chest" numeric(5,2), "waist" numeric(5,2), "hips" numeric(5,2), "length" numeric(5,2), "inseam" numeric(5,2), "sleeve" numeric(5,2), "shoulders" numeric(5,2), "bust" numeric(5,2), "rise" numeric(5,2), "hem" numeric(5,2), "custom" jsonb, "notes" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "REL_6b792b996650c65c9d67801e45" UNIQUE ("listingId"), CONSTRAINT "PK_0e70d77121aaa9711ea20856fa1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."listing_specifics_source_enum" AS ENUM('EBAY_METADATA', 'AI', 'USER')`);
        await queryRunner.query(`ALTER TABLE "listing_specifics" ADD "source" "public"."listing_specifics_source_enum" NOT NULL DEFAULT 'AI'`);
        await queryRunner.query(`CREATE TYPE "public"."listings_verticaltype_enum" AS ENUM('THRIFT_CLOTHES', 'MOTOR_PARTS')`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "verticalType" "public"."listings_verticaltype_enum" NOT NULL DEFAULT 'THRIFT_CLOTHES'`);
        await queryRunner.query(`CREATE TYPE "public"."listings_ebayvalidationstatus_enum" AS ENUM('PENDING', 'VALID', 'INVALID', 'ERROR')`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "ebayValidationStatus" "public"."listings_ebayvalidationstatus_enum" NOT NULL DEFAULT 'PENDING'`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "validationErrors" jsonb`);
        await queryRunner.query(`CREATE TYPE "public"."batches_verticaltype_enum" AS ENUM('THRIFT_CLOTHES', 'MOTOR_PARTS')`);
        await queryRunner.query(`ALTER TABLE "batches" ADD "verticalType" "public"."batches_verticaltype_enum" NOT NULL DEFAULT 'THRIFT_CLOTHES'`);
        await queryRunner.query(`ALTER TABLE "listing_fitment" ADD CONSTRAINT "FK_7e4b243bae9839e5c3f4ed0defa" FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "listing_measurements" ADD CONSTRAINT "FK_6b792b996650c65c9d67801e45c" FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "listing_measurements" DROP CONSTRAINT "FK_6b792b996650c65c9d67801e45c"`);
        await queryRunner.query(`ALTER TABLE "listing_fitment" DROP CONSTRAINT "FK_7e4b243bae9839e5c3f4ed0defa"`);
        await queryRunner.query(`ALTER TABLE "batches" DROP COLUMN "verticalType"`);
        await queryRunner.query(`DROP TYPE "public"."batches_verticaltype_enum"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "validationErrors"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "ebayValidationStatus"`);
        await queryRunner.query(`DROP TYPE "public"."listings_ebayvalidationstatus_enum"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "verticalType"`);
        await queryRunner.query(`DROP TYPE "public"."listings_verticaltype_enum"`);
        await queryRunner.query(`ALTER TABLE "listing_specifics" DROP COLUMN "source"`);
        await queryRunner.query(`DROP TYPE "public"."listing_specifics_source_enum"`);
        await queryRunner.query(`DROP TABLE "listing_measurements"`);
        await queryRunner.query(`DROP TYPE "public"."listing_measurements_unit_enum"`);
        await queryRunner.query(`DROP TABLE "listing_fitment"`);
    }

}
