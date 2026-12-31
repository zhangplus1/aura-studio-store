#!/usr/bin/env node
/**
 * Synchronize or verify app version across:
 *   1. package.json
 *   2. src-tauri/tauri.conf.json
 *   3. src-tauri/Cargo.toml
 *
 * Usage:
 *   node scripts/bump-version.mjs --check
 *   node scripts/bump-version.mjs 0.2.0
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkgPath = path.join(root, "package.json");
const tauriConfPath = path.join(root, "src-tauri", "tauri.conf.json");
const cargoTomlPath = path.join(root, "src-tauri", "Cargo.toml");

const SEMVER_RE = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

function readVersions() {
  const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
  const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, "utf8"));
  const cargoRaw = fs.readFileSync(cargoTomlPath, "utf8");
  const cargoMatch = cargoRaw.match(/^version\s*=\s*"([^"]+)"/m);
  if (!cargoMatch) {
    throw new Error("Could not find package version in src-tauri/Cargo.toml");
  }
  return {
    pkg: pkg.version,
    tauri: tauriConf.version,
    cargo: cargoMatch[1],
  };
}

const arg = process.argv[2];

if (!arg || arg === "--help" || arg === "-h") {
  console.log("Usage: node scripts/bump-version.mjs [--check | <x.y.z>]");
  process.exit(arg ? 0 : 1);
}

if (arg === "--check") {
  const v = readVersions();
  if (v.pkg !== v.tauri || v.pkg !== v.cargo) {
    console.error(
      `Version mismatch detected:\n  package.json: ${v.pkg}\n  tauri.conf.json: ${v.tauri}\n  Cargo.toml: ${v.cargo}`
    );
    process.exit(1);
  }
  console.log(`All manifests aligned at v${v.pkg}`);
  process.exit(0);
}

const nextVersion = arg.replace(/^v/, "");
if (!SEMVER_RE.test(nextVersion)) {
  console.error(`Invalid semver version: "${arg}"`);
  process.exit(1);
}

// 1. package.json
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");

// 2. src-tauri/tauri.conf.json
const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, "utf8"));
tauriConf.version = nextVersion;
fs.writeFileSync(tauriConfPath, `${JSON.stringify(tauriConf, null, 2)}\n`, "utf8");

// 3. src-tauri/Cargo.toml (replace first [package] version line only)
const cargoRaw = fs.readFileSync(cargoTomlPath, "utf8");
const updatedCargo = cargoRaw.replace(
  /^(version\s*=\s*")([^"]+)(")/m,
  `$1${nextVersion}$3`
);
fs.writeFileSync(cargoTomlPath, updatedCargo, "utf8");

console.log(`Updated package.json, tauri.conf.json, and Cargo.toml to ${nextVersion}`);
