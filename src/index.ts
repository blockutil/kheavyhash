/**
 * @packageDocumentation
 *
 * KHeavyHash - TypeScript/JavaScript implementation
 *
 * This module provides an implementation of the KHeavyHash algorithm
 * compatible with the Go reference implementation at:
 * https://pkg.go.dev/github.com/bcutil/kheavyhash
 *
 * **⚠️ Important Notice**: This implementation is **not optimized for mining purposes**
 * and is **not intended for mining**. It is designed for reference, testing, and
 * educational purposes. For production mining operations, please use optimized implementations.
 *
 * @example
 * ```typescript
 * import { kheavyhash, bytesToHex } from '@blockutil/kheavyhash';
 *
 * const input = new Uint8Array(80);
 * // ... populate with prePowHash, timestamp, padding, nonce ...
 * const hash = kheavyhash(input);
 * console.log(bytesToHex(hash));
 * ```
 */

export * from './kheavyhash.js';
export * from './utils.js';
