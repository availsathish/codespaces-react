/**
 * Inventory Matching Service
 * Handles fuzzy matching of extracted part names with inventory database
 */

const FuzzySet = require('fuzzyset');

// Reference database for RKM LOOM SPARES parts
const BRAND_DATABASE = {
  brands: ['Picanol', 'Toyota', 'Tsudakoma'],
  commonParts: {
    picanol: [
      'Rapier Gripper',
      'Rapier Head',
      'Cam',
      'Heald',
      'Reed',
      'Doby',
      'Selector',
      'Coupling',
      'Bearing',
      'Belt',
      'Pulley'
    ],
    toyota: [
      'Air Jet Nozzle',
      'Spindle',
      'Shuttle',
      'Tensioner',
      'Reducer',
      'Motor',
      'Brake'
    ],
    tsudakoma: [
      'Selector',
      'Feeder',
      'Warp Beam',
      'Harness',
      'Guide',
      'Tension Ring'
    ]
  },
  commonVariations: {
    'picanl': 'Picanol',
    'picanol gripper': 'Rapier Gripper',
    'toyata': 'Toyota',
    'tsuda': 'Tsudakoma',
    'air jet': 'Air Jet Nozzle',
    'selector': 'Selector'
  }
};

/**
 * Match extracted part names against inventory database
 * @param {string[]} partNames - Array of part names extracted from invoice
 * @param {Object} inventoryDatabase - Database of inventory items
 * @returns {Promise<Object>} Match results with scores
 */
async function matchPartsWithInventory(partNames, inventoryDatabase = null) {
  const matches = {};

  for (const partName of partNames) {
    matches[partName] = await fuzzyMatchPart(partName, inventoryDatabase);
  }

  return matches;
}

/**
 * Perform fuzzy matching for a single part
 * @param {string} partName - Part name to match
 * @param {Object} inventoryDatabase - Database of inventory items
 * @returns {Promise<Object>} Top matches with scores
 */
async function fuzzyMatchPart(partName, inventoryDatabase = null) {
  const cleanedName = partName.trim().toLowerCase();

  // First check common variations
  if (BRAND_DATABASE.commonVariations[cleanedName]) {
    return {
      matchType: 'variation',
      suggestedName: BRAND_DATABASE.commonVariations[cleanedName],
      matchScore: 1.0,
      alternatives: []
    };
  }

  // Build fuzzy set from all known parts
  const allParts = [];
  for (const brand in BRAND_DATABASE.commonParts) {
    allParts.push(...BRAND_DATABASE.commonParts[brand]);
  }

  // Add inventory database parts if provided
  if (inventoryDatabase && Array.isArray(inventoryDatabase)) {
    allParts.push(...inventoryDatabase.map(item => item.name));
  }

  const fuzzySet = FuzzySet(allParts);
  const results = fuzzySet.get(cleanedName);

  if (!results || results.length === 0) {
    return {
      matchType: 'no-match',
      suggestedName: null,
      matchScore: 0,
      alternatives: []
    };
  }

  // Filter by confidence threshold (0.85)
  const validMatches = results.filter(([score]) => score >= 0.85);

  if (validMatches.length === 0) {
    return {
      matchType: 'low-confidence',
      suggestedName: results[0][1],
      matchScore: results[0][0],
      alternatives: results.slice(1, 3).map(([score, name]) => ({ name, score }))
    };
  }

  return {
    matchType: 'high-confidence',
    suggestedName: validMatches[0][1],
    matchScore: validMatches[0][0],
    alternatives: validMatches.slice(1, 3).map(([score, name]) => ({ name, score }))
  };
}

/**
 * Identify brand from part name using fuzzy matching
 * @param {string} partName - Part name to analyze
 * @returns {Object} Brand identification result
 */
function identifyBrand(partName) {
  const cleanedName = partName.toLowerCase();
  const brandFuzzySet = FuzzySet(BRAND_DATABASE.brands);
  
  const results = brandFuzzySet.get(cleanedName);
  
  if (!results || results.length === 0) {
    // Try to identify by keywords
    for (const brand of BRAND_DATABASE.brands) {
      if (cleanedName.includes(brand.toLowerCase())) {
        return {
          brand,
          confidence: 0.95,
          method: 'keyword-match'
        };
      }
    }
    return {
      brand: null,
      confidence: 0,
      method: 'no-match'
    };
  }

  return {
    brand: results[0][1],
    confidence: results[0][0],
    method: 'fuzzy-match'
  };
}

/**
 * Validate and correct GST number format
 * @param {string} gstNumber - GST number to validate
 * @returns {Object} Validation result
 */
function validateGSTNumber(gstNumber) {
  // Indian GST format: 2 digits state code + 10 digits PAN + 1 check digit = 15 chars
  const gstRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9]{1}$/;
  
  const cleaned = gstNumber.toUpperCase().replace(/[^A-Z0-9]/g, '');
  
  return {
    isValid: gstRegex.test(cleaned),
    formatted: cleaned,
    original: gstNumber,
    format: 'Indian GST (SSPPPPPPPPPCDD)'
  };
}

/**
 * Validate and parse date in Indian format
 * @param {string} dateStr - Date string (DD-MM-YYYY)
 * @returns {Object} Parsed date object
 */
function validateDateFormat(dateStr) {
  const dateRegex = /^(\d{2})-(\d{2})-(\d{4})$/;
  const match = dateStr.match(dateRegex);

  if (!match) {
    return {
      isValid: false,
      original: dateStr,
      error: 'Invalid format. Expected DD-MM-YYYY'
    };
  }

  const [_, day, month, year] = match;
  const date = new Date(`${year}-${month}-${day}`);

  if (isNaN(date.getTime())) {
    return {
      isValid: false,
      original: dateStr,
      error: 'Invalid date values'
    };
  }

  return {
    isValid: true,
    original: dateStr,
    parsed: date,
    formatted: dateStr,
    timestamp: date.getTime()
  };
}

module.exports = {
  matchPartsWithInventory,
  fuzzyMatchPart,
  identifyBrand,
  validateGSTNumber,
  validateDateFormat,
  BRAND_DATABASE
};
