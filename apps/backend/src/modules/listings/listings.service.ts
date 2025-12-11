import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Listing, ListingStatus } from './listing.entity';
import { ListingVariation } from './listing-variation.entity';
import { ListingSpecific } from './listing-specific.entity';
import { ListingFitment } from './listing-fitment.entity';
import { ListingMedia } from './listing-media.entity';
import { ListingVersion } from './listing-version.entity';
import { Image } from '../images/image.entity';
import { UpdateListingDto, AddListingSpecificDto } from './dto/listing.dto';
import { CreateListingDto } from './dto/create-listing.dto';
import { VerticalType } from '../../common/enums/vertical-type.enum';

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(ListingVariation)
    private variationsRepository: Repository<ListingVariation>,
    @InjectRepository(ListingSpecific)
    private specificsRepository: Repository<ListingSpecific>,
    @InjectRepository(ListingFitment)
    private fitmentRepository: Repository<ListingFitment>,
    @InjectRepository(ListingMedia)
    private mediaRepository: Repository<ListingMedia>,
    @InjectRepository(ListingVersion)
    private versionsRepository: Repository<ListingVersion>,
    @InjectRepository(Image)
    private imagesRepository: Repository<Image>,
  ) {}

  async findUserListings(
    userId: string,
    page: number = 1,
    limit: number = 20,
    status?: ListingStatus,
  ) {
    const where: any = { userId };
    if (status) {
      where.status = status;
    }

    const [listings, total] = await this.listingsRepository.findAndCount({
      where,
      relations: ['image'],
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      listings,
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  async findById(id: string, userId: string): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({
      where: { id, userId },
      relations: ['image', 'variations', 'specifics', 'fitment', 'media', 'measurements'],
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    return listing;
  }

  async findByBatch(batchId: string, userId: string) {
    const images = await this.imagesRepository.find({
      where: { batchId },
      relations: ['batch'],
    });

    if (images.length === 0 || images[0].batch.userId !== userId) {
      return [];
    }

    const imageIds = images.map((img) => img.id);

    return this.listingsRepository.find({
      where: { imageId: In(imageIds) },
      relations: ['image', 'variations', 'specifics', 'fitment', 'media'],
      order: { createdAt: 'DESC' },
    });
  }

  async updateListing(id: string, userId: string, updateDto: UpdateListingDto) {
    const listing = await this.findById(id, userId);

    Object.assign(listing, updateDto);

    await this.listingsRepository.save(listing);

    this.logger.log(`Updated listing ${id}`);

    return this.findById(id, userId);
  }

  async approveListing(id: string, userId: string, selectedVariationId?: string) {
    const listing = await this.findById(id, userId);

    if (selectedVariationId) {
      const variation = await this.variationsRepository.findOne({
        where: { id: selectedVariationId, listingId: id },
      });

      if (variation) {
        listing.title = variation.title;
        listing.subtitle = variation.subtitle;
        listing.description = variation.description;
        listing.price = variation.suggestedPrice;
        listing.seoKeywords = variation.seoKeywords;

        await this.variationsRepository.update({ listingId: id }, { isSelected: false });
        await this.variationsRepository.update(selectedVariationId, { isSelected: true });
      }
    }

    listing.status = ListingStatus.APPROVED;
    listing.approvedAt = new Date();

    await this.listingsRepository.save(listing);

    this.logger.log(`Approved listing ${id}`);

    return this.findById(id, userId);
  }

  async rejectListing(id: string, userId: string) {
    const listing = await this.findById(id, userId);

    listing.status = ListingStatus.REJECTED;

    await this.listingsRepository.save(listing);

    this.logger.log(`Rejected listing ${id}`);

    return { success: true };
  }

  async addSpecific(id: string, userId: string, specificDto: AddListingSpecificDto) {
    const listing = await this.findById(id, userId);

    const specific = this.specificsRepository.create({
      listingId: id,
      name: specificDto.name,
      value: specificDto.value,
      isRequired: specificDto.isRequired || false,
      isCustom: true,
    });

    await this.specificsRepository.save(specific);

    this.logger.log(`Added specific to listing ${id}`);

    return specific;
  }

  async updateSpecific(
    listingId: string,
    specificId: string,
    userId: string,
    value: string,
  ) {
    const listing = await this.findById(listingId, userId);

    const specific = await this.specificsRepository.findOne({
      where: { id: specificId, listingId },
    });

    if (!specific) {
      throw new NotFoundException('Specific not found');
    }

    specific.value = value;

    await this.specificsRepository.save(specific);

    return specific;
  }

  async deleteSpecific(listingId: string, specificId: string, userId: string) {
    const listing = await this.findById(listingId, userId);

    await this.specificsRepository.delete({ id: specificId, listingId });

    return { success: true };
  }

  async deleteListing(id: string, userId: string) {
    const listing = await this.findById(id, userId);

    await this.listingsRepository.delete(id);

    this.logger.log(`Deleted listing ${id}`);

    return { success: true };
  }

  async getApprovedListings(userId: string) {
    return this.listingsRepository.find({
      where: { userId, status: ListingStatus.APPROVED },
      relations: ['image', 'specifics'],
      order: { approvedAt: 'DESC' },
    });
  }

  async markListingsAsExported(listingIds: string[], userId: string) {
    // Validate thrift clothing listings before export
    for (const listingId of listingIds) {
      const listing = await this.findById(listingId, userId);
      if (listing.verticalType === VerticalType.THRIFT_CLOTHES) {
        await this.validateClothingFieldsForExport(listing);
      }
    }

    await this.listingsRepository.update(
      { id: In(listingIds), userId },
      {
        status: ListingStatus.EXPORTED,
        exportedAt: new Date(),
      },
    );

    this.logger.log(`Marked ${listingIds.length} listings as exported`);
  }

  /**
   * Validate that all required eBay clothing fields are present before export
   */
  private async validateClothingFieldsForExport(listing: Listing): Promise<void> {
    const errors: string[] = [];

    // Check required fields
    if (!listing.brand || listing.brand === 'Unbranded') {
      errors.push('Brand is required for thrift clothing');
    }

    // Check for required item specifics
    const specifics = await this.specificsRepository.find({ where: { listingId: listing.id } });
    const specificNames = specifics.map(s => s.name);

    const requiredSpecifics = ['Size', 'Color', 'Department'];
    for (const required of requiredSpecifics) {
      if (!specificNames.includes(required)) {
        errors.push(`${required} is required for thrift clothing`);
      }
    }

    // Check condition
    if (!listing.condition) {
      errors.push('Condition is required');
    }

    if (errors.length > 0) {
      throw new BadRequestException(`Cannot export thrift clothing listing: ${errors.join(', ')}`);
    }
  }

  /**
   * Create a new eBay Motors listing with all required fields
   */
  async createListing(userId: string, createDto: CreateListingDto): Promise<Listing> {
    // Create the listing entity with explicit type casting to handle condition enum
    const listing = this.listingsRepository.create({
      userId,
      title: createDto.title,
      subtitle: createDto.subtitle,
      description: createDto.description,
      price: createDto.price,
      quantity: createDto.quantity || 1,
      condition: createDto.condition as any,
      conditionDescription: createDto.conditionDescription,
      ebayCategoryId: createDto.ebayCategoryId,
      listingFormat: createDto.listingFormat,
      duration: createDto.duration || 30,
      sku: createDto.sku,
      upc: createDto.upc,
      ean: createDto.ean,
      country: createDto.country,
      itemLocation: createDto.itemLocation,
      storeCategory: createDto.storeCategory,
      // eBay Motors fields
      brand: createDto.brand,
      manufacturerPartNumber: createDto.manufacturerPartNumber,
      oeOemPartNumbers: createDto.oeOemPartNumbers,
      interchangePartNumbers: createDto.interchangePartNumbers,
      partType: createDto.partType,
      placementOnVehicle: createDto.placementOnVehicle,
      warranty: createDto.warranty,
      performancePart: createDto.performancePart || false,
      universalFitment: createDto.universalFitment || false,
      vintagePart: createDto.vintagePart || false,
      classicPart: createDto.classicPart || false,
      material: createDto.material,
      finish: createDto.finish,
      countryOfManufacture: createDto.countryOfManufacture,
      customBundle: createDto.customBundle || false,
      bundleDescription: createDto.bundleDescription,
      // Compliance
      hazmat: createDto.hazmat || false,
      epaWarnings: createDto.epaWarnings,
      prop65Warnings: createDto.prop65Warnings,
      coreCharge: createDto.coreCharge,
      usedPartConditionNotes: createDto.usedPartConditionNotes,
      // Shipping & Returns
      shippingCost: createDto.shippingCost,
      freeShipping: createDto.freeShipping || false,
      shippingService: createDto.shippingService,
      handlingTime: createDto.handlingTime || 3,
      returnsAccepted: createDto.returnsAccepted !== false,
      returnPeriod: createDto.returnPeriod || 30,
      returnShippingPaidBy: createDto.returnShippingPaidBy || 'Buyer',
      restockingFee: createDto.restockingFee,
      // Best Offer
      bestOfferEnabled: createDto.bestOfferEnabled || false,
      bestOfferMinPrice: createDto.bestOfferMinPrice,
      bestOfferAutoAccept: createDto.bestOfferAutoAccept,
      bestOfferAutoDecline: createDto.bestOfferAutoDecline,
      // Metadata
      verticalType: (createDto.verticalType as VerticalType) || VerticalType.MOTOR_PARTS,
      status: ListingStatus.DRAFT,
    } as any);

    const savedListing = (await this.listingsRepository.save(listing)) as unknown as Listing;

    // Create fitment records
    if (createDto.fitment && createDto.fitment.length > 0) {
      const fitmentRecords = createDto.fitment.map(f =>
        this.fitmentRepository.create({
          listingId: savedListing.id,
          year: f.year,
          make: f.make,
          model: f.model,
          trim: f.trim,
          engine: f.engine,
          submodel: f.submodel,
          driveType: f.driveType,
          bodyType: f.bodyType,
          notes: f.notes,
          isVerified: f.isVerified || false,
        }),
      );
      await this.fitmentRepository.save(fitmentRecords);
    }

    // Create media records
    if (createDto.media && createDto.media.length > 0) {
      const mediaRecords = createDto.media.map(m =>
        this.mediaRepository.create({
          listingId: savedListing.id,
          url: m.url,
          type: m.type || 'image',
          position: m.position,
          isPrimary: m.isPrimary || false,
          altText: m.altText,
        }),
      );
      await this.mediaRepository.save(mediaRecords);
    }

    // Create item specifics
    if (createDto.specifics && createDto.specifics.length > 0) {
      const specificRecords = createDto.specifics.map(s =>
        this.specificsRepository.create({
          listingId: savedListing.id,
          name: s.name,
          value: s.value,
          isRequired: s.isRequired || false,
          isCustom: s.isCustom !== false,
        }),
      );
      await this.specificsRepository.save(specificRecords);
    }

    this.logger.log(`Created listing ${savedListing.id} for user ${userId}`);

    return this.findById(savedListing.id, userId);
  }

  /**
   * Create multiple listings in batch
   */
  async createListingBatch(userId: string, createDtos: CreateListingDto[]) {
    const results = [];
    const errors = [];

    for (let i = 0; i < createDtos.length; i++) {
      try {
        const listing = await this.createListing(userId, createDtos[i]);
        results.push({ success: true, listing, index: i });
      } catch (error) {
        this.logger.error(`Failed to create listing at index ${i}:`, error);
        errors.push({
          success: false,
          index: i,
          error: error.message,
          dto: createDtos[i],
        });
      }
    }

    return {
      total: createDtos.length,
      successful: results.length,
      failed: errors.length,
      results,
      errors,
    };
  }

  async updateVerticalType(id: string, userId: string, verticalType: string): Promise<Listing> {
    const listing = await this.findById(id, userId);
    
    if (verticalType !== 'MOTOR_PARTS' && verticalType !== 'THRIFT_CLOTHES') {
      throw new BadRequestException('Invalid vertical type. Must be MOTOR_PARTS or THRIFT_CLOTHES');
    }

    listing.verticalType = verticalType as VerticalType;
    await this.listingsRepository.save(listing);

    this.logger.log(`Updated listing ${id} vertical type to ${verticalType}`);
    return listing;
  }

  async getVersions(listingId: string, userId: string) {
    const listing = await this.findById(listingId, userId);
    return this.versionsRepository.find({
      where: { listingId: listing.id },
      order: { versionNumber: 'DESC' },
    });
  }
}
