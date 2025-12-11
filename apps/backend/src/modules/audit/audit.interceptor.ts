import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AuditService } from './audit.service';
import { AuditAction, AuditResourceType } from './audit-log.entity';
import { Reflector } from '@nestjs/core';

export const AUDIT_LOG_KEY = 'auditLog';

export interface AuditLogMetadata {
  action: AuditAction;
  resourceType: AuditResourceType;
  description?: string;
}

/**
 * Decorator to enable audit logging for a route
 * Usage: @AuditLog({ action: AuditAction.CREATE, resourceType: AuditResourceType.USER })
 */
export const AuditLog = (metadata: AuditLogMetadata) =>
  Reflect.metadata(AUDIT_LOG_KEY, metadata);

/**
 * Interceptor that automatically logs audited actions
 */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private auditService: AuditService,
    private reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const auditMetadata = this.reflector.get<AuditLogMetadata>(
      AUDIT_LOG_KEY,
      context.getHandler(),
    );

    if (!auditMetadata) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    return next.handle().pipe(
      tap(async (response) => {
        try {
          const resourceId = response?.id || request.params?.id;

          await this.auditService.log({
            userId: user?.id,
            userEmail: user?.email,
            action: auditMetadata.action,
            resourceType: auditMetadata.resourceType,
            resourceId,
            description: auditMetadata.description,
            metadata: {
              method: request.method,
              url: request.url,
              params: request.params,
            },
            ipAddress: request.ip,
            userAgent: request.headers['user-agent'],
            isSystemEvent: user?.roles?.some((r: any) => r.name === 'super_admin'),
          });
        } catch (error) {
          // Don't fail the request if audit logging fails
          console.error('Audit logging failed:', error);
        }
      }),
    );
  }
}
