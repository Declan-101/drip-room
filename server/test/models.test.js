import test from 'node:test';import assert from 'node:assert/strict';
import {wardrobeInput} from '../src/models.js';
const item=(id,category)=>({id,name:'Test',category,color:'#ffffff',photo:''});
test('validates complete outfits and rejects duplicate IDs, invalid colours, remote photo injection and incomplete looks',()=>{
 const items=[item('top','Top'),item('bottom','Bottom'),item('shoe','Shoes')];
 const value={revision:0,items,outfits:[{id:'look',name:'Weekend',items}]};assert.equal(wardrobeInput.safeParse(value).success,true);
 for(const invalid of [{...value,items:[items[0],items[0]]},{...value,items:[{...items[0],photo:'https://tracking.example/photo.jpg'}]},{...value,items:[{...items[0],color:'red'}]},{...value,outfits:[{...value.outfits[0],items:items.slice(0,2)}]}])assert.equal(wardrobeInput.safeParse(invalid).success,false);
});
test('MongoDB stores independent owner wardrobes and enforces one wardrobe per user',async()=>{
 const {default:mongoose}=await import('mongoose');const {Wardrobe}=await import('../src/models.js');
 const dbName=`drip_models_test_${Date.now()}`;await mongoose.connect('mongodb://127.0.0.1:27017/'+dbName);try{
 await Wardrobe.init();const owner=new mongoose.Types.ObjectId();const second=new mongoose.Types.ObjectId();
 await Wardrobe.create({owner,items:[item('top','Top')],outfits:[]});await Wardrobe.create({owner:second,items:[],outfits:[]});
 assert.equal((await Wardrobe.findOne({owner})).items.length,1);assert.equal((await Wardrobe.findOne({owner:second})).items.length,0);
 await assert.rejects(Wardrobe.create({owner,items:[],outfits:[]}),error=>error.code===11000);
 }finally{await mongoose.connection.dropDatabase();await mongoose.disconnect();}
});
