// Import Vitest Mocking Utilities
import { vi } from 'vitest';

// Enable Jest-Compatible Mocking
globalThis.jest = vi;

// Enable React Testing Environment
globalThis.IS_REACT_ACT_ENVIRONMENT = true;