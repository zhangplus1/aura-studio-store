# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :---: |
| `0.1.x` (latest) | ✅ |

## Security Architecture

Aura Studio Store follows defense-in-depth defaults for Tauri v2 desktop applications:

- **Strict CSP**: No inline scripts, no inline styles, no external network connections (`src-tauri/tauri.conf.json`).
- **Least-Privilege Capabilities**: Only `core:default` is granted to the main window (`src-tauri/capabilities/default.json`).
- **No DOM XSS Sinks**: Frontend renders strictly via `textContent` and DOM APIs (enforced by CI).
- **Hardened Release Binaries**: Compiled with `strip = true`, `lto = true`, `panic = "abort"`, `overflow-checks = true`, and checked/saturating arithmetic.
- **Artifact Integrity & Signing**: Updater bundles are signed with an Ed25519 keypair (`*.sig` + `latest.json`), and every GitHub Release ships `SHA256SUMS.txt`.

## Verifying Downloads

Verify downloaded installers against `SHA256SUMS.txt` from the corresponding GitHub Release:

```powershell
# Windows (PowerShell)
Get-FileHash ".\Aura.Studio.Store_0.1.0_x64-setup.exe" -Algorithm SHA256
```

```bash
# macOS / Linux
shasum -a 256 -c SHA256SUMS.txt --ignore-missing
```

## Reporting a Vulnerability

Please **do not** open a public GitHub issue for security vulnerabilities.
Instead, use GitHub's private **Security Advisories** ("Report a vulnerability" under the **Security** tab) so we can triage and patch before public disclosure.
