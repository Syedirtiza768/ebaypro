import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
// import { TypeOrmModule } from '@nestjs/typeorm';
import { DatabaseModule } from './modules/database/database.module';
import { BullModule } from '@nestjs/bullmq';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ImagesModule } from './modules/images/images.module';
import { ListingsModule } from './modules/listings/listings.module';
import { BatchProcessingModule } from './modules/batch-processing/batch-processing.module';
import { AIProcessingModule } from './modules/ai-processing/ai-processing.module';
import { EbayIntegrationModule } from './modules/ebay-integration/ebay-integration.module';
import { CSVExportModule } from './modules/csv-export/csv-export.module';
import { QueueClientModule } from './modules/queue/queue-client.module';
import { StorageModule } from './modules/storage/storage.module';
import { WorkersModule } from './modules/queue/workers/workers.module';
import { StoresModule } from './modules/stores/stores.module';
import { MonitoringModule } from './modules/monitoring/monitoring.module';
import { OptimizationModule } from './modules/optimization/optimization.module';
import { PublishingModule } from './modules/publishing/publishing.module';
import { JobsModule } from './modules/jobs/jobs.module';
// Multi-tenant modules
import { TenantsModule } from './modules/tenants/tenants.module';
import { RolesModule } from './modules/roles/roles.module';
import { AuditModule } from './modules/audit/audit.module';
import { TenantScopeInterceptor } from './modules/tenants/tenant-scope.interceptor';
import { AuditInterceptor } from './modules/audit/audit.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    DatabaseModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        connection: {
          host: configService.get('REDIS_HOST'),
          port: configService.get('REDIS_PORT'),
          password: configService.get('REDIS_PASSWORD') || undefined,
        },
      }),
    }),
    // Multi-tenant modules (global)
    TenantsModule,
    RolesModule,
    AuditModule,
    // Existing modules
    AuthModule,
    UsersModule,
    StorageModule,
    StoresModule,
    MonitoringModule,
    OptimizationModule,
    PublishingModule,
    JobsModule,
    AIProcessingModule,
    EbayIntegrationModule,
    QueueClientModule,
    ImagesModule,
    ListingsModule,
    BatchProcessingModule,
    CSVExportModule,
    WorkersModule,
  ],
  providers: [
    // Apply TenantScopeInterceptor globally for tenant isolation
    {
      provide: APP_INTERCEPTOR,
      useClass: TenantScopeInterceptor,
    },
    // Apply AuditInterceptor globally for automatic audit logging
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
  ],
})
export class AppModule {}
