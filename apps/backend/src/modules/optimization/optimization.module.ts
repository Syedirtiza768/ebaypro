import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OptimizationAction } from '../listings/optimization-action.entity';
import { ListingVersion } from '../listings/listing-version.entity';
import { Listing } from '../listings/listing.entity';
import { PerformanceMetricSnapshot } from '../listings/performance-metric-snapshot.entity';
import { Store } from '../stores/store.entity';
import { OptimizationService } from './optimization.service';
import { OptimizationController } from './optimization.controller';
import { OptimizationAnalyzer } from './optimization-analyzer.service';
import { ABTestingService } from './ab-testing.service';
import { MonitoringModule } from '../monitoring/monitoring.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      OptimizationAction,
      ListingVersion,
      Listing,
      PerformanceMetricSnapshot,
      Store,
    ]),
    MonitoringModule,
  ],
  controllers: [OptimizationController],
  providers: [OptimizationService, OptimizationAnalyzer, ABTestingService],
  exports: [OptimizationService, OptimizationAnalyzer, ABTestingService],
})
export class OptimizationModule {}
