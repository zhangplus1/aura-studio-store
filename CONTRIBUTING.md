# Contributing to Aura Studio Store

Thank you for contributing! This project follows standard Rust + Tauri v2 open-source engineering conventions.

## Prerequisites

- **Rust** stable toolchain (pinned via `src-tauri/rust-toolchain.toml`)
- **Node.js** 22+
- Platform WebView dependencies per the [Tauri v2 prerequisites](https://v2.tauri.app/start/prerequisites/)

## Local Setup

```bash
npm install --include=optional
npm run dev
```

## Pre-PR Quality Checklist

Before opening a Pull Request, run every check enforced by CI:

```bash
# 1. Verify version alignment across package.json, Cargo.toml, and tauri.conf.json
node scripts/bump-version.mjs --check

# 2. Frontend syntax & zero innerHTML XSS check
node --check frontend/app.js

# 3. Rust formatting, linting, and tests
cd src-tauri
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
```

## Commit & Branch Conventions

Use [Conventional Commits](https://www.conventionalcommits.org/) so GitHub Release Notes categorize changes automatically:

- `feat:` — new user-facing capability
- `fix:` — bug fix
- `security:` — security hardening or vulnerability fix
- `perf:` / `refactor:` — performance or internal cleanup
- `docs:` / `ci:` / `chore:` — documentation, workflows, maintenance
