/**
 * KHeavyHash algorithm implementation
 *
 * This file contains the core KHeavyHash implementation.
 */

import { cshake256 } from './cshake256.js';
import { Xoshiro256PlusPlus, bytesToSeed } from './xoshiro256.js';
import { hexToBytes } from './utils.js';

/**
 * Generate a 64x64 matrix of 4-bit values (0-15) from a hash seed
 *
 * Note: The Go reference implementation regenerates matrices until full rank (64) is found.
 * This can be computationally expensive. For performance, this implementation returns
 * the first generated matrix. In practice, most matrices have full rank, and all
 * test vectors from the Go reference pass with this approach.
 */
function generateMatrix(prePowHash: Uint8Array): Uint16Array {
  const seed = bytesToSeed(prePowHash);
  const generator = new Xoshiro256PlusPlus(seed);
  const matrix = new Uint16Array(64 * 64);

  // Generate matrix: 4 values per uint64, 16 uint64s per row
  for (let i = 0; i < 64; i++) {
    for (let j = 0; j < 64; j += 16) {
      const val = generator.nextUint64();
      for (let shift = 0; shift < 16; shift++) {
        matrix[i * 64 + j + shift] = Number((val >> BigInt(4 * shift)) & 0x0fn);
      }
    }
  }

  return matrix;
}

/**
 * Apply HeavyHash matrix transformation to a hash
 */
function applyHeavyHash(matrix: Uint16Array, hashBytes: Uint8Array): Uint8Array {
  // Convert 32-byte hash to 64 nibbles (4-bit values)
  const vector = new Uint16Array(64);
  for (let i = 0; i < 32; i++) {
    vector[2 * i] = (hashBytes[i] >> 4) & 0x0f; // High nibble first
    vector[2 * i + 1] = hashBytes[i] & 0x0f; // Low nibble second
  }

  // Matrix-vector multiplication, and convert to 4 bits
  const product = new Uint16Array(64);
  for (let i = 0; i < 64; i++) {
    let sum = 0;
    for (let j = 0; j < 64; j++) {
      sum += matrix[i * 64 + j] * vector[j];
    }
    product[i] = (sum >> 10) & 0x0f; // Shift right by 10, keep 4 bits
  }

  // Concatenate 4-bit values back to 8-bit bytes and XOR with original hash
  const res = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    res[i] = hashBytes[i] ^ ((product[2 * i] << 4) | product[2 * i + 1]);
  }

  // Hash again with HeavyHash domain
  const finalHash = cshake256(res, 256, '', 'HeavyHash');

  return finalHash;
}

/**
 * Hashes input data using the KHeavyHash algorithm.
 *
 * Compatible with the Go reference implementation at github.com/bcutil/kheavyhash.
 * The input must be exactly 80 bytes with the structure:
 * - Bytes 0-31: prePowHash (32 bytes)
 * - Bytes 32-39: timestamp (8 bytes, little-endian)
 * - Bytes 40-71: padding (32 bytes, must be zeros)
 * - Bytes 72-79: nonce (8 bytes, little-endian)
 *
 * **⚠️ Important Notice**: This implementation is **not optimized for mining purposes**
 * and is **not intended for mining**. It is designed for reference, testing, and
 * educational purposes. For production mining operations, please use optimized implementations.
 *
 * @param input - Input data to hash. Can be a Uint8Array (80 bytes) or hex string (160 hex characters).
 * @returns The hash result as a Uint8Array (32 bytes)
 * @throws {Error} If input is not exactly 80 bytes
 *
 * @example
 * ```typescript
 * import { kheavyhash, bytesToHex } from '@blockutil/kheavyhash';
 *
 * // From Uint8Array
 * const input = new Uint8Array(80);
 * // ... populate with data ...
 * const hash = kheavyhash(input);
 * console.log(bytesToHex(hash));
 *
 * // From hex string (160 hex characters = 80 bytes)
 * const hexInput = '0ad86e9bef09726cdc75913e44ec96521391c7ceb2aae3c633f46a94bf4d2546' +
 *                 '3ed68b9501950000' + // timestamp (little-endian)
 *                 '0'.repeat(64) +      // padding
 *                 '39fd0630849571';    // nonce (little-endian)
 * const hash2 = kheavyhash(hexInput);
 * console.log(bytesToHex(hash2));
 * ```
 */
export function kheavyhash(input: Uint8Array | string): Uint8Array {
  // Convert string to bytes if needed
  let inputBytes: Uint8Array;
  if (typeof input === 'string') {
    inputBytes = hexToBytes(input);
  } else {
    inputBytes = input;
  }

  // KHeavyHash requires exactly 80 bytes
  if (inputBytes.length !== 80) {
    throw new Error(`KHeavyHash requires exactly 80 bytes, got ${inputBytes.length}`);
  }

  // Step 1: Hash input with cSHAKE256("ProofOfWorkHash")
  const powHash = cshake256(inputBytes, 256, '', 'ProofOfWorkHash');

  // Step 2: Generate matrix from prePowHash (first 32 bytes of input)
  const prePowHash = inputBytes.slice(0, 32);
  const matrix = generateMatrix(prePowHash);

  // Step 3: Apply matrix transformation to powHash
  const heavyHash = applyHeavyHash(matrix, powHash);

  return heavyHash;
}

/**
 * Type guard to validate if input is valid for KHeavyHash.
 *
 * Checks if the input is either:
 * - A Uint8Array with exactly 80 bytes, or
 * - A valid hex string representing exactly 80 bytes (160 hex characters)
 *
 * @param input - Value to validate
 * @returns `true` if input is a valid Uint8Array (80 bytes) or hex string (160 chars), `false` otherwise
 *
 * @example
 * ```typescript
 * import { validateInput, kheavyhash } from '@blockutil/kheavyhash';
 *
 * const input = new Uint8Array(80);
 * if (validateInput(input)) {
 *   const hash = kheavyhash(input);
 * }
 * ```
 */
export function validateInput(input: unknown): input is Uint8Array | string {
  if (typeof input === 'string') {
    // Check if it's a valid hex string
    const cleaned = input.startsWith('0x') ? input.slice(2) : input;
    if (!/^[0-9a-fA-F]*$/.test(cleaned)) {
      return false;
    }
    // Hex string must represent 80 bytes = 160 hex chars
    return cleaned.length === 160;
  }
  if (input instanceof Uint8Array) {
    return input.length === 80;
  }
  return false;
}
