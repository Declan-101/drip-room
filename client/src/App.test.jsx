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
