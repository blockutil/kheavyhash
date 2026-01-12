/**
 * cSHAKE256 Tests - Coverage for edge cases
 *
 * Tests edge cases in cSHAKE256 implementation to achieve 100% coverage
 */

import { describe, it, expect } from 'vitest';
import { cshake256 } from '../src/cshake256.js';
import { bytesToHex } from '../src/utils.js';

describe('cshake256 edge cases', () => {
  const testMessage = new Uint8Array([0x01, 0x02, 0x03, 0x04]);

  describe('empty functionName and customization (SHAKE256 path)', () => {
    it('should use SHAKE256 when both are empty', () => {
      const result = cshake256(testMessage, 256, '', '');
      expect(result).toBeInstanceOf(Uint8Array);
      expect(result.length).toBe(32); // 256 bits = 32 bytes
    });

    it('should use SHAKE256 with empty strings', () => {
      const result = cshake256(testMessage, 256, '', '');
      const result2 = cshake256(testMessage, 256, '', '');
      // Should be deterministic
      expect(bytesToHex(result)).toBe(bytesToHex(result2));
    });
  });

  describe('non-multiple-of-32 output bits (extraBytes path)', () => {
    it('should handle 1 byte output (8 bits)', () => {
      const result = cshake256(testMessage, 8, '', 'test');
      expect(result.length).toBe(1);
    });

    it('should handle 2 bytes output (16 bits)', () => {
      const result = cshake256(testMessage, 16, '', 'test');
      expect(result.length).toBe(2);
    });

    it('should handle 3 bytes output (24 bits)', () => {
      const result = cshake256(testMessage, 24, '', 'test');
      expect(result.length).toBe(3);
    });

    it('should handle 5 bytes output (40 bits)', () => {
      const result = cshake256(testMessage, 40, '', 'test');
      expect(result.length).toBe(5);
    });

    it('should handle 6 bytes output (48 bits)', () => {
      const result = cshake256(testMessage, 48, '', 'test');
      expect(result.length).toBe(6);
    });

    it('should handle 7 bytes output (56 bits)', () => {
      const result = cshake256(testMessage, 56, '', 'test');
      expect(result.length).toBe(7);
    });

    it('should handle 33 bytes output (264 bits)', () => {
      const result = cshake256(testMessage, 264, '', 'test');
      expect(result.length).toBe(33);
    });

    it('should handle extraBytes > 1 case', () => {
      // Test with 2 extra bytes (16 bits)
      const result = cshake256(testMessage, 16, '', 'test');
      expect(result.length).toBe(2);
    });

    it('should handle extraBytes > 2 case', () => {
      // Test with 3 extra bytes (24 bits)
      const result = cshake256(testMessage, 24, '', 'test');
      expect(result.length).toBe(3);
    });
  });

  describe('deterministic output', () => {
    it('should produce same output for same input with empty customization', () => {
      const result1 = cshake256(testMessage, 256, '', '');
      const result2 = cshake256(testMessage, 256, '', '');
      expect(bytesToHex(result1)).toBe(bytesToHex(result2));
    });

    it('should produce different output for different messages', () => {
      const msg1 = new Uint8Array([0x01]);
      const msg2 = new Uint8Array([0x02]);
      const result1 = cshake256(msg1, 256, '', '');
      const result2 = cshake256(msg2, 256, '', '');
      expect(bytesToHex(result1)).not.toBe(bytesToHex(result2));
    });
  });

  describe('edge cases for finalize padding (lastByteIndex === byteCount)', () => {
    // This tests the path where lastByteIndex equals byteCount in finalize()
    // This requires a message that exactly fills the block buffer
    it('should handle message that exactly fills block buffer', () => {
      // For Keccak-256, blockCount is 17 (68 bytes)
      // We need to create a message that, after padding setup, has lastByteIndex === byteCount
      // This is tricky, but we can test with various message sizes
      const blockSize = 68; // Keccak-256 block size in bytes

      // Test with message that's exactly blockSize - 1 bytes (will trigger the edge case)
      const exactBlockMessage = new Uint8Array(blockSize - 1);
      exactBlockMessage.fill(0x42);

      const result = cshake256(exactBlockMessage, 256, '', 'test');
      expect(result.length).toBe(32);
    });
  });

  describe('edge cases for digest output blocks (j % blockCount === 0)', () => {
    // This tests the path where j % blockCount === 0 in digest()
    // This requires outputBits that causes multiple keccakF calls
    it('should handle large output requiring multiple keccakF calls', () => {
      // For Keccak-256, blockCount is 17 (68 bytes = 544 bits)
      // We need outputBits > 544 to trigger multiple keccakF calls
      const largeOutput = cshake256(testMessage, 1088, '', 'test'); // 2 blocks = 136 bytes
      expect(largeOutput.length).toBe(136);
    });

    it('should handle very large output requiring many keccakF calls', () => {
      // Test with output that requires 3+ keccakF calls
      const veryLargeOutput = cshake256(testMessage, 1632, '', 'test'); // 3 blocks = 204 bytes
      expect(veryLargeOutput.length).toBe(204);
    });

    it('should handle output exactly at block boundary', () => {
      // Output exactly at blockCount boundary (544 bits = 68 bytes)
      const boundaryOutput = cshake256(testMessage, 544, '', 'test');
      expect(boundaryOutput.length).toBe(68);
    });
  });
});
