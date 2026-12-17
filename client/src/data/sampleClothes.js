// Sample Clothing Collection
export const sampleClothes = [

  // Blue Check Shirt
  {
    id: 'sample-83',
    name: 'Blue check shirt',
    category: 'Top',
    color: '#274665',
    photo: '/sample-clothes/83.webp',
    source: 'https://dummyjson.com/products/83',
    sample: true
  },

  // Short-Sleeve Shirt
  {
    id: 'sample-86',
    name: 'Short-sleeve shirt',
    category: 'Top',
    color: '#b5a694',
    photo: '/sample-clothes/86.webp',
    source: 'https://dummyjson.com/products/86',
    sample: true
  },

  // Red and Black High-Tops
  {
    id: 'sample-88',
    name: 'Red and black high-tops',
    category: 'Shoes',
    color: '#bd3033',
    photo: '/sample-clothes/88.webp',
    source: 'https://dummyjson.com/products/88',
    sample: true
  },

  // Everyday Trainers
  {
    id: 'sample-90',
    name: 'Everyday trainers',
    category: 'Shoes',
    color: '#c6bda8',
    photo: '/sample-clothes/90.webp',
    source: 'https://dummyjson.com/products/90',
    sample: true
  },

  // White Backpack
  {
    id: 'sample-175',
    name: 'White backpack',
    category: 'Accessory',
    color: '#eeeeee',
    photo: '/sample-clothes/175.webp',
    source: 'https://dummyjson.com/products/175',
    sample: true
  },

  // Blue Denim Jeans
  {
    id: 'sample-jeans',
    name: 'Blue denim jeans',
    category: 'Bottom',
    color: '#597fa0',
    photo: '/sample-clothes/jeans.jpg',
    source: 'https://www.pexels.com/photo/4546763/',
    sample: true
  },

  // Denim Jacket
  {
    id: 'sample-jacket',
    name: 'Denim jacket',
    category: 'Outerwear',
    color: '#59768d',
    photo: '/sample-clothes/jacket.jpg',
    source: 'https://www.pexels.com/photo/11096066/',
    sample: true
  }
];

// Add Missing Sample Clothing to the Wardrobe
export function addMissingSamples(items) {

  // Collect Existing Clothing IDs
  const ids = new Set(items.map(item => item.id));

  // Preserve Existing Items and Add Missing Samples
  return [
    ...items,

    // Prevent Duplicate Sample Items
    ...sampleClothes
      .filter(item => !ids.has(item.id))

      // Create Independent Copies of Sample Items
      .map(item => ({ ...item }))
  ];
}