# omp-ctl

管理 [omp](https://omp.sh) 配置的桌面应用，不用手动改 YAML。

[English](README.md) | 简体中文

![总览](docs/screenshots/overview-light.png)

默认外观为浅色 + 青绿；用顶栏的太阳/月亮按钮切换深浅色。

## 功能

- 添加、编辑、删除服务商和模型，可以测试服务商的模型列表，并选择默认模型。
- 给每个角色选择模型，设置 omp 切换模型的顺序。
- 把一套角色和模型保存为预设，随时切换。
- 把当前配置保存为工作区，随时切换。
- 打开或关闭 MCP 服务，编辑连接信息。
- 管理技能、Agents、钩子、扩展、工具、提示词和快捷键。
- 在一个表格里搜索和修改 omp 设置。
- 导出或导入完整备份，设置新建模型和角色的默认值。

## 截图

| 浅色 | 深色 |
| --- | --- |
| ![服务商——编辑服务商和模型](docs/screenshots/providers-light.png) | ![深色模式下的服务商](docs/screenshots/providers-dark.png) |
| ![模型——全部模型和默认模型](docs/screenshots/models-light.png) | ![深色模式下的模型](docs/screenshots/models-dark.png) |
| ![模型角色——给每个角色选模型](docs/screenshots/roles-light.png) | ![深色模式下的模型角色](docs/screenshots/roles-dark.png) |
| ![MCP——打开或关闭 MCP 服务](docs/screenshots/mcp-light.png) | ![深色模式下的 MCP](docs/screenshots/mcp-dark.png) |

## 安装

**Arch Linux（AUR）**——两个包装的是同一个应用，选一个：

```sh
yay -S omp-ctl      # 从源码构建
yay -S omp-ctl-bin  # 预编译的 x86_64 包
```

**其它平台**——从 [Releases](https://github.com/moecly/omp-ctl/releases) 下载安装包：

- Windows：`.exe`（NSIS）或 `.msi`
- macOS：`.dmg` 或 `.app.tar.gz`
- Linux：`.deb` 或 `.rpm`

CI 不构建 AppImage。

## 配置放在哪里

omp-ctl 的文件放在 `~/.omp-ctl`，omp 通过 `~/.omp/agent` 里的链接读取它们。

第一次修改已有文件时，omp-ctl 会把原文件备份到 `~/.omp-ctl/backup/`，之后由 omp-ctl 管理这份文件。关闭某个项只会删除链接，文件仍留在 `~/.omp-ctl`，重新开启不会丢数据。

## 开发

`just dev` 启动应用，同时启动 Vite。不要再开一个 `just serve`。

| 命令 | 说明 |
|---|---|
| `nix develop` | 进入带 Rust 和 WebKit 依赖的开发环境 |
| `just web-install` | 安装前端依赖 |
| `just web-check` | 检查前端类型 |
| `just web-build` | 把前端构建到 `dist/` |
| `just serve` | 只启动 1420 端口的 Vite |
| `just dev` | 启动桌面应用 |
| `just check-rust` | 检查 Rust 后端 |
| `just test` | 运行 Rust 测试 |
| `just build` | 构建桌面安装包 |
| `just fmt-rust` | 格式化 Rust 代码 |

目录结构、测试说明和发布步骤见 [AGENTS.md](AGENTS.md)。
