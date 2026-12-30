# Aura Studio Store (Tauri v2 + Rust)

跨平台极简硬件画廊与在线选配桌面应用，前端严格遵循 Apple 博物馆画廊视觉规范与克制可打断动效，后端采用 **Rust + Tauri v2** 原生 IPC 驱动。

## 架构与加固要点

- **桌面端前后端分离**：
  - `frontend/`：纯静态 HTML / CSS / JS 与工业设计矢量图，通过 Tauri v2 原生 IPC（`window.__TAURI__.core.invoke`）与 Rust 核心通信，不开放本地 TCP 端口。
  - `src-tauri/`：规范 Rust 工程结构（`models.rs`、`catalog.rs`、`bag.rs`、`commands.rs`、`lib.rs`、`main.rs`），附带完整单元测试。
- **工程级安全加固**：
  - **严格 CSP**：`tauri.conf.json` 禁用内联脚本、内联样式、任意外域连接与 `<object>` / iframe 嵌套。
  - **Tauri v2 Capabilities 最小权限**：`src-tauri/capabilities/default.json` 仅开放 `core:default`，不申请多余文件系统或 Shell 执行权限。
  - **零 DOM XSS 注入面**：前端全面消除 `innerHTML` 与动态行内 `style` 拼接。
  - **Rust Release 二进制加固**：开启 `strip = true`、`lto = true`、`codegen-units = 1`、`opt-level = "s"`、`panic = "abort"`、`overflow-checks = true` 及受检算术防护。
  - **签名与完整性校验**：启用 Tauri Updater **Ed25519 公私钥签名**（自动产出 `.sig` 与 `latest.json`），发版流水线自动生成 `SHA256SUMS.txt`。

## 本地开发与构建

```powershell
# 安装本地 Tauri CLI
npm install --include=optional

# 运行 Rust 单元测试与静态检查
cd src-tauri
cargo fmt --check
cargo clippy --all-targets -- -D warnings
cargo test
cd ..

# 开发模式启动桌面窗口
npm run dev

# 构建本机安装包（Windows 下产出 NSIS .exe 与 WiX .msi）
npm run build
```

## 自动化全平台发版与签名说明

推送版本标签即可触发 `.github/workflows/release.yml` 自动并行构建 **Windows (x64)**、**macOS (Apple Silicon + Intel)**、**Linux (x64)** 安装包，完成签名并发布到 **GitHub Releases**：

```bash
git tag v0.1.0
git push origin v0.1.0
```

### GitHub Repository Secrets 配置说明

| Secret 名称 | 用途 | 状态 |
| :--- | :--- | :--- |
| `TAURI_SIGNING_PRIVATE_KEY` | Tauri Updater Ed25519 私钥（签 `.sig` 与 `latest.json`） | 已配置（免费） |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | Ed25519 私钥密码（若为空则留空） | 已配置（可选） |
| `WINDOWS_CERTIFICATE_BASE64` / `WINDOWS_CERTIFICATE_PASSWORD` | Windows Authenticode `.pfx` 证书（去除 SmartScreen 提示） | 已预留，填入即自动生效 |
| `APPLE_CERTIFICATE` / `APPLE_CERTIFICATE_PASSWORD` / `APPLE_SIGNING_IDENTITY` / `APPLE_ID` / `APPLE_PASSWORD` / `APPLE_TEAM_ID` | macOS Apple Developer 签名与公证（去除 Gatekeeper 提示） | 已预留，填入即自动生效 |
