// Available Clothing Styles
export const styles = [
  'Casual',
  'Streetwear',
  'Formal',
  'Athletic',
  'Other'
];

// Filter Wardrobe Items by Category, Style and Search Query
export function filterClothes(
  items,
  {
    category = 'All',
    style = 'All',
    query = ''
  }
) {

  // Normalise Search Query
  const search = query.trim().toLowerCase();

  // Return Clothing Items That Match Selected Filters
  return items.filter(item =>

    // Match Selected Clothing Category
    (category === 'All' || item.category === category) &&

    // Match Selected Style, Defaulting to Casual
    (style === 'All' || (item.style || 'Casual') === style) &&

    // Match Search Query Against Clothing Details
    (
      !search ||
      [
        item.name,
        item.category,
        item.style || 'Casual'
      ].some(value =>
        value.toLowerCase().includes(search)
      )
    )
  );
}