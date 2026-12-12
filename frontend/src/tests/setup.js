import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

HTMLFormElement.prototype.requestSubmit = function requestSubmit() {
  this.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
};

afterEach(() => {
  cleanup();
});
