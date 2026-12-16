# AscendX Client (Rust Desktop Software & Installer)

AscendX Client is a lightweight Rust desktop Minecraft Java launcher (`eframe`, `ash` Vulkan 1.3, `tokio`, `reqwest`, `rodio`) with Online Microsoft & Offline UUIDv3 accounts, universal Mojang Java version support (`1.7.10`–`1.21.11`), Modrinth `.jar` installation, and Creator Mode overlays/sounds.

## Option 1: One-Click Desktop Installer (Windows & Linux)

- **Windows 10 / 11**: Double-click `Install-AscendX-Windows.bat` to open the silent 3-step Windows Setup Wizard (Choose Folder -> Installing Progress -> Finish, with zero lingering CMD/terminal windows). Built natively with Windows' `.NET 4.x` compiler in ~1 second with zero Visual Studio or crates.io timeouts.
- **Linux**: Run `./installer/install-linux.sh` to build and register the `~/.local/bin/ascendx-client` binary and `.desktop` launcher entry.
- **NSIS Setup Wizard (`AscendX-Client-Setup-Windows-x64.exe`)**: Compile `installer/ascendx-setup.nsi` with `makensis` (or trigger `.github/workflows/release-client.yml` on GitHub Actions to auto-generate the `.exe` setup installer).

## Option 2: Run Directly With Cargo

```bash
cd client-rust
cargo run --release
```
