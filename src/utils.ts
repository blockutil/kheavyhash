/**
 * Utility functions for KHeavyHash
 */

/**
 * Converts a hex string to Uint8Array.
 *
 * Accepts hex strings with or without the `0x` prefix.
 * The hex string must have an even length (each byte is 2 hex characters).
 *
 * @param hex - Hex string (with or without `0x` prefix)
 * @returns Uint8Array representation of the hex string
 * @throws {Error} If hex string contains invalid characters or has odd length
 *
 * @example
 * ```typescript
 * import { hexToBytes } from '@blockutil/kheavyhash';
 *
 * const bytes = hexToBytes('0x0123abcd');
 * // or
 * const bytes2 = hexToBytes('0123abcd');
 * ```
 */
export function hexToBytes(hex: string): Uint8Array {
  const cleaned = hex.startsWith('0x') ? hex.slice(2) : hex;
  if (!/^[0-9a-fA-F]*$/.test(cleaned)) {
    throw new Error('Invalid hex string');
  }
  if (cleaned.length % 2 !== 0) {
    throw new Error('Hex string must have even length');
  }
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < cleaned.length; i += 2) {
    bytes[i / 2] = parseInt(cleaned.substr(i, 2), 16);
  }
  return bytes;
}

/**
 * Converts a Uint8Array to hex string.
 *
 * Each byte is converted to two lowercase hex characters.
 *
 * @param bytes - Uint8Array to convert
 * @param prefix - Whether to prefix the result with `0x` (default: `false`)
 * @returns Hex string representation (lowercase)
 *
 * @example
 * ```typescript
 * import { bytesToHex } from '@blockutil/kheavyhash';
 *
 * const bytes = new Uint8Array([0x01, 0x23, 0xab, 0xcd]);
 * const hex = bytesToHex(bytes);        // "0123abcd"
 * const hexWithPrefix = bytesToHex(bytes, true); // "0x0123abcd"
 * ```
 */
export function bytesToHex(bytes: Uint8Array, prefix = false): string {
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return prefix ? '0x' + hex : hex;
}
