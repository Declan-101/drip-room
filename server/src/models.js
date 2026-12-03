import mongoose from 'mongoose';
import { z } from 'zod';
export const categories = ['Top', 'Bottom', 'Shoes', 'Outerwear', 'Accessory'];
const id = z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/);
const photo = z.string().max(700000).refine(value => !value || /^\/sample-clothes\/[a-zA-Z0-9.-]+$/.test(value) || /^\/api\/photos\/[a-f0-9]{24}$/.test(value), 'Choose a valid uploaded photo.');
export const itemInput = z.object({
  id, name: z.string().trim().min(1).max(80), category: z.enum(categories),
  color: z.string().regex(/^#[a-fA-F0-9]{6}$/), photo: photo.optional().default(''),
  style: z.enum(['Casual', 'Streetwear', 'Formal', 'Athletic', 'Other']).optional().default('Casual'),
  source: z.string().max(300).refine(value => /^https:\/\/(www\.pexels\.com|dummyjson\.com)\//.test(value)).optional(),
  sample: z.boolean().optional()
}).strict();
export const outfitInput = z.object({id,name:z.string().trim().min(1).max(80),items:z.array(itemInput).min(3).max(5),example:z.boolean().optional()}).strict().superRefine((value,ctx)=>{
  const cats=value.items.map(item=>item.category);
  if(new Set(cats).size!==cats.length || !['Top','Bottom','Shoes'].every(cat=>cats.includes(cat)))ctx.addIssue({code:'custom',message:'Choose one top, bottom and shoes, with optional layers.'});
});
export const wardrobeInput = z.object({revision:z.number().int().min(0),items:z.array(itemInput).max(200),outfits:z.array(outfitInput).max(200)}).strict().superRefine((value,ctx)=>{
 for(const key of ['items','outfits']) if(new Set(value[key].map(item=>item.id)).size!==value[key].length)ctx.addIssue({code:'custom',message:`Duplicate ${key} identifiers.`});
});
const itemSchema=new mongoose.Schema({id:{type:String,required:true},name:{type:String,required:true,maxLength:80},category:{type:String,enum:categories,required:true},color:{type:String,required:true},photo:String,style:String,source:String,sample:Boolean},{_id:false});
const outfitSchema=new mongoose.Schema({id:{type:String,required:true},name:{type:String,required:true,maxLength:80},items:[itemSchema],example:Boolean},{_id:false});
export const User=mongoose.model('User',new mongoose.Schema({name:{type:String,required:true,maxLength:80},email:{type:String,required:true,unique:true,index:true},passwordHash:{type:String,required:true,select:false}},{timestamps:true}));
export const Wardrobe=mongoose.model('Wardrobe',new mongoose.Schema({owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,unique:true,index:true},revision:{type:Number,default:0},items:[itemSchema],outfits:[outfitSchema]},{timestamps:true}));
export const Photo=mongoose.model('Photo',new mongoose.Schema({owner:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},data:{type:Buffer,required:true},expiresAt:{type:Date,index:{expireAfterSeconds:0}},contentType:{type:String,default:'image/jpeg'},createdAt:{type:Date,default:Date.now} }));
export function publicWardrobe(doc) { return {revision:doc.revision,items:doc.items.map(item=>item.toObject()),outfits:doc.outfits.map(outfit=>outfit.toObject())}; }
