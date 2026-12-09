<div align="center">
  <img src="assets/shazeus-app-icon.png" width="96" height="96" alt="">
  <h1>Shazeuscode</h1>
  <p>A desktop workspace for running coding agents on your own projects.</p>
  <p>
    <a href="https://github.com/shazeus/Shazeuscode/releases/latest">Download</a> ·
    <a href="#work-with-agents">Features</a> ·
    <a href="#develop-from-source">Source setup</a>
  </p>
</div>

![An example conversation in Shazeuscode with the Scode Northern Lights theme](assets/readme/workspace.webp)

Open a local folder, choose an agent, and start a conversation. Shazeuscode keeps your project threads, terminal, and file changes within reach. The desktop app runs a local server, so you can pair a browser or mobile client and return to the same workspace from another device. [User guide](docs/user/README.md)

## Install

| System                          | Download from GitHub Releases     |
| ------------------------------- | --------------------------------- |
| Mac with an Apple M-series chip | `Shazeuscode-<version>-arm64.dmg` |
| Mac with an Intel processor     | `Shazeuscode-<version>-x64.dmg`   |
| Windows x64                     | `Shazeuscode-<version>-x64.exe`   |

Open the DMG and drag Shazeuscode into Applications on macOS. On Windows, run the installer. Each package includes the desktop app and its local server. [Latest release](https://github.com/shazeus/Shazeuscode/releases/latest)

Check the chip listed in **Apple menu → About This Mac** before choosing a DMG. An older `universal.dmg` contains both builds. If an Apple Silicon Mac is running the Intel edition under Rosetta, replace it with the Apple Silicon installer.

Installers with an update feed check for stable releases in the background. You can check manually from **Settings → About**. The release notes list signing and update availability for each platform.

## Work with agents

Use Codex, Claude Code, OpenCode, or another supported provider. Choose the provider and model in the composer, then review changes or open a terminal without leaving the project. You can add NVIDIA NIM under **Providers → Add provider** and run it through OpenCode.

Open **Skill Market** in the desktop sidebar to find skills by category or publisher. Install a pinned package for Codex (`~/.agents/skills`) or Claude Code (`~/.claude/skills`). Type `$` in a local chat with that agent to find the skill. [Shazeus skill catalog](https://www.shazeus.com/en/skills)

Use the MCP settings to connect tools that support your workflow. Go to **Settings → General → App language** to change the interface language.

| Workspace overview                                                                                                 | Provider setup                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| [![Recent chats and projects in the workspace overview](assets/readme/projects.webp)](assets/readme/projects.webp) | [![The provider picker with Codex, Claude, OpenCode, and NVIDIA NIM](assets/readme/providers.webp)](assets/readme/providers.webp) |
| Return to a recent chat or open a project.                                                                         | Add an account or configure an agent on the selected machine.                                                                     |

## Customize the workspace

![Appearance settings showing the theme gallery and built-in wallpaper previews](assets/readme/appearance.webp)

Preview built-in themes in **Settings → Appearance**. Adjust wallpaper intensity for chats or add your own JPEG, PNG, or WebP and set its crop. Animated wallpapers follow the system’s reduced-motion setting.

## Roblox Studio

The Roblox workflow in **Workspace overview** helps you create, polish, or playtest an experience. Open it from the command palette by searching for **Roblox**. Use **Save playable place** to try the included Crystal Circuit example in Studio.

<details>
<summary>Set up Studio and try Crystal Circuit</summary>

![Crystal Circuit running in Studio, with neon checkpoints and a completed run on the scoreboard](assets/readme/crystal-circuit.jpg)

1. Save the place, open `Crystal Circuit.rbxlx` in Studio, and press **Play**. Charge all four beacons and reach the finish.
2. Add your game folder as a project. Choose a workflow and review the draft before sending it to your agent. Shazeuscode detects Rojo when the project uses it. You can also select the Studio place or the Rojo files.
3. For an MCP-capable provider, enable Studio’s MCP server under **Assistant → Manage MCP Servers**. Select **Studio connection settings** in Shazeuscode, save the connection, and verify the active place from a new chat. [Studio MCP setup](https://create.roblox.com/docs/studio/mcp)

**Prepare for sharing** drafts a request for a tested place file, listing copy, and a report on remaining blockers. Publish and set the experience’s visibility in Studio or Creator Dashboard. [Publishing to Roblox](https://create.roblox.com/docs/production/publishing/publish-games-and-places) · [Rojo workflow](https://create.roblox.com/docs/projects/rojo) · [Studio testing modes](https://create.roblox.com/docs/studio/testing-modes)

</details>

## Develop from source

Clone the repository and use Node.js `26.14.0`. The launchers use the workspace’s pinned pnpm `12.26.0`. Run the command for your system from the repository folder.

### macOS

```bash
./start-dev.command
```

### Windows

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\start-dev.ps1
```

The launchers keep development data in the checkout’s `.t3` directory. Run the same launcher again to see the current session status. Vite applies renderer changes while the app is open. Restart the desktop process after editing the main process or preload bridge. [Development guide](docs/operations/00_development.md)

For native mobile development, install the workspace dependencies and run `pnpm exec vp run mobile:install ios` or `pnpm exec vp run mobile:install android`. [Mobile development](docs/internals/13_mobile-development.md)

## Credits

Shazeuscode is an independent project by [Shazeus](https://www.shazeus.com/), based on the MIT-licensed T3 Code source at `f1217dbc`. T3 Code was created by T3 Tools, Inc. [Upstream source](https://github.com/pingdotgg/t3code/commit/f1217dbc0511470b11f35fe09ec06789868e1ba9) · [License](LICENSE) · [Trademarks](TRADEMARK.md)

<details>
<summary>Wallpaper artwork and licenses</summary>

### Photography

- Scode Obsidian uses Raul Ling's photograph of Iceland's black-sand coast. [Photo source](https://www.pexels.com/photo/dramatic-icelandic-coastline-with-black-sand-beach-32202560/)
- Scode Lagoon uses eberhard grossgasteiger's photograph of a mountain lake at dawn. [Photo source](https://www.pexels.com/photo/serene-mountain-lake-reflection-at-dawn-29609552/)
- Scode Mist uses Barnabas Davoti's photograph of fog over an evergreen forest. [Photo source](https://www.pexels.com/photo/photo-of-green-trees-on-a-foggy-day-8976249/)
- Scode Sand uses 光曦 刘's photograph of sand dunes at sunset. [Photo source](https://www.pexels.com/photo/sand-dunes-in-desert-landscape-16908874/)
- Scode Coast uses JJ Perks's photograph of Durdle Door on the Jurassic Coast. [Photo source](https://www.pexels.com/photo/bay-with-orange-seashore-under-white-and-gray-clouds-8567869/)
- Scode Horizon uses Eking Talampas's photograph of hills under a sunset sky. [Photo source](https://images.pexels.com/photos/11749885/pexels-photo-11749885.jpeg)

The theme photographs are used under the [Pexels license](https://www.pexels.com/license/).

### Illustration and pixel art

The four animated logos share the original Shazeus silhouette. Each uses its own lettering or print texture, subtle movement, and a color drawn from the current theme. [Shazeus mark](apps/web/public/shazeus-mark.svg)

The animated scenes use ClaudeFolio’s SVG artwork. The aquarium is a rendered loop adapted from its Aquarium Live reef shader, including swimming fish, bubbles, sea grass, and shifting light. Shazeuscode provides still previews and places the art behind the workspace. [ClaudeFolio source](https://github.com/claudefoliothemes/claude-code-themes/tree/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1) · [Aquarium Live shader](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/aquarium-live/hooks/shader.ts) · [MIT license](apps/web/public/themes/motion/CLAUDEFOLIO-LICENSE.txt)

Scode Night Train, Gökyüzü Adaları, Kaplumbağa Lagünü, and Sahil Kulübesi use ClaudeFolio’s original scene drawings. The stills are rendered from the same SVGs. [Night Train](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/night-train/hooks/scene.js) · [Sky Islands](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/sky-islands/hooks/scene.js) · [Turtle Lagoon](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/turtle-lagoon/hooks/scene.js) · [Beach Bungalow](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/beach-bungalow/hooks/scene.js)

Scode Earthrise, Kapibara Kaplıcası, and Piksel Tapınağı use ClaudeFolio’s original animated pixel-art SVGs. The same scenes supply the stills shown when motion is paused or reduced. [Earthrise](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/earthrise/hooks/scene.js) · [Capybara Onsen](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/capybara-onsen/hooks/scene.js) · [Pixel Shrine](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/pixel-shrine/hooks/scene.js)

Scode Pixel Den, Piksel Kafe, Ateş Böcekleri, Güneşli Sera, and Mürekkep Dalgası use ClaudeFolio’s original animated SVG drawings with WebP stills rendered from the same art. [Pixel Den](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/pixel-den/hooks/scene.js) · [Pixel Café](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/pixel-cafe/hooks/scene.js) · [Firefly Night](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/firefly-night/hooks/scene.js) · [Sunny Greenhouse](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/sunny-greenhouse/hooks/scene.js) · [Ink Wave](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/ink-wave/hooks/scene.js)

Scode Morning Light, Şömine, Kuzey Işıkları, Karlı Kitapçı, and Kedi Kafesi use the following ClaudeFolio scenes. Each still comes from the same scene artwork. [Morning Light](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/morning-light/hooks/scene.js) · [Fireside](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/fireside/hooks/scene.js) · [Northern Lights](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/northern-lights/hooks/scene.js) · [Snowy Bookshop](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/snowy-bookshop/hooks/scene.js) · [Cat Café Mocha](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/cat-cafe-mocha/hooks/scene.js)

**Pixel art** includes Orman Yolu, Gece Kıyısı, and Dağlarda Gün Batımı, composed from Luis Zuno’s CC0 artwork. The ASCII Sinyal wallpaper also uses Seth Byrd’s CC0 night sky and rooftops. [Forest Background](https://lpc.opengameart.org/content/forest-background) · [Warped Ocean View](https://opengameart.org/content/warped-ocean-view) · [Mountain at Dusk](https://lpc.opengameart.org/content/mountain-at-dusk-background) · [Starry Night](https://lpc.opengameart.org/content/starry-night-background)

</details>
