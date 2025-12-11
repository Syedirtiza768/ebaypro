import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { TenantContext } from './tenant-context.service';
import { JwtService } from '@nestjs/jwt';

interface JwtPayload {
  sub: string;
  email: string;
  tenantId?: string;
  roles?: string[];
  impersonating?: boolean;
  originalUserId?: string;
}

/**
 * Middleware to extract and set tenant context from JWT token
 * This runs before any controller and sets up the tenant context for the request
 */
@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(
    private readonly tenantContext: TenantContext,
    private readonly jwtService: JwtService,
  ) {}

  use(req: Request, res: Response, next: NextFunction) {
    try {
      const token = this.extractTokenFromHeader(req);
      
      if (token) {
        const payload = this.jwtService.verify<JwtPayload>(token);
        
        // Set tenant context
        if (payload.tenantId) {
          this.tenantContext.setTenantId(payload.tenantId);
        }

        // Set impersonation context if applicable
        if (payload.impersonating && payload.originalUserId) {
          this.tenantContext.setImpersonation(payload.originalUserId);
        }
      }
    } catch (error) {
      // Token verification failed or not present
      // Let the guards handle authentication
    }

    next();
  }

  private extractTokenFromHeader(request: Request): string | null {
    const authorization = request.headers.authorization;
    if (!authorization) {
      return null;
    }

    const [type, token] = authorization.split(' ');
    return type === 'Bearer' ? token : null;
  }
}
