import '@testing-library/jest-dom/vitest'

Object.assign(globalThis, {
  ResizeObserver: class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
})
