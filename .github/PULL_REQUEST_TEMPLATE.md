## Summary

<!-- Briefly explain what changed and why. -->

## Checklist

- [ ] `node scripts/bump-version.mjs --check` passes
- [ ] `node --check frontend/app.js` passes with zero `innerHTML` / inline style violations
- [ ] `cargo fmt --check`, `cargo clippy --all-targets -- -D warnings`, and `cargo test` pass
- [ ] Motion changes respect `prefers-reduced-motion` and `DESIGN.md` guidelines
