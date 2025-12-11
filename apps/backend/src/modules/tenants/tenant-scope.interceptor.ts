import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ForbiddenException,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Reflector } from '@nestjs/core';
import { TenantContext } from './tenant-context.service';

export const BYPASS_TENANT_CHECK = 'bypassTenantCheck';

/**
 * Decorator to bypass tenant checking for Super Admin routes
 */
export const BypassTenantCheck = () => 
  Reflect.metadata(BYPASS_TENANT_CHECK, true);

/**
 * Interceptor to enforce tenant isolation
 * Validates that users can only access resources from their tenant
 */
@Injectable()
export class TenantScopeInterceptor implements NestInterceptor {
  constructor(
    private readonly tenantContext: TenantContext,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const bypassCheck = this.reflector.getAllAndOverride<boolean>(
      BYPASS_TENANT_CHECK,
      [context.getHandler(), context.getClass()],
    );

    // Skip check for Super Admin routes or routes explicitly marked to bypass
    if (bypassCheck) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const tenantId = this.tenantContext.getTenantId();

    // If user is authenticated but no tenant context, block access
    if (user && !tenantId && !user.isSuperAdmin) {
      throw new ForbiddenException('Tenant context required');
    }

    return next.handle();
  }
}
