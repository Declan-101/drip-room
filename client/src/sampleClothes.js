export const sampleClothes = [
  {
    "id": "sample-83",
    "name": "Blue check shirt",
    "category": "Top",
    "color": "#274665",
    "photo": "/sample-clothes/83.webp",
    "source": "https://dummyjson.com/products/83",
    "sample": true
  },
  {
    "id": "sample-86",
    "name": "Short-sleeve shirt",
    "category": "Top",
    "color": "#b5a694",
    "photo": "/sample-clothes/86.webp",
    "source": "https://dummyjson.com/products/86",
    "sample": true
  },
  {
    "id": "sample-88",
    "name": "Red and black high-tops",
    "category": "Shoes",
    "color": "#bd3033",
    "photo": "/sample-clothes/88.webp",
    "source": "https://dummyjson.com/products/88",
    "sample": true
  },
  {
    "id": "sample-90",
    "name": "Everyday trainers",
    "category": "Shoes",
    "color": "#c6bda8",
    "photo": "/sample-clothes/90.webp",
    "source": "https://dummyjson.com/products/90",
    "sample": true
  },
  {
    "id": "sample-175",
    "name": "White backpack",
    "category": "Accessory",
    "color": "#eeeeee",
    "photo": "/sample-clothes/175.webp",
    "source": "https://dummyjson.com/products/175",
    "sample": true
  },
  {
    "id": "sample-jeans",
    "name": "Blue denim jeans",
    "category": "Bottom",
    "color": "#597fa0",
    "photo": "/sample-clothes/jeans.jpg",
    "source": "https://www.pexels.com/photo/4546763/",
    "sample": true
  },
  {
    "id": "sample-jacket",
    "name": "Denim jacket",
    "category": "Outerwear",
    "color": "#59768d",
    "photo": "/sample-clothes/jacket.jpg",
    "source": "https://www.pexels.com/photo/11096066/",
    "sample": true
  }
];

export function addMissingSamples(items) {
  const ids = new Set(items.map(item => item.id));
  return [...items, ...sampleClothes.filter(item => !ids.has(item.id)).map(item => ({ ...item }))];
}
