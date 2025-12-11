/**
 * Script to fetch eBay clothing categories and their required fields
 * This will help us understand what fields are needed for thrift clothing listings
 */

import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

const EBAY_APP_ID = process.env.EBAY_APP_ID || 'your-app-id';
const EBAY_CERT_ID = process.env.EBAY_CERT_ID || 'your-cert-id';
const EBAY_ENVIRONMENT = process.env.EBAY_ENVIRONMENT || 'SANDBOX';

const baseUrl =
  EBAY_ENVIRONMENT === 'PRODUCTION'
    ? 'https://api.ebay.com'
    : 'https://api.sandbox.ebay.com';

async function getAccessToken(): Promise<string> {
  const authString = Buffer.from(`${EBAY_APP_ID}:${EBAY_CERT_ID}`).toString('base64');

  try {
    const response = await axios.post(
      `${baseUrl}/identity/v1/oauth2/token`,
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
    console.error('Failed to get access token:', error.response?.data || error.message);
    throw error;
  }
}

async function searchClothingCategories(token: string) {
  console.log('\n=== Searching for Clothing Categories ===\n');

  const searchTerms = [
    'mens clothing',
    'womens clothing',
    'shirts',
    't-shirts',
    'jeans',
    'dresses',
    'used clothing',
    'vintage clothing',
  ];

  const results = {};

  for (const term of searchTerms) {
    try {
      console.log(`Searching for: "${term}"`);

      const response = await axios.get(
        `${baseUrl}/commerce/taxonomy/v1/category_tree/0/get_category_suggestions`,
        {
          headers: { Authorization: `Bearer ${token}` },
          params: { q: term },
        },
      );

      const suggestions = response.data.categorySuggestions || [];
      results[term] = suggestions.slice(0, 5).map((s) => ({
        categoryId: s.category.categoryId,
        categoryName: s.category.categoryName,
        categoryTreeId: s.category.categoryTreeNodeLevel,
      }));

      console.log(`  Found ${suggestions.length} categories`);
      suggestions.slice(0, 3).forEach((s) => {
        console.log(`    - ${s.category.categoryName} (${s.category.categoryId})`);
      });
    } catch (error) {
      console.error(`  Error searching "${term}":`, error.response?.data || error.message);
    }
  }

  return results;
}

async function getCategoryDetails(token: string, categoryId: string) {
  console.log(`\n=== Getting Details for Category ${categoryId} ===\n`);

  try {
    // Get category aspects (item specifics)
    const aspectsResponse = await axios.get(
      `${baseUrl}/commerce/taxonomy/v1/category_tree/0/get_item_aspects_for_category`,
      {
        headers: { Authorization: `Bearer ${token}` },
        params: { category_id: categoryId },
      },
    );

    const aspects = aspectsResponse.data.aspects || [];

    console.log(`Found ${aspects.length} item specifics`);

    const required = [];
    const recommended = [];

    for (const aspect of aspects) {
      const detail = {
        name: aspect.localizedAspectName,
        required: aspect.aspectConstraint?.aspectRequired || false,
        dataType: aspect.aspectConstraint?.aspectDataType || 'STRING',
        mode: aspect.aspectConstraint?.aspectMode || 'FREE_TEXT',
        possibleValues:
          aspect.aspectValues?.slice(0, 10).map((v) => v.localizedValue) || [],
        totalValues: aspect.aspectValues?.length || 0,
      };

      if (detail.required) {
        required.push(detail);
      } else {
        recommended.push(detail);
      }
    }

    console.log(`\nRequired fields (${required.length}):`);
    required.forEach((r) => {
      console.log(`  - ${r.name} (${r.dataType}, ${r.mode})`);
      if (r.possibleValues.length > 0) {
        console.log(`    Values: ${r.possibleValues.slice(0, 5).join(', ')}...`);
      }
    });

    console.log(`\nRecommended fields (${recommended.length}):`);
    recommended.slice(0, 10).forEach((r) => {
      console.log(`  - ${r.name} (${r.dataType}, ${r.mode})`);
      if (r.possibleValues.length > 0 && r.possibleValues.length < 20) {
        console.log(`    Values: ${r.possibleValues.join(', ')}`);
      }
    });

    return { required, recommended };
  } catch (error) {
    console.error('Error getting category details:', error.response?.data || error.message);
    throw error;
  }
}

async function main() {
  console.log('=== eBay Clothing Categories Fetcher ===');
  console.log(`Environment: ${EBAY_ENVIRONMENT}`);
  console.log(`Base URL: ${baseUrl}\n`);

  try {
    const token = await getAccessToken();
    console.log('✓ Access token obtained\n');

    // Search for clothing categories
    const categorySuggestions = await searchClothingCategories(token);

    // Get detailed information for common clothing categories
    const commonCategories = [
      '15687', // Men's Clothing - Shirts (common category)
      '15724', // Women's Clothing - Tops & Blouses
      '11554', // Men's Jeans
      '63861', // Women's Dresses
    ];

    const categoryDetails = {};

    for (const categoryId of commonCategories) {
      try {
        const details = await getCategoryDetails(token, categoryId);
        categoryDetails[categoryId] = details;
      } catch (error) {
        console.error(`Failed to get details for category ${categoryId}`);
      }
    }

    // Save results to file
    const outputDir = path.join(__dirname, '../docs');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const output = {
      timestamp: new Date().toISOString(),
      environment: EBAY_ENVIRONMENT,
      categorySuggestions,
      categoryDetails,
    };

    const outputPath = path.join(outputDir, 'ebay-clothing-categories.json');
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

    console.log(`\n✓ Results saved to: ${outputPath}`);
  } catch (error) {
    console.error('\n✗ Script failed:', error.message);
    process.exit(1);
  }
}

main();
