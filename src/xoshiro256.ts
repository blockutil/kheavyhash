/**
 * Xoshiro256++ PRNG implementation
 *
 * Pure TypeScript implementation of xoshiro256++ for KHeavyHash.
 * Based on the xoshiro PRNG family.
 *
 * @internal
 */

/**
 * Rotate left operation for 64-bit integers.
 *
 * @internal
 */
function rotl(x: bigint, k: number): bigint {
  return BigInt.asUintN(64, (x << BigInt(k)) | (x >> (64n - BigInt(k))));
}

/**
 * Convert 32 bytes to 4 bigints (little-endian) for xoshiro256++ seeding.
 *
 * @param bytes - 32-byte array to convert
 * @returns Tuple of 4 bigints representing the seed
 * @throws {Error} If bytes array has less than 32 bytes
 * @internal
 */
export function bytesToSeed(bytes: Uint8Array): [bigint, bigint, bigint, bigint] {
  if (bytes.length < 32) {
    throw new Error('Need at least 32 bytes for seed');
  }
  const seed: [bigint, bigint, bigint, bigint] = [0n, 0n, 0n, 0n];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 8; j++) {
      seed[i] |= BigInt(bytes[i * 8 + j]) << BigInt(j * 8);
    }
  }
  return seed;
}

/**
 * Xoshiro256++ PRNG class.
 *
 * High-quality pseudorandom number generator used for matrix generation in KHeavyHash.
 *
 * @internal
 */
export class Xoshiro256PlusPlus {
  private s: BigUint64Array;

  /**
   * Create a new xoshiro256++ generator
   * @param seed - Seed (4 bigints)
   */
  constructor(seed: [bigint, bigint, bigint, bigint]) {
    this.s = new BigUint64Array(4);
    this.s[0] = seed[0];
    this.s[1] = seed[1];
    this.s[2] = seed[2];
    this.s[3] = seed[3];
  }

  /**
   * Get the next random 64-bit value without advancing state
   */
  peek(): bigint {
    return BigInt.asUintN(64, rotl(BigInt.asUintN(64, this.s[0] + this.s[3]), 23) + this.s[0]);
  }

  /**
   * Generate next random 64-bit value
   */
  next(): bigint {
    const result = this.peek();
    const t = BigInt.asUintN(64, this.s[1] << 17n);

    this.s[2] ^= this.s[0];
    this.s[3] ^= this.s[1];
    this.s[1] ^= this.s[2];
    this.s[0] ^= this.s[3];

    this.s[2] ^= t;
    this.s[3] = rotl(this.s[3], 45);

    return result;
  }

  /**
   * Generate next random 16-bit value (0-65535)
   */
  nextUint16(): number {
    return Number(this.next() & 0xffffn);
  }

  /**
   * Generate next random 64-bit value as number (for matrix generation)
   */
  nextUint64(): bigint {
    return this.next();
  }
}
