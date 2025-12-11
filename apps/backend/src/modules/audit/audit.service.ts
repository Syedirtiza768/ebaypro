import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog, AuditAction, AuditResourceType } from './audit-log.entity';
import { TenantContext } from '../tenants/tenant-context.service';

export interface CreateAuditLogDto {
  userId?: string;
  userEmail?: string;
  action: AuditAction;
  resourceType: AuditResourceType;
  resourceId?: string;
  description?: string;
  metadata?: Record<string, any>;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  isSystemEvent?: boolean;
}

@Injectable()
export class AuditService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
    private tenantContext: TenantContext,
  ) {}

  async log(dto: CreateAuditLogDto): Promise<AuditLog> {
    const tenantId = this.tenantContext.getTenantId();

    const auditLog = this.auditLogRepository.create({
      ...dto,
      tenantId: dto.isSystemEvent ? null : tenantId,
    });

    return await this.auditLogRepository.save(auditLog);
  }

  async findAll(
    page = 1,
    limit = 50,
    filters?: {
      tenantId?: string;
      action?: AuditAction;
      resourceType?: AuditResourceType;
      userId?: string;
      isSystemEvent?: boolean;
    },
  ) {
    const where: any = {};

    if (filters) {
      if (filters.tenantId) where.tenantId = filters.tenantId;
      if (filters.action) where.action = filters.action;
      if (filters.resourceType) where.resourceType = filters.resourceType;
      if (filters.userId) where.userId = filters.userId;
      if (filters.isSystemEvent !== undefined) where.isSystemEvent = filters.isSystemEvent;
    }

    const [logs, total] = await this.auditLogRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
      relations: ['user', 'tenant'],
    });

    return {
      logs,
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  async findByTenant(tenantId: string, page = 1, limit = 50) {
    return this.findAll(page, limit, { tenantId });
  }

  async findSystemEvents(page = 1, limit = 50) {
    return this.findAll(page, limit, { isSystemEvent: true });
  }
}
