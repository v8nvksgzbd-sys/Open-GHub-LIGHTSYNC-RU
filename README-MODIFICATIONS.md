# Open GHub LIGHTSYNC build (0.1.3)

This source archive is based on the user-provided `open-ghub-main.zip` and adds RGB lighting controls for Logitech G102/G203 LIGHTSYNC devices exposing HID++ feature `0x8071`.

## Added

- Lighting tab on compatible devices.
- Static color, breathing, color cycle, and wave effects.
- RGB color picker, HEX input, and color presets.
- Brightness and effect-speed controls.
- Per-cluster selection and apply-to-all-zones option, using the cluster count reported by the mouse.
- Volatile writes only (`persistence = 0x01`); the code does not write lighting settings to on-board flash sectors.
- Switches to host/software mode when on-board profiles would otherwise own the LEDs.

## Build a Windows installer

On Windows 10/11, install Node.js 22, the stable Rust toolchain, and the Microsoft C++ Build Tools (for native dependencies if needed). Then open PowerShell in this folder and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\BUILD-WINDOWS.ps1
```

The script installs locked npm dependencies, builds the frontend, runs Rust tests, and invokes the Tauri NSIS bundle build. The resulting installer is placed under:

`src-tauri\target\release\bundle\nsis\`

## Validation status

The source was reviewed and the JSON manifests were parsed. A full frontend/Rust build could not be run in the current Linux build environment because the Rust toolchain is absent and npm dependencies could not be downloaded (network/cache restriction). No Windows installer is included in this archive. RGB behavior has not been tested on physical hardware; the recipient should test with Logitech G HUB fully exited.

The HID++ 0x8071 command layout is based on the independently documented G102/G203 LIGHTSYNC implementation referenced in the accompanying project notes and README links.
