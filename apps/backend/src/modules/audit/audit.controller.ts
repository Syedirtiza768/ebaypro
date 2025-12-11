import {
  Controller,
  Get,
  Query,
  UseGuards,
  Param,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../roles/decorators/roles.decorator';
import { RolesGuard } from '../roles/guards/roles.guard';
import { SystemRole } from '../roles/role.entity';
import { AuditAction, AuditResourceType } from './audit-log.entity';
import { TenantContext } from '../tenants/tenant-context.service';
import { BypassTenantCheck } from '../tenants/tenant-scope.interceptor';

@ApiTags('audit-logs')
@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class AuditController {
  constructor(
    private readonly auditService: AuditService,
    private readonly tenantContext: TenantContext,
  ) {}

  @Get('tenant')
  @ApiOperation({ summary: 'Get audit logs for current tenant' })
  @Roles(SystemRole.TENANT_ADMIN, SystemRole.MANAGER)
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'action', required: false, enum: AuditAction })
  @ApiQuery({ name: 'resourceType', required: false, enum: AuditResourceType })
  async getTenantLogs(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 50,
    @Query('action') action?: AuditAction,
    @Query('resourceType') resourceType?: AuditResourceType,
  ) {
    const tenantId = this.tenantContext.getTenantId();
    return await this.auditService.findAll(page, limit, {
      tenantId,
      action,
      resourceType,
    });
  }

  @Get('system')
  @ApiOperation({ summary: 'Get system-wide audit logs (Super Admin only)' })
  @Roles(SystemRole.SUPER_ADMIN)
  @BypassTenantCheck()
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getSystemLogs(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 50,
  ) {
    return await this.auditService.findAll(page, limit);
  }

  @Get('tenant/:tenantId')
  @ApiOperation({ summary: 'Get audit logs for specific tenant (Super Admin only)' })
  @Roles(SystemRole.SUPER_ADMIN)
  @BypassTenantCheck()
  async getSpecificTenantLogs(
    @Param('tenantId') tenantId: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 50,
  ) {
    return await this.auditService.findByTenant(tenantId, page, limit);
  }
}
