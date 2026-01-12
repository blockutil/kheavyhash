#!/usr/bin/env tsx
/**
 * Iteration Test Script for KHeavyHash
 *
 * Tests 1000 iterations by feeding the output back as input (prePowHash),
 * keeping timestamp and nonce constant. This validates consistency across
 * many iterations and helps catch any non-deterministic behavior.
 *
 * REQUIRES: Go must be installed and github.com/bcutil/kheavyhash module accessible
 *
 * Usage:
 *   pnpm tsx scripts/test-iterations.ts
 *   pnpm test:iterations
 *
 * This script ALWAYS compares with the Go implementation on every iteration.
 * The test will halt immediately if any mismatch is detected.
 */

import { kheavyhash, hexToBytes, bytesToHex } from '../src/kheavyhash.js';
import { execSync } from 'child_process';
import { writeFileSync } from 'fs';

const ITERATIONS = 1000;

/**
 * Convert a hex string to little-endian bytes
 */
function hexToLittleEndian(hex: string): Uint8Array {
  const bytes = hexToBytes(hex);
  return bytes.reverse();
}

/**
 * Convert a number to 8-byte little-endian Uint8Array
 */
function numberToLittleEndian(num: number): Uint8Array {
  const bytes = new Uint8Array(8);
  const view = new DataView(bytes.buffer);
  view.setBigUint64(0, BigInt(num), true); // true = little-endian
  return bytes;
}

/**
 * Construct 80-byte input from components
 */
function constructInput(prePowHash: Uint8Array, timestamp: number, nonce: number): Uint8Array {
  const input = new Uint8Array(80);
  input.set(prePowHash, 0); // Bytes 0-31: prePowHash
  input.set(numberToLittleEndian(timestamp), 32); // Bytes 32-39: timestamp (little-endian)
  // Bytes 40-71: padding (zeros) - already zero
  input.set(numberToLittleEndian(nonce), 72); // Bytes 72-79: nonce (little-endian)
  return input;
}

/**
 * Run Go implementation and get hash
 */
function runGoImplementation(input: Uint8Array): string {
  const inputHex = bytesToHex(input);
  try {
    const output = execSync(`go run -C /tmp/kheavyhash-test main.go "${inputHex}"`, {
      encoding: 'utf-8',
      timeout: 120000,
      stdio: 'pipe',
    }).trim();
    return output;
  } catch (error: any) {
    throw new Error(`Go execution failed: ${error.message}`);
  }
}

/**
 * Setup temporary Go module for comparison
 */
function setupGoModule(): void {
  try {
    execSync('mkdir -p /tmp/kheavyhash-test', { stdio: 'pipe' });
    execSync('cd /tmp/kheavyhash-test && go mod init kheavyhash-test', {
      stdio: 'pipe',
    });
    execSync('cd /tmp/kheavyhash-test && go get github.com/bcutil/kheavyhash@latest', {
      stdio: 'pipe',
      timeout: 60000,
    });

    // Create Go test program
    const goCode = `package main

import (
	"encoding/hex"
	"fmt"
	"os"
	"github.com/bcutil/kheavyhash"
)

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintf(os.Stderr, "Usage: %s <hex_input>\\n", os.Args[0])
		os.Exit(1)
	}

	inputHex := os.Args[1]
	input, err := hex.DecodeString(inputHex)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error: %v\\n", err)
		os.Exit(1)
	}

	if len(input) != 80 {
		fmt.Fprintf(os.Stderr, "Error: Input must be 80 bytes, got %d\\n", len(input))
		os.Exit(1)
	}

	hash := kheavyhash.KHeavyHash(input)
	fmt.Print(hex.EncodeToString(hash))
}
`;
    writeFileSync('/tmp/kheavyhash-test/main.go', goCode);
    execSync('cd /tmp/kheavyhash-test && go build -o main main.go', {
      stdio: 'pipe',
    });
  } catch (error: any) {
    throw new Error(`Failed to setup Go module: ${error.message}`);
  }
}

/**
 * Main test function
 */
