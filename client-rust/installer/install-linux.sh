#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INSTALL_BIN="$HOME/.local/bin/ascendx-client"
DESKTOP_FILE="$HOME/.local/share/applications/ascendx-client.desktop"

echo "==> Checking Rust Cargo toolchain..."
if ! command -v cargo >/dev/null 2>&1; then
  echo "==> Installing Rustup silently..."
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --profile minimal
  export PATH="$HOME/.cargo/bin:$PATH"
fi

echo "==> Building AscendX Client (release)..."
cd "$ROOT_DIR"
cargo build --release

mkdir -p "$HOME/.local/bin" "$HOME/.local/share/applications"
cp "$ROOT_DIR/target/release/ascendx-client" "$INSTALL_BIN"
chmod +x "$INSTALL_BIN"

cat > "$DESKTOP_FILE" <<EOF
[Desktop Entry]
Name=AscendX Client
Comment=Rust Minecraft Java Launcher with Vulkan 1.3 and Creator Mode
Exec=$INSTALL_BIN
Terminal=false
Type=Application
Categories=Game;
EOF

echo "==> Installed to $INSTALL_BIN and registered $DESKTOP_FILE"
