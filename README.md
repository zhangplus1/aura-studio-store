# Aura Studio Store

[![CI](https://github.com/zhangplus1/aura-studio-store/actions/workflows/ci.yml/badge.svg)](https://github.com/zhangplus1/aura-studio-store/actions/workflows/ci.yml)
[![Security Audit](https://github.com/zhangplus1/aura-studio-store/actions/workflows/security.yml/badge.svg)](https://github.com/zhangplus1/aura-studio-store/actions/workflows/security.yml)
[![Release](https://img.shields.io/github/v/release/zhangplus1/aura-studio-store)](https://github.com/zhangplus1/aura-studio-store/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-0066cc.svg)](LICENSE)

跨平台极简硬件画廊与在线选配桌面应用，基于 **Tauri v2 + Rust** 原生架构构建，遵循开源社区生产级目录治理、安全加固与多平台自动化发版标准。

👉 **直接下载安装包（Windows / macOS / Linux）**：[GitHub Releases](https://github.com/zhangplus1/aura-studio-store/releases/latest)

---

## 项目完整结构

```text
aura-studio-store/
├── .github/
│   ├── ISSUE_TEMPLATE/            # 结构化 Bug / Feature 表单与安全漏洞私有入口
│   ├── PULL_REQUEST_TEMPLATE.md   # PR 合并前自检清单
│   ├── dependabot.yml             # 每周自动检查 Cargo / npm / Actions 依赖更新
│   ├── release.yml                # GitHub 原生 Release Notes 自动分类规则
│   └── workflows/
│       ├── ci.yml                 # PR/Push 质检：版本一致、CSP/XSS 扫描、fmt、clippy、test
│       ├── security.yml           # 每周 + 依赖变更自动运行 RustSec CVE 漏洞审计
│       ├── prepare-release.yml    # 手动输入版本号一键升版、打标并触发发版
│       └── release.yml            # 四端并行构建、Ed25519 签名、生成下载表与 SHA256SUMS 发布
├── frontend/                      # 纯静态前端（DESIGN.md 视觉 + 可打断动效，零 innerHTML / 内联样式）
├── scripts/
│   └── bump-version.mjs           # 零依赖三处版本号同步与校验脚本
├── src-tauri/                     # Rust 核心后端与 Tauri v2 配置
│   ├── Cargo.toml                 # 依赖与加固版 [profile.release]
│   ├── Cargo.lock                 # 锁定依赖版本
│   ├── rust-toolchain.toml        # 统一 Rust 工具链通道与组件
│   ├── rustfmt.toml               # 统一 Rust 代码格式规范
│   ├── tauri.conf.json            # 严格 CSP、多端打包目标与 Updater 公钥
│   ├── capabilities/default.json  # Tauri v2 最小权限声明（core:default）
│   ├── icons/                     # 全平台规范图标（.ico / .icns / 多分辨率 PNG）
│   └── src/                       # models / catalog / bag / commands / lib / main
├── CHANGELOG.md                   # 版本变更记录（Keep a Changelog）
├── CONTRIBUTING.md                # 贡献与提交规范
├── SECURITY.md                    # 安全架构、SHA256 校验与漏洞私有上报指引
├── LICENSE                        # MIT 开源协议
├── .gitattributes                 # 跨平台统一 LF 行尾
├── .editorconfig                  # 跨编辑器统一缩进与编码
└── package.json                   # 本地 Tauri CLI 脚本封装
```

---

## 本地开发与校验

```bash
# 安装本地 Tauri CLI
npm install --include=optional

# 一键校验三处版本号是否同步
node scripts/bump-version.mjs --check

# Rust 格式化、静态审查与单元测试
cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test

# 开发模式启动桌面窗口 / 构建本机安装包
npm run dev
npm run build
```

## 自动化发版流程

- **方式一（推荐，零手工改文件）**：在 GitHub 仓库 **Actions → Prepare Release → Run workflow** 输入目标版本号（如 `0.2.0`），自动完成三处版本同步、提交、打标并触发四端并行构建与 Release 发布。
- **方式二（本地脚本发版）**：
  ```bash
  node scripts/bump-version.mjs 0.2.0
  git commit -am "chore(release): v0.2.0"
  git tag -a v0.2.0 -m "Release v0.2.0"
  git push origin main v0.2.0
  ```

### GitHub Secrets 签名配置

| Secret 名称 | 用途 | 状态 |
| :--- | :--- | :--- |
| `TAURI_SIGNING_PRIVATE_KEY` / `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | Tauri Updater Ed25519 签名（`.sig` 与 `latest.json`） | 已启用（免费） |
| `WINDOWS_CERTIFICATE_BASE64` / `WINDOWS_CERTIFICATE_PASSWORD` | Windows Authenticode `.pfx` 系统代码签名 | 已预留，填入即自动激活 |
| `APPLE_CERTIFICATE` / `APPLE_CERTIFICATE_PASSWORD` / `APPLE_SIGNING_IDENTITY` / `APPLE_ID` / `APPLE_PASSWORD` / `APPLE_TEAM_ID` | macOS Apple Developer 签名与公证 | 已预留，填入即自动激活 |
