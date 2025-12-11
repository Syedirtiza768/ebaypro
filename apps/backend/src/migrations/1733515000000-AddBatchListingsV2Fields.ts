import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddBatchListingsV2Fields1733515000000 implements MigrationInterface {
  name = 'AddBatchListingsV2Fields1733515000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add new jsonb columns for AI Batch Listings v2
    // All nullable to maintain backwards compatibility
    await queryRunner.addColumn(
      'listings',
      new TableColumn({
        name: 'extraItemSpecifics',
        type: 'jsonb',
        isNullable: true,
        comment: 'Flexible item specifics storage for future eBay requirements',
      }),
    );

    await queryRunner.addColumn(
      'listings',
      new TableColumn({
        name: 'compatibleVehicles',
        type: 'jsonb',
        isNullable: true,
        comment: 'Vehicle compatibility data for motor parts',
      }),
    );

    await queryRunner.addColumn(
      'listings',
      new TableColumn({
        name: 'clothingMeasurements',
        type: 'jsonb',
        isNullable: true,
        comment: 'Extended clothing measurements for thrift items',
      }),
    );

    await queryRunner.addColumn(
      'listings',
      new TableColumn({
        name: 'batchMetadata',
        type: 'jsonb',
        isNullable: true,
        comment: 'General metadata for batch processing workflows',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('listings', 'extraItemSpecifics');
    await queryRunner.dropColumn('listings', 'compatibleVehicles');
    await queryRunner.dropColumn('listings', 'clothingMeasurements');
    await queryRunner.dropColumn('listings', 'batchMetadata');
  }
}
