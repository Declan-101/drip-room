import {
  sampleClothes,
  addMissingSamples
} from '../data/sampleClothes';

// Test 1: Validate Sample Wardrobe Data
test(
  'sample wardrobe covers every category with unique IDs and local photos',
  () => {

    // Verify All Required Clothing Categories Are Included
    expect(
      new Set(sampleClothes.map(item => item.category))
    ).toEqual(
      new Set([
        'Top',
        'Bottom',
        'Shoes',
        'Outerwear',
        'Accessory'
      ])
    );

    // Verify Every Sample Item Has a Unique ID
    expect(
      new Set(sampleClothes.map(item => item.id)).size
    ).toBe(sampleClothes.length);

    // Verify Local Photo Paths and Secure Source URLs
    expect(
      sampleClothes.every(item =>
        item.photo.startsWith('/sample-clothes/') &&
        item.source.startsWith('https://')
      )
    ).toBe(true);
  }
);

// Test 2: Preserve Existing Items and Prevent Duplicates
test(
  'adding samples preserves existing edits and is repeatable without duplicates',
  () => {

    // Create an Edited Sample Clothing Item
    const existing = Object.freeze({
      ...sampleClothes[0],
      name: 'My custom name',
      photo: 'data:image/jpeg;base64,custom'
    });

    // Create a Personal Clothing Item
    const personal = Object.freeze({
      id: 'mine',
      name: 'Personal shirt'
    });

    // Create an Immutable Wardrobe
    const items = Object.freeze([
      existing,
      personal
    ]);

    // Add Missing Sample Clothing
    const added = addMissingSamples(items);

    // Verify Existing Edited Item Is Preserved
    expect(added[0]).toBe(existing);

    // Verify Personal Clothing Item Is Preserved
    expect(added[1]).toBe(personal);

    // Verify Repeated Calls Do Not Create Duplicates
    expect(
      addMissingSamples(added)
    ).toEqual(added);

    // Verify Original Wardrobe Remains Unchanged
    expect(items).toHaveLength(2);
  }
);