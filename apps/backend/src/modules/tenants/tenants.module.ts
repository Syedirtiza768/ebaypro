import { Module, Global, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { Tenant } from './tenant.entity';
import { TenantsService } from './tenants.service';
import { TenantsController } from './tenants.controller';
import { TenantContext } from './tenant-context.service';
import { TenantMiddleware } from './tenant.middleware';
import { TenantScopeInterceptor } from './tenant-scope.interceptor';

@Global() // Makes TenantContext available everywhere
@Module({
  imports: [
    TypeOrmModule.forFeature([Tenant]),
    JwtModule.register({}), // Will use global JWT config
  ],
  controllers: [TenantsController],
  providers: [
    TenantsService,
    TenantContext,
    TenantScopeInterceptor,
  ],
  exports: [
    TenantsService,
    TenantContext,
    TenantScopeInterceptor,
  ],
})
export class TenantsModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply tenant middleware to all routes except public ones
    consumer
      .apply(TenantMiddleware)
      .exclude('/auth/login', '/auth/register', '/health')
      .forRoutes('*');
  }
}
