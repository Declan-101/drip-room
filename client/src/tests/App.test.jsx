import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../App';

// Test Variables
let root, host, account, wardrobe;

// Mock API Response
const response = body => Promise.resolve({
  ok: true,
  headers: {
    get: () => 'application/json'
  },
  json: async () => body
});

// Prepare Test Environment
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState({}, '', '/');

  account = null;

  wardrobe = {
    items: [],
    outfits: [],
    revision: 0
  };

  // Mock API Requests
  global.fetch = jest.fn((url, options = {}) => {

    // Restore Account Session
    if (url === '/api/auth/session') {
      return response({
        user: account,
        csrf: 'test-token'
      });
    }

    // Account Login
    if (url === '/api/auth/login') {
      account = {
        id: 'user',
        name: 'Account test',
        email: 'test@example.test'
      };

      return response({
        user: account,
        csrf: 'new-token'
      });
    }

    // Account Logout
    if (url === '/api/auth/logout') {
      account = null;

      return response({
        ok: true
      });
    }

    // Save Wardrobe Data
    if (url === '/api/wardrobe' && options.method === 'PUT') {
      wardrobe = {
        ...JSON.parse(options.body),
        revision: wardrobe.revision + 1
      };

      return response(wardrobe);
    }

    // Retrieve Wardrobe Data
    if (url === '/api/wardrobe') {
      return response(wardrobe);
    }

    throw new Error('Unexpected API request ' + url);
  });

  // Create Application Test Container
  host = document.createElement('div');
  document.body.append(host);

  root = createRoot(host);
});

// Clean Up After Each Test
afterEach(() => {
  act(() => root.unmount());

  host.remove();

  jest.restoreAllMocks();
});

// Find Button by Displayed Text
const button = text =>
  [...host.querySelectorAll('button')].find(node =>
    node.textContent.includes(text)
  );

// Simulate Button Click
async function click(node) {
  await act(async () =>
    node.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true
      })
    )
  );
}

// Test 1: Account Login and Logout
test(
  'sign-in loads an empty private wardrobe and sign-out restores the separate device demo',
  async () => {

    // Create Local Device Wardrobe
    localStorage.setItem(
      'drip-room-items',
      JSON.stringify([
        {
          id: 'local',
          name: 'Device only',
          category: 'Top',
          color: '#ffffff'
        }
      ])
    );

    // Render Application
    await act(async () => root.render(<App />));

    expect(host.textContent).toContain('Device demo');

    // Open Account Login Form
    await click(button('Sign in / Join'));

    const form = host.querySelector('.account-panel form');

    form.elements.email.value = 'test@example.test';
    form.elements.password.value = 'long-test-password';

    // Submit Login Form
    await act(async () =>
      form.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true
        })
      )
    );

    // Verify Private Account Wardrobe
    expect(host.textContent).toContain('Private wardrobe');
    expect(host.textContent).toContain('Account test');

    expect(
      host.querySelector('.stats').textContent
    ).toContain('00');

    // Sign Out and Verify Device Wardrobe Restoration
    await click(button('Sign out'));

    expect(host.textContent).toContain('Device demo');

    expect(
      host.querySelector('.stats').textContent
    ).toContain('01');
  }
);

// Test 2: Authenticated Example Outfit Installation
test(
  'authenticated example installation saves both collections with CSRF and revision',
  async () => {

    // Prepare Authenticated Account
    account = {
      id: 'user',
      name: 'Account test'
    };

    window.history.replaceState({}, '', '/builder');

    // Render Outfit Builder
    await act(async () => root.render(<App />));

    await click(button('Add example outfits'));

    // Find Wardrobe Save Request
    const call = global.fetch.mock.calls.find(
      ([url, options]) =>
        url === '/api/wardrobe' &&
        options?.method === 'PUT'
    );

    expect(call).toBeDefined();

    // Verify CSRF Security Token
    expect(
      call[1].headers['X-CSRF-Token']
    ).toBe('test-token');

    // Verify Saved Wardrobe and Outfit Collections
    const body = JSON.parse(call[1].body);

    expect(body.items).toHaveLength(7);
    expect(body.outfits).toHaveLength(4);
    expect(body.revision).toBe(0);

    expect(host.textContent).toContain('Campus casual');
  }
);

