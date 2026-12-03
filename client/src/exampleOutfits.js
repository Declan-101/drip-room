import { addMissingSamples } from './sampleClothes';
const originalPhotos = {
  '2': { name: 'Black jeans', photo: '/sample-clothes/black-jeans.jpg', source: 'https://www.pexels.com/photo/black-denim-jeans-on-white-panel-65676/' },
  '3': { name: 'Everyday sneakers', photo: '/sample-clothes/sneakers.webp', source: 'https://dummyjson.com/products/92' }
};
export function prepareExampleWardrobe(items) {
  return addMissingSamples(items.map(item => {
    const original = originalPhotos[item.id];
    return original && item.name === original.name && !item.photo ? { ...item, photo: original.photo, source: original.source } : item;
  }));
}
export function addExampleOutfits(items, outfits) {
  const byId = new Map(items.map(item => [item.id, item]));
  const blackJeans = items.find(item => item.id === '2' && item.category === 'Bottom')?.id || 'sample-jeans';
  const sneakers = items.find(item => item.id === '3' && item.category === 'Shoes')?.id || 'sample-90';
  const templates = [
    ['campus', 'Campus casual', ['sample-83', blackJeans, sneakers, 'sample-175']],
    ['weekend', 'Weekend streetwear', ['sample-86', 'sample-jeans', 'sample-88']],
    ['denim', 'Friday denim', ['sample-83', 'sample-jeans', 'sample-90', 'sample-jacket']],
    ['layers', 'Everyday layers', ['sample-86', blackJeans, sneakers, 'sample-jacket', 'sample-175']]
  ];
  const ids = new Set(outfits.map(outfit => outfit.id));
  return [...outfits, ...templates.filter(([id]) => !ids.has(`example-${id}`)).map(([id, name, pieces]) => ({
    id: `example-${id}`, name, items: pieces.map(id => ({ ...byId.get(id) })), example: true
  }))];
}
