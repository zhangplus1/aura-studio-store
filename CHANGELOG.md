# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Standard open-source governance files (`LICENSE`, `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `.gitattributes`, `.editorconfig`, `rust-toolchain.toml`, `rustfmt.toml`).
- Version synchronization utility (`scripts/bump-version.mjs`) and one-click `prepare-release.yml` workflow.
- Weekly Rust dependency vulnerability auditing (`security.yml`) and Dependabot alerts/PRs (`.github/dependabot.yml`).
- Structured GitHub Release download tables, auto-generated categorized release notes (`.github/release.yml`), and clear separation between end-user installers and updater artifacts.

## [0.1.0] - 2026-12-30

### Added
- Initial cross-platform Tauri v2 desktop application (`Windows x64`, `macOS Apple Silicon`, `macOS Intel`, `Linux x64`).
- Minimalist Apple-gallery hardware showcase, interactive Aura One Pro configurator, accessories search, and simulated bag checkout backed by native Rust IPC commands.
- Hardened CSP, least-privilege capabilities, zero-`innerHTML` frontend rendering, hardened Rust release profile, Ed25519 updater signing, and `SHA256SUMS.txt` integrity publishing.
