import { Injectable, Scope } from '@nestjs/common';

/**
 * Request-scoped service to store and retrieve tenant context
 * This is injected into each request and maintains the current tenant ID
 */
@Injectable({ scope: Scope.REQUEST })
export class TenantContext {
  private tenantId: string | null = null;
  private isImpersonating = false;
  private originalUserId: string | null = null;

  setTenantId(tenantId: string): void {
    this.tenantId = tenantId;
  }

  getTenantId(): string | null {
    return this.tenantId;
  }

  setImpersonation(originalUserId: string): void {
    this.isImpersonating = true;
    this.originalUserId = originalUserId;
  }

  clearImpersonation(): void {
    this.isImpersonating = false;
    this.originalUserId = null;
  }

  getIsImpersonating(): boolean {
    return this.isImpersonating;
  }

  getOriginalUserId(): string | null {
    return this.originalUserId;
  }

  reset(): void {
    this.tenantId = null;
    this.isImpersonating = false;
    this.originalUserId = null;
  }
}
