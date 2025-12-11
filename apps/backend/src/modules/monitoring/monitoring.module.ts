import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PerformanceMetricSnapshot } from '../listings/performance-metric-snapshot.entity';
import { Listing } from '../listings/listing.entity';
import { Store } from '../stores/store.entity';
import { MonitoringService } from './monitoring.service';
import { MonitoringController } from './monitoring.controller';
import { HealthScoringService } from './health-scoring.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PerformanceMetricSnapshot, Listing, Store]),
  ],
  controllers: [MonitoringController],
  providers: [MonitoringService, HealthScoringService],
  exports: [MonitoringService, HealthScoringService],
})
export class MonitoringModule {}
