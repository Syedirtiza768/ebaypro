import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Listing } from './listing.entity';

export enum ItemSpecificSource {
  EBAY_METADATA = 'EBAY_METADATA',
  AI = 'AI',
  USER = 'USER',
}

@Entity('listing_specifics')
export class ListingSpecific {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ type: 'text' })
  value: string;

  @Column({ default: false })
  isRequired: boolean;

  @Column({ default: true })
  isCustom: boolean;

  @Column({
    type: 'enum',
    enum: ItemSpecificSource,
    default: ItemSpecificSource.AI,
  })
  source: ItemSpecificSource;

  @ManyToOne(() => Listing, (listing) => listing.specifics, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column()
  listingId: string;

  @CreateDateColumn()
  createdAt: Date;
}
