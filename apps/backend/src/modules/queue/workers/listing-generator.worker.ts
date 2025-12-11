import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Job } from 'bullmq';
import { ConfigService } from '@nestjs/config';
import { Image } from '../../images/image.entity';
import { Listing, ListingStatus, ListingCondition } from '../../listings/listing.entity';
import { ListingVariation } from '../../listings/listing-variation.entity';
import { ListingSpecific } from '../../listings/listing-specific.entity';
import { ListingFitment } from '../../listings/listing-fitment.entity';
import { Batch } from '../../batch-processing/batch.entity';
import { AIProcessingService } from '../../ai-processing/ai-processing.service';
import { EbayIntegrationService } from '../../ebay-integration/ebay-integration.service';
import { QUEUE_NAMES } from '../queue.module';

@Processor('listing-generation')
export class ListingGeneratorWorker extends WorkerHost {
  private readonly logger = new Logger(ListingGeneratorWorker.name);

  constructor(
    @InjectRepository(Image)
    private imagesRepository: Repository<Image>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(ListingVariation)
    private variationsRepository: Repository<ListingVariation>,
    @InjectRepository(ListingSpecific)
    private specificsRepository: Repository<ListingSpecific>,
    @InjectRepository(ListingFitment)
    private fitmentRepository: Repository<ListingFitment>,
    @InjectRepository(Batch)
    private batchesRepository: Repository<Batch>,
    private aiProcessingService: AIProcessingService,
    private ebayIntegrationService: EbayIntegrationService,
    private configService: ConfigService,
  ) {
    super();
  }

