#!/bin/bash
# Extended test script to compare TypeScript implementation with Go reference
#
# This script runs both implementations side-by-side and compares results.
#
# Prerequisites:
# - Go must be installed
# - Go module github.com/bcutil/kheavyhash must be available
# - pnpm and TypeScript dependencies installed (script will check and install if needed)
#
# Usage:
#   bash scripts/compare-with-go.sh
#   bash scripts/compare-with-go.sh <input-hex-string>
#
# Note: All-zeros input can timeout in Go due to slow matrix generation.
# This script uses realistic test vectors instead.

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# Check if Go is installed
if ! command -v go &> /dev/null; then
    echo "Error: Go is not installed or not in PATH"
    echo "Please install Go from https://go.dev/"
    exit 1
fi

# Check if Node.js/TypeScript can run the script
if ! command -v node &> /dev/null; then
    echo "Error: Node.js is not installed"
    exit 1
fi

# Create temporary Go script
TEMP_GO_SCRIPT=$(mktemp /tmp/kheavyhash_test_XXXXXX.go)
trap "rm -f $TEMP_GO_SCRIPT" EXIT

cat > "$TEMP_GO_SCRIPT" << 'EOF'
package main

import (
	"encoding/hex"
	"fmt"
	"os"
	"github.com/bcutil/kheavyhash"
)

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintf(os.Stderr, "Usage: %s <input-hex>\n", os.Args[0])
		os.Exit(1)
	}

	inputHex := os.Args[1]
	input, err := hex.DecodeString(inputHex)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error decoding hex: %v\n", err)
		os.Exit(1)
	}

	if len(input) != 80 {
		fmt.Fprintf(os.Stderr, "Input must be 80 bytes, got %d\n", len(input))
		os.Exit(1)
	}

	var inputArray [80]byte
	copy(inputArray[:], input)

	hash := kheavyhash.KHeavyHash(inputArray[:])
	fmt.Printf("%x\n", hash)
}
EOF

echo "KHeavyHash Implementation Comparison"
echo "===================================="
echo ""

# Test cases - 80 bytes = 160 hex characters
# Note: All-zeros input can timeout in Go due to slow matrix generation
# Using realistic test vectors from Go reference instead
SEQUENTIAL=$(printf '%02x' {0..79})
ALL_FF=$(printf 'f%.0s' {1..160})

# Test Vector 1 from Go reference (realistic input)
# Format: prePowHash (32 bytes = 64 hex) + timestamp little-endian (8 bytes = 16 hex) + padding (32 bytes = 64 hex) + nonce little-endian (8 bytes = 16 hex)
TV1_PREPOW="0ad86e9bef09726cdc75913e44ec96521391c7ceb2aae3c633f46a94bf4d2546"
TV1_TS="0000019568d36b3e"
TV1_NONCE="571506849306fd39"
# Reverse bytes (not hex string) for little-endian: reverse pairs of hex digits
TV1_TS_REV=$(echo "$TV1_TS" | sed 's/\(..\)/\1\n/g' | tac | tr -d '\n')
TV1_NONCE_REV=$(echo "$TV1_NONCE" | sed 's/\(..\)/\1\n/g' | tac | tr -d '\n')
TV1_PADDING=$(printf '0%.0s' {1..64})
TV1_INPUT="${TV1_PREPOW}${TV1_TS_REV}${TV1_PADDING}${TV1_NONCE_REV}"

TEST_CASES=(
    "sequential:$SEQUENTIAL"
    "all 0xFF:$ALL_FF"
    "test vector 1:$TV1_INPUT"
)

