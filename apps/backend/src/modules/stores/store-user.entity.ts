import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Store } from './store.entity';
import { User } from '../users/user.entity';
import { StoreUserRole } from '../../common/enums/store.enum';

/**
 * StoreUser entity for multi-user store access
 * Allows agencies or teams to manage multiple stores
 */
@Entity('store_users')
@Index(['storeId', 'userId'], { unique: true })
export class StoreUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Store, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'storeId' })
  store: Store;

  @Column()
  storeId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  userId: string;

  @Column({
    type: 'enum',
    enum: StoreUserRole,
    default: StoreUserRole.VIEWER,
  })
  role: StoreUserRole;

  @Column({ default: true })
  isActive: boolean;

  @Column({ type: 'timestamp', nullable: true })
  invitedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  acceptedAt: Date;

  @Column({ nullable: true })
  invitedByUserId: string;

  @CreateDateColumn()
  createdAt: Date;
}
