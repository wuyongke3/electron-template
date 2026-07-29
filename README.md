# easygo

easygo 是一个基于 Electron、Vue 和 Vite 的现代桌面应用脚手架，内置 Windows、macOS、Linux 多平台打包配置。

## 环境

```sh
npm install
```

## 开发

```sh
npm run dev
```

## 构建

| 命令 | 产物 |
| --- | --- |
| `npm run build` | 当前系统平台的可执行文件、安装包和归档包 |
| `npm run build:win` | Windows `nsis` 安装器、`portable` 可执行文件、`zip`、`tar.gz` |
| `npm run build:win:all` | Windows `x64`、`ia32`、`arm64` 全架构产物 |
| `npm run build:mac` | macOS `dmg`、`zip`、`tar.gz` |
| `npm run build:mac:all` | macOS `x64`、`arm64` 全架构产物 |
| `npm run build:linux` | Linux `AppImage`、Ubuntu/Debian `deb`、CentOS/RHEL `rpm`、`zip`、`tar.gz` |
| `npm run build:linux:all` | Linux `x64`、`arm64` 全架构产物 |

构建产物输出到 `release/${version}`。

## 本地 Electron 优先

`scripts/build.mjs` 会在打包前检查 `node_modules/electron/dist`：

| 条件 | 行为 |
| --- | --- |
| 本地 Electron 存在，且只构建当前系统平台和当前 CPU 架构 | 使用本地 Electron 发行目录，减少重复下载 |
| 本地 Electron 不存在 | 使用 electron-builder 默认下载逻辑 |
| 构建目标包含其他平台或其他 CPU 架构 | 使用 electron-builder 默认逻辑，避免误用不兼容的本地 Electron |

## 图标

把应用图标放到 `public/logo.png`，再执行任意构建命令即可。构建脚本会自动生成 `build/icons/icon.ico`、`build/icons/icon.icns` 和 `build/icons/1024x1024.png`。

建议使用 1024 x 1024 或更大的正方形 PNG，透明背景可正常保留。

## 签名和证书

证书不要提交到仓库。构建脚本支持以下环境变量；未配置证书时，会禁用自动证书发现并生成未签名包。

| 平台 | 环境变量 | 用途 |
| --- | --- | --- |
| Windows | `EASYGO_WIN_CSC_LINK` 或 `WIN_CSC_LINK` | `.pfx` / `.p12` 文件路径、URL 或 base64 |
| Windows | `EASYGO_WIN_CSC_KEY_PASSWORD` 或 `WIN_CSC_KEY_PASSWORD` | Windows 证书密码 |
| macOS | `EASYGO_CSC_LINK` 或 `CSC_LINK` | macOS Developer ID 证书 |
| macOS | `EASYGO_CSC_KEY_PASSWORD` 或 `CSC_KEY_PASSWORD` | macOS 证书密码 |
| macOS 公证 | `EASYGO_APPLE_ID` 或 `APPLE_ID` | Apple ID |
| macOS 公证 | `EASYGO_APPLE_APP_SPECIFIC_PASSWORD` 或 `APPLE_APP_SPECIFIC_PASSWORD` | App 专用密码 |
| macOS 公证 | `EASYGO_APPLE_TEAM_ID` 或 `APPLE_TEAM_ID` | Apple Team ID |

## 项目结构

```text
electron/main/index.ts      Electron 主进程入口
electron/preload/index.ts   预加载脚本入口
src/main.ts                 Vue 渲染进程入口
vite.config.ts              Vite 与 Electron 构建配置
electron-builder.json       多平台打包配置
scripts/build.mjs           打包入口脚本
scripts/prepare-build-assets.mjs 图标同步脚本
```

## 版权

Copyright (c) 2026 easygo
