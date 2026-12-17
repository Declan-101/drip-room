import { addMissingSamples } from './sampleClothes';

// Original Clothing Photos
const originalPhotos = {
  '2': {
    name: 'Black jeans',
    photo: '/sample-clothes/black-jeans.jpg',
    source: 'https://www.pexels.com/photo/black-denim-jeans-on-white-panel-65676/'
  },

  '3': {
    name: 'Everyday sneakers',
    photo: '/sample-clothes/sneakers.webp',
    source: 'https://dummyjson.com/products/92'
  }
};

// Prepare Wardrobe for Example Outfits
export function prepareExampleWardrobe(items) {
  return addMissingSamples(
    items.map(item => {
      const original = originalPhotos[item.id];

      // Restore Missing Original Clothing Photos
      return original && item.name === original.name && !item.photo
        ? {
            ...item,
            photo: original.photo,
            source: original.source
          }
        : item;
    })
  );
}

// Generate Example Outfits
export function addExampleOutfits(items, outfits) {

  // Create Clothing Item Lookup
  const byId = new Map(
    items.map(item => [item.id, item])
  );

  // Find Existing Jeans or Use Sample Jeans
  const blackJeans = items.find(item =>
    item.id === '2' &&
    item.category === 'Bottom'
  )?.id || 'sample-jeans';

  // Find Existing Sneakers or Use Sample Shoes
  const sneakers = items.find(item =>
    item.id === '3' &&
    item.category === 'Shoes'
  )?.id || 'sample-90';

  // Example Outfit Templates
  const templates = [

    // Campus Casual
    [
      'campus',
      'Campus casual',
      [
        'sample-83',
        blackJeans,
        sneakers,
        'sample-175'
      ]
    ],

    // Weekend Streetwear
    [
      'weekend',
      'Weekend streetwear',
      [
        'sample-86',
        'sample-jeans',
        'sample-88'
      ]
    ],

    // Friday Denim
    [
      'denim',
      'Friday denim',
      [
        'sample-83',
        'sample-jeans',
        'sample-90',
        'sample-jacket'
      ]
    ],

    // Everyday Layers
    [
      'layers',
      'Everyday layers',
      [
        'sample-86',
        blackJeans,
        sneakers,
        'sample-jacket',
        'sample-175'
      ]
    ]
  ];

  // Track Existing Outfit IDs to Prevent Duplicates
  const ids = new Set(
    outfits.map(outfit => outfit.id)
  );

  // Preserve Existing Outfits and Add Missing Examples
  return [
    ...outfits,

    ...templates
      .filter(([id]) => !ids.has(`example-${id}`))
      .map(([id, name, pieces]) => ({
        id: `example-${id}`,
        name,
        items: pieces.map(id => ({
          ...byId.get(id)
        })),
        example: true
      }))
  ];
}