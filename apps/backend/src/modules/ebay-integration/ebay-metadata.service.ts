import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export interface EbayCategoryMetadata {
  categoryId: string;
  categoryName: string;
  categoryTreeId: string;
  categoryPath: string;
  requiredItemSpecifics: EbayItemSpecificDetail[];
  recommendedItemSpecifics: EbayItemSpecificDetail[];
  conditionRequirements: EbayConditionRequirement[];
  listingPolicies?: Record<string, any>;
}

export interface EbayItemSpecificDetail {
  name: string;
  required: boolean;
  dataType: 'STRING' | 'NUMBER' | 'DATE' | 'SELECTION';
  mode: 'FREE_TEXT' | 'SELECTION_ONLY';
  possibleValues?: string[];
  maxValues?: number;
  hint?: string;
}

export interface EbayConditionRequirement {
  conditionId: string;
  conditionDisplayName: string;
  requiresConditionDescription: boolean;
  applicableForCategory: boolean;
}

export interface EbayComplianceValidation {
  valid: boolean;
  errors: EbayComplianceError[];
  warnings: EbayComplianceWarning[];
}

export interface EbayComplianceError {
  field: string;
  message: string;
  errorCode: string;
  severity: 'ERROR' | 'WARNING';
}

export interface EbayComplianceWarning {
  field: string;
  message: string;
  suggestion?: string;
}

export interface EbayFitmentData {
  year: string;
  make: string;
  model: string;
  trim?: string;
  engine?: string;
  kTypes?: string[];
}

@Injectable()
export class EbayMetadataService {
  private readonly logger = new Logger(EbayMetadataService.name);
  private axiosInstance: AxiosInstance;
  private baseUrl: string;
  private accessToken: string;
  private tokenExpiry: Date;

