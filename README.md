# Shazeuscode

Shazeuscode is a desktop workspace for coding agents, built by [Shazeus](https://www.shazeus.com/).

Shazeuscode is an independent project based on the MIT-licensed [T3 Code](https://github.com/pingdotgg/t3code) source at [`f1217dbc`](https://github.com/pingdotgg/t3code/commit/f1217dbc0511470b11f35fe09ec06789868e1ba9). T3 Code was created by T3 Tools, Inc. Shazeuscode is unaffiliated with T3 Tools, Inc. See [LICENSE](LICENSE) for the original license and copyright notice.

## Skill Market

Open **Skill Market** in the desktop sidebar to search [Shazeus's published skills](https://www.shazeus.com/en/skills). Pick Codex or Claude Code and install the skill's pinned package into your local user skills directory. Review its details on Shazeus before installing.

| Agent       | Skills directory   |
| ----------- | ------------------ |
| Codex       | `~/.agents/skills` |
| Claude Code | `~/.claude/skills` |

An installation copies the package files and preserves existing skills at the same path.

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

## Motion wallpapers

In **Settings → Appearance → Motion**, choose an animated Shazeus mark made from ASCII, a dot matrix, ordered dithering, or halftone dots. Wallpaper playback follows the system’s reduced-motion setting and can also be paused on this device.

Scode Dijital Yağmur and Scode Piksel Kozmos use ClaudeFolio’s Digital Rain and Pixel Cosmos scenes. Shazeuscode packages their SVG artwork and adds still previews and a workspace overlay. [ClaudeFolio source](https://github.com/claudefoliothemes/claude-code-themes/tree/acdeaf8d5234a4e9e4709846dc44fe4b13dd77f1) · [MIT license](apps/web/public/themes/motion/CLAUDEFOLIO-LICENSE.txt)

## Mobile development

With the workspace dependencies installed, build and install the development client with `pnpm exec vp run mobile:install ios` or `pnpm exec vp run mobile:install android`. The repository includes the native client and local development setup. [Development guide](docs/operations/00_development.md)

## Run from source

Use Node.js 26.14.0 and pnpm 12.26.0. On macOS you can run `./start-dev.command` from this folder. It picks up the local toolchain when present and installs the workspace dependencies on first run.

The equivalent commands are below.

```sh
pnpm --filter '@t3tools/desktop...' --filter '@t3tools/web...' --filter 't3...' --filter '@t3tools/scripts...' --include-workspace-root install --frozen-lockfile
pnpm exec vp run dev:desktop --home-dir .t3 --no-seed
```

Keep the development command running while you edit. The renderer reloads changes through Vite. Restart the desktop process when you need to reload main-process code or a changed preload bridge.

The `upstream` remote can point to `https://github.com/pingdotgg/t3code.git` for comparison. The upstream repository's optional `.repos` reference copies are omitted from this source snapshot.
