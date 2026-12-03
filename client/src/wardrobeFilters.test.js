import {filterClothes} from './wardrobeFilters';
test('search category and style filters combine without modifying the collection',()=>{
 const items=Object.freeze([{name:'Denim jacket',category:'Outerwear',style:'Streetwear'},{name:'White tee',category:'Top'},{name:'Blue shirt',category:'Top',style:'Formal'}]);
 expect(filterClothes(items,{query:'  DENIM ',category:'Outerwear',style:'Streetwear'})).toHaveLength(1);
 expect(filterClothes(items,{category:'Top',style:'Casual'}).map(item=>item.name)).toEqual(['White tee']);
 expect(filterClothes(items,{query:'Formal',category:'Shoes'})).toEqual([]);expect(items).toHaveLength(3);
});
