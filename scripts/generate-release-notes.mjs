#!/usr/bin/env node
/**
 * Generate structured GitHub Release notes with an OS-grouped download table,
 * SHA-256 verification commands, updater artifact explainer, and auto-notes.
 *
 * Usage:
 *   node scripts/generate-release-notes.mjs \
 *     --repo zhangplus1/aura-studio-store \
 *     --tag v0.1.0 \
 *     --assets-dir release-assets \
 *     --out release-notes.md \
 *     [--auto-notes-file auto-notes.md]
 */

import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i].startsWith("--") && i + 1 < argv.length) {
      opts[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    }
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const repo = opts.repo || "zhangplus1/aura-studio-store";
const tag = opts.tag;
const assetsDir = opts["assets-dir"];
const outFile = opts.out || "release-notes.md";
const autoNotesFile = opts["auto-notes-file"];

if (!tag) {
  console.error("Missing required --tag argument (e.g. --tag v0.1.0)");
  process.exit(1);
}

const files = assetsDir && fs.existsSync(assetsDir)
  ? fs.readdirSync(assetsDir).sort()
  : (opts["asset-list"] ? opts["asset-list"].split(",").map((s) => s.trim()).filter(Boolean) : []);

const pick = (regex) => files.find((f) => regex.test(f));
const baseUrl = `https://github.com/${repo}/releases/download/${tag}`;
const link = (name, note = "") =>
  name ? `[${name}](${baseUrl}/${encodeURIComponent(name)})${note ? ` *(${note})*` : ""}` : "—";

const winExe = pick(/_x64-setup\.exe$/);
const winMsi = pick(/_x64_en-US\.msi$/);
const macArm = pick(/_aarch64\.dmg$/);
const macX64 = pick(/_x64\.dmg$/);
const linDeb = pick(/_amd64\.deb$/);
const linRpm = pick(/\.x86_64\.rpm$/);
const linApp = pick(/_amd64\.AppImage$/);

const autoNotes = autoNotesFile && fs.existsSync(autoNotesFile)
  ? fs.readFileSync(autoNotesFile, "utf8").trim()
  : "";

const sections = [
  `### ⬇️ Download Installers (${tag})`,
  "",
  "| Platform | Recommended Installer | Alternative |",
  "| :--- | :--- | :--- |",
  `| **Windows (x64)** | ${link(winExe, "NSIS 个人安装推荐")} | ${link(winMsi, "MSI 企业静默部署")} |`,
  `| **macOS (Apple Silicon M1–M4)** | ${link(macArm)} | — |`,
  `| **macOS (Intel x64)** | ${link(macX64)} | — |`,
  `| **Linux (Ubuntu / Debian)** | ${link(linDeb)} | ${link(linApp, "便携 AppImage")} |`,
  `| **Linux (Fedora / RHEL)** | ${link(linRpm)} | ${link(linApp, "便携 AppImage")} |`,
  "",
  "### 🔒 Integrity & Signatures",
  "",
  `- Every release publishes an **Ed25519 signature** (\`*.sig\`) for in-app updates plus a combined [\`SHA256SUMS.txt\`](${baseUrl}/SHA256SUMS.txt).`,
  winExe
    ? `- **Windows PowerShell**: \`Get-FileHash ".\\${winExe}" -Algorithm SHA256\``
    : "- **Windows PowerShell**: `Get-FileHash <installer> -Algorithm SHA256`",
  "- **macOS / Linux**: `shasum -a 256 -c SHA256SUMS.txt --ignore-missing`",
  "",
  "<details>",
  "<summary><strong>ℹ️ 为什么下方 Assets 里还有 <code>.sig</code>、<code>.app.tar.gz</code> 和 <code>latest.json</code>？</strong></summary>",
  "",
  "这些文件是 **Tauri v2 内置自动更新器（Updater）** 自动读取和校验 Ed25519 签名用的机器文件，**普通用户只需按上方表格下载自己系统对应的安装包即可**，无需手动下载 `.sig`、`.app.tar.gz` 或 `latest.json`。",
  "</details>",
];

if (autoNotes) {
  sections.push("", "---", "", autoNotes);
}

fs.writeFileSync(outFile, `${sections.join("\n")}\n`, "utf8");
console.log(`Generated ${outFile} (${files.length} assets indexed)`);
