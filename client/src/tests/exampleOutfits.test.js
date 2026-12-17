import {
  prepareExampleWardrobe,
  addExampleOutfits
} from '../data/exampleOutfits';

// Test 1: Restore Missing Original Clothing Photos
test(
  'fills only missing original photos, preserving uploaded photos and edited items',
  () => {

    // Prepare Test Clothing Items
    const items = [
      {
        id: '2',
        name: 'Black jeans',
        category: 'Bottom'
      },
      {
        id: '3',
        name: 'Everyday sneakers',
        category: 'Shoes',
        photo: 'my-photo'
      }
    ];

    // Prepare Example Wardrobe
    const next = prepareExampleWardrobe(items);

    // Verify Missing Photos Are Restored
    expect(next[0].photo).toContain('black-jeans');

    // Verify Uploaded Photos Are Preserved
    expect(next[1].photo).toBe('my-photo');

    // Ensure Original Clothing Data Remains Unchanged
    expect(items[0].photo).toBeUndefined();

    // Verify Renamed Items Are Not Overwritten
    expect(
      prepareExampleWardrobe([
        {
          id: '2',
          name: 'My renamed item'
        }
      ])[0].photo
    ).toBeUndefined();
  }
);

// Test 2: Generate Complete Example Outfits
test(
  'creates four complete editable looks with optional layers, preserving existing outfits',
  () => {

    // Prepare Sample Wardrobe
    const items = prepareExampleWardrobe([]);

    // Create Existing User Outfit
    const mine = {
      id: 'mine',
      name: 'My outfit',
      items: []
    };

    // Generate Example Outfits
    const result = addExampleOutfits(items, [mine]);

    // Verify Four Examples and Existing Outfit Are Present
    expect(result).toHaveLength(5);
    expect(result[0]).toBe(mine);

    // Validate Each Example Outfit
    for (const outfit of result.slice(1)) {

      // Verify Every Clothing Item Has an ID and Photo
      expect(
        outfit.items.every(item => item.id && item.photo)
      ).toBe(true);

      // Verify All Required Clothing Categories Are Included
      for (const category of ['Top', 'Bottom', 'Shoes']) {
        expect(
          outfit.items.some(item => item.category === category)
        ).toBe(true);
      }
    }

    // Verify Optional Layers and Accessories Are Included
    expect(result[4].items).toHaveLength(5);

    // Verify Duplicate Example Outfits Are Prevented
    expect(
      addExampleOutfits(items, result)
    ).toEqual(result);

    // Verify Outfit Snapshots Can Be Edited Independently
    result[1].items[0].name = 'Changed snapshot';

    expect(
      items.find(item => item.id === result[1].items[0].id).name
    ).not.toBe('Changed snapshot');
  }
);