  constructor(private configService: ConfigService) {
    const environment = this.configService.get('EBAY_ENVIRONMENT') || 'SANDBOX';
    this.baseUrl =
      environment === 'PRODUCTION'
        ? 'https://api.ebay.com'
        : 'https://api.sandbox.ebay.com';

    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
    });
  }

  private async ensureValidToken(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken;
    }

    const appId = this.configService.get('EBAY_APP_ID');
    const certId = this.configService.get('EBAY_CERT_ID');
    const authString = Buffer.from(`${appId}:${certId}`).toString('base64');

    try {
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

      this.accessToken = response.data.access_token;
      this.tokenExpiry = new Date(Date.now() + response.data.expires_in * 1000 - 60000); // Refresh 1 min early

      return this.accessToken;
    } catch (error) {
      this.logger.error('Failed to get eBay access token:', error);
      throw error;
    }
  }

  /**
   * Get comprehensive category metadata including required/recommended item specifics
   */
  async getCategoryMetadata(categoryId: string): Promise<EbayCategoryMetadata> {
    const token = await this.ensureValidToken();

    try {
      // Get category details
      const categoryResponse = await this.axiosInstance.get(
        `/commerce/taxonomy/v1/category_tree/0/get_category_subtree`,
        {
          headers: { Authorization: `Bearer ${token}` },
          params: { category_id: categoryId },
        },
      );

      // Get item specifics for category
      const aspectsResponse = await this.axiosInstance.get(
        `/commerce/taxonomy/v1/category_tree/0/get_item_aspects_for_category`,
        {
          headers: { Authorization: `Bearer ${token}` },
          params: { category_id: categoryId },
        },
      );

      const category = categoryResponse.data.categorySubtree;
      const aspects = aspectsResponse.data.aspects || [];

      const requiredItemSpecifics: EbayItemSpecificDetail[] = [];
      const recommendedItemSpecifics: EbayItemSpecificDetail[] = [];

      for (const aspect of aspects) {
        const detail: EbayItemSpecificDetail = {
          name: aspect.localizedAspectName,
          required: aspect.aspectConstraint?.aspectRequired || false,
          dataType: aspect.aspectConstraint?.aspectDataType || 'STRING',
          mode: aspect.aspectConstraint?.aspectMode || 'FREE_TEXT',
          possibleValues: aspect.aspectValues?.map((v) => v.localizedValue) || [],
          maxValues: aspect.aspectConstraint?.aspectMaxLength,
          hint: aspect.aspectConstraint?.aspectUsageInstruction,
        };

        if (detail.required) {
          requiredItemSpecifics.push(detail);
        } else {
          recommendedItemSpecifics.push(detail);
        }
      }

      // Get condition requirements
      const conditionRequirements = await this.getConditionRequirements(categoryId);

      return {
        categoryId: category.category.categoryId,
        categoryName: category.category.categoryName,
        categoryTreeId: category.categoryTreeNodeLevel,
        categoryPath: this.buildCategoryPath(category),
        requiredItemSpecifics,
        recommendedItemSpecifics,
        conditionRequirements,
      };
    } catch (error) {
      this.logger.error(`Failed to get category metadata for ${categoryId}:`, error);
      throw error;
    }
  }

  /**
   * Get condition requirements for a category
   */
  private async getConditionRequirements(
    categoryId: string,
  ): Promise<EbayConditionRequirement[]> {
    // Note: In production, this would call the actual eBay Metadata API
    // For now, returning standard conditions as an example
    return [
      {
        conditionId: '1000',
        conditionDisplayName: 'New with tags',
        requiresConditionDescription: false,
        applicableForCategory: true,
      },
      {
        conditionId: '1500',
        conditionDisplayName: 'New without tags',
        requiresConditionDescription: false,
        applicableForCategory: true,
      },
      {
        conditionId: '3000',
        conditionDisplayName: 'Pre-owned',
        requiresConditionDescription: true,
        applicableForCategory: true,
      },
    ];
  }

  /**
   * Get fitment/compatibility data for Motor Parts category
   */
  async getFitmentRequirements(categoryId: string): Promise<any> {
    const token = await this.ensureValidToken();

    try {
      // This would call eBay Motors Compatibility API
      // Example endpoint structure (actual API may differ)
      const response = await this.axiosInstance.get(
        `/sell/metadata/v1/automotive/compatibility/${categoryId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      return response.data;
    } catch (error) {
      this.logger.warn(`Fitment requirements not available for category ${categoryId}`);
      return null;
    }
  }

  /**
   * Validate listing against eBay compliance rules
   */
  async validateListing(listing: any): Promise<EbayComplianceValidation> {
    const token = await this.ensureValidToken();

    try {
      const response = await this.axiosInstance.post(
        '/sell/compliance/v1/listing_violation/validate',
        {
          listings: [this.mapListingToEbayFormat(listing)],
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const violations = response.data.violations || [];
      const errors: EbayComplianceError[] = [];
      const warnings: EbayComplianceWarning[] = [];

      for (const violation of violations) {
        if (violation.severity === 'ERROR') {
          errors.push({
            field: violation.field,
            message: violation.message,
            errorCode: violation.violationCode,
            severity: 'ERROR',
          });
        } else {
          warnings.push({
            field: violation.field,
            message: violation.message,
            suggestion: violation.correctiveRecommendation,
          });
        }
      }

      return {
        valid: errors.length === 0,
        errors,
        warnings,
      };
    } catch (error) {
      this.logger.error('Failed to validate listing:', error);
      // Return basic validation for offline mode
      return this.performBasicValidation(listing);
    }
  }

  /**
   * Suggest category based on product type and attributes
   */
  async suggestCategory(productType: string, attributes: Record<string, any>): Promise<string> {
    const token = await this.ensureValidToken();

    try {
      const response = await this.axiosInstance.post(
        '/commerce/taxonomy/v1/category_tree/0/get_category_suggestions',
        {
          q: productType,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const suggestions = response.data.categorySuggestions || [];
      if (suggestions.length > 0) {
        return suggestions[0].category.categoryId;
      }

      return null;
    } catch (error) {
      this.logger.error('Failed to suggest category:', error);
      return null;
    }
  }

  private buildCategoryPath(categorySubtree: any): string {
    const names: string[] = [];
    let current = categorySubtree.category;

    while (current) {
      names.unshift(current.categoryName);
      current = current.parentCategory;
    }

    return names.join(' > ');
  }

  private mapListingToEbayFormat(listing: any): any {
    // Map internal listing format to eBay API format
    return {
      title: listing.title,
      description: listing.description,
      categoryId: listing.ebayCategoryId,
      condition: listing.condition,
      price: {
        value: listing.price,
        currency: 'USD',
      },
      // ... map other fields
    };
  }

  private performBasicValidation(listing: any): EbayComplianceValidation {
    const errors: EbayComplianceError[] = [];
    const warnings: EbayComplianceWarning[] = [];

    if (!listing.title || listing.title.length < 10) {
      errors.push({
        field: 'title',
        message: 'Title must be at least 10 characters',
        errorCode: 'TITLE_TOO_SHORT',
        severity: 'ERROR',
      });
    }

    if (!listing.ebayCategoryId) {
      errors.push({
        field: 'categoryId',
        message: 'Category is required',
        errorCode: 'MISSING_CATEGORY',
        severity: 'ERROR',
      });
    }

    if (!listing.description) {
      warnings.push({
        field: 'description',
        message: 'Description is recommended for better visibility',
      });
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}
