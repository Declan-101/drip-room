import { prepareExampleWardrobe, addExampleOutfits } from './exampleOutfits';
test('fills only missing original photos, preserving uploaded photos and edited items',()=>{
 const items=[{id:'2',name:'Black jeans',category:'Bottom'},{id:'3',name:'Everyday sneakers',category:'Shoes',photo:'my-photo'}];
 const next=prepareExampleWardrobe(items);expect(next[0].photo).toContain('black-jeans');expect(next[1].photo).toBe('my-photo');expect(items[0].photo).toBeUndefined();
 expect(prepareExampleWardrobe([{id:'2',name:'My renamed item'}])[0].photo).toBeUndefined();
});
test('creates four complete editable looks with optional layers, preserving existing outfits',()=>{
 const items=prepareExampleWardrobe([]);const mine={id:'mine',name:'My outfit',items:[]};const result=addExampleOutfits(items,[mine]);
 expect(result).toHaveLength(5);expect(result[0]).toBe(mine);
 for(const outfit of result.slice(1)) { expect(outfit.items.every(item=>item.id&&item.photo)).toBe(true);for(const category of ['Top','Bottom','Shoes'])expect(outfit.items.some(item=>item.category===category)).toBe(true); }
 expect(result[4].items).toHaveLength(5);expect(addExampleOutfits(items,result)).toEqual(result);
 result[1].items[0].name='Changed snapshot';expect(items.find(item=>item.id===result[1].items[0].id).name).not.toBe('Changed snapshot');
});
