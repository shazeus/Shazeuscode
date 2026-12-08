#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
if [[ -x .t3/toolchain/bin/node && -x .t3/toolchain/bin/pnpm ]]; then
  export PATH="$PWD/.t3/toolchain/bin:$PATH"
fi

if ! command -v node >/dev/null || ! command -v pnpm >/dev/null; then
  printf '%s\n' 'Install Node.js 26.14.0 and pnpm 12.26.0 before starting Shazeuscode.' >&2
  exit 1
fi

if [[ ! -x node_modules/.bin/vp ]]; then
  pnpm --filter '@t3tools/desktop...' --filter '@t3tools/web...' --filter 't3...' \
    --filter '@t3tools/scripts...' --include-workspace-root install --frozen-lockfile
fi

export T3CODE_WEB_SOURCEMAP="${T3CODE_WEB_SOURCEMAP:-0}"
if [[ $# -eq 0 ]]; then
  set -- --reuse-desktop-session
fi
exec pnpm exec vp run dev:desktop --home-dir .t3 --no-seed "$@"
