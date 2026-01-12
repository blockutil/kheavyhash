# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2025-01-12

### Added

- Initial release of KHeavyHash TypeScript/JavaScript implementation
- Core `kheavyhash()` function with full Go reference compatibility
- Input validation with `validateInput()` type guard
- Utility functions: `hexToBytes()` and `bytesToHex()`
- Comprehensive test suite following FIRST principles
- Test vectors from Go reference implementation
- Iteration test script with Go comparison (1000 iterations)
- Full TypeScript support with type definitions
- ESM and CommonJS module support
- Docker development environment
- CI/CD workflow with GitHub Actions
- Complete API documentation
- Production-ready README with usage examples

### Features

- Zero dependencies (pure TypeScript implementation)
- Deterministic output matching Go reference
- Full test coverage for core algorithms (100% for kheavyhash, utils, xoshiro256)
- Comprehensive error handling
- JSDoc documentation throughout

### Documentation

- Production-level README with quick start guide
- Complete API documentation (API.md)
- Usage examples for common scenarios
- Input format specification
- Versioning and contributing guidelines
- Third-party license attribution

### Development

- ESLint configuration with TypeScript support
- Prettier code formatting
- Husky git hooks for code quality
- Commitlint for conventional commits
- Vitest test framework
- Coverage reporting with v8

### Notes

- This implementation is **not optimized for mining purposes** and is **not intended for mining**
- Designed for reference, testing, and educational purposes
- Matrix generation uses first generated matrix (performance optimization)
- All test vectors from Go reference pass successfully

[0.1.0]: https://github.com/blockutil/kheavyhash/releases/tag/v0.1.0