  async process(job: Job<{ imageId: string; batchId: string }>) {
    const { imageId, batchId } = job.data;

    this.logger.log(`Generating listings for image ${imageId} (Job ${job.id})`);

    try {
      const image = await this.imagesRepository.findOne({
        where: { id: imageId },
      });

      if (!image) {
        throw new Error(`Image ${imageId} not found`);
      }

      if (!image.aiAnalysis) {
        throw new Error(`Image ${imageId} has no AI analysis`);
      }

      const batch = await this.batchesRepository.findOne({
        where: { id: batchId },
      });

      if (!batch) {
        throw new Error(`Batch ${batchId} not found`);
      }

      const variationCount =
        parseInt(this.configService.get('AI_LISTING_VARIATIONS_COUNT')) || 5;

      const listingVariations = await this.aiProcessingService.generateListings(
        imageId,
        image.aiAnalysis,
        image.s3Url,
        variationCount,
      );

      const firstVariation = listingVariations[0];

      const enrichedData = await this.ebayIntegrationService.enrichListingWithEbayData(
        image.aiAnalysis,
        {
          title: firstVariation.title,
          subtitle: firstVariation.subtitle,
          description: firstVariation.description,
          price: firstVariation.suggestedPrice,
        },
      );

      // Extract comprehensive motor parts data if available
      const rawMotorData = image.aiAnalysis.rawMotorPartsData;
      const useComprehensiveData = rawMotorData && rawMotorData.core_listing;

      const listing = this.listingsRepository.create({
        userId: batch.userId,
        imageId: image.id,
        title: useComprehensiveData ? rawMotorData.core_listing.title : enrichedData.title,
        subtitle: enrichedData.subtitle,
        description: useComprehensiveData ? rawMotorData.core_listing.description : enrichedData.description,
        price: useComprehensiveData 
          ? (rawMotorData.pricing_and_shipping?.suggested_price || enrichedData.suggestedPrice || enrichedData.price)
          : (enrichedData.suggestedPrice || enrichedData.price),
        condition: this.mapCondition(image.aiAnalysis.condition),
        ebayCategory: enrichedData.category,
        ebayCategoryId: useComprehensiveData ? rawMotorData.core_listing.category_id : enrichedData.categoryId,
        status: ListingStatus.PENDING_REVIEW,
        seoKeywords: firstVariation.seoKeywords,
        imageUrls: [image.s3Url],
        aiConfidenceScore: image.aiAnalysis.confidence,
        variationCount: listingVariations.length,
        freeShipping: useComprehensiveData ? (rawMotorData.pricing_and_shipping?.shipping_profile?.domestic_shipping_cost_estimate === 0) : false,
        returnsAccepted: useComprehensiveData ? (rawMotorData.pricing_and_shipping?.returns?.returns_accepted === 'yes') : true,
        returnPeriod: useComprehensiveData ? (rawMotorData.pricing_and_shipping?.returns?.return_window_days || 30) : 30,
        handlingTime: useComprehensiveData ? (rawMotorData.pricing_and_shipping?.shipping_profile?.handling_time_days || 3) : 3,
        quantity: useComprehensiveData ? (rawMotorData.core_listing.quantity || 1) : 1,
        verticalType: batch.verticalType,
        // Populate motor parts fields from comprehensive data or fallback to motorParts
        ...(useComprehensiveData && {
          brand: rawMotorData.motors_specific?.brand,
          manufacturerPartNumber: rawMotorData.motors_specific?.manufacturer_part_number,
          oeOemPartNumbers: rawMotorData.motors_specific?.oe_oem_part_numbers,
          interchangePartNumbers: rawMotorData.motors_specific?.interchange_part_numbers,
          partType: rawMotorData.motors_specific?.part_type,
          placementOnVehicle: this.mapPlacementOnVehicle(rawMotorData.motors_specific?.placement_on_vehicle),
          warranty: rawMotorData.motors_specific?.warranty,
          performancePart: this.mapYesNoUnknown(rawMotorData.motors_specific?.performance_part) ?? false,
          universalFitment: this.mapYesNoUnknown(rawMotorData.motors_specific?.universal_fitment) ?? false,
          vintagePart: this.mapYesNoUnknown(rawMotorData.motors_specific?.vintage_part) ?? false,
          classicPart: this.mapYesNoUnknown(rawMotorData.motors_specific?.classic_part) ?? false,
          material: rawMotorData.motors_specific?.material,
          finish: rawMotorData.motors_specific?.finish,
          countryOfManufacture: rawMotorData.motors_specific?.country_of_manufacture,
          customBundle: this.mapYesNoUnknown(rawMotorData.item_specifics?.custom_bundle) ?? false,
          hazmat: this.mapYesNoUnknown(rawMotorData.compliance?.hazmat) ?? false,
          bestOfferEnabled: rawMotorData.pricing_and_shipping?.best_offer_enabled ?? false,
          country: rawMotorData.core_listing?.location_country,
          itemLocation: rawMotorData.core_listing?.location_city,
        }),
        // Fallback to motorParts if comprehensive data not available
        ...(image.aiAnalysis.motorParts && !useComprehensiveData && {
          brand: image.aiAnalysis.motorParts.brand || image.aiAnalysis.brand,
          manufacturerPartNumber: image.aiAnalysis.motorParts.manufacturerPartNumber,
          oeOemPartNumbers: image.aiAnalysis.motorParts.oeOemPartNumbers,
          interchangePartNumbers: image.aiAnalysis.motorParts.interchangePartNumbers,
          partType: image.aiAnalysis.motorParts.partType,
          placementOnVehicle: image.aiAnalysis.motorParts.placementOnVehicle?.trim() || null,
          warranty: image.aiAnalysis.motorParts.warranty,
          performancePart: image.aiAnalysis.motorParts.performancePart ?? false,
          universalFitment: image.aiAnalysis.motorParts.universalFitment ?? false,
          material: image.aiAnalysis.motorParts.material,
          finish: image.aiAnalysis.motorParts.finish,
        }),
      });

      await this.listingsRepository.save(listing);

      for (const variation of listingVariations) {
        const listingVariation = this.variationsRepository.create({
          listingId: listing.id,
          title: variation.title,
          subtitle: variation.subtitle,
          description: variation.description,
          suggestedPrice: variation.suggestedPrice,
          seoKeywords: variation.seoKeywords,
          focusAreas: variation.focusAreas,
          aiConfidenceScore: variation.confidenceScore,
          isSelected: variation === firstVariation,
        });

        await this.variationsRepository.save(listingVariation);
      }

      if (enrichedData.itemSpecifics) {
        for (const specific of enrichedData.itemSpecifics) {
          if (specific.value) {
            const listingSpecific = this.specificsRepository.create({
              listingId: listing.id,
              name: specific.name,
              value: specific.value,
              isRequired: specific.required,
              isCustom: false,
            });

            await this.specificsRepository.save(listingSpecific);
          }
        }
      }

      // Save motor parts fitment data - prefer comprehensive data if available
      let fitmentData = [];

      if (rawMotorData?.fitment?.fitment_rows && rawMotorData.fitment.fitment_rows.length > 0) {
        // Use comprehensive fitment data
        fitmentData = rawMotorData.fitment.fitment_rows;
        this.logger.log(`Saving ${fitmentData.length} fitment records (comprehensive) for listing ${listing.id}`);
        
        for (const row of fitmentData) {
          const listingFitment = this.fitmentRepository.create({
            listingId: listing.id,
            year: row.year_exact?.toString() || (row.year_from && row.year_to ? `${row.year_from}-${row.year_to}` : row.year_from?.toString()),
            make: row.make,
            model: row.model,
            trim: row.trim,
            engine: row.engine,
            submodel: row.submodel,
            driveType: row.drive_type,
            bodyType: row.body_type,
            notes: row.fitment_notes,
          });

          await this.fitmentRepository.save(listingFitment);
        }
      } else if (image.aiAnalysis.motorParts?.fitment && image.aiAnalysis.motorParts.fitment.length > 0) {
        // Fallback to legacy motorParts fitment
        this.logger.log(`Saving ${image.aiAnalysis.motorParts.fitment.length} fitment records (legacy) for listing ${listing.id}`);
        
        for (const fitment of image.aiAnalysis.motorParts.fitment) {
          const listingFitment = this.fitmentRepository.create({
            listingId: listing.id,
            year: fitment.year,
            make: fitment.make,
            model: fitment.model,
            trim: fitment.trim,
            engine: fitment.engine,
            driveType: fitment.driveType,
            bodyType: fitment.bodyType,
          });

          await this.fitmentRepository.save(listingFitment);
        }
      }

      await this.batchesRepository.update(batchId, {
        totalListings: () => 'totalListings + 1',
      });

      this.logger.log(`Generated listing ${listing.id} with ${listingVariations.length} variations`);

      return { success: true, listingId: listing.id };
    } catch (error) {
      this.logger.error(`Failed to generate listings for image ${imageId}:`, error);
      throw error;
    }
  }

  private mapCondition(aiCondition: string): ListingCondition {
    const conditionMap: Record<string, ListingCondition> = {
      NEW: ListingCondition.NEW,
      LIKE_NEW: ListingCondition.LIKE_NEW,
      USED_EXCELLENT: ListingCondition.USED_EXCELLENT,
      USED_GOOD: ListingCondition.USED_GOOD,
      USED_ACCEPTABLE: ListingCondition.USED_ACCEPTABLE,
      FOR_PARTS: ListingCondition.FOR_PARTS,
    };

    return conditionMap[aiCondition] || ListingCondition.USED_GOOD;
  }

  private mapYesNoUnknown(value: string | undefined): boolean | undefined {
    if (!value) return undefined;
    const v = value.toLowerCase();
    if (v === 'yes') return true;
    if (v === 'no') return false;
    return undefined;
  }

  private mapPlacementOnVehicle(placements: string[] | undefined): string | null {
    if (!placements || placements.length === 0) {
      return null;
    }
    
    // Join multiple placements with comma-space
    const joined = placements.join(', ');
    
    // Return null if empty string (should never happen after length check, but defensive)
    return joined.trim() || null;
  }
}
