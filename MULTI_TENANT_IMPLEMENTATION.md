# Multi-Tenant SaaS Implementation Plan

## Status: Phase 1 Complete ✅

### Completed (Phase 1: Foundation)

1. **Database Schema**
   - ✅ Created `Tenant` entity with status, settings, branding
   - ✅ Created `Role` entity with RBAC permissions
   - ✅ Created `AuditLog` entity for tracking all actions
   - ✅ Created `FeatureFlag` entity for feature management
   - ✅ Updated `User` entity with tenant relationship and roles
   - ✅ Updated `Store` entity with tenant relationship
   - ✅ Created comprehensive migration with data backfill

2. **System Roles Defined**
   - Super Admin (platform owner)
   - Tenant Admin (customer account owner)
   - Manager
   - Staff
   - Viewer

### Next Steps (Phase 2: Backend Services)

#### 2.1 Tenant Context & Middleware
- [ ] Create `TenantContextService` for request-scoped tenant data
- [ ] Create `TenantScopingInterceptor` for automatic query filtering
- [ ] Create `TenantGuard` to enforce tenant isolation
- [ ] Update JWT strategy to include tenant_id in payload

#### 2.2 Tenants Module
- [ ] Create `TenantsModule`, `TenantsService`, `TenantsController`
- [ ] Implement CRUD operations for tenants
- [ ] Add tenant suspension/activation
- [ ] Add tenant impersonation system

#### 2.3 Roles Module
- [ ] Create `RolesModule`, `RolesService`, `RolesController`
- [ ] Implement role-based guards (`@Roles()` decorator)
- [ ] Create permission checking service
- [ ] Add role assignment APIs

#### 2.4 Audit Module
- [ ] Create `AuditModule`, `AuditService`, `AuditController`
- [ ] Implement audit logging interceptor
- [ ] Create APIs to view audit logs (tenant-scoped and system-wide)
- [ ] Add filtering and search

#### 2.5 Feature Flags Module
- [ ] Create `FeatureFlagsModule`, `FeatureFlagsService`
- [ ] Implement feature flag checking
- [ ] Create Super Admin APIs to manage flags
- [ ] Add tenant-specific feature enablement

#### 2.6 Update Existing Modules
- [ ] Update `ListingsService` to filter by tenant_id
- [ ] Update `BatchService` to filter by tenant_id
- [ ] Update `ImagesService` to filter by tenant_id
- [ ] Update `StoresService` to filter by tenant_id
- [ ] Update all repositories to use tenant scoping

### Phase 3: Authentication & Authorization

- [ ] Update JWT payload with `{ userId, email, tenantId, roles[] }`
- [ ] Create `SuperAdminGuard` for super admin routes
- [ ] Create `TenantAdminGuard` for tenant admin routes
- [ ] Implement role-based permission checking
- [ ] Add impersonation token generation
- [ ] Force password reset on first login

### Phase 4: Super Admin APIs

**Routes: `/super-admin/*`**

- [ ] `POST /super-admin/tenants` - Create tenant
- [ ] `GET /super-admin/tenants` - List all tenants
- [ ] `GET /super-admin/tenants/:id` - Get tenant details
- [ ] `PATCH /super-admin/tenants/:id` - Update tenant
- [ ] `DELETE /super-admin/tenants/:id` - Delete tenant
- [ ] `POST /super-admin/tenants/:id/suspend` - Suspend tenant
- [ ] `POST /super-admin/tenants/:id/activate` - Activate tenant
- [ ] `POST /super-admin/impersonate/:tenantId` - Impersonate tenant
- [ ] `GET /super-admin/audit-logs` - View all audit logs
- [ ] `GET /super-admin/analytics` - System-wide analytics
- [ ] `GET /super-admin/feature-flags` - Manage feature flags

### Phase 5: Tenant Admin APIs

**Routes: `/tenant/*` or `/api/*` (tenant-scoped)**

- [ ] `POST /tenant/users` - Create user (no email invitation)
- [ ] `GET /tenant/users` - List tenant users
- [ ] `GET /tenant/users/:id` - Get user details
- [ ] `PATCH /tenant/users/:id` - Update user
- [ ] `DELETE /tenant/users/:id` - Delete/deactivate user
- [ ] `POST /tenant/users/:id/reset-password` - Force password reset
- [ ] `PATCH /tenant/users/:id/roles` - Assign roles
- [ ] `GET /tenant/usage` - Tenant usage analytics
- [ ] `PATCH /tenant/settings` - Update tenant settings
- [ ] `GET /tenant/audit-logs` - View tenant audit logs

