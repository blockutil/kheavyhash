#!/usr/bin/env node
/**
 * Generate test vectors for KHeavyHash
 *
 * This script generates hash outputs for known inputs that can be compared
 * against the Go reference implementation at github.com/bcutil/kheavyhash
 *
 * Usage: npx tsx scripts/generate-test-vectors.ts
 */

import { kheavyhash } from '../src/kheavyhash.js';
import { bytesToHex } from '../src/utils.js';

const testCases = [
  {
    name: 'All zeros',
    input: new Uint8Array(80),
  },
  {
    name: 'Sequential bytes (0-79)',
    input: new Uint8Array(80).map((_, i) => i),
  },
  {
    name: 'All 0xFF',
    input: new Uint8Array(80).fill(0xff),
  },
  {
    name: 'Pattern: 0x00, 0x01, 0x00, 0x01...',
    input: new Uint8Array(80).map((_, i) => i % 2),
  },
  {
    name: 'First byte 1, rest zeros',
    input: (() => {
      const arr = new Uint8Array(80);
      arr[0] = 1;
      return arr;
    })(),
  },
];

console.log('KHeavyHash Test Vectors');
console.log('=======================\n');
console.log('To compare with Go reference implementation, run:');
console.log('  go run github.com/bcutil/kheavyhash/cmd/example\n');
console.log('Or use the Go package directly:\n');

for (const testCase of testCases) {
  const result = kheavyhash(testCase.input);
  const inputHex = bytesToHex(testCase.input);
  const outputHex = bytesToHex(result);

  console.log(`Test: ${testCase.name}`);
  console.log(`Input:  ${inputHex}`);
  console.log(`Output: ${outputHex}`);
  console.log('');
}

console.log('\nCopy the output values into test/kheavyhash.test.ts');
console.log('and compare with Go reference implementation outputs.');

