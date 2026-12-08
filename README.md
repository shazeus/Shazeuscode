# Shazeuscode

Shazeuscode is a desktop workspace for coding agents, built by [Shazeus](https://www.shazeus.com/).

Shazeuscode is an independent project based on the MIT-licensed [T3 Code](https://github.com/pingdotgg/t3code) source at [`f1217dbc`](https://github.com/pingdotgg/t3code/commit/f1217dbc0511470b11f35fe09ec06789868e1ba9). T3 Code was created by T3 Tools, Inc. Shazeuscode is unaffiliated with T3 Tools, Inc. See [LICENSE](LICENSE) for the original license and copyright notice.

## Install and update

Download the Apple Silicon (`arm64.dmg`), Intel Mac (`x64.dmg`), or Windows x64 (`.exe`) installer for your machine. [Shazeuscode releases](https://github.com/shazeus/Shazeuscode/releases)

On an update-enabled build, open **Settings → About → Version** to check for updates at any time. The app checks for stable updates in the background and downloads them automatically. You choose when to restart and install. If your current build has no update channel, install the latest package from GitHub once. Check the release notes for macOS signing and automatic update availability. A Mac with an unsigned build needs a manual installation of the first Developer ID-signed release to join the update channel.

## Skill Market

Open **Skill Market** in the desktop sidebar to search [Shazeus's published skills](https://www.shazeus.com/en/skills) and filter by category or publisher. Choose Codex or Claude Code to see the skills detected in that provider’s local directory and install a skill’s pinned package. Review its details on Shazeus before installing.

| Agent       | Skills directory   |
| ----------- | ------------------ |
| Codex       | `~/.agents/skills` |
| Claude Code | `~/.claude/skills` |

An installation copies the package files and preserves existing skills at the same path. Type `$` in a local chat using the provider you installed for, then search by the skill name. Open a verified skill’s installation folder from its Skill Market details.

## Language and providers

Choose **Türkçe** in **Settings → General → App language**. The desktop menu uses the same language setting.

To use NVIDIA NIM, choose **NVIDIA NIM** in **Providers → Add provider** and enter your NVIDIA API key. OpenCode runs the provider and Shazeuscode stores the key as a sensitive provider environment variable.

## Theme photos

- Scode Obsidyen uses Raul Ling's photograph of Iceland's black-sand coast. [Photo source](https://www.pexels.com/photo/dramatic-icelandic-coastline-with-black-sand-beach-32202560/)
- Scode Lagün uses eberhard grossgasteiger's photograph of a mountain lake at dawn. [Photo source](https://www.pexels.com/photo/serene-mountain-lake-reflection-at-dawn-29609552/)
- Scode Sis uses Barnabas Davoti's photograph of fog over an evergreen forest. [Photo source](https://www.pexels.com/photo/photo-of-green-trees-on-a-foggy-day-8976249/)
- Scode Kum uses 光曦 刘's photograph of sand dunes at sunset. [Photo source](https://www.pexels.com/photo/sand-dunes-in-desert-landscape-16908874/)
- Scode Kıyı uses JJ Perks's photograph of Durdle Door on the Jurassic Coast. [Photo source](https://www.pexels.com/photo/bay-with-orange-seashore-under-white-and-gray-clouds-8567869/)
- Scode Ufuk uses Eking Talampas's photograph of hills under a sunset sky. [Photo source](https://images.pexels.com/photos/11749885/pexels-photo-11749885.jpeg)

The theme photographs are used under the [Pexels license](https://www.pexels.com/license/).

In **Settings → Appearance → Personal wallpaper**, choose a JPEG, PNG, or WebP to use as the chat background with your current palette. Use **Adjust crop** to preview and save the photo’s focus within the workspace. The app stores the optimized photo and its crop in the local app or browser profile. **Remove photo** restores the background that comes with your theme.

Open a photo theme’s **Chat** preview to try a different wallpaper intensity. Select **Save on this device** to use that intensity across photo themes.

## Motion wallpapers

In **Settings → Appearance**, open a theme card to see the wallpaper. Use the arrow buttons or Left and Right keys to browse wallpapers in that group. Switch to **Chat** to preview a conversation over the scene in light or dark mode. **Animated scenes** includes the aquarium, rainy window, night sakura, campfire, and lantern alley. **Animated logos** adds a small moving ASCII, dot matrix, dither, or halftone Shazeus mark to an illustrated landscape. Wallpaper playback follows the system’s reduced-motion setting and can also be paused on this device. Star built-in themes to find them in **Favorites** on this device. Search the command palette for a built-in theme by name to find its card in the gallery.

The four animated logos share the original Shazeus silhouette. Each uses its own lettering or print texture, subtle movement, and a color drawn from the current theme. [Shazeus mark](apps/web/public/shazeus-mark.svg)

In an illustrated theme’s **Chat** preview, use **Preview intensity** to see how the artwork looks behind a conversation. **Save on this device** applies the setting to animated scenes, animated logos, and pixel art.

The animated scenes use ClaudeFolio’s SVG artwork. The aquarium is a rendered loop adapted from its Aquarium Live reef shader, including swimming fish, bubbles, sea grass, and shifting light. Shazeuscode provides still previews and places the art behind the workspace. [ClaudeFolio source](https://github.com/claudefoliothemes/claude-code-themes/tree/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1) · [Aquarium Live shader](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/aquarium-live/hooks/shader.ts) · [MIT license](apps/web/public/themes/motion/CLAUDEFOLIO-LICENSE.txt)

Scode Gece Treni, Gökyüzü Adaları, Kaplumbağa Lagünü, and Sahil Kulübesi use ClaudeFolio’s original scene drawings. The stills are rendered from the same SVGs. [Night Train](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/night-train/hooks/scene.js) · [Sky Islands](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/sky-islands/hooks/scene.js) · [Turtle Lagoon](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/turtle-lagoon/hooks/scene.js) · [Beach Bungalow](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/beach-bungalow/hooks/scene.js)

Scode Dünya Doğuşu, Kapibara Kaplıcası, and Piksel Tapınağı use ClaudeFolio’s original animated pixel-art SVGs. The same scenes supply the stills shown when motion is paused or reduced. [Earthrise](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/earthrise/hooks/scene.js) · [Capybara Onsen](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/capybara-onsen/hooks/scene.js) · [Pixel Shrine](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/pixel-shrine/hooks/scene.js)

Scode Piksel Odası, Piksel Kafe, Ateş Böcekleri, Güneşli Sera, and Mürekkep Dalgası use ClaudeFolio’s original animated SVG drawings with WebP stills rendered from the same art. [Pixel Den](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/pixel-den/hooks/scene.js) · [Pixel Café](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/pixel-cafe/hooks/scene.js) · [Firefly Night](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/firefly-night/hooks/scene.js) · [Sunny Greenhouse](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/sunny-greenhouse/hooks/scene.js) · [Ink Wave](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/ink-wave/hooks/scene.js)

Scode Sabah Işığı, Şömine, Kuzey Işıkları, Karlı Kitapçı, and Kedi Kafesi use the following ClaudeFolio scenes. Each still comes from the same scene artwork. [Morning Light](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/morning-light/hooks/scene.js) · [Fireside](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/fireside/hooks/scene.js) · [Northern Lights](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/northern-lights/hooks/scene.js) · [Snowy Bookshop](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/snowy-bookshop/hooks/scene.js) · [Cat Café Mocha](https://github.com/claudefoliothemes/claude-code-themes/blob/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1/themes/cat-cafe-mocha/hooks/scene.js)

**Pixel art** includes Orman Yolu, Gece Kıyısı, and Dağlarda Gün Batımı, composed from Luis Zuno’s CC0 artwork. The ASCII Sinyal wallpaper also uses Seth Byrd’s CC0 night sky and rooftops. [Forest Background](https://lpc.opengameart.org/content/forest-background) · [Warped Ocean View](https://opengameart.org/content/warped-ocean-view) · [Mountain at Dusk](https://lpc.opengameart.org/content/mountain-at-dusk-background) · [Starry Night](https://lpc.opengameart.org/content/starry-night-background)

## Mobile development

With the workspace dependencies installed, build and install the development client with `pnpm exec vp run mobile:install ios` or `pnpm exec vp run mobile:install android`. The repository includes the native client and local development setup. [Development guide](docs/operations/00_development.md)

## Run from source

Use Node.js 26.14.0 and pnpm 12.26.0. On macOS you can run `./start-dev.command` from this folder. It picks up the local toolchain when present and installs the workspace dependencies on first run. Opening the launcher again while its desktop development session is running prints the session status.

The equivalent commands are below.

```sh
pnpm --filter '@t3tools/desktop...' --filter '@t3tools/web...' --filter 't3...' --filter '@t3tools/scripts...' --include-workspace-root install --frozen-lockfile
pnpm exec vp run dev:desktop --home-dir .t3 --no-seed
```

Keep the development command running while you edit. The renderer reloads changes through Vite. Restart the desktop process when you need to reload main-process code or a changed preload bridge.

The `upstream` remote can point to `https://github.com/pingdotgg/t3code.git` for comparison. The upstream repository's optional `.repos` reference copies are omitted from this source snapshot.
