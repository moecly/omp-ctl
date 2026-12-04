default:
    @just --list

# Enter the Nix development shell.
develop:
    nix develop

# Check the Nix flake.
check:
    nix flake check

# Update flake inputs.
update:
    nix flake update

# Show flake outputs.
show:
    nix flake show

# Format Nix files.
fmt:
    nix fmt

# Type-check the Rust backend.
check-rust:
    cargo check --manifest-path src-tauri/Cargo.toml

# Run Rust tests.
test:
    cargo test --manifest-path src-tauri/Cargo.toml -- --nocapture

# Format Rust sources.
fmt-rust:
    cargo fmt

# Install frontend dependencies.
web-install:
    cd web && bun install

# Type-check the frontend.
web-check:
    cd web && bun run check

# Build the frontend into dist/.
web-build:
    cd web && bun run build

# Serve the frontend on the port Tauri expects.
serve:
    cd web && bun run dev

# 原生 Wayland + DMA-BUF：WebKitGTK 2.54 / niri 实测渲染正常，WebKitWebProcess 会打开
# /dev/dri/renderD128 走 GPU。旧的 X11 + WEBKIT_DISABLE_DMABUF_RENDERER=1 会让整个
# web 内容退回 CPU 光栅化（滚动掉帧），只保留为 `dev-x11` fallback。
dev:
    @if [ -n "$WAYLAND_DISPLAY" ]; then env -u WEBKIT_DISABLE_DMABUF_RENDERER GDK_BACKEND=wayland cargo tauri dev; else WEBKIT_DISABLE_DMABUF_RENDERER=1 GDK_BACKEND=x11 cargo tauri dev; fi

# 强制 X11 + 软件渲染；仅在原生 Wayland 下 WebKit 出现渲染错乱时使用。
dev-x11:
    WEBKIT_DISABLE_DMABUF_RENDERER=1 GDK_BACKEND=x11 cargo tauri dev

# Build a release bundle.
build: web-build
    cargo tauri build