function main(): void {
  console.log('🧪 KHeavyHash Iteration Test');
  console.log(`   Testing ${ITERATIONS} iterations with Go comparison...\n`);

  // Initial values
  const initialPrePowHash = hexToBytes(
    '0ad86e9bef09726cdc75913e44ec96521391c7ceb2aae3c633f46a94bf4d2546'
  );
  const timestamp = 0x19568d36b3e; // Fixed timestamp
  const nonce = 0x571506849306fd39; // Fixed nonce

  let currentPrePowHash = initialPrePowHash;
  const results: Array<{ iteration: number; hash: string; goHash: string }> = [];

  // Setup Go module (REQUIRED)
  console.log('📦 Setting up Go module for comparison...');
  try {
    setupGoModule();
    console.log('✅ Go module ready\n');
  } catch (error: any) {
    console.error(`❌ Failed to setup Go module: ${error.message}`);
    console.error('   This test REQUIRES Go to be installed and accessible.');
    console.error('   Please install Go and ensure github.com/bcutil/kheavyhash is accessible.');
    process.exit(1);
  }

  console.log('🔄 Running iterations with Go comparison on every iteration...');
  const startTime = Date.now();

  for (let i = 0; i < ITERATIONS; i++) {
    // Construct input
    const input = constructInput(currentPrePowHash, timestamp, nonce);

    // Hash with TypeScript implementation
    const hash = kheavyhash(input);
    const hashHex = bytesToHex(hash);

    // ALWAYS compare with Go implementation (REQUIRED)
    let goHash: string;
    try {
      goHash = runGoImplementation(input);
      if (goHash !== hashHex) {
        console.error(`\n❌ MISMATCH DETECTED at iteration ${i + 1}:`);
        console.error(`   TypeScript: ${hashHex}`);
        console.error(`   Go:         ${goHash}`);
        console.error(`   Input hex:  ${bytesToHex(input)}`);
        console.error(`\n   Test halted due to mismatch.`);
        process.exit(1);
      }
    } catch (error: any) {
      console.error(`\n❌ Go comparison failed at iteration ${i + 1}:`);
      console.error(`   Error: ${error.message}`);
      console.error(`   Input hex:  ${bytesToHex(input)}`);
      console.error(`\n   Test halted due to Go execution error.`);
      process.exit(1);
    }

    // Store result
    results.push({ iteration: i + 1, hash: hashHex, goHash });

    // Use output as next prePowHash
    currentPrePowHash = hash;

    // Progress indicator
    if ((i + 1) % 100 === 0) {
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
      console.log(`   ✓ Completed ${i + 1}/${ITERATIONS} iterations (${elapsed}s) - All match Go`);
    }
  }

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log(`\n✅ All ${ITERATIONS} iterations completed successfully!`);
  console.log(`   Total time: ${elapsed}s`);
  console.log(
    `   Average: ${((parseFloat(elapsed) / ITERATIONS) * 1000).toFixed(2)}ms per iteration`
  );
  console.log(`   ✅ All iterations matched Go implementation`);

  // Show first and last few hashes
  console.log('\n📊 Sample Results:');
  console.log('   First hash:  ', results[0].hash);
  console.log('   Last hash:   ', results[results.length - 1].hash);
  console.log('   Hash 500:    ', results[499].hash);
  console.log('   Hash 1000:   ', results[999].hash);

  // Verify all hashes are unique (they should be)
  const uniqueHashes = new Set(results.map((r) => r.hash));
  console.log(`\n🔍 Verification:`);
  console.log(`   Unique hashes: ${uniqueHashes.size}/${ITERATIONS}`);
  if (uniqueHashes.size === ITERATIONS) {
    console.log('   ✅ All hashes are unique (expected behavior)');
  } else {
    console.log('   ⚠️  Some hash collisions detected (unexpected)');
  }

  // Verify all TypeScript and Go hashes match
  const allMatch = results.every((r) => r.hash === r.goHash);
  if (allMatch) {
    console.log('   ✅ All TypeScript hashes match Go hashes');
  } else {
    console.log('   ❌ Some TypeScript hashes do not match Go hashes');
    process.exit(1);
  }

  console.log('\n✨ Test completed successfully!');
}

main();
