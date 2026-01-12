/**
 * Utility Functions Tests - FIRST Principles Compliant
 */

import { describe, it, expect } from 'vitest';
import { hexToBytes, bytesToHex } from '../src/utils.js';

describe('hexToBytes', () => {
  it('should convert hex string to Uint8Array', () => {
    const result = hexToBytes('0123456789abcdef');
    expect(result).toEqual(new Uint8Array([0x01, 0x23, 0x45, 0x67, 0x89, 0xab, 0xcd, 0xef]));
  });

  it('should handle 0x prefix', () => {
    const result = hexToBytes('0x0123');
    expect(result).toEqual(new Uint8Array([0x01, 0x23]));
  });

  it('should handle uppercase hex', () => {
    const result = hexToBytes('ABCDEF');
    expect(result).toEqual(new Uint8Array([0xab, 0xcd, 0xef]));
  });

  it('should throw on invalid hex string', () => {
    expect(() => hexToBytes('ghijkl')).toThrow('Invalid hex string');
  });

  it('should throw on odd-length hex string', () => {
    expect(() => hexToBytes('123')).toThrow('Hex string must have even length');
  });

  it('should handle empty string', () => {
    const result = hexToBytes('');
    expect(result).toEqual(new Uint8Array(0));
  });
});

describe('bytesToHex', () => {
  it('should convert Uint8Array to hex string', () => {
    const input = new Uint8Array([0x01, 0x23, 0x45, 0x67, 0x89, 0xab, 0xcd, 0xef]);
    const result = bytesToHex(input);
    expect(result).toBe('0123456789abcdef');
  });

  it('should add 0x prefix when requested', () => {
    const input = new Uint8Array([0x01, 0x23]);
    const result = bytesToHex(input, true);
    expect(result).toBe('0x0123');
  });

  it('should handle empty array', () => {
    const result = bytesToHex(new Uint8Array(0));
    expect(result).toBe('');
  });

  it('should pad single-digit hex values', () => {
    const input = new Uint8Array([0x0, 0xa, 0xf]);
    const result = bytesToHex(input);
    expect(result).toBe('000a0f');
  });
});
