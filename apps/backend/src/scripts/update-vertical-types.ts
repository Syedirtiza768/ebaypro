import AppDataSource from '../config/typeorm.config';

const updateVerticalTypes = async () => {
  try {
    await AppDataSource.initialize();
    console.log('✅ Database connected successfully');

    // Update listings that have motor-specific fields to MOTOR_PARTS
    const result = await AppDataSource.query(`
      UPDATE listings
      SET "verticalType" = 'MOTOR_PARTS'
      WHERE (
        brand IS NOT NULL 
        OR "manufacturerPartNumber" IS NOT NULL
        OR "oeOemPartNumbers" IS NOT NULL
        OR "interchangePartNumbers" IS NOT NULL
        OR "placementOnVehicle" IS NOT NULL
        OR EXISTS (SELECT 1 FROM listing_fitment WHERE listing_fitment."listingId" = listings.id)
        OR EXISTS (SELECT 1 FROM listing_media WHERE listing_media."listingId" = listings.id)
      )
      AND "verticalType" = 'THRIFT_CLOTHES'
    `);

    console.log(`✅ Updated ${result[1]} listings to MOTOR_PARTS vertical type`);

    // Show summary
    const summary = await AppDataSource.query(`
      SELECT 
        "verticalType",
        COUNT(*) as count
      FROM listings
      GROUP BY "verticalType"
      ORDER BY "verticalType"
    `);

    console.log('\n📊 Current vertical type distribution:');
    summary.forEach((row: any) => {
      console.log(`  ${row.verticalType}: ${row.count} listings`);
    });

    await AppDataSource.destroy();
    console.log('\n✅ Script completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating vertical types:', error);
    await AppDataSource.destroy();
    process.exit(1);
  }
};

updateVerticalTypes();
