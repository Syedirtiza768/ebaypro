import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMultiTenantArchitecture1733700000000 implements MigrationInterface {
  name = 'AddMultiTenantArchitecture1733700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create tenants table
    await queryRunner.query(`
      CREATE TABLE "tenants" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" varchar NOT NULL,
        "slug" varchar NOT NULL UNIQUE,
        "domain" varchar,
        "status" varchar NOT NULL DEFAULT 'active',
        "settings" jsonb,
        "metadata" jsonb,
        "logoUrl" varchar,
        "primaryColor" varchar,
        "isActive" boolean NOT NULL DEFAULT true,
        "trialEndsAt" timestamp,
        "suspendedAt" timestamp,
        "suspensionReason" varchar,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);

    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_tenants_name" ON "tenants" ("name")`);
    await queryRunner.query(`CREATE INDEX "IDX_tenants_status" ON "tenants" ("status")`);

    // Create roles table
    await queryRunner.query(`
      CREATE TABLE "roles" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "name" varchar NOT NULL UNIQUE,
        "displayName" varchar,
        "description" text,
        "permissions" jsonb NOT NULL DEFAULT '[]',
        "isSystemRole" boolean NOT NULL DEFAULT false,
        "createdAt" timestamp NOT NULL DEFAULT now()
      )
    `);

    // Insert system roles
    await queryRunner.query(`
      INSERT INTO "roles" ("name", "displayName", "description", "permissions", "isSystemRole") VALUES
      ('super_admin', 'Super Admin', 'Full system access', '["*"]', true),
      ('tenant_admin', 'Tenant Admin', 'Full tenant access', '["tenant:*"]', true),
      ('manager', 'Manager', 'Manage listings and users', '["listings:*", "users:read"]', true),
      ('staff', 'Staff', 'Create and edit listings', '["listings:create", "listings:update", "listings:read"]', true),
      ('viewer', 'Viewer', 'View-only access', '["listings:read"]', true)
    `);

    // Add tenant relationship to users table
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "tenantId" uuid`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "forcePasswordReset" boolean NOT NULL DEFAULT false`);
    await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "lastLoginAt" timestamp`);
    
    await queryRunner.query(`
      ALTER TABLE "users" 
      ADD CONSTRAINT "FK_users_tenant" 
      FOREIGN KEY ("tenantId") 
      REFERENCES "tenants"("id") 
      ON DELETE CASCADE
    `);

    await queryRunner.query(`CREATE INDEX "IDX_users_tenantId" ON "users" ("tenantId")`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_email"`);
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_users_tenantId_email" ON "users" ("tenantId", "email")`);

    // Create user_roles junction table
    await queryRunner.query(`
      CREATE TABLE "user_roles" (
        "userId" uuid NOT NULL,
        "roleId" uuid NOT NULL,
        PRIMARY KEY ("userId", "roleId"),
        CONSTRAINT "FK_user_roles_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_user_roles_role" FOREIGN KEY ("roleId") REFERENCES "roles"("id") ON DELETE CASCADE
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_user_roles_userId" ON "user_roles" ("userId")`);
    await queryRunner.query(`CREATE INDEX "IDX_user_roles_roleId" ON "user_roles" ("roleId")`);

    // Add tenant relationship to stores table
    await queryRunner.query(`ALTER TABLE "stores" ADD COLUMN "tenantId" uuid`);
    await queryRunner.query(`
      ALTER TABLE "stores" 
      ADD CONSTRAINT "FK_stores_tenant" 
      FOREIGN KEY ("tenantId") 
      REFERENCES "tenants"("id") 
      ON DELETE CASCADE
    `);
    await queryRunner.query(`CREATE INDEX "IDX_stores_tenantId" ON "stores" ("tenantId")`);

    // Create audit_logs table
    await queryRunner.query(`
      CREATE TABLE "audit_logs" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "tenantId" uuid,
        "userId" uuid,
        "userEmail" varchar,
        "action" varchar NOT NULL,
        "resourceType" varchar NOT NULL,
        "resourceId" varchar,
        "description" text,
        "metadata" jsonb,
        "changes" jsonb,
        "ipAddress" varchar,
        "userAgent" varchar,
        "isSystemEvent" boolean NOT NULL DEFAULT false,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        CONSTRAINT "FK_audit_logs_tenant" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_audit_logs_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);

    await queryRunner.query(`CREATE INDEX "IDX_audit_logs_tenantId_createdAt" ON "audit_logs" ("tenantId", "createdAt")`);
    await queryRunner.query(`CREATE INDEX "IDX_audit_logs_action" ON "audit_logs" ("action")`);
    await queryRunner.query(`CREATE INDEX "IDX_audit_logs_resourceType" ON "audit_logs" ("resourceType")`);

    // Create feature_flags table
    await queryRunner.query(`
      CREATE TABLE "feature_flags" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "key" varchar NOT NULL UNIQUE,
        "name" varchar NOT NULL,
        "description" text,
        "enabled" boolean NOT NULL DEFAULT false,
        "config" jsonb,
        "enabledForTenants" text,
        "isGlobal" boolean NOT NULL DEFAULT false,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now()
      )
    `);

    // Create a default tenant for existing data
    await queryRunner.query(`
      INSERT INTO "tenants" ("id", "name", "slug", "status")
      VALUES ('00000000-0000-0000-0000-000000000001', 'Default Tenant', 'default', 'active')
    `);

    // Backfill existing users with default tenant
    await queryRunner.query(`
      UPDATE "users" 
      SET "tenantId" = '00000000-0000-0000-0000-000000000001'
      WHERE "tenantId" IS NULL
    `);

    // Backfill existing stores with default tenant
    await queryRunner.query(`
      UPDATE "stores" 
      SET "tenantId" = '00000000-0000-0000-0000-000000000001'
      WHERE "tenantId" IS NULL
    `);

    // Assign default role to existing users
    await queryRunner.query(`
      INSERT INTO "user_roles" ("userId", "roleId")
      SELECT u."id", r."id"
      FROM "users" u
      CROSS JOIN "roles" r
      WHERE r."name" = 'tenant_admin'
      AND NOT EXISTS (
        SELECT 1 FROM "user_roles" ur WHERE ur."userId" = u."id"
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove tenant relationships
    await queryRunner.query(`ALTER TABLE "stores" DROP CONSTRAINT IF EXISTS "FK_stores_tenant"`);
    await queryRunner.query(`ALTER TABLE "stores" DROP COLUMN IF EXISTS "tenantId"`);
    
    await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT IF EXISTS "FK_users_tenant"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "tenantId"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "forcePasswordReset"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "lastLoginAt"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "feature_flags"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "audit_logs"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "roles"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "tenants"`);

    // Restore original email unique constraint
    await queryRunner.query(`CREATE UNIQUE INDEX "IDX_users_email" ON "users" ("email")`);
  }
}
