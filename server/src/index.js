import 'dotenv/config';import mongoose from 'mongoose';import { createApp } from './app.js';import {User,Wardrobe,Photo} from './models.js';
const production=process.env.NODE_ENV==='production';const mongoUrl=process.env.MONGODB_URI||'mongodb://127.0.0.1:27017/drip_room';
if(production&&(!process.env.MONGODB_URI||!process.env.APP_ORIGIN?.startsWith('https://')))throw new Error('Production requires MONGODB_URI and an HTTPS APP_ORIGIN.');
await mongoose.connect(mongoUrl);await Promise.all([User.init(),Wardrobe.init(),Photo.init()]);const port=Number(process.env.PORT||3010);
const app=createApp({mongoUrl,secret:process.env.SESSION_SECRET,production,appOrigin:process.env.APP_ORIGIN||`http://127.0.0.1:${port}`});
const server=app.listen(port,()=>console.log(`Drip Room listening on port ${port}`));
async function shutdown(){server.close(async()=>{await app.locals.sessionStore.close();await mongoose.disconnect();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();}
process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
