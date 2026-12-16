import React,{act} from 'react';import {createRoot} from 'react-dom/client';import App from './App';
let root,host,account,wardrobe;
const response=body=>Promise.resolve({ok:true,headers:{get:()=> 'application/json'},json:async()=>body});
beforeEach(()=>{localStorage.clear();window.history.replaceState({},'','/');account=null;wardrobe={items:[],outfits:[],revision:0};global.fetch=jest.fn((url,options={})=>{
 if(url==='/api/auth/session')return response({user:account,csrf:'test-token'});
 if(url==='/api/auth/login'){account={id:'user',name:'Account test',email:'test@example.test'};return response({user:account,csrf:'new-token'});}
 if(url==='/api/auth/logout'){account=null;return response({ok:true});}
 if(url==='/api/wardrobe'&&options.method==='PUT'){wardrobe={...JSON.parse(options.body),revision:wardrobe.revision+1};return response(wardrobe);}
 if(url==='/api/wardrobe')return response(wardrobe);
 throw new Error('Unexpected API request '+url);
 });host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(()=>{act(()=>root.unmount());host.remove();jest.restoreAllMocks();});
const button=text=>[...host.querySelectorAll('button')].find(node=>node.textContent.includes(text));
async function click(node){await act(async()=>node.dispatchEvent(new MouseEvent('click',{bubbles:true})));}
test('sign-in loads an empty private wardrobe and sign-out restores the separate device demo',async()=>{
 localStorage.setItem('drip-room-items',JSON.stringify([{id:'local',name:'Device only',category:'Top',color:'#ffffff'}]));
 await act(async()=>root.render(<App/>));expect(host.textContent).toContain('Device demo');await click(button('Sign in / Join'));
 const form=host.querySelector('.account-panel form');form.elements.email.value='test@example.test';form.elements.password.value='long-test-password';await act(async()=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
 expect(host.textContent).toContain('Private wardrobe');expect(host.textContent).toContain('Account test');expect(host.querySelector('.stats').textContent).toContain('00');
 await click(button('Sign out'));expect(host.textContent).toContain('Device demo');expect(host.querySelector('.stats').textContent).toContain('01');
});
test('authenticated example installation saves both collections with CSRF and revision',async()=>{
 account={id:'user',name:'Account test'};window.history.replaceState({},'','/builder');await act(async()=>root.render(<App/>));await click(button('Add example outfits'));
 const call=global.fetch.mock.calls.find(([url,options])=>url==='/api/wardrobe'&&options?.method==='PUT');expect(call).toBeDefined();expect(call[1].headers['X-CSRF-Token']).toBe('test-token');const body=JSON.parse(call[1].body);expect(body.items).toHaveLength(7);expect(body.outfits).toHaveLength(4);expect(body.revision).toBe(0);expect(host.textContent).toContain('Campus casual');
});

test('item edit opens the populated form, saves in place, and preserves the photo',async()=>{
 account={id:'user',name:'Account test'};wardrobe.items=[{id:'shirt',name:'Original shirt',category:'Top',style:'Casual',color:'#ffffff',photo:'/sample-clothes/jeans.jpg'}];
 window.history.replaceState({},'','/wardrobe');
 const scroll=jest.fn();Object.defineProperty(HTMLElement.prototype,'scrollIntoView',{configurable:true,value:scroll});
 await act(async()=>root.render(<App/>));await click(host.querySelector('[aria-label="Edit Original shirt"]'));
 let form=host.querySelector('.add-form');expect(form.elements.name.value).toBe('Original shirt');expect(document.activeElement).toBe(form.elements.name);expect(scroll).toHaveBeenCalled();
 form.elements.name.value='Updated shirt';form.elements.category.value='Outerwear';form.elements.style.value='Formal';
 await act(async()=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
 expect(wardrobe.items).toHaveLength(1);expect(wardrobe.items[0]).toMatchObject({id:'shirt',name:'Updated shirt',category:'Outerwear',style:'Formal',photo:'/sample-clothes/jeans.jpg'});expect(host.textContent).toContain('Item updated.');
 delete HTMLElement.prototype.scrollIntoView;
});
test('outfit edit opens its selections and updates the existing outfit',async()=>{
 account={id:'user',name:'Account test'};wardrobe.items=[{id:'top',name:'Shirt',category:'Top',color:'#ffffff'},{id:'bottom',name:'Jeans',category:'Bottom',color:'#ffffff'},{id:'shoes',name:'Trainers',category:'Shoes',color:'#ffffff'},{id:'boots',name:'Boots',category:'Shoes',color:'#000000'}];
 wardrobe.outfits=[{id:'look',name:'Original look',items:wardrobe.items.slice(0,3)}];window.history.replaceState({},'','/builder');
 const scroll=jest.fn();Object.defineProperty(HTMLElement.prototype,'scrollIntoView',{configurable:true,value:scroll});
 await act(async()=>root.render(<App/>));await click(button('Edit Original look'));const form=host.querySelector('main form');expect(document.activeElement).toBe(form.elements.name);expect(scroll).toHaveBeenCalled();expect([...form.querySelectorAll('select')].slice(0,3).map(n=>n.value)).toEqual(['top','bottom','shoes']);
 await act(async()=>{const input=form.elements.name;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'Updated look');input.dispatchEvent(new Event('input',{bubbles:true}));const shoes=form.querySelectorAll('select')[2];shoes.value='boots';shoes.dispatchEvent(new Event('change',{bubbles:true}));});
 await act(async()=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
 expect(wardrobe.outfits).toHaveLength(1);expect(wardrobe.outfits[0]).toMatchObject({id:'look',name:'Updated look'});expect(wardrobe.outfits[0].items.map(n=>n.id)).toEqual(['top','bottom','boots']);
 delete HTMLElement.prototype.scrollIntoView;
});
