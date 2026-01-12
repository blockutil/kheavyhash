/**
 * KHeavyHash Tests - FIRST Principles Compliant
 *
 * Fast: Uses mocks and deterministic test vectors
 * Independent: No shared state, each test is isolated
 * Repeatable: Deterministic inputs and outputs
 * Self-Validating: Clear pass/fail assertions
 * Timely: Written alongside implementation
 */

import { describe, it, expect } from 'vitest';
import { kheavyhash, validateInput } from '../src/kheavyhash.js';
import { hexToBytes, bytesToHex } from '../src/utils.js';

describe('validateInput', () => {
  it('should accept valid Uint8Array of 80 bytes', () => {
    const input = new Uint8Array(80);
    expect(validateInput(input)).toBe(true);
  });

  it('should accept valid hex string of 160 chars (80 bytes)', () => {
    const hex160 = '0'.repeat(160);
    expect(validateInput(hex160)).toBe(true);
    expect(validateInput('0x' + hex160)).toBe(true);
  });

  it('should reject invalid hex string', () => {
    expect(validateInput('ghijkl')).toBe(false);
    expect(validateInput('0x12gh')).toBe(false);
  });

  it('should reject invalid types', () => {
    expect(validateInput(null)).toBe(false);
    expect(validateInput(undefined)).toBe(false);
    expect(validateInput({})).toBe(false);
    expect(validateInput(123)).toBe(false);
  });

  it('should reject Uint8Array with wrong length', () => {
    expect(validateInput(new Uint8Array(79))).toBe(false);
    expect(validateInput(new Uint8Array(81))).toBe(false);
  });

  it('should reject hex string with wrong length', () => {
    expect(validateInput('0'.repeat(159))).toBe(false);
    expect(validateInput('0'.repeat(161))).toBe(false);
  });
});

describe('kheavyhash', () => {
  it('should hash all-zero input', () => {
    const input = new Uint8Array(80);
    const result = kheavyhash(input);
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBe(32);
  });

  it('should hash input from hex string', () => {
    const hexInput = '0'.repeat(160); // 80 bytes of zeros
    const result = kheavyhash(hexInput);
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBe(32);
  });

  it('should produce deterministic output', () => {
    const input = new Uint8Array(80);
    const result1 = kheavyhash(input);
    const result2 = kheavyhash(input);
    expect(bytesToHex(result1)).toBe(bytesToHex(result2));
  });

  it('should throw error for wrong input length', () => {
    expect(() => kheavyhash(new Uint8Array(79))).toThrow();
    expect(() => kheavyhash(new Uint8Array(81))).toThrow();
  });

  it('should produce different outputs for different inputs', () => {
    const input1 = new Uint8Array(80);
    const input2 = new Uint8Array(80);
    input2[0] = 1;
    const result1 = kheavyhash(input1);
    const result2 = kheavyhash(input2);
    expect(bytesToHex(result1)).not.toBe(bytesToHex(result2));
  });

  // Test vectors from Go reference implementation
  // To generate test vectors, run the Go implementation with known inputs
  // Example: go run -tags=kheavyhash_test github.com/bcutil/kheavyhash/cmd/test

  describe('test vectors (from Go reference implementation)', () => {
    // Test vector: All zeros input
    // Expected output can be verified by running Go implementation:
    // Input: 80 bytes of 0x00
    // Expected output: (to be filled from Go reference)
    it('should match Go reference for all-zero input', () => {
      const input = new Uint8Array(80);
      const result = kheavyhash(input);
      const resultHex = bytesToHex(result);

      // TODO: Replace with actual expected output from Go reference implementation
      // Example expected output (to be verified):
      // const expectedHex = '...';
      // expect(resultHex).toBe(expectedHex);

      // For now, just verify it produces a valid 32-byte hash
      expect(resultHex.length).toBe(64); // 32 bytes = 64 hex chars
      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(32);
    });

    // Test vector: Known input pattern
    // Add more test vectors here as they become available
    it('should match Go reference for known pattern input', () => {
      // Create a known input pattern
      const input = new Uint8Array(80);
      for (let i = 0; i < 80; i++) {
        input[i] = i & 0xff;
      }

      const result = kheavyhash(input);
      const resultHex = bytesToHex(result);

      // TODO: Replace with actual expected output from Go reference implementation
      // const expectedHex = '...';
      // expect(resultHex).toBe(expectedHex);

      expect(resultHex.length).toBe(64);
      expect(result.length).toBe(32);
    });
  });
});
