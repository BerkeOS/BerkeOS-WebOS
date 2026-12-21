<div align="center">

<img src="assets/icons/logo.webp" alt="BerkeOS logo" width="140">

# BerkeOS

### 🇹🇷 Türk WebOS · A Turkish-made desktop OS that lives in your browser

*Boot into a BIOS, explore 84 apps, play 28 games, and use your own AI — all from a browser tab. No traditional installation required; the 7-step setup wizard guides your first launch.*

<br>

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
![Vanilla JS](https://img.shields.io/badge/Vanilla-JavaScript-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-Installable-5a0fc8?style=for-the-badge&logo=pwa&logoColor=white)
![Made in Türkiye](https://img.shields.io/badge/Made%20in-T%C3%BCrkiye-e30a17?style=for-the-badge)

![Apps](https://img.shields.io/badge/apps-84-8a2be2)
![Games](https://img.shields.io/badge/games-28-ff5470)
![Languages](https://img.shields.io/badge/languages-TR%20%C2%B7%20EN%20%C2%B7%20DE%20%C2%B7%20FR-2ea44f)
![Dependencies](https://img.shields.io/badge/server%20deps-0-brightgreen)

<br>

**[🌐 Live demo](https://berkeos.github.io/BerkeOS-WebOS/)** · [🚀 Quick start](#-quick-start) · [🪄 First boot](#-first-boot) · [⚡ Shortcuts](#-keyboard-shortcuts) · [✨ Highlights](#-highlights) · [🧩 Apps](#-apps) · [🎮 Games](#-games) · [🇹🇷 Türkçe](README.tr.md)

<br>

![BerkeOS desktop with BerkeAI open](docs/img/hero-berkeai.webp)

[**Try BerkeOS live →**](https://berkeos.github.io/BerkeOS-WebOS/)

</div>

---

## 👋 What is BerkeOS?

BerkeOS is a complete desktop environment written in plain HTML, CSS and JavaScript. It has a window manager, a virtual file system, taskbar/dock, widgets, a UEFI BIOS, a recovery environment and its own boot chain. Everything runs client-side; your files and settings stay in your browser.

Two ideas drive it:

| 🤖 **AI first** | 🎨 **Make it yours** |
|---|---|
| BerkeAI is part of the shell: chat, voice, file actions, a command-palette agent, photo search, and your **own local models**. | Themes, Liquid Glass, live wallpapers, several taskbar styles, widgets, icon and cursor packs, hot corners and hundreds of settings. |

```mermaid
flowchart LR
    A[🔌 UEFI BIOS] --> B[⚙️ Advanced Setup]
    B --> C[✨ Boot animation]
    C --> D[🖥️ Desktop]
    D --> E[🤖 BerkeAI]
    D --> F[🧩 84 apps]
    D --> G[🎮 28 games]
    D -.fail.-> H[🛟 BerkeRE recovery]
```

## 🖼️ Screenshots

A quick look at BerkeOS in action. The screenshots below are stored in `docs/img/`.

| BerkeAI | Themed desktop |
|---|---|
| ![BerkeAI assistant](docs/img/hero-berkeai.webp) | ![Halloween desktop with File Explorer and Terminal](docs/img/desktop-halloween.webp) |

| Sakura edition and apps | BIOS |
|---|---|
| ![Sakura desktop with app launcher and calculator](docs/img/sakura-apps.webp) | ![BerkeOS BIOS control panel](docs/img/bios.webp) |

| Edition picker | Gameplay |
|---|---|
| ![BerkeOS edition selection](docs/img/edition-picker.webp) | ![Gameplay in BerkeOS](docs/img/gameplay.webp) |

| Command palette | Lock screen |
|---|---|
| ![BerkeOS command palette](docs/img/command-palette.webp) | ![BerkeOS lock screen](docs/img/lock-screen-mountain.webp) |

## ✨ Highlights

### 🤖 AI
- **BerkeAI** window: streaming, reasoning levels, attachments, a token/context budget manager, and several providers (Groq, Gemini, OpenRouter, BerkeAI, plus local models)
- **Bring your own model (BYOM):** Ollama / LM Studio / llama.cpp / vLLM endpoints, in-browser **WebLLM** (WebGPU) and **wllama** (GGUF via WASM). No model is bundled. BYOM also covers **local image generation**
- **Berke Assistant:** Siri-style voice panel (`Alt+A`) with voice commands and text-to-speech
- **Berke Operator:** give it a goal ("open the calculator and type 25*4") and it drives the desktop with a visible cursor, limited to a whitelist of actions Shortcut: `Ctrl+Alt+O`. Glass UI, step-by-step ✓/✕ log, Esc to cancel; risky actions such as delete/format are blocked.
- **Berke Recall:** natural-language search over your files and clipboard ("the budget note from last week"), computed fully on-device with no network Shortcut: `Ctrl+Alt+M`. Glass UI, example queries, ↑↓/Enter navigation.
- **Command palette agent:** "open yesterday's PDF", "organize downloads". Destructive actions need preview and confirmation and can be undone
- Photo search (Gemini), web search, OCR, AI file actions (suggest file names, smart tags, tab grouping), **Berke Agent / Berke CLI**
- Token-saving options (lean prompts, history trimming)

### 🎨 Personalization
- Theme Creator, accent color from your wallpaper, per-window color/blur/transparency, **Liquid Glass** UI
- **Themed editions** (Christmas, Forest, Sakura, Halloween, Ember) with matching accent, cursor pack and animated wallpaper (snow, fireflies, falling petals, bats, embers)
- **Emoji-free UI:** color emoji are swapped for clean line icons across the interface (switchable)
- **Wallpapers:** photos, video, **24 live modes** (aurora, synthwave, lava, ocean, warp, ...), 3D galaxy, Hexells, **Shader Studio** (GLSL), plus online sources: NASA APOD, The Met / Art Institute of Chicago, Unsplash, Wikipedia, AI-generated, or your own image
- Windows 11, Apple-dock, Aurora-bar and classic taskbars, taskbar position, tray icon sets, icon packs, cursor packs, start-menu folders, custom lock screen
- Widget board (clock, weather, music, photos, news, plugin widgets) with drag-and-drop and an editor
- Screensaver, spotlight cursor effect, parallax, close/open effects
- 4 languages: Turkish, English, German, French

### 🖥️ Desktop experience
- **Command palette** (`Ctrl+Space`): apps, files, settings, commands and AI in one box. Prefix `>` for commands, `?` to ask BerkeAI, `Shift+Enter` for Quick Peek
- **Mission Control** (`F3`), virtual desktops, workspaces and window groups, snap layouts, window tabs, "open in new window"
- **Live Activities** (Dynamic Island style), notification center with Do Not Disturb and timed **Focus Mode**
- **Screenshot Studio** (screen/window/tab capture, delay, crop, pen, arrows, text, blur) and a **Game Bar** (FPS, screenshot, recording)
- Clipboard history, system-wide undo/redo, hot corners, quick actions, global search
- Accessibility: magnifier, on-screen keyboard (TR/EN/DE/FR), dictation, night light, sticky keys, screen reader, color filters
- **Music Player:** modern layout with a sidebar, search, glowing live waveform, favorites, library view, a "Now Playing" queue panel and a bottom bar

### 🔐 Security & privacy
- Real **AES-256-GCM** file/folder encryption
- **Passkey login** (WebAuthn, local), multiple user accounts, lock screen, idle auto-lock
- **Privacy Center** with per-app permissions, a firewall UI, secure storage for API keys, XSS sanitization
- Critical-file protection that triggers a kernel-panic (BSOD) simulation, plus a System Repair assistant

### 📁 Files & data
- Virtual file system on IndexedDB, with the option to **mount a real local folder**
- **Git-like file versioning** with a diff viewer, backups and restore points, **Time Machine**, trash auto-clean, smart file tags, "Open with"
- Export/import all settings as one JSON file, session restore, real-time sync between tabs
- **BerkeCloud** (simulated): snapshot export/import between browsers, with no real server
- File context menu has **Export** (saves to your device); the Desktop folder in File Explorer lists your desktop apps (open, hide, delete)

### ⚙️ System layer
- **UEFI BIOS** (MSI Click BIOS-style theme) running on real browser APIs. Values a browser cannot read are labeled `SIM`, real ones `REAL`
- **Advanced Setup:** boot options, boot animations and a large settings registry
- **BerkeRE:** Windows RE-style recovery environment
- **Update manager** with persistent version/build state (a simulated update roadmap, no real update server)
- **Automation Center** (task scheduler / cron), startup apps, power modes with real battery status, NTP time sync, achievements

### 💻 Run other systems inside BerkeOS
- **BerkeLinux:** Linux in the browser via [v86](https://github.com/copy/v86)
- **BerkeDOS:** DOS programs and games (js-dos), with a small starter catalog (DOOM shareware, Digger) and support for your own `.jsdos` bundles
- **Berke Flash:** `.swf` playback via [Ruffle](https://github.com/ruffle-rs/ruffle)
- **BerkeRetro:** retro console player (EmulatorJS) with save states and an experimental **Retro Rewind**

- **WebOS Studio:** code AgaOS's own source with a live preview, and install it back into BerkeOS as an app (lazy-loaded)

> Engines, BIOS files and ROM/disk images are **not included**. Engines are downloaded on demand (or pre-fetched with *Offline Packs*) and you supply your own game files.

### 🌐 Connectivity
- **BerkeDrop** (AirDrop-style file transfer), **Phone Bridge**, **BerkeRemote** (screen sharing), **BerkePublish** (host a site peer-to-peer). All use WebRTC, with no file upload to a server
- **BerkeProxy:** a zero-dependency local web proxy so the in-OS browser can open sites that block iframes

## 🚀 Quick start

**Requirements:** a modern Chromium-based browser (Chrome, Edge, Brave). Node.js 18+ for the local server.

```bash
git clone https://github.com/BerkeOS/BerkeOS-WebOS.git
cd BerkeOS-WebOS

# Linux / macOS
./BASLAT.sh

# Windows
BASLAT.bat
```

This starts the OS on **http://localhost:8080** and the proxy on port 3000. Set `OS_PORT` / `PORT` to change them.

Any static server also works (`python3 -m http.server`), but use `localhost` or HTTPS: service workers, WebRTC and OPFS need a secure context. The proxy features need Node.

### Install as an app (PWA)
Open BerkeOS in Chrome/Edge and click **Install** in the address bar.

### Desktop build (Electron)
```bash
cd desktop
npm install
npm start            # run
npm run dist:win     # or dist:mac / dist:linux, build on that platform
```

### Set up BerkeAI
Open **BerkeAI → Settings → Model & API**, pick a provider and paste your key, or choose **Local Model (BYOM)** to run fully offline. Keys stay in your browser.

## 🪄 First boot

On first launch BerkeOS passes through the BIOS and boots into a **setup wizard** (OOBE): a welcome screen, **7 steps**, then a finish screen.

| # | Step | What you choose |
|---|---|---|
| 1 | **Language** | Language (suggested from your region, falling back to your browser language), time and currency format |
| 2 | **Edition** | Home, or a themed edition: Christmas, Forest, Sakura, Halloween or Ember. Each brings its own accent color, cursor pack, animated live-wallpaper effect and wallpaper |
| 3 | **Account** | User name, avatar (emoji or your own photo), password |
| 4 | **Taskbar** | BerkeOS Bar 2, Apple-style dock, Windows 11 style, BerkeOS classic |
| 5 | **Assistant & theme** | Theme cards and how to use the BerkeAI voice assistant (`Alt+A`) |
| 6 | **Offline packs** | Pick the engines and libraries you want available without internet and download them now (optional, you can skip it) |
| 7 | **Widgets** | Show the desktop widget board (clock, date, music) or not |

Wallpaper, power mode and everything else can be changed later in **Settings**. The wizard is keyboard-friendly (`Enter` next, `Esc` back).

## ⚡ Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Space` | Command palette (`>` commands, `?` ask AI) |
| `Ctrl+Shift+Space` | BerkeAI |
| `Alt+A` | Berke Assistant (voice) |
| `Alt+Q` | Quick Actions |
| `Alt+W` | Widget board |
| `F3` | Mission Control |
| `Alt+X` (hold `Alt`) | Window switcher, `Shift` goes backwards. Used instead of `Alt+Tab`, which browsers do not pass through |
| `Alt+F2` | Run dialog |
| `Alt+G` | Game Bar |
| `Alt+N` | Quick Note |
| `Alt+M` | Task Manager |
| `Alt+B` / `Alt+H` / `Alt+D` | Whiteboard / Weather / DevTools |
| `Alt+K` or `Ctrl+Alt+K` | On-screen keyboard |
| `Ctrl+Alt+D` | Dictation |
| `Ctrl+Alt+S` | Share text |
| `Ctrl+Shift+K` | Recovery menu (BerkeRE) |
| `Alt+Enter` | Fullscreen |
| `Alt+PageUp` / `Alt+PageDown` | Brightness up / down |
| `Alt+Shift+T` | Window theme |
| `Ctrl+Z` / `Ctrl+Y` | Undo / redo file operations (on the desktop) |

Every shortcut can be rebound in **Settings → Shortcuts**, and you can add your own shortcuts that open any app or URL. Shortcuts are disabled during boot, setup, lock screen and screensaver. Combos reserved by your browser or OS may not work. There is also a Konami-code easter egg. 🎮

## 🧩 Apps

<details open>
<summary><b>System & files</b></summary>

| App | What it does |
|---|---|
| File Explorer | Tabs, glass theme, marquee selection, previews, file associations |
| Settings / Personalization | Hundreds of options, Advanced Settings, Developer Mode |
| Task Manager, Device Center, Peripherals | Processes, hardware/WebGL info, connected devices |
| Network Diagnostics | Connection tests and info |
| Disk Cleanup, Archive Manager | Free space; ZIP/archive handling |
| Time Machine | Snapshot-based file-system history |
| Privacy Center, Password Manager | Permissions overview, local credential vault |
| Screen Time, Clock/Focus, Calendar, Weather Clock | Usage stats, Pomodoro, schedule, time/weather |
| BerkeDW Market | App store for built-in and `.bko` apps |
| Developer Center, DevTools, Sandbox | `.bko` packages, tools, isolated app runner |
| Berke Flow, Automation Center | Visual automation editor; task scheduler / cron |
| Backup & Restore, System Repair | Restore points and repair of deleted system files |
| Achievements, BerkeCoin wallet | Unlockable achievements; coin balance earned in Frutiger |
| Berke Pet (+ memory & break reminders) | Desktop companion that can talk and remind you to rest |

</details>

<details open>
<summary><b>Productivity & office</b></summary>

| App | What it does |
|---|---|
| Document Editor | Rich documents with import/export |
| Spreadsheet (+ XLSX import/export) | Formulas, tables, `.xlsx` support |
| Presentation | Slide editor (`.bslide`), PDF/HTML/PNG export |
| Markdown Editor, Notepad, Code Editor | CodeMirror 6-based editing |
| PDF Reader, Photo Viewer, Font Viewer | Viewers |
| Whiteboard, Sticky Notes, Quick Note | Notes and sketching |
| Calculator, Calendar | Utilities |
| Live Preview | Instant HTML preview |

</details>

<details open>
<summary><b>Media & creative</b></summary>

| App | What it does |
|---|---|
| BerkeStudio | Video editor with silence-cut tool |
| BerkeBeat | Beat maker |
| Paint, Wallpaper Editor, Shader Studio | Drawing, wallpapers, GLSL shaders |
| Music (+ Webamp), Video Player | Playback |
| Camera, Screen Recorder, Snipping Tool | Capture |
| YouTube suite | Player, studio, view tools |
| BerkeSky | AT Protocol (Bluesky-network) social client |
| Web Apps | Pinned sites (YouTube, Spotify, GitHub, Hacker News, Wikipedia, OpenStreetMap, Reddit, Twitch, ...) |

</details>

<details open>
<summary><b>Terminals & hacking</b></summary>

| App | What it does |
|---|---|
| Terminal / Terminal+ | Shell with themes and extras |
| Python Terminal | Python in the browser (Pyodide) |
| ASCII Terminal, Terminal Pranks | Fun extras |
| Hacker Academy | CTF-style learning game with flags (`BERKE{...}`) |

</details>

<details>
<summary><b>3D & experimental</b></summary>

3D desktop, XR desktop, online 3D desktop, Berke3D Studio, Retro Rewind (experimental).

</details>

## 🎮 Games

All games are original, written for BerkeOS, and run offline unless noted. Many support **bots** and **P2P multiplayer rooms**.

| Category | Games |
|---|---|
| **3D / action** | **BerkeCraft** (block build & survive), **Shardfall** (3D arena shooter, bots + P2P), **NeonStorm** (neon survival arcade), **Frutiger** (coin-collecting game, coins go to your BerkeCoin wallet), **Pinball** |
| **Board & strategy** | Chess, Reversi, Dama (Turkish draughts), Tavla (backgammon), Battleship, Connect 4, **NeonKapan** (barrier-arena game, 2-4 players), XOX |
| **Card & party** | Uno, Solitaire, Mafia (4-12 players, P2P), Tombala (bingo), Rock Paper Scissors |
| **Puzzle & word** | Tetris, 2048, Sudoku, Minesweeper, Wordle, Hangman, Memory, Snake |
| **Idle** | Tycoon (incremental computer empire) |

**More ways to play:**
- **BerkeOyun:** game store with showcase, library and genre pages
- **Game Archive:** browse open-source web games (MIT/BSD/Apache/CC0/ISC licensed; copyleft entries are held for manual review). Author and license are shown on every card, and each game gets its own generated cover art
- **Game Installer:** add your own HTML games
- **Game Bar** (`Alt+G`): FPS, screenshot and recording overlay
- **BerkeDOS / BerkeFlash / BerkeRetro:** bring your own DOS games, `.swf` files and ROMs

## 🗂️ Project structure

```
index.html            Entry point (desktop shell)
service-worker.js     Offline cache
bios/                 UEFI BIOS
boot/advanced-setup/  Advanced Setup + boot animations
js/
  core/  ui/  vfs/    Window manager, shell, virtual file system
  apps/               Apps (games in apps/games/)
  ai/                 BerkeAI, agent, local LLM, voice, search
  security/  recovery/ Permissions, passkeys, BerkeRE, updates
  i18n/  utils/  vendor/
css/                  Styles (modular)
games/                Large standalone games (BerkeCraft, Shardfall, ...)
proxy/                Zero-dependency local proxy + static server
p2p-gateway/          Visitor page for BerkePublish (host separately)
desktop/              Electron wrapper
tools/                Build and maintenance scripts
```

## ⚠️ Known limitations

- Data lives in browser storage and is tied to the **origin + port**. A different port means different data.
- BerkeProxy cannot handle WebSockets, service workers, or sites with login/bot protection.
- P2P features depend on public PeerJS/TURN servers, which offer no guarantees. A publisher's tab must stay open.
- Themed editions load their wallpapers from external image hosts. If they cannot be reached, a bundled local wallpaper is shown instead.
- BerkeCloud is a simulation (local snapshots you export/import), not a real cloud service.
- The setup wizard's language suggestion uses an IP-based region lookup, and silently falls back to your browser language if it fails.
- BIOS hardware values marked `SIM` are simulated; a browser cannot read real motherboard/CPU info.
- Optimized for Chromium. Some features (WebGPU, screen capture, OPFS) vary by browser.

## 🤝 Contributing

Issues and pull requests are welcome. Keep new apps lazy-loaded, add strings for all four languages (`node tools/check-i18n.js`), and register new files in `service-worker.js`.

## 📄 License

[MIT](LICENSE) © Berke

<div align="center">

**Made with ❤️ in Türkiye 🇹🇷**

If you like BerkeOS, a ⭐ helps a lot!

</div>

Third-party components keep their own licenses: [three.js](https://threejs.org/) (MIT), [CodeMirror 6](https://codemirror.net/) (MIT), [v86](https://github.com/copy/v86) (BSD-2-Clause), [Ruffle](https://github.com/ruffle-rs/ruffle) (MIT/Apache-2.0), [EmulatorJS](https://emulatorjs.org/), [Pyodide](https://pyodide.org/), [PeerJS](https://peerjs.com/), [Webamp](https://github.com/captbaritone/webamp), JSZip, DOMPurify, Tesseract.js. 


## 🆕 What's new

New additions compared to the previous version:

### New apps and games

- **Yapboz (Jigsaw):** complete a picture from pieces (images come from Wikimedia); play solo, with bots or with friends in a room. Listed in BerkeOyun.
- **Contacts:** address book with groups; vCard (`.vcf`) import/export. BerkeChat's people panel uses it.
- **Berke Wrapped:** a yearly recap of how you use BerkeOS, with streaks and hours per app.
- **Pack Store (BerkePack):** a theme/pack gallery. Packs can be shared as a link and imported by others.
- **WebOS Studio:** code AgaOS's own source with a live preview, and install it back into BerkeOS as an app (ZIP export included).
- **Classroom Mode:** a teacher opens a class and students join with a 6-digit code. Hand out tasks, send messages, restrict apps, collect submissions. No server needed.
- **Berke Maker:** connect Arduino/ESP32 and similar boards from the browser (Web Serial or Bluetooth UART) with a serial monitor, live plotter and CSV recording.
- **Berke Mesh:** link your devices without a server: browse files, sync a folder, send files.
- **Screen Agent & Macros:** record what you do and replay it as a macro, or state a goal and let BerkeAI operate the windows.
- **OS Branches:** save desktop settings and files as branches, switch between them, see differences, merge and share them as a file.
- **Modify with AI:** AI patches to the system source that are reverted automatically if something breaks.

### Lock screen and login clock

- Fully customizable clock: 6 fonts (Tower, Bold, Thin, Round, Classic, Geometric), 8 looks (Solid, Glass, Outline, Neon, Shadow line, Dotted, Striped, 3D), side-by-side or stacked layout, presets, colors, size, spacing, opacity and background blur.
- The same clock is shown on the lock screen, the login screen and the taskbar lock overlay. Edit it from the lock screen editor or from Settings.

### Music

- **Music Player** rebuilt with Home, Library, Favorites, Recent, playlists, search, shuffle/repeat and a Now Playing queue.
- **Music+:** online song search and discovery via Audius, archive, and settings for cover style, visualizer, autoplay and playback speed.

### BerkeChat

- **Shared desktop:** notes, a notepad and a whiteboard that everyone in the room sees live.
- **Song sharing and listening together** (play, pause, seek).
- **Message sync:** missed messages are synced and queued messages are delivered when you reconnect.
- People & Groups panel with saved groups and contacts, grouped message bubbles and a "jump to latest" button.

### System and interface

- **File Explorer:** **Export** in the file menu saves a file to your device; the Desktop folder lists desktop apps (open, hide, delete).
- Berke Operator (`Ctrl+Alt+O`) and Berke Recall (`Ctrl+Alt+M`) have a redesigned glass interface.
- **Window interface renewed:** new window body spacing, refined resize handle and a rewritten, simpler Liquid Glass renderer.
- **`eval` vulnerability fixed:** the Terminal calculator no longer runs input through `Function(...)` (eval-like); it now uses a safe math parser that only allows numbers, operators and a short list of math functions.
- BerkeAI: the JavaScript check is now a bracket-balance check (not a full syntax validation).
- Better WebRTC connectivity with extra STUN/TURN servers.
- Service worker cache updated to `v339`; new files are registered automatically via `tools/gen-sw-lists.js`.