// Test 3: Clothing Item Editing
test(
  'item edit opens the populated form, saves in place, and preserves the photo',
  async () => {

    // Prepare Authenticated Account
    account = {
      id: 'user',
      name: 'Account test'
    };

    // Create Existing Clothing Item
    wardrobe.items = [
      {
        id: 'shirt',
        name: 'Original shirt',
        category: 'Top',
        style: 'Casual',
        color: '#ffffff',
        photo: '/sample-clothes/jeans.jpg'
      }
    ];

    window.history.replaceState({}, '', '/wardrobe');

    // Mock Scrolling Behaviour
    const scroll = jest.fn();

    Object.defineProperty(
      HTMLElement.prototype,
      'scrollIntoView',
      {
        configurable: true,
        value: scroll
      }
    );

    // Render Wardrobe and Open Item Editor
    await act(async () => root.render(<App />));

    await click(
      host.querySelector('[aria-label="Edit Original shirt"]')
    );

    let form = host.querySelector('.add-form');

    // Verify Existing Item Details and Form Focus
    expect(form.elements.name.value).toBe('Original shirt');
    expect(document.activeElement).toBe(form.elements.name);
    expect(scroll).toHaveBeenCalled();

    // Update Clothing Details
    form.elements.name.value = 'Updated shirt';
    form.elements.category.value = 'Outerwear';
    form.elements.style.value = 'Formal';

    // Submit Updated Clothing Item
    await act(async () =>
      form.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true
        })
      )
    );

    // Verify Item Was Updated Without Duplication
    expect(wardrobe.items).toHaveLength(1);

    expect(wardrobe.items[0]).toMatchObject({
      id: 'shirt',
      name: 'Updated shirt',
      category: 'Outerwear',
      style: 'Formal',
      photo: '/sample-clothes/jeans.jpg'
    });

    expect(host.textContent).toContain('Item updated.');

    // Remove Mock Scrolling Behaviour
    delete HTMLElement.prototype.scrollIntoView;
  }
);

// Test 4: Saved Outfit Editing
test(
  'outfit edit opens its selections and updates the existing outfit',
  async () => {

    // Prepare Authenticated Account
    account = {
      id: 'user',
      name: 'Account test'
    };

    // Create Test Wardrobe Items
    wardrobe.items = [
      {
        id: 'top',
        name: 'Shirt',
        category: 'Top',
        color: '#ffffff'
      },
      {
        id: 'bottom',
        name: 'Jeans',
        category: 'Bottom',
        color: '#ffffff'
      },
      {
        id: 'shoes',
        name: 'Trainers',
        category: 'Shoes',
        color: '#ffffff'
      },
      {
        id: 'boots',
        name: 'Boots',
        category: 'Shoes',
        color: '#000000'
      }
    ];

    // Create Existing Saved Outfit
    wardrobe.outfits = [
      {
        id: 'look',
        name: 'Original look',
        items: wardrobe.items.slice(0, 3)
      }
    ];

    window.history.replaceState({}, '', '/builder');

    // Mock Scrolling Behaviour
    const scroll = jest.fn();

    Object.defineProperty(
      HTMLElement.prototype,
      'scrollIntoView',
      {
        configurable: true,
        value: scroll
      }
    );

    // Render Outfit Builder and Open Existing Outfit
    await act(async () => root.render(<App />));

    await click(button('Edit Original look'));

    const form = host.querySelector('main form');

    // Verify Form Focus and Existing Clothing Selections
    expect(document.activeElement).toBe(form.elements.name);
    expect(scroll).toHaveBeenCalled();

    expect(
      [...form.querySelectorAll('select')]
        .slice(0, 3)
        .map(n => n.value)
    ).toEqual(['top', 'bottom', 'shoes']);

    // Update Outfit Name and Shoe Selection
    await act(async () => {
      const input = form.elements.name;

      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      ).set.call(input, 'Updated look');

      input.dispatchEvent(
        new Event('input', {
          bubbles: true
        })
      );

      const shoes = form.querySelectorAll('select')[2];

      shoes.value = 'boots';

      shoes.dispatchEvent(
        new Event('change', {
          bubbles: true
        })
      );
    });

    // Submit Updated Outfit
    await act(async () =>
      form.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true
        })
      )
    );

    // Verify Outfit Was Updated Without Duplication
    expect(wardrobe.outfits).toHaveLength(1);

    expect(wardrobe.outfits[0]).toMatchObject({
      id: 'look',
      name: 'Updated look'
    });

    expect(
      wardrobe.outfits[0].items.map(n => n.id)
    ).toEqual(['top', 'bottom', 'boots']);

    // Remove Mock Scrolling Behaviour
    delete HTMLElement.prototype.scrollIntoView;
  }
);