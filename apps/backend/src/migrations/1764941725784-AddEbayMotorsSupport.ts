import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEbayMotorsSupport1764941725784 implements MigrationInterface {
    name = 'AddEbayMotorsSupport1764941725784'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "listing_media" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "listingId" uuid NOT NULL, "url" character varying(1000) NOT NULL, "type" character varying(20) NOT NULL DEFAULT 'image', "position" integer NOT NULL, "isPrimary" boolean NOT NULL DEFAULT false, "altText" character varying(255), "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_95a44b7c28e30592adad8b85e51" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "listing_fitment" ADD "driveType" character varying`);
        await queryRunner.query(`ALTER TABLE "listing_fitment" ADD "bodyType" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "upc" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "ean" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "isbn" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "brand" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "manufacturerPartNumber" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "oeOemPartNumbers" text`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "interchangePartNumbers" text`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "partType" character varying`);
        await queryRunner.query(`CREATE TYPE "public"."listings_placementonvehicle_enum" AS ENUM('Front', 'Rear', 'Left', 'Right', 'Front Left', 'Front Right', 'Rear Left', 'Rear Right', 'Upper', 'Lower', 'Center', 'Not Applicable')`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "placementOnVehicle" "public"."listings_placementonvehicle_enum"`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "warranty" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "performancePart" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "universalFitment" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "vintagePart" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "classicPart" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "material" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "finish" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "countryOfManufacture" character varying`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "customBundle" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "bundleDescription" text`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "hazmat" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "epaWarnings" text`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "prop65Warnings" text`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "coreCharge" numeric(10,2)`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "usedPartConditionNotes" text`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "bestOfferEnabled" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "bestOfferMinPrice" numeric(10,2)`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "bestOfferAutoAccept" numeric(10,2)`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "bestOfferAutoDecline" numeric(10,2)`);
        await queryRunner.query(`CREATE TYPE "public"."listings_listingformat_enum" AS ENUM('FixedPrice', 'Auction')`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "listingFormat" "public"."listings_listingformat_enum" NOT NULL DEFAULT 'FixedPrice'`);
        await queryRunner.query(`ALTER TABLE "listings" ADD "duration" integer DEFAULT '30'`);
        await queryRunner.query(`ALTER TABLE "listing_media" ADD CONSTRAINT "FK_6d33684e28267a4747d248b161b" FOREIGN KEY ("listingId") REFERENCES "listings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "listing_media" DROP CONSTRAINT "FK_6d33684e28267a4747d248b161b"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "duration"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "listingFormat"`);
        await queryRunner.query(`DROP TYPE "public"."listings_listingformat_enum"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "bestOfferAutoDecline"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "bestOfferAutoAccept"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "bestOfferMinPrice"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "bestOfferEnabled"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "usedPartConditionNotes"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "coreCharge"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "prop65Warnings"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "epaWarnings"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "hazmat"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "bundleDescription"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "customBundle"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "countryOfManufacture"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "finish"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "material"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "classicPart"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "vintagePart"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "universalFitment"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "performancePart"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "warranty"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "placementOnVehicle"`);
        await queryRunner.query(`DROP TYPE "public"."listings_placementonvehicle_enum"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "partType"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "interchangePartNumbers"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "oeOemPartNumbers"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "manufacturerPartNumber"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "brand"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "isbn"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "ean"`);
        await queryRunner.query(`ALTER TABLE "listings" DROP COLUMN "upc"`);
        await queryRunner.query(`ALTER TABLE "listing_fitment" DROP COLUMN "bodyType"`);
        await queryRunner.query(`ALTER TABLE "listing_fitment" DROP COLUMN "driveType"`);
        await queryRunner.query(`DROP TABLE "listing_media"`);
    }

}
