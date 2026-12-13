import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { clearAccessToken } from '../api/client';

HTMLFormElement.prototype.requestSubmit = function requestSubmit() {
  this.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
};

if (typeof window !== 'undefined') {
  window.scrollTo = vi.fn();
}

if (typeof globalThis.IntersectionObserver === 'undefined') {
  globalThis.IntersectionObserver = class IntersectionObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

afterEach(() => {
  cleanup();
  clearAccessToken();
});
