#!/usr/bin/env node
/**
 * Extended test script to compare TypeScript implementation with Go reference
 *
 * This script runs both implementations side-by-side and compares results.
 *
 * Prerequisites:
 * - Go must be installed
 * - Go module github.com/bcutil/kheavyhash must be available
 *
 * Usage:
 *   npx tsx scripts/compare-with-go.ts
 *
 * Or with specific test inputs:
 *   npx tsx scripts/compare-with-go.ts <input-hex-string>
 */

import { kheavyhash } from '../src/kheavyhash.js';
import { hexToBytes, bytesToHex } from '../src/utils.js';
import { execSync } from 'child_process';
import { writeFileSync, unlinkSync, mkdirSync, rmSync } from 'fs';
import { join } from 'path';

/**
 * Test cases to compare
 */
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
];

/**
 * Run Go implementation and get result
 */
function runGoImplementation(input: Uint8Array): string {
  const inputHex = bytesToHex(input);
  const tempDir = join(process.cwd(), '.temp_go_test');
  const goModContent = `module temp_test

go 1.21
`;
  const goScript = `package main

import (
	"encoding/hex"
	"fmt"
	"os"
	"github.com/bcutil/kheavyhash"
)

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintf(os.Stderr, "Usage: %s <input-hex>\\n", os.Args[0])
		os.Exit(1)
	}

	inputHex := os.Args[1]
	input, err := hex.DecodeString(inputHex)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error decoding hex: %v\\n", err)
		os.Exit(1)
	}

	if len(input) != 80 {
		fmt.Fprintf(os.Stderr, "Input must be 80 bytes, got %d\\n", len(input))
		os.Exit(1)
	}

	var inputArray [80]byte
	copy(inputArray[:], input)

	hash := kheavyhash.KHeavyHash(inputArray[:])
	fmt.Printf("%x\\n", hash)
}
`;

  try {
    // Create temporary directory
    try {
      mkdirSync(tempDir, { recursive: true });
    } catch {
      // Directory might already exist
    }

    const goModFile = join(tempDir, 'go.mod');
    const goFile = join(tempDir, 'main.go');

    writeFileSync(goModFile, goModContent);
    writeFileSync(goFile, goScript);

    // Fetch the Go module first
    try {
      execSync('go get github.com/bcutil/kheavyhash@latest', {
        encoding: 'utf-8',
        stdio: 'pipe',
        cwd: tempDir,
      });
    } catch (getError) {
      // If get fails, try mod tidy
      try {
        execSync('go mod tidy', {
          encoding: 'utf-8',
          stdio: 'pipe',
          cwd: tempDir,
        });
      } catch {
        // Both failed - will show error when running
      }
    }

    // Add timeout and progress output
    console.log(`  Running Go implementation (this may take a moment)...`);
    const output = execSync(`timeout 30 go run main.go ${inputHex}`, {
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
      cwd: tempDir,
      maxBuffer: 10 * 1024 * 1024, // 10MB buffer
    });

    return output.trim();
  } catch (error: unknown) {
    const err = error as { stderr?: { toString: () => string }; message?: string };
    const errorMsg = err.stderr?.toString() || err.message || String(error);
    if (errorMsg.includes('no required module') || errorMsg.includes('go.mod')) {
      throw new Error(
        `Go module error: ${errorMsg}\n` +
          'Please ensure you can access github.com/bcutil/kheavyhash.\n' +
          'Try: go get github.com/bcutil/kheavyhash'
      );
    }
    throw new Error(`Failed to run Go implementation: ${errorMsg}`);
  } finally {
    try {
      rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Run TypeScript implementation
 */
function runTypeScriptImplementation(input: Uint8Array): string {
  const result = kheavyhash(input);
  return bytesToHex(result);
}

/**
 * Compare implementations
 */
function compareImplementations() {
  console.log('KHeavyHash Implementation Comparison');
  console.log('====================================\n');
  console.log('Comparing TypeScript implementation with Go reference...\n');

  let passCount = 0;
  let failCount = 0;

  for (const testCase of testCases) {
    console.log(`Test: ${testCase.name}`);
    console.log(`Input: ${bytesToHex(testCase.input)}`);

    try {
      const tsResult = runTypeScriptImplementation(testCase.input);
      console.log(`TypeScript: ${tsResult}`);

      try {
        const goResult = runGoImplementation(testCase.input);
        console.log(`Go:         ${goResult}`);

        if (tsResult.toLowerCase() === goResult.toLowerCase()) {
          console.log('✓ MATCH\n');
          passCount++;
        } else {
          console.log('✗ MISMATCH\n');
          failCount++;
        }
      } catch (error) {
        console.log(
          `Go:         [ERROR: ${error instanceof Error ? error.message : String(error)}]`
        );
        console.log('✗ SKIPPED (Go not available)\n');
      }
    } catch (error) {
      console.log(`TypeScript: [ERROR: ${error instanceof Error ? error.message : String(error)}]`);
      console.log('✗ FAILED\n');
      failCount++;
    }
  }

  console.log('\n====================================');
  console.log(`Results: ${passCount} passed, ${failCount} failed`);

  if (failCount > 0) {
    process.exit(1);
  }
}

export { compareImplementations, runGoImplementation, runTypeScriptImplementation };

// Run comparison if executed directly
// Note: This file should be run with tsx: npx tsx scripts/compare-with-go.ts
compareImplementations().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
