import sharp from 'sharp';
import { z } from 'zod';
import { Photo } from './models.js';
const input=z.object({photo:z.string().max(700000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/)}).strict();
export async function savePhoto(req,res) {
 const {photo}=input.parse(req.body);
 if(await Photo.countDocuments({owner:req.session.userId})>=600)return res.status(409).json({error:'Your account photo limit has been reached. Please remove unused photos and try again later.'});
 try {
  const buffer=Buffer.from(photo.split(',')[1],'base64');
  const image=sharp(buffer,{limitInputPixels:20000000,animated:false});
  const metadata=await image.metadata();
  if(!['jpeg','png','webp'].includes(metadata.format))return res.status(400).json({error:'Choose a JPG, PNG or WebP image.'});
  const data=await image.rotate().resize(1000,1000,{fit:'inside',withoutEnlargement:true}).flatten({background:'#ffffff'}).jpeg({quality:80}).toBuffer();
  const saved=await Photo.create({owner:req.session.userId,data,contentType:'image/jpeg',expiresAt:new Date(Date.now()+24*60*60*1000)});
  res.status(201).json({photo:`/api/photos/${saved.id}`});
 }catch(error){if(error.name==='ValidationError')throw error;res.status(400).json({error:'This image could not be opened. Choose another photo.'});}
}
export async function getPhoto(req,res) {
 if(!/^[a-f0-9]{24}$/.test(req.params.id))return res.status(404).end();
 const photo=await Photo.findOne({_id:req.params.id,owner:req.session.userId});
 if(!photo)return res.status(404).end();res.type('image/jpeg').set('X-Content-Type-Options','nosniff').send(photo.data);
}