for test_case in "${TEST_CASES[@]}"; do
    IFS=':' read -r name input_hex <<< "$test_case"
    echo "Test: $name"

    # Validate input length (must be exactly 160 hex chars = 80 bytes)
    INPUT_LEN=${#input_hex}
    if [ "$INPUT_LEN" -ne 160 ]; then
        echo "ERROR: Input hex string must be 160 characters (80 bytes), got $INPUT_LEN"
        echo "Skipping this test case..."
        echo ""
        continue
    fi

    echo "Input: $input_hex (length: $INPUT_LEN)"

    # Run TypeScript implementation
    # Check for dependencies first
    if ! command -v pnpm &> /dev/null; then
        echo "TypeScript: [ERROR - pnpm not found. Install with: npm install -g pnpm]"
        TS_RESULT="ERROR"
    elif [ ! -d "$PROJECT_ROOT/node_modules" ] || [ ! -f "$PROJECT_ROOT/node_modules/.bin/tsx" ]; then
        echo "Installing TypeScript dependencies..."
        (cd "$PROJECT_ROOT" && pnpm install > /dev/null 2>&1 || echo "  Install failed")
    fi

    # Check if dist exists, if not build
    if [ ! -d "$PROJECT_ROOT/dist" ] || [ -z "$(ls -A $PROJECT_ROOT/dist 2>/dev/null)" ]; then
        echo "Building TypeScript implementation..."
        (cd "$PROJECT_ROOT" && pnpm build 2>&1 | grep -v "permission denied" || {
            echo "  Build failed - trying with sudo or fixing permissions..."
            sudo chown -R $(whoami) "$PROJECT_ROOT/dist" 2>/dev/null || true
            (cd "$PROJECT_ROOT" && pnpm build 2>&1 | tail -5 || true)
        })
    fi

    # Use tsx to run TypeScript directly (no build needed)
    if [ -f "$PROJECT_ROOT/node_modules/.bin/tsx" ]; then
        TS_RESULT=$(cd "$PROJECT_ROOT" && node_modules/.bin/tsx -e "
            import { kheavyhash } from './src/kheavyhash.js';
            import { hexToBytes, bytesToHex } from './src/utils.js';
            const input = hexToBytes('$input_hex');
            const result = kheavyhash(input);
            console.log(bytesToHex(result));
        " 2>&1 || echo "ERROR")
    elif [ -f "$PROJECT_ROOT/dist/index.js" ]; then
        # Fallback to built version
        TS_RESULT=$(cd "$PROJECT_ROOT" && node --input-type=module -e "
            import('./dist/index.js').then(m => {
                import('./dist/utils.js').then(u => {
                    const input = u.hexToBytes('$input_hex');
                    const result = m.kheavyhash(input);
                    console.log(u.bytesToHex(result));
                });
            });
        " 2>&1 || echo "ERROR")
    else
        TS_RESULT="ERROR"
    fi

    if [ "$TS_RESULT" = "ERROR" ]; then
        echo "TypeScript: [ERROR - build needed: run 'pnpm build']"
    else
        echo "TypeScript: $TS_RESULT"
    fi

    # Run Go implementation - need to set up go.mod
    TEMP_GO_DIR=$(mktemp -d)
    GO_MOD_FILE="$TEMP_GO_DIR/go.mod"
    GO_MAIN_FILE="$TEMP_GO_DIR/main.go"

    cat > "$GO_MOD_FILE" << 'GOMOD'
module temp_test

go 1.21
GOMOD

    # Fetch the Go module
    echo "  Fetching Go module (github.com/bcutil/kheavyhash)..."
    GO_GET_OUTPUT=$(cd "$TEMP_GO_DIR" && go get github.com/bcutil/kheavyhash@latest 2>&1)
    GO_GET_EXIT=$?
    if [ $GO_GET_EXIT -ne 0 ]; then
        echo "  Warning: go get failed (exit $GO_GET_EXIT)"
        echo "  Output: $(echo "$GO_GET_OUTPUT" | head -3 | tr '\n' ' ')"
        echo "  Trying alternative: go mod tidy..."
    else
        echo "  ✓ Go module fetched successfully"
    fi

    cp "$TEMP_GO_SCRIPT" "$GO_MAIN_FILE"

    # Try to get dependencies
    echo "  Resolving Go dependencies..."
    GO_TIDY_OUTPUT=$(cd "$TEMP_GO_DIR" && go mod tidy 2>&1)
    GO_TIDY_EXIT=$?
    if [ $GO_TIDY_EXIT -ne 0 ]; then
        echo "  Warning: go mod tidy failed (exit $GO_TIDY_EXIT)"
        echo "  Output: $(echo "$GO_TIDY_OUTPUT" | head -3 | tr '\n' ' ')"
    else
        echo "  ✓ Dependencies resolved"
    fi

    echo "  Running Go implementation (timeout: 120s - matrix generation can be slow)..."
    GO_OUTPUT=$(cd "$TEMP_GO_DIR" && timeout 120 go run main.go "$input_hex" 2>&1)
    GO_EXIT_CODE=$?

    rm -rf "$TEMP_GO_DIR"

    if [ $GO_EXIT_CODE -ne 0 ]; then
        # Check for specific errors
        if echo "$GO_OUTPUT" | grep -q "no required module"; then
            echo "Go:         [ERROR - Go module not found. Run: go get github.com/bcutil/kheavyhash]"
        elif echo "$GO_OUTPUT" | grep -q "Input must be 80 bytes"; then
            echo "Go:         [ERROR - Input length issue: $(echo "$GO_OUTPUT" | grep 'got')]"
        elif echo "$GO_OUTPUT" | grep -q "timeout"; then
            echo "Go:         [ERROR - Timeout after 30 seconds]"
        else
            echo "Go:         [ERROR - $GO_OUTPUT]"
        fi
        GO_RESULT="ERROR"
    else
        GO_RESULT=$(echo "$GO_OUTPUT" | head -1 | tr -d '\n')
        echo "Go:         $GO_RESULT"

        # Compare (case-insensitive, trim whitespace)
        TS_RESULT_CLEAN=$(echo "$TS_RESULT" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')
        GO_RESULT_CLEAN=$(echo "$GO_RESULT" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')
        if [ "$TS_RESULT_CLEAN" = "$GO_RESULT_CLEAN" ]; then
            echo "✓ MATCH"
        else
            echo "✗ MISMATCH"
            echo "  TypeScript: $TS_RESULT"
            echo "  Go:         $GO_RESULT"
        fi
    fi

    echo ""
done

