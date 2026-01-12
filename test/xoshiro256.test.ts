/**
 * xoshiro256++ Tests - Coverage for edge cases
 *
 * Tests edge cases in xoshiro256++ implementation to achieve 100% coverage
 */

import { describe, it, expect } from 'vitest';
import { Xoshiro256PlusPlus, bytesToSeed } from '../src/xoshiro256.js';

describe('xoshiro256++ edge cases', () => {
  describe('bytesToSeed error handling', () => {
    it('should throw error for less than 32 bytes', () => {
      const shortBytes = new Uint8Array(31);
      expect(() => bytesToSeed(shortBytes)).toThrow('Need at least 32 bytes for seed');
    });

    it('should throw error for 0 bytes', () => {
      const emptyBytes = new Uint8Array(0);
      expect(() => bytesToSeed(emptyBytes)).toThrow('Need at least 32 bytes for seed');
    });

    it('should throw error for 1 byte', () => {
      const oneByte = new Uint8Array([0x01]);
      expect(() => bytesToSeed(oneByte)).toThrow('Need at least 32 bytes for seed');
    });

    it('should accept exactly 32 bytes', () => {
      const exactly32 = new Uint8Array(32);
      expect(() => bytesToSeed(exactly32)).not.toThrow();
      const seed = bytesToSeed(exactly32);
      expect(seed).toHaveLength(4);
      expect(seed.every((s) => typeof s === 'bigint')).toBe(true);
    });

    it('should accept more than 32 bytes (uses first 32)', () => {
      const moreThan32 = new Uint8Array(64);
      expect(() => bytesToSeed(moreThan32)).not.toThrow();
      const seed = bytesToSeed(moreThan32);
      expect(seed).toHaveLength(4);
    });
  });

  describe('Xoshiro256PlusPlus nextUint16', () => {
    it('should generate 16-bit values', () => {
      const seed = bytesToSeed(new Uint8Array(32).fill(0x01));
      const generator = new Xoshiro256PlusPlus(seed);

      // Generate multiple values to ensure coverage
      for (let i = 0; i < 10; i++) {
        const value = generator.nextUint16();
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(0xffff);
        expect(Number.isInteger(value)).toBe(true);
      }
    });

    it('should produce different values on subsequent calls', () => {
      const seed = bytesToSeed(new Uint8Array(32).fill(0x01));
      const generator = new Xoshiro256PlusPlus(seed);

      const values = new Set();
      for (let i = 0; i < 100; i++) {
        values.add(generator.nextUint16());
      }

      // Should have many unique values (not all will be unique, but most should be)
      expect(values.size).toBeGreaterThan(50);
    });

    it('should mask to 16 bits correctly', () => {
      const seed = bytesToSeed(new Uint8Array(32).fill(0xff));
      const generator = new Xoshiro256PlusPlus(seed);

      // Generate many values and verify they're all in 16-bit range
      for (let i = 0; i < 1000; i++) {
        const value = generator.nextUint16();
        expect(value & 0xffff).toBe(value); // Should already be masked
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(0xffff);
      }
    });
  });

  describe('Xoshiro256PlusPlus deterministic behavior', () => {
    it('should produce same sequence with same seed', () => {
      const seed1 = bytesToSeed(new Uint8Array(32).fill(0x42));
      const seed2 = bytesToSeed(new Uint8Array(32).fill(0x42));

      const gen1 = new Xoshiro256PlusPlus(seed1);
      const gen2 = new Xoshiro256PlusPlus(seed2);

      for (let i = 0; i < 10; i++) {
        expect(gen1.nextUint16()).toBe(gen2.nextUint16());
      }
    });

    it('should produce different sequences with different seeds', () => {
      const seed1 = bytesToSeed(new Uint8Array(32).fill(0x01));
      const seed2 = bytesToSeed(new Uint8Array(32).fill(0x02));

      const gen1 = new Xoshiro256PlusPlus(seed1);
      const gen2 = new Xoshiro256PlusPlus(seed2);

      const values1: number[] = [];
      const values2: number[] = [];

      for (let i = 0; i < 10; i++) {
        values1.push(gen1.nextUint16());
        values2.push(gen2.nextUint16());
      }

      // Sequences should be different
      expect(values1).not.toEqual(values2);
    });
  });
});
