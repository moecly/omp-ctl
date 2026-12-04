# omp-ctl

A desktop app for managing [omp](https://omp.sh) configuration without editing YAML by hand.

English | [简体中文](README.zh-CN.md)

![Overview](docs/screenshots/overview.png)

## What you can do

- Add, edit, remove, and test model providers, and choose the default model.
- Map roles to models and set the order omp rotates through them.
- Save a role/model set as a preset and switch between presets.
- Save the current setup as a workspace and switch between workspaces.
- Turn MCP servers on or off and edit their connection details.
- Manage skills, agents, hooks, extensions, tools, prompts, and keybindings.
- Search and change omp settings in one table.
- Export or import a full backup, and set defaults for new models and roles.

## Screenshots

![Providers — edit providers and their models](docs/screenshots/providers.png)

![Models — all models and the default model](docs/screenshots/models.png)

![Model Roles — choose a model for each role](docs/screenshots/roles.png)

![MCP — turn MCP servers on or off](docs/screenshots/mcp.png)

![Settings — search and change omp options](docs/screenshots/settings.png)

## Install

**Arch Linux (AUR)** — the two packages install the same app; pick one:

```sh
yay -S omp-ctl      # build from source
yay -S omp-ctl-bin  # prebuilt x86_64 package
```

**Other platforms** — download the installer from [Releases](https://github.com/moecly/omp-ctl/releases):

- Windows: `.exe` (NSIS) or `.msi`
- macOS: `.dmg` or `.app.tar.gz`
- Linux: `.deb` or `.rpm`

CI does not build an AppImage.

## Where your settings live

omp-ctl keeps its files in `~/.omp-ctl`. omp reads them through links in `~/.omp/agent`.

The first time you edit a file that already exists, omp-ctl saves the original in `~/.omp-ctl/backup/` and takes over the file. Turning an item off removes only the link; the copy stays in `~/.omp-ctl`, so turning it back on does not lose data.

## Development

`just dev` starts the app and its Vite server. Do not run `just serve` at the same time.

| Command | What it does |
|---|---|
| `nix develop` | Enter the dev shell with Rust and WebKit dependencies |
| `just web-install` | Install frontend dependencies |
| `just web-check` | Type-check the frontend |
| `just web-build` | Build the frontend into `dist/` |
| `just serve` | Run Vite alone on port 1420 |
| `just dev` | Start the desktop app |
| `just check-rust` | Type-check the Rust backend |
| `just test` | Run the Rust tests |
| `just build` | Build the desktop packages |
| `just fmt-rust` | Format the Rust code |

See [AGENTS.md](AGENTS.md) for the file layout, test notes, and release steps.
