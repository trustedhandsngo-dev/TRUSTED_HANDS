// import '@testing-library/jest-dom/vitest';
// import { cleanup } from '@testing-library/react';
// import { afterEach, vi } from 'vitest';

// /* jsdom has no modal dialog support. These stand-ins only track whether the dialog is open. */
// if (!HTMLDialogElement.prototype.showModal) {
//   HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute('open', ''); };
//   HTMLDialogElement.prototype.close = function close() { this.removeAttribute('open'); };
// }
// window.scrollTo = () => {};

// afterEach(() => {
//   cleanup();
//   vi.restoreAllMocks();
// });



import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

/* jsdom has no modal dialog support. */
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };

  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };
}

/* Mock window scrolling. */
window.scrollTo = () => {};

/* Mock IntersectionObserver for Framer Motion in jsdom. */
class MockIntersectionObserver {
  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
  }

  observe() {}

  unobserve() {}

  disconnect() {}

  takeRecords() {
    return [];
  }
}

globalThis.IntersectionObserver = MockIntersectionObserver;

/* Clean up after every test. */
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
