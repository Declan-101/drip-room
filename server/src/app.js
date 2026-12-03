import express from 'express';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import mongoose from 'mongoose';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { User, Wardrobe, Photo, wardrobeInput, publicWardrobe } from './models.js';
import { savePhoto, getPhoto } from './photos.js';
import { hashPassword, verifyPassword } from './passwords.js';
const loginInput=z.object({email:z.email().max(254).transform(value=>value.toLowerCase()),password:z.string().min(10).max(128)}).strict();
const signupInput=loginInput.extend({name:z.string().trim().min(1).max(80)});
const person=user=>({id:user._id.toString(),name:user.name,email:user.email});
const newToken=()=>randomBytes(32).toString('hex');
const regenerate=req=>new Promise((resolve,reject)=>req.session.regenerate(error=>error?reject(error):resolve()));
const saveSession=req=>new Promise((resolve,reject)=>req.session.save(error=>error?reject(error):resolve()));
export function createApp({mongoUrl,secret,production=false,appOrigin='http://127.0.0.1:3010',clientDir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../client/build')}) {
 if(!secret||secret.length<32||secret.startsWith('replace-with-'))throw new Error('SESSION_SECRET must contain at least 32 characters.');
 const app=express();if(production)app.set('trust proxy',1);app.disable('x-powered-by');
 app.use(helmet({contentSecurityPolicy:{directives:{defaultSrc:["'self'"],imgSrc:["'self'",'data:','blob:'],styleSrc:["'self'","'unsafe-inline'"],scriptSrc:["'self'"],connectSrc:["'self'"],upgradeInsecureRequests:production?[]:null}},strictTransportSecurity:production?undefined:false}));
 app.use('/api',(req,res,next)=>{res.set('Cache-Control','no-store');next();});
 app.use('/api',rateLimit({windowMs:15*60*1000,limit:1000,standardHeaders:'draft-8',legacyHeaders:false}));
 app.use(express.json({limit:'2mb'}));
 const store=MongoStore.create({mongoUrl,collectionName:'sessions',ttl:7*24*60*60});app.locals.sessionStore=store;
 app.use(session({name:'drip.sid',secret,store,resave:false,saveUninitialized:false,unset:'destroy',cookie:{httpOnly:true,secure:production,sameSite:'lax',maxAge:7*24*60*60*1000}}));
 app.use('/api',(req,res,next)=>{
  if(!['GET','HEAD','OPTIONS'].includes(req.method)) {
   if((req.get('Origin')&&req.get('Origin')!==appOrigin)||!req.session.csrf||req.get('X-CSRF-Token')!==req.session.csrf)return res.status(403).json({error:'Your session expired. Refresh the page and try again.'});
  }next();
 });
 const authLimit=rateLimit({windowMs:15*60*1000,limit:25,standardHeaders:'draft-8',legacyHeaders:false});
 const dummyHash=hashPassword(randomBytes(32).toString('hex'));
 app.get('/api/health',(_req,res)=>res.status(mongoose.connection.readyState===1?200:503).json({ready:mongoose.connection.readyState===1}));
 app.get('/api/auth/session',async(req,res)=>{req.session.csrf ||=newToken();const user=req.session.userId?await User.findById(req.session.userId):null;if(!user)delete req.session.userId;res.json({user:user?person(user):null,csrf:req.session.csrf});});
 app.post('/api/auth/signup',authLimit,async(req,res)=>{
  const input=signupInput.parse(req.body);const user=await User.create({...input,password:undefined,passwordHash:await hashPassword(input.password)});
  await regenerate(req);req.session.userId=user.id;req.session.csrf=newToken();await saveSession(req);res.status(201).json({user:person(user),csrf:req.session.csrf});
 });
 app.post('/api/auth/login',authLimit,async(req,res)=>{
  const input=loginInput.parse(req.body);const user=await User.findOne({email:input.email}).select('+passwordHash');
  const valid=await verifyPassword(input.password,user?.passwordHash||await dummyHash);
  if(!user||!valid)return res.status(401).json({error:'Email or password is incorrect.'});
  await regenerate(req);req.session.userId=user.id;req.session.csrf=newToken();await saveSession(req);res.json({user:person(user),csrf:req.session.csrf});
 });
 app.post('/api/auth/logout',async(req,res)=>{await new Promise((resolve,reject)=>req.session.destroy(error=>error?reject(error):resolve()));res.clearCookie('drip.sid',{httpOnly:true,secure:production,sameSite:'lax'});res.json({ok:true});});
 app.use('/api',(req,res,next)=>req.session.userId?next():res.status(401).json({error:'Sign in to access your wardrobe.'}));
 app.post('/api/photos',rateLimit({windowMs:15*60*1000,limit:100,standardHeaders:'draft-8',legacyHeaders:false}),savePhoto);
 app.get('/api/photos/:id',getPhoto);
 app.get('/api/wardrobe',async(req,res)=>{const doc=await Wardrobe.findOneAndUpdate({owner:req.session.userId},{$setOnInsert:{items:[],outfits:[],revision:0}},{upsert:true,returnDocument:'after',setDefaultsOnInsert:true});res.json(publicWardrobe(doc));});
 app.put('/api/wardrobe',async(req,res)=>{
  const input=wardrobeInput.parse(req.body);
  const photoIds=[...new Set([...input.items,...input.outfits.flatMap(outfit=>outfit.items)].map(item=>item.photo).filter(value=>value?.startsWith('/api/photos/')).map(value=>value.split('/').pop()))];
  if(photoIds.length && await Photo.countDocuments({_id:{$in:photoIds},owner:req.session.userId})!==photoIds.length)return res.status(400).json({error:'One or more photos are unavailable to this account.'});
  const doc=await Wardrobe.findOneAndUpdate({owner:req.session.userId,revision:input.revision},{$set:{items:input.items,outfits:input.outfits},$inc:{revision:1}},{returnDocument:'after',runValidators:true});
  if(!doc)return res.status(409).json({error:'Your wardrobe changed in another tab. Reload to get the latest version before editing.'});
  // Retain referenced snapshots; allow abandoned uploads and removed photos to expire after a day.
  await Photo.updateMany({owner:req.session.userId,_id:{$in:photoIds}},{$unset:{expiresAt:1}});
  await Photo.updateMany({owner:req.session.userId,_id:{$nin:photoIds},expiresAt:{$exists:false}},{$set:{expiresAt:new Date(Date.now()+24*60*60*1000)}});
  res.json(publicWardrobe(doc));
 });
 app.use('/api',(_req,res)=>res.status(404).json({error:'Not found.'}));
 app.use(express.static(clientDir,{index:false,setHeaders(res,file){if(file.endsWith('sw.js')||file.endsWith('index.html'))res.setHeader('Cache-Control','no-cache');}}));
 app.get('/{*path}',(req,res,next)=>{if(!req.accepts('html'))return next();res.set('Cache-Control','no-cache').sendFile(path.join(clientDir,'index.html'));});
 app.use((error,_req,res,_next)=>{
  if(error instanceof z.ZodError)return res.status(400).json({error:error.issues.map(issue=>issue.message).join(' ')});
  if(error.code===11000)return res.status(409).json({error:'An account with this email already exists.'});
  if(error.type==='entity.too.large')return res.status(413).json({error:'This upload is too large.'});
  if(error instanceof SyntaxError && 'body' in error)return res.status(400).json({error:'Invalid request.'});
  console.error('Request failed:',error.name);res.status(500).json({error:'Something went wrong. Please try again.'});
 });return app;
}
