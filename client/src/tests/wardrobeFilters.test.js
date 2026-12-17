import { filterClothes } from '../utils/wardrobeFilters';

// Test Wardrobe Search, Category and Style Filters
test(
  'search category and style filters combine without modifying the collection',
  () => {

    // Create Immutable Sample Wardrobe
    const items = Object.freeze([
      {
        name: 'Denim jacket',
        category: 'Outerwear',
        style: 'Streetwear'
      },
      {
        name: 'White tee',
        category: 'Top'
      },
      {
        name: 'Blue shirt',
        category: 'Top',
        style: 'Formal'
      }
    ]);

    // Verify Combined Filters and Case-Insensitive Search
    expect(
      filterClothes(items, {
        query: '  DENIM ',
        category: 'Outerwear',
        style: 'Streetwear'
      })
    ).toHaveLength(1);

    // Verify Items Without a Style Default to Casual
    expect(
      filterClothes(items, {
        category: 'Top',
        style: 'Casual'
      }).map(item => item.name)
    ).toEqual(['White tee']);

    // Verify No Results Are Returned for Unmatched Filters
    expect(
      filterClothes(items, {
        query: 'Formal',
        category: 'Shoes'
      })
    ).toEqual([]);

    // Verify Original Wardrobe Remains Unchanged
    expect(items).toHaveLength(3);
  }
);