import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import PhotoUpload, { preparePhoto } from './PhotoUpload';
let host, root, originalImage;
const jpeg = 'data:image/jpeg;base64,cGhvdG8=';
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;
  originalImage = global.Image;
  global.Image = class { naturalWidth = 4000; naturalHeight = 3000; set src(value) { Promise.resolve().then(() => this.onload()); } };
  URL.createObjectURL = jest.fn(() => 'blob:test'); URL.revokeObjectURL = jest.fn();
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({fillRect:jest.fn(),drawImage:jest.fn()});
  jest.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(jpeg);
  host = document.createElement('div'); document.body.append(host);root=createRoot(host);
});
afterEach(() => {act(() => root.unmount());host.remove();global.Image=originalImage;jest.restoreAllMocks();});
const file = () => new File(['photo'], 'shirt.jpg', {type:'image/jpeg'});
test('resizes a camera image to 1000px and releases its temporary URL', async () => {
  expect(await preparePhoto(file())).toBe(jpeg);
  const canvas = HTMLCanvasElement.prototype.toDataURL.mock.instances[0];
  expect([canvas.width,canvas.height]).toEqual([1000,750]);
  expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
});
test('rejects unsupported or oversized files before decoding', async () => {
  await expect(preparePhoto(new File(['x'],'x.heic',{type:'image/heic'}))).rejects.toThrow('JPG');
  await expect(preparePhoto({type:'image/jpeg',size:21*1024*1024})).rejects.toThrow('20 MB');
  expect(URL.createObjectURL).not.toHaveBeenCalled();
});
test('dropping a photo updates the item and renders its preview',async () => {
 const change=jest.fn();act(()=>root.render(<PhotoUpload name="Shirt" onChange={change} />));
 await act(async()=>{const event=new Event('drop',{bubbles:true,cancelable:true});Object.defineProperty(event,'dataTransfer',{value:{files:[file()]}});host.firstChild.dispatchEvent(event);});
 expect(change).toHaveBeenCalledWith(jpeg);
 act(()=>root.render(<PhotoUpload name="Shirt" value={jpeg} onChange={change} />));
 expect(host.querySelector('img').getAttribute('src')).toBe(jpeg);
});
test('multiple dropped files leave the existing photo intact',async()=>{
 const change=jest.fn();act(()=>root.render(<PhotoUpload value={jpeg} onChange={change} />));
 await act(async()=>{const event=new Event('drop',{bubbles:true,cancelable:true});Object.defineProperty(event,'dataTransfer',{value:{files:[file(),file()]}});host.firstChild.dispatchEvent(event);});
 expect(change).not.toHaveBeenCalled();expect(host.textContent).toContain('one photo');
});
test('shows a storage failure instead of claiming the photo was saved',async()=>{
 act(()=>root.render(<PhotoUpload onChange={()=>false} />));
 await act(async()=>{const input=host.querySelector('input');Object.defineProperty(input,'files',{value:[file()]});input.dispatchEvent(new Event('change',{bubbles:true}));});
 expect(host.textContent).toContain('could not be saved');
});
