import { before,after,test } from 'node:test';import assert from 'node:assert/strict';import mongoose from 'mongoose';import supertest from 'supertest';import {createApp} from '../src/app.js';import {User} from '../src/models.js';
let app,a,b,ta,tb,dbName;const secret='test-only-secret-'.repeat(4);
before(async()=>{dbName=`drip_api_test_${Date.now()}`;const mongoUrl='mongodb://127.0.0.1:27017/'+dbName;await mongoose.connect(mongoUrl);await User.init();app=createApp({mongoUrl,secret});a=supertest.agent(app);b=supertest.agent(app);ta=(await a.get('/api/auth/session')).body.csrf;tb=(await b.get('/api/auth/session')).body.csrf;});
after(async()=>{await app.locals.sessionStore.close();await mongoose.connection.dropDatabase();await mongoose.disconnect();});
const item=(id,category)=>({id,name:'Test '+category,category,color:'#ffffff',photo:''});
test('sessions require CSRF and reject cross-origin signup',async()=>{
 assert.equal((await a.post('/api/auth/signup').send({})).status,403);
 assert.equal((await a.post('/api/auth/signup').set('X-CSRF-Token',ta).set('Origin','https://other.example').send({})).status,403);
});
test('signup hashes passwords and regenerates the session; duplicate emails and weak passwords fail',async()=>{
 const old=(await a.get('/api/auth/session')).headers['set-cookie'];
 const response=await a.post('/api/auth/signup').set('X-CSRF-Token',ta).send({name:'Test A',email:'a@example.test',password:'long-test-password'});assert.equal(response.status,201);ta=response.body.csrf;
 assert.ok(response.headers['set-cookie'].some(value=>value.includes('HttpOnly')&&value.includes('SameSite=Lax')));assert.notEqual(response.headers['set-cookie'],old);
 const saved=await User.findOne({email:'a@example.test'}).select('+passwordHash');assert.notEqual(saved.passwordHash,'long-test-password');assert.ok(!response.body.user.passwordHash);
 assert.equal((await b.post('/api/auth/signup').set('X-CSRF-Token',tb).send({name:'Test',email:'a@example.test',password:'long-test-password'})).status,409);
 assert.equal((await b.post('/api/auth/signup').set('X-CSRF-Token',tb).send({name:'Test',email:'b@example.test',password:'short'})).status,400);
 const second=await b.post('/api/auth/signup').set('X-CSRF-Token',tb).send({name:'Test B',email:'b@example.test',password:'long-test-password'});assert.equal(second.status,201);tb=second.body.csrf;
});
test('wardrobe creation update delete and revision conflicts are isolated by account',async()=>{
 assert.equal((await a.get('/api/wardrobe')).body.revision,0);await b.get('/api/wardrobe');
 const data={revision:0,items:[item('top','Top'),item('bottom','Bottom'),item('shoe','Shoes')],outfits:[]};
 const saved=await a.put('/api/wardrobe').set('X-CSRF-Token',ta).send(data);assert.equal(saved.status,200);assert.equal(saved.body.revision,1);assert.equal(saved.body.items.length,3);
 assert.equal((await b.get('/api/wardrobe')).body.items.length,0);
 assert.equal((await a.put('/api/wardrobe').set('X-CSRF-Token',ta).send(data)).status,409);
 const edit=await a.put('/api/wardrobe').set('X-CSRF-Token',ta).send({...data,revision:1,items:[{...data.items[0],name:'Updated top'}]});assert.equal(edit.status,200);assert.equal(edit.body.items.length,1);assert.equal(edit.body.items[0].name,'Updated top');
 assert.equal((await a.put('/api/wardrobe').set('X-CSRF-Token',ta).send({...data,revision:2,owner:(await User.findOne({email:'b@example.test'})).id})).status,400);
 assert.equal((await supertest(app).get('/api/wardrobe')).status,401);
});
test('logout invalidates the server session, and login restores the correct account',async()=>{
 assert.equal((await a.post('/api/auth/logout').set('X-CSRF-Token',ta)).status,200);assert.equal((await a.get('/api/wardrobe')).status,401);
 ta=(await a.get('/api/auth/session')).body.csrf;
 assert.equal((await a.post('/api/auth/login').set('X-CSRF-Token',ta).send({email:'a@example.test',password:'wrong-password'})).status,401);
 const login=await a.post('/api/auth/login').set('X-CSRF-Token',ta).send({email:'A@example.test',password:'long-test-password'});assert.equal(login.status,200);ta=login.body.csrf;
 assert.equal((await a.get('/api/wardrobe')).body.items[0].name,'Updated top');
});
test('uploaded photos are decoded, stored privately, preserved with outfits and denied to other users',async()=>{
 const {default:sharp}=await import('sharp');const bytes=await sharp({create:{width:1800,height:1200,channels:3,background:'#123456'}}).png().toBuffer();
 const upload=await a.post('/api/photos').set('X-CSRF-Token',ta).send({photo:'data:image/png;base64,'+bytes.toString('base64')});assert.equal(upload.status,201);
 const photo=await a.get(upload.body.photo);assert.equal(photo.status,200);assert.equal(photo.headers['content-type'],'image/jpeg');const meta=await sharp(photo.body).metadata();assert.equal(meta.width,1000);
 assert.equal((await b.get(upload.body.photo)).status,404);assert.equal((await supertest(app).get(upload.body.photo)).status,401);
 assert.equal((await a.post('/api/photos').set('X-CSRF-Token',ta).send({photo:'data:image/png;base64,bm90YW5pbWFnZQ=='})).status,400);
 const before=(await a.get('/api/wardrobe')).body;const pieces=[{...item('top','Top'),photo:upload.body.photo},item('bottom','Bottom'),item('shoe','Shoes')];
 const saved=await a.put('/api/wardrobe').set('X-CSRF-Token',ta).send({...before,items:pieces,outfits:[{id:'photo-look',name:'Photo outfit',items:pieces}]});assert.equal(saved.status,200);
 const {Photo}=await import('../src/models.js');assert.equal((await Photo.findById(upload.body.photo.split('/').pop())).expiresAt,undefined);
 const second=(await b.get('/api/wardrobe')).body;assert.equal((await b.put('/api/wardrobe').set('X-CSRF-Token',tb).send({...second,items:[pieces[0]]})).status,400);
});
