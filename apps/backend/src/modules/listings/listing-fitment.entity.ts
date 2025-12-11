import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Listing } from './listing.entity';

@Entity('listing_fitment')
export class ListingFitment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Listing, (listing) => listing.fitment, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column()
  listingId: string;

  @Column({ nullable: true })
  year: string;

  @Column({ nullable: true })
  make: string;

  @Column({ nullable: true })
  model: string;

  @Column({ nullable: true })
  trim: string;

  @Column({ nullable: true })
  engine: string;

  @Column({ nullable: true })
  submodel: string;

  @Column({ nullable: true })
  driveType: string; // e.g., FWD, RWD, AWD, 4WD

  @Column({ nullable: true })
  bodyType: string; // e.g., Sedan, Coupe, SUV

  @Column({ type: 'text', nullable: true })
  notes: string; // e.g., "Except hybrid", "With ABS"

  @Column({ default: false })
  isVerified: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
