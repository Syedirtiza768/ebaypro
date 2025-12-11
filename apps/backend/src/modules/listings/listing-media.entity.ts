import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Listing } from './listing.entity';

@Entity('listing_media')
export class ListingMedia {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Listing, (listing) => listing.media, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'listingId' })
  listing: Listing;

  @Column()
  listingId: string;

  @Column({ type: 'varchar', length: 1000 })
  url: string;

  @Column({ type: 'varchar', length: 20, default: 'image' })
  type: string; // 'image' | 'video'

  @Column({ type: 'int' })
  position: number; // Order in the gallery

  @Column({ default: false })
  isPrimary: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  altText: string;

  @CreateDateColumn()
  createdAt: Date;
}
