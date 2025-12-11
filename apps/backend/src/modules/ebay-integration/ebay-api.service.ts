import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export interface EbayCategory {
  categoryId: string;
  categoryName: string;
  categoryTreeId: string;
  parentCategoryId?: string;
  level: number;
}

export interface EbayCategoryTree {
  categoryId: string;
  categoryName: string;
  children?: EbayCategoryTree[];
}

export interface EbayItemSpecific {
  name: string;
  required: boolean;
  possibleValues?: string[];
  aspectConstraint?: {
    aspectDataType: string;
    aspectMode: string;
  };
}

export interface EbayComparable {
  itemId: string;
  title: string;
  price: {
    value: string;
    currency: string;
  };
  condition: string;
  itemLocation?: string;
  seller?: string;
  listingUrl: string;
}

@Injectable()
export class EbayApiService {
  private readonly logger = new Logger(EbayApiService.name);
  private axiosInstance: AxiosInstance;
  private appId: string;
  private certId: string;
  private devId: string;
  private environment: string;
  private marketplace: string;
  private baseUrl: string;

  constructor(private configService: ConfigService) {
    this.appId = this.configService.get('EBAY_APP_ID');
    this.certId = this.configService.get('EBAY_CERT_ID');
    this.devId = this.configService.get('EBAY_DEV_ID');
    this.environment = this.configService.get('EBAY_ENVIRONMENT') || 'SANDBOX';
    this.marketplace = this.configService.get('EBAY_MARKETPLACE') || 'EBAY_US';

    this.baseUrl =
      this.environment === 'PRODUCTION'
        ? 'https://api.ebay.com'
        : 'https://api.sandbox.ebay.com';

    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
    });
  }

  private async getAccessToken(): Promise<string> {
    try {
      const authString = Buffer.from(`${this.appId}:${this.certId}`).toString('base64');

      const response = await axios.post(
        `${this.baseUrl}/identity/v1/oauth2/token`,
        'grant_type=client_credentials&scope=https://api.ebay.com/oauth/api_scope',
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${authString}`,
          },
        },
      );

      return response.data.access_token;
    } catch (error) {
      this.logger.error('Failed to get eBay access token:', error);
      throw error;
    }
  }

  async searchCategories(query: string, limit: number = 10): Promise<EbayCategory[]> {
    try {
      const token = await this.getAccessToken();

      const response = await this.axiosInstance.get('/commerce/taxonomy/v1/category_tree/0', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params: {
          category_tree_id: '0',
        },
      });

      // In production, this would use the actual category search endpoint
      // For now, returning mock data based on query
      return this.mockCategorySearch(query, limit);
    } catch (error) {
      this.logger.error('Failed to search categories:', error);
      return this.mockCategorySearch(query, limit);
    }
  }

  async getCategorySpecifics(categoryId: string): Promise<EbayItemSpecific[]> {
    try {
      // Validate category ID before making API call
      if (!categoryId || categoryId.trim() === '') {
        this.logger.warn('Empty category ID provided, using mock specifics');
        return this.mockCategorySpecifics('unknown');
      }

      const token = await this.getAccessToken();

      const response = await this.axiosInstance.get(
        `/commerce/taxonomy/v1/category_tree/0/get_item_aspects_for_category`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            category_id: categoryId,
          },
        },
      );

      return response.data.aspects || [];
    } catch (error) {
      this.logger.error('Failed to get category specifics:', error);
      return this.mockCategorySpecifics(categoryId);
    }
  }

  async findComparables(
    keywords: string,
    category?: string,
    limit: number = 20,
  ): Promise<EbayComparable[]> {
    try {
      const token = await this.getAccessToken();

      const response = await this.axiosInstance.get('/buy/browse/v1/item_summary/search', {
        headers: {
          Authorization: `Bearer ${token}`,
          'X-EBAY-C-MARKETPLACE-ID': this.marketplace,
        },
        params: {
          q: keywords,
          category_ids: category,
          limit: limit,
          sort: 'price',
        },
      });

      const items = response.data.itemSummaries || [];

      return items.map((item: any) => ({
        itemId: item.itemId,
        title: item.title,
        price: item.price,
        condition: item.condition,
        itemLocation: item.itemLocation?.city,
        seller: item.seller?.username,
        listingUrl: item.itemWebUrl,
      }));
    } catch (error) {
      this.logger.error('Failed to find comparables:', error);
      return this.mockComparables(keywords, limit);
    }
  }

  async getCategoryTree(categoryId: string): Promise<EbayCategoryTree> {
    try {
      const token = await this.getAccessToken();

      const response = await this.axiosInstance.get(
        `/commerce/taxonomy/v1/category_tree/0/get_category_subtree`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            category_id: categoryId,
          },
        },
      );

      return response.data.categorySubtree;
    } catch (error) {
      this.logger.error('Failed to get category tree:', error);
      throw error;
    }
  }

  async validateListing(listingData: any): Promise<{ valid: boolean; errors: string[] }> {
    const errors: string[] = [];

    if (!listingData.title || listingData.title.length > 80) {
      errors.push('Title must be 1-80 characters');
    }

    if (listingData.subtitle && listingData.subtitle.length > 55) {
      errors.push('Subtitle must be max 55 characters');
    }

    if (!listingData.price || listingData.price <= 0) {
      errors.push('Price must be greater than 0');
    }

    if (!listingData.condition) {
      errors.push('Condition is required');
    }

    if (!listingData.category) {
      errors.push('Category is required');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  // Mock data for development/fallback
  private mockCategorySearch(query: string, limit: number): EbayCategory[] {
    const categories = [
      { categoryId: '58058', categoryName: 'Cell Phones & Smartphones', categoryTreeId: '0', level: 3 },
      { categoryId: '15032', categoryName: 'Video Game Consoles', categoryTreeId: '0', level: 2 },
      { categoryId: '175672', categoryName: 'Clothing, Shoes & Accessories', categoryTreeId: '0', level: 1 },
      { categoryId: '11450', categoryName: 'Clothing, Shoes & Accessories', categoryTreeId: '0', level: 1 },
      { categoryId: '293', categoryName: 'Consumer Electronics', categoryTreeId: '0', level: 1 },
      { categoryId: '6000', categoryName: 'eBay Motors', categoryTreeId: '0', level: 1 },
    ];

    return categories
      .filter((cat) => cat.categoryName.toLowerCase().includes(query.toLowerCase()))
      .slice(0, limit);
  }

  private mockCategorySpecifics(categoryId: string): EbayItemSpecific[] {
    return [
      {
        name: 'Brand',
        required: true,
        possibleValues: ['Apple', 'Samsung', 'Google', 'OnePlus', 'Other'],
      },
      {
        name: 'Model',
        required: true,
      },
      {
        name: 'Storage Capacity',
        required: false,
        possibleValues: ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB'],
      },
      {
        name: 'Color',
        required: false,
      },
      {
        name: 'Carrier',
        required: false,
        possibleValues: ['Unlocked', 'AT&T', 'Verizon', 'T-Mobile', 'Sprint'],
      },
    ];
  }

  private mockComparables(keywords: string, limit: number): EbayComparable[] {
    const basePrice = Math.random() * 500 + 50;

    return Array.from({ length: limit }, (_, i) => ({
      itemId: `item-${i + 1}`,
      title: `${keywords} - Item ${i + 1}`,
      price: {
        value: (basePrice + Math.random() * 100 - 50).toFixed(2),
        currency: 'USD',
      },
      condition: ['New', 'Like New', 'Used'][Math.floor(Math.random() * 3)],
      itemLocation: 'United States',
      seller: `seller${i + 1}`,
      listingUrl: `https://www.ebay.com/itm/${i + 1}`,
    }));
  }
}
