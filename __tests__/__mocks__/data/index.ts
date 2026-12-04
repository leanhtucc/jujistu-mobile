/**
 * Test-only mock data fixtures for every user flow, one module per feature.
 * Import from here in tests; never from app code (ADR 0019 keeps runtime mock
 * content inside each feature's `data/` folder).
 */
export * from './auth';
export * from './athletes';
export * from './home';
export * from './missions';
export * from './notifications';
export * from './shop';
export * from './tickets';
export * from './tournaments';
export * from './videos';
