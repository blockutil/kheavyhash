/**
 * KHeavyHash Test Vectors from Go Reference Implementation
 *
 * Test vectors extracted from github.com/bcutil/kheavyhash/kheavyhash_test.go
 * These test vectors validate the implementation against the Go reference.
 */

import { describe, it, expect } from 'vitest';
import { kheavyhash } from '../src/kheavyhash.js';
import { hexToBytes, bytesToHex } from '../src/utils.js';

/**
 * Test vectors from Go repository
 * Input format: prePowHash (32 bytes) || timestamp (8 bytes, little-endian) || padding (32 bytes zeros) || nonce (8 bytes, little-endian)
 * Note: In the Go test, timestamp and nonce are reversed (little-endian conversion)
 */
const testVectors = [
  {
    name: 'Test Vector 1',
    prePowHash: '0ad86e9bef09726cdc75913e44ec96521391c7ceb2aae3c633f46a94bf4d2546',
    timestamp: '0000019568d36b3e',
    nonce: '571506849306fd39',
    expected: '24e73f15919292c2304e2a4ef7fbdcefd36df82224e231ca0500000000000000',
  },
  {
    name: 'Test Vector 2',
    prePowHash: 'b7e1d42013034af294647f2d21f3a3a78d9e71c2e4806fac0d71dda6d4cf387d',
    timestamp: '0000019568d92dc9',
    nonce: '900013673a789118',
    expected: 'df9e7136a28836ae27f4105befeda03b2c123be20762e4c50700000000000000',
  },
  {
    name: 'Test Vector 3',
    prePowHash: '0770e18fa1fbcb5c07418759abbfc3f0bcd8d875dd9b2e9d8c49ffb0449f2a5c',
    timestamp: '000001956920dc46',
    nonce: 'ba001504de87fd14',
    expected: '19b0bc0c7ff2e9be56a0d10408d61cdcb0db0a70179ee8de0100000000000000',
  },
  {
    name: 'Test Vector 4',
    prePowHash: '2a24f71bf6b01e4191cb3604e93ffd0a3b881acd10afe4a5a6aeccc5299be903',
    timestamp: '00000195694f73fa',
    nonce: 'c63c04c8ba806a1e',
    expected: '5ab3b42538a92b352ffe7258bc5cfa7bb2910386521f0c880600000000000000',
  },
  {
    name: 'Test Vector 5',
    prePowHash: '7cd561009913f30bd59ea57830479fc1e64c738e7e39f22baf4567e877042128',
    timestamp: '00000195698e7d43',
    nonce: 'f4104c741ec69599',
    expected: '043babd26259ea575d5ddf1fb97d014623f3b6335d656c980000000000000000',
  },
  {
    name: 'Test Vector 6',
    prePowHash: '0741bf4de07012931227ea18b7fb3caf6b587cf9bd1a0ba183fc254d351d3130',
    timestamp: '00000195699ec7bc',
    nonce: 'ba001a08539b6ec6',
    expected: 'ff009eff2105c95d3d0c5646cef524e8245e37f86d2894ca0300000000000000',
  },
  {
    name: 'Test Vector 7',
    prePowHash: 'b38e5d1c36b41c0aad7e4f050d702c76e724200c0a0ce427622c12de90082fd3',
    timestamp: '000001956a30a608',
    nonce: '6410f71b4f05a41a',
    expected: '78598ee69a3163d60fc5ba7072bb15dcc61bffc5fd9d854d0500000000000000',
  },
];

/**
 * Reverses byte order of a hex string
 */
function reverseHex(hex: string): string {
  const bytes = hexToBytes(hex);
  return bytesToHex(bytes.reverse());
}

/**
 * Constructs 80-byte input from test vector components
 * Format: prePowHash (32) || timestamp (8, little-endian) || padding (32 zeros) || nonce (8, little-endian)
 */
function constructInput(prePowHash: string, timestamp: string, nonce: string): Uint8Array {
  const prePowHashBytes = hexToBytes(prePowHash);
  const timestampBytes = hexToBytes(reverseHex(timestamp)); // Reverse for little-endian
  const nonceBytes = hexToBytes(reverseHex(nonce)); // Reverse for little-endian
  const padding = new Uint8Array(32); // 32 bytes of zeros

  const input = new Uint8Array(80);
  input.set(prePowHashBytes, 0);
  input.set(timestampBytes, 32);
  input.set(padding, 40);
  input.set(nonceBytes, 72);

  return input;
}

describe('KHeavyHash Test Vectors (Go Reference)', () => {
  for (const tv of testVectors) {
    it(`should match Go reference for ${tv.name}`, () => {
      const input = constructInput(tv.prePowHash, tv.timestamp, tv.nonce);
      const result = kheavyhash(input);
      const resultHex = bytesToHex(result);
      const expectedHex = tv.expected;

      // Note: The expected output in Go test is in reverse byte order (according to comments)
      // We may need to reverse it for comparison, or the implementation may need adjustment
      expect(resultHex).toBe(expectedHex);
    });
  }
});

