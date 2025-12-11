import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Tenant } from '../tenants/tenant.entity';
import { User } from '../users/user.entity';

export enum AuditAction {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LOGIN = 'login',
  LOGOUT = 'logout',
  IMPERSONATE = 'impersonate',
  SUSPEND = 'suspend',
  ACTIVATE = 'activate',
}

export enum AuditResourceType {
  USER = 'user',
  TENANT = 'tenant',
  LISTING = 'listing',
  STORE = 'store',
  BATCH = 'batch',
  ROLE = 'role',
  SETTING = 'setting',
}

@Entity('audit_logs')
@Index(['tenantId', 'createdAt'])
@Index(['action', 'resourceType'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Tenant relationship (null for system-wide events)
  @ManyToOne(() => Tenant, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant;

  @Column({ nullable: true })
  @Index()
  tenantId: string;

  // User who performed the action
  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ nullable: true })
  userId: string;

  @Column({ nullable: true })
  userEmail: string; // Cached for deleted users

  @Column({
    type: 'enum',
    enum: AuditAction,
  })
  action: AuditAction;

  @Column({
    type: 'enum',
    enum: AuditResourceType,
  })
  resourceType: AuditResourceType;

  @Column({ nullable: true })
  resourceId: string; // ID of the affected resource

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>; // Additional context

  @Column({ type: 'jsonb', nullable: true })
  changes: Record<string, any>; // Before/after values

  @Column({ nullable: true })
  ipAddress: string;

  @Column({ nullable: true })
  userAgent: string;

  @Column({ default: false })
  isSystemEvent: boolean; // True for Super Admin actions

  @CreateDateColumn()
  createdAt: Date;
}
