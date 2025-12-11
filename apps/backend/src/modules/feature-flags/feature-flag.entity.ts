import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('feature_flags')
export class FeatureFlag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  key: string; // e.g., 'motor_parts_enabled', 'ai_batch_processing'

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ default: false })
  enabled: boolean;

  @Column({ type: 'jsonb', nullable: true })
  config: Record<string, any>; // Additional configuration

  @Column({ type: 'simple-array', nullable: true })
  enabledForTenants: string[]; // Tenant IDs with access

  @Column({ default: false })
  isGlobal: boolean; // If true, applies to all tenants

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
