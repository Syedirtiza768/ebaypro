import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Listing } from './listing.entity';

@Entity('listing_variations')
export class ListingVariation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 80 })
  title: string;

  @Column({ type: 'varchar', length: 55, nullable: true })
  subtitle: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  suggestedPrice: number;

  @Column({ type: 'jsonb', nullable: true })
  seoKeywords: string[];

  @Column({ type: 'jsonb', nullable: true })
  focusAreas: string[];

  @Column({ type: 'float', default: 0 })
  aiConfidenceScore: number;

  @Column({ default: false })
  isSelected: boolean;

  @ManyToOne(() => Listing, (listing) => listing.variations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column()
  listingId: string;

  @CreateDateColumn()
  createdAt: Date;
}