### Phase 6: Frontend - Super Admin Dashboard

**Routes: `/super-admin/*`**

**Pages to Create:**
- [ ] `/super-admin/dashboard` - Overview & analytics
- [ ] `/super-admin/tenants` - Tenant management list
- [ ] `/super-admin/tenants/create` - Create tenant form
- [ ] `/super-admin/tenants/[id]` - Tenant details page
- [ ] `/super-admin/feature-flags` - Feature flag management
- [ ] `/super-admin/audit-logs` - System-wide audit logs
- [ ] `/super-admin/settings` - System settings

**Components:**
- [ ] `TenantsList` - Table with search, filter, actions
- [ ] `TenantForm` - Create/edit tenant
- [ ] `ImpersonateModal` - Impersonate tenant UI
- [ ] `FeatureFlagsManager` - Enable/disable features
- [ ] `SystemAnalytics` - Charts and metrics

### Phase 7: Frontend - Tenant Admin Dashboard

**Routes: `/dashboard/*` (already exists, needs updates)**

**Pages to Update/Create:**
- [ ] `/dashboard/users` - User management
- [ ] `/dashboard/users/create` - Create user form (with password field)
- [ ] `/dashboard/users/[id]` - User details & edit
- [ ] `/dashboard/roles` - Role management
- [ ] `/dashboard/usage` - Tenant usage analytics
- [ ] `/dashboard/audit-logs` - Tenant audit logs
- [ ] `/dashboard/settings` - Tenant settings & branding

**Components:**
- [ ] `UsersList` - Table of tenant users
- [ ] `CreateUserForm` - Direct user creation (no email)
- [ ] `UserRoleManager` - Assign roles to users
- [ ] `PasswordResetModal` - Admin sets new password
- [ ] `TenantUsageChart` - Usage analytics
- [ ] `TenantSettingsForm` - Branding, preferences

### Phase 8: Auth Flow Updates

- [ ] Update login to include tenant resolution
- [ ] Add forced password reset flow
- [ ] Add impersonation indicator in UI
- [ ] Update JWT refresh with tenant context
- [ ] Add "exit impersonation" button

### Phase 9: UI/UX Enhancements

- [ ] Role-based navigation hiding
- [ ] Tenant branding (logo, colors)
- [ ] Super Admin vs Tenant Admin layout differences
- [ ] Impersonation banner/indicator
- [ ] Permission-based button disabling

### Phase 10: Testing & Validation

- [ ] Test tenant isolation (query filtering)
- [ ] Test RBAC permissions
- [ ] Test Super Admin impersonation
- [ ] Test audit logging
- [ ] Test direct user creation flow
- [ ] Load testing with multiple tenants

### Phase 11: Documentation

- [ ] API documentation (Swagger)
- [ ] Admin user guide
- [ ] Tenant setup guide
- [ ] Role permissions matrix
- [ ] Database schema diagram

## Migration Strategy

1. Run migration to create new tables
2. Backfill existing users into default tenant
3. Assign default roles to existing users
4. Update application code module by module
5. Test thoroughly before deploying

## Security Checklist

- [x] Tenant ID in all relevant tables
- [ ] Automatic tenant scoping in queries
- [ ] JWT includes tenant context
- [ ] Cross-tenant access blocked
- [ ] Audit logs for all mutations
- [ ] Role-based API guards
- [ ] UI permission checks

## Performance Considerations

- [x] Indexes on tenant_id columns
- [ ] Query optimization for tenant filtering
- [ ] Caching strategy for tenant settings
- [ ] Feature flag caching

## Current File Structure

```
apps/backend/src/modules/
  ├── tenants/
  │   └── tenant.entity.ts ✅
  ├── roles/
  │   └── role.entity.ts ✅
  ├── audit/
  │   └── audit-log.entity.ts ✅
  ├── feature-flags/
  │   └── feature-flag.entity.ts ✅
  └── users/
      └── user.entity.ts ✅ (updated)

apps/backend/src/migrations/
  └── 1733700000000-AddMultiTenantArchitecture.ts ✅
```

## Next Immediate Actions

1. Run the migration: `npm run migration:run`
2. Create Tenants, Roles, Audit, and FeatureFlags modules
3. Implement tenant context service and middleware
4. Update authentication to include tenant in JWT
5. Start building Super Admin APIs

---

**Note**: This is a major architectural change. Each phase should be completed and tested before moving to the next. The system must remain functional throughout the migration.
