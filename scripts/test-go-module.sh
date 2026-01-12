#!/bin/bash
# Quick test to verify Go module is accessible
set -e

TEMP_DIR=$(mktemp -d)
cd "$TEMP_DIR"

echo "Testing Go module access..."
echo "Creating temporary Go module..."

cat > go.mod << 'EOF'
module temp_test

go 1.21
EOF

echo "Fetching Go module..."
go get github.com/bcutil/kheavyhash@latest

cat > main.go << 'EOF'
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

echo "Running 'go mod tidy' to fetch dependencies..."
if go mod tidy 2>&1; then
    echo "✓ Go module fetched successfully"
    echo ""
    echo "Testing with all-zero input..."
    # 80 bytes = 160 hex characters (80 * 2 = 160)
    TEST_INPUT=$(printf '0%.0s' {1..160})
    echo "Input length: ${#TEST_INPUT} hex chars (should be 160)"
    echo "Running KHeavyHash (this may take a moment)..."
    if OUTPUT=$(timeout 30 go run main.go "$TEST_INPUT" 2>&1); then
        echo "✓ Go implementation works!"
        echo "Output: $OUTPUT"
    else
        EXIT_CODE=$?
        if [ $EXIT_CODE -eq 124 ]; then
            echo "✗ Go implementation timed out after 30 seconds"
        else
            echo "✗ Go implementation failed (exit code: $EXIT_CODE)"
            echo "Error output: $OUTPUT"
        fi
        exit 1
    fi
else
    echo "✗ Failed to fetch Go module"
    echo ""
    echo "Try manually:"
    echo "  go get github.com/bcutil/kheavyhash"
    exit 1
fi

cd - > /dev/null
rm -rf "$TEMP_DIR"

