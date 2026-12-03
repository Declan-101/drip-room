import { sampleClothes, addMissingSamples } from './sampleClothes';
test('sample wardrobe covers every category with unique IDs and local photos', () => {
 expect(new Set(sampleClothes.map(item=>item.category))).toEqual(new Set(['Top','Bottom','Shoes','Outerwear','Accessory']));
 expect(new Set(sampleClothes.map(item=>item.id)).size).toBe(sampleClothes.length);
 expect(sampleClothes.every(item=>item.photo.startsWith('/sample-clothes/') && item.source.startsWith('https://'))).toBe(true);
});
test('adding samples preserves existing edits and is repeatable without duplicates',()=>{
 const existing=Object.freeze({...sampleClothes[0],name:'My custom name',photo:'data:image/jpeg;base64,custom'});
 const personal=Object.freeze({id:'mine',name:'Personal shirt'});
 const items=Object.freeze([existing,personal]);const added=addMissingSamples(items);
 expect(added[0]).toBe(existing);expect(added[1]).toBe(personal);
 expect(addMissingSamples(added)).toEqual(added);expect(items).toHaveLength(2);
});
