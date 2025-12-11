import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';
import { Listing } from './listing.entity';

export enum MeasurementUnit {
  INCHES = 'INCHES',
  CENTIMETERS = 'CM',
}

@Entity('listing_measurements')
export class ListingMeasurements {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @OneToOne(() => Listing, (listing) => listing.measurements, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column()
  listingId: string;

  @Column({
    type: 'enum',
    enum: MeasurementUnit,
    default: MeasurementUnit.INCHES,
  })
  unit: MeasurementUnit;

  // Apparel measurements
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  chest: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  waist: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  hips: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  length: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  inseam: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  sleeve: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  shoulders: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  bust: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  rise: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  hem: number;

  // Custom measurements (stored as JSON)
  @Column({ type: 'jsonb', nullable: true })
  custom: Record<string, number>;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
