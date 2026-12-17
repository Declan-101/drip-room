import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import PhotoUpload, { preparePhoto } from '../components/PhotoUpload';

// Test Variables
let host, root, originalImage;

// Sample JPEG Image Data
const jpeg = 'data:image/jpeg;base64,cGhvdG8=';

// Prepare Test Environment
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true;

  // Store Original Image Constructor
  originalImage = global.Image;

  // Mock Image Loading and Dimensions
  global.Image = class {
    naturalWidth = 4000;
    naturalHeight = 3000;

    set src(value) {
      Promise.resolve().then(() => this.onload());
    }
  };

  // Mock Temporary Image URLs
  URL.createObjectURL = jest.fn(() => 'blob:test');
  URL.revokeObjectURL = jest.fn();

  // Mock Canvas Image Processing
  jest
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({
      fillRect: jest.fn(),
      drawImage: jest.fn()
    });

  // Mock JPEG Conversion
  jest
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValue(jpeg);

  // Create Component Test Container
  host = document.createElement('div');
  document.body.append(host);

  root = createRoot(host);
});

// Clean Up After Each Test
afterEach(() => {
  act(() => root.unmount());

  host.remove();

  global.Image = originalImage;

  jest.restoreAllMocks();
});

// Create Sample Image File
const file = () =>
  new File(['photo'], 'shirt.jpg', {
    type: 'image/jpeg'
  });

// Test 1: Image Resizing and Temporary URL Cleanup
test(
  'resizes a camera image to 1000px and releases its temporary URL',
  async () => {

    // Verify JPEG Conversion
    expect(await preparePhoto(file())).toBe(jpeg);

    // Retrieve Processed Canvas
    const canvas =
      HTMLCanvasElement.prototype.toDataURL.mock.instances[0];

    // Verify Resized Image Dimensions
    expect([
      canvas.width,
      canvas.height
    ]).toEqual([1000, 750]);

    // Verify Temporary URL Is Released
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:test');
  }
);

// Test 2: Unsupported and Oversized File Validation
test(
  'rejects unsupported or oversized files before decoding',
  async () => {

    // Verify Unsupported HEIC Files Are Rejected
    await expect(
      preparePhoto(
        new File(['x'], 'x.heic', {
          type: 'image/heic'
        })
      )
    ).rejects.toThrow('JPG');

    // Verify Files Larger Than 20 MB Are Rejected
    await expect(
      preparePhoto({
        type: 'image/jpeg',
        size: 21 * 1024 * 1024
      })
    ).rejects.toThrow('20 MB');

    // Ensure Invalid Files Are Not Processed
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  }
);

// Test 3: Drag-and-Drop Photo Upload
test(
  'dropping a photo updates the item and renders its preview',
  async () => {

    // Create Mock Photo Change Handler
    const change = jest.fn();

    // Render Photo Upload Component
    act(() =>
      root.render(
        <PhotoUpload
          name="Shirt"
          onChange={change}
        />
      )
    );

    // Simulate Dropping an Image File
    await act(async () => {
      const event = new Event('drop', {
        bubbles: true,
        cancelable: true
      });

      Object.defineProperty(event, 'dataTransfer', {
        value: {
          files: [file()]
        }
      });

      host.firstChild.dispatchEvent(event);
    });

    // Verify Photo Change Handler Receives JPEG
    expect(change).toHaveBeenCalledWith(jpeg);

    // Render Component with Uploaded Photo
    act(() =>
      root.render(
        <PhotoUpload
          name="Shirt"
          value={jpeg}
          onChange={change}
        />
      )
    );

    // Verify Uploaded Photo Preview
    expect(
      host.querySelector('img').getAttribute('src')
    ).toBe(jpeg);
  }
);

// Test 4: Multiple File Upload Prevention
test(
  'multiple dropped files leave the existing photo intact',
  async () => {

    // Create Mock Photo Change Handler
    const change = jest.fn();

    // Render Component with Existing Photo
    act(() =>
      root.render(
        <PhotoUpload
          value={jpeg}
          onChange={change}
        />
      )
    );

    // Simulate Dropping Multiple Image Files
    await act(async () => {
      const event = new Event('drop', {
        bubbles: true,
        cancelable: true
      });

      Object.defineProperty(event, 'dataTransfer', {
        value: {
          files: [file(), file()]
        }
      });

      host.firstChild.dispatchEvent(event);
    });

    // Verify Existing Photo Is Not Changed
    expect(change).not.toHaveBeenCalled();

    // Verify Multiple File Warning Is Displayed
    expect(host.textContent).toContain('one photo');
  }
);

// Test 5: Photo Storage Failure Handling
test(
  'shows a storage failure instead of claiming the photo was saved',
  async () => {

    // Render Component with Failed Save Handler
    act(() =>
      root.render(
        <PhotoUpload onChange={() => false} />
      )
    );

    // Simulate Selecting an Image File
    await act(async () => {
      const input = host.querySelector('input');

      Object.defineProperty(input, 'files', {
        value: [file()]
      });

      input.dispatchEvent(
        new Event('change', {
          bubbles: true
        })
      );
    });

    // Verify Storage Failure Message Is Displayed
    expect(host.textContent).toContain('could not be saved');
  }
);