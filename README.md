<div align="center">
  <img src="assets/shazeus-app-icon.png" width="88" height="88" alt="">
  <h1>Shazeuscode</h1>
  <p>Run your coding agents in one workspace. Build and playtest Roblox experiences from the same app.</p>
  <p>
    <a href="https://github.com/shazeus/Shazeuscode/releases">Download</a> ·
    <a href="#build-roblox-experiences">Roblox workflow</a> ·
    <a href="#develop-from-source">Develop from source</a>
  </p>
</div>

![Shazeuscode’s Roblox workflow with the Crystal Circuit starter, a detected Rojo project, and a draft for a playtest handoff](assets/readme/roblox-workflow.png)

Bring Codex, Claude Code, OpenCode, or another supported agent to a workspace that keeps projects, chats, diffs, and terminals together. Start locally and pick up the same project from a paired browser or mobile client. [User guide](docs/user/README.md)

## Install

| System                        | Installer       |
| ----------------------------- | --------------- |
| Windows x64                   | `x64.exe`       |
| macOS Apple Silicon and Intel | `universal.dmg` |

Install Shazeuscode with one download. Each installer includes the desktop app, its local server, and the Roblox workflow. On macOS, open the DMG and drag Shazeuscode into Applications. Older releases label Mac installers by chip. Update-enabled builds download stable updates in the background. See the release notes for signing and update support. [Shazeuscode releases](https://github.com/shazeus/Shazeuscode/releases)

## Build Roblox experiences

![Crystal Circuit running in Roblox Studio, with neon checkpoints, bridges, and a completed run on the scoreboard](assets/readme/crystal-circuit.jpg)

1. Open **Workspace overview → Roblox workflow** or search for **Roblox** in the command palette.
2. For a playable example, select **Save playable place**. Open `Crystal Circuit.rbxlx` in Roblox Studio and press **Play**. Charge the four beacons, reach the finish, and try to beat your time. The place includes its own course, Luau scripts, and HUD.
3. Add your game folder as a project. Pick **Build an experience**, **Polish an experience**, **Playtest and report**, or **Prepare for sharing**. Shazeuscode detects Rojo and project tool configuration. You can also explicitly choose the Studio place or the Rojo files.
4. Review the draft before sending it to your agent. **Prepare for sharing** asks the agent for one tested Studio place file, player-facing listing copy, and a report with any remaining blockers. Publish or change visibility from Studio or Creator Dashboard when you’re ready. [Publishing to Roblox](https://create.roblox.com/docs/production/publishing/publish-games-and-places)

Roblox Studio is the editor for your place. To let an MCP-capable provider work in it, enable the MCP server under **Assistant → Manage MCP Servers** in Studio. Select **Studio connection settings** in the Shazeuscode workflow, then save the **Roblox Studio** connection for Windows or macOS. Verify the connected place in a new chat. [Studio MCP setup](https://create.roblox.com/docs/studio/mcp)

For file-managed content, follow the project’s existing Rojo or Studio Sync workflow. Use Studio Play, Server & Clients, and Device Emulator to check the relevant player paths. [Rojo workflow](https://create.roblox.com/docs/projects/rojo) · [Studio testing modes](https://create.roblox.com/docs/studio/testing-modes)

## Make it yours

- **Skills**. Open **Skill Market** in the desktop sidebar to browse by category or publisher. Install a pinned package for Codex (`~/.agents/skills`) or Claude Code (`~/.claude/skills`). Type `$` in a local chat with that provider to find it. [Shazeus skill catalog](https://www.shazeus.com/en/skills)
- **Language**. Choose a language in **Settings → General → App language**. The Roblox workflow, theme names, and wallpaper names follow your selection.
- **Providers**. Select **NVIDIA NIM** in **Providers → Add provider** to run it through OpenCode. Shazeuscode stores the key as a sensitive provider environment variable.
- **Appearance**. Preview Scode themes in a sample chat, adjust wallpaper intensity, or add and crop a local JPEG, PNG, or WebP in **Settings → Appearance**. Animated wallpapers respect the device’s reduced-motion setting.

## Develop from source

Use Node.js **26.14.0**. The launchers use the workspace’s pinned **pnpm 12.26.0**.

### Windows

From PowerShell in the repository folder, run the launcher. It uses the pinned Node.js on PATH or from `.t3/toolchain/bin`. If needed, it prepares the matching pnpm locally using npm, then installs the desktop workspace dependencies.

```powershell
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File .\start-dev.ps1
```

### macOS

```bash
./start-dev.command
```

The launchers use the checkout’s `.t3` folder for development data. Run the same launcher again to see the current desktop session status. Vite reloads renderer edits during development. Restart the desktop process after changes to its main process or preload bridge. [Development guide](docs/operations/00_development.md)

For native mobile clients, use `pnpm exec vp run mobile:install ios` or `pnpm exec vp run mobile:install android` after installing the workspace dependencies. [Mobile development](docs/internals/13_mobile-development.md)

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

Scode Purplening Light, Şömine, Kuzey Işıkları, Karlı Kitapçı, and Kedi Kafesi use the following ClaudeFolio scenes. Each still comes from the same scene artwork. [Morning Light](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/morning-light/hooks/scene.js) · [Fireside](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/fireside/hooks/scene.js) · [Northern Lights](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/northern-lights/hooks/scene.js) · [Snowy Bookshop](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/snowy-bookshop/hooks/scene.js) · [Cat Café Mocha](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/cat-cafe-mocha/hooks/scene.js)

**Pixel art** includes Orman Yolu, Gece Kıyısı, and Dağlarda Gün Batımı, composed from Luis Zuno’s CC0 artwork. The ASCII Sinyal wallpaper also uses Seth Byrd’s CC0 night sky and rooftops. [Forest Background](https://lpc.opengameart.org/content/forest-background) · [Warped Ocean View](https://opengameart.org/content/warped-ocean-view) · [Mountain at Dusk](https://lpc.opengameart.org/content/mountain-at-dusk-background) · [Starry Night](https://lpc.opengameart.org/content/starry-night-background)

</details>
