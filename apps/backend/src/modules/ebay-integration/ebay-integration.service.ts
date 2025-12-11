import { Injectable, Logger } from '@nestjs/common';
import { EbayApiService } from './ebay-api.service';
import { ProductAnalysis } from '../ai-processing/openai.service';

@Injectable()
export class EbayIntegrationService {
  private readonly logger = new Logger(EbayIntegrationService.name);

  constructor(private ebayApiService: EbayApiService) {}

  async findBestCategory(productAnalysis: ProductAnalysis) {
    const categoryQuery = productAnalysis.suggestedCategory || productAnalysis.productType;

    const categories = await this.ebayApiService.searchCategories(categoryQuery, 5);

    if (categories.length === 0) {
      return null;
    }

    return categories[0];
  }

  async getItemSpecificsForProduct(productAnalysis: ProductAnalysis, categoryId: string) {
    // Skip if no valid category ID
    if (!categoryId || categoryId.trim() === '') {
      this.logger.warn('No valid category ID provided for item specifics');
      return [];
    }

    const specifics = await this.ebayApiService.getCategorySpecifics(categoryId);

    const populated = specifics.map((specific) => {
      let value = '';

      switch (specific.name.toLowerCase()) {
        case 'brand':
          value = productAnalysis.brand || '';
          break;
        case 'model':
          value = productAnalysis.model || '';
          break;
        case 'color':
          value = productAnalysis.colors.join(', ');
          break;
        case 'material':
          value = productAnalysis.materials.join(', ');
          break;
        case 'condition':
          value = productAnalysis.condition;
          break;
      }

      return {
        name: specific.name,
        value,
        required: specific.required,
        possibleValues: specific.possibleValues,
      };
    });

    return populated;
  }

  async findPriceComparables(productAnalysis: ProductAnalysis, categoryId?: string) {
    const searchQuery = [
      productAnalysis.brand,
      productAnalysis.model,
      productAnalysis.productType,
    ]
      .filter(Boolean)
      .join(' ');

    const comparables = await this.ebayApiService.findComparables(searchQuery, categoryId, 20);

    const prices = comparables.map((c) => parseFloat(c.price.value)).filter((p) => !isNaN(p));

    if (prices.length === 0) {
      return {
        comparables: [],
        averagePrice: 0,
        minPrice: 0,
        maxPrice: 0,
      };
    }

    prices.sort((a, b) => a - b);

    const averagePrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const minPrice = prices[0];
    const maxPrice = prices[prices.length - 1];

    return {
      comparables,
      averagePrice,
      minPrice,
      maxPrice,
    };
  }

  async enrichListingWithEbayData(
    productAnalysis: ProductAnalysis,
    baseListingData: any,
  ) {
    const category = await this.findBestCategory(productAnalysis);

    if (!category) {
      this.logger.warn('No category found for product');
      return baseListingData;
    }

    const itemSpecifics = await this.getItemSpecificsForProduct(
      productAnalysis,
      category.categoryId,
    );

    const pricingData = await this.findPriceComparables(productAnalysis, category.categoryId);

    return {
      ...baseListingData,
      category: category.categoryName,
      categoryId: category.categoryId,
      itemSpecifics,
      marketPricing: pricingData,
      suggestedPrice: pricingData.averagePrice || baseListingData.price,
    };
  }
}
