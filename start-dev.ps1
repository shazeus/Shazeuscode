$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $false
$devArgs = $args
$originalPath = $env:Path
$originalSourcemap = $env:T3CODE_WEB_SOURCEMAP
$exitCode = 1

Push-Location -LiteralPath $PSScriptRoot
try {
  $manifest = Get-Content -LiteralPath "package.json" -Raw -Encoding UTF8 | ConvertFrom-Json
  $requiredNode = $manifest.engines.node
  if ($manifest.packageManager -notmatch '^pnpm@([0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?)$') {
    throw "package.json must pin an exact pnpm version in packageManager."
  }
  $requiredPnpm = $Matches[1]

  $toolchain = Join-Path $PSScriptRoot ".t3/toolchain"
  $node = Join-Path $toolchain "bin/node.exe"
  if (-not (Test-Path -LiteralPath $node -PathType Leaf)) {
    $node = (Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue).Source
  }
  $nodeHelp = "Use Node.js $requiredNode on PATH or place its Windows distribution in .t3/toolchain/bin."
  if (-not $node) {
    throw $nodeHelp
  }
  $nodeVersion = & $node --version
  if ($LASTEXITCODE -ne 0 -or $nodeVersion -ne "v$requiredNode") {
    throw "Found Node.js $nodeVersion at $node. $nodeHelp"
  }
  $env:Path = "$(Split-Path -Parent $node);$originalPath"

  $pnpm = Join-Path $toolchain "bin/pnpm.exe"
  if (-not (Test-Path -LiteralPath $pnpm -PathType Leaf)) {
    $arch = & $node -p "process.arch"
    if ($LASTEXITCODE -ne 0 -or $arch -notin @("x64", "arm64")) {
      throw "The native pnpm bootstrap requires x64 or arm64 Node.js on Windows."
    }
    $package = "@pnpm/exe.win32-$arch"
    $prefix = Join-Path $toolchain "pnpm-$requiredPnpm-$arch"
    $pnpm = Join-Path $prefix "node_modules/$package/pnpm.exe"
    if (-not (Test-Path -LiteralPath $pnpm -PathType Leaf)) {
      $npm = (Get-Command npm.cmd -CommandType Application -ErrorAction SilentlyContinue).Source
      if (-not $npm) {
        throw "npm.cmd is required to prepare pnpm $requiredPnpm. Install the full Node.js distribution or place pnpm.exe in .t3/toolchain/bin."
      }
      $cache = Join-Path $toolchain "npm-cache"
      & $npm install --prefix $prefix --cache $cache --ignore-scripts --no-audit --no-fund --no-save --package-lock=false "$package@$requiredPnpm"
      if ($LASTEXITCODE -ne 0) {
        throw "Could not prepare pnpm $requiredPnpm (npm exit code $LASTEXITCODE)."
      }
    }
  }
  # This launcher checks the exact version itself. Keep pnpm from recording a second CLI pin.
  $pnpmVersion = & $pnpm --config.pm-on-fail=ignore --version
  if ($LASTEXITCODE -ne 0 -or $pnpmVersion -ne $requiredPnpm) {
    throw "Use pnpm $requiredPnpm at $pnpm (found '$pnpmVersion')."
  }
  $env:Path = "$(Split-Path -Parent $pnpm);$env:Path"

  $workspaceBin = Join-Path $PSScriptRoot "node_modules/.bin"
  if (-not (Test-Path -LiteralPath (Join-Path $workspaceBin "vp.cmd") -PathType Leaf) -and
      -not (Test-Path -LiteralPath (Join-Path $workspaceBin "vp.exe") -PathType Leaf)) {
    $installArgs = @(
      "--config.pm-on-fail=ignore", "--filter", "@t3tools/desktop...", "--filter", "@t3tools/web...", "--filter", "t3...",
      "--filter", "@t3tools/scripts...", "--include-workspace-root", "install", "--frozen-lockfile"
    )
    & $pnpm @installArgs
    if ($LASTEXITCODE -ne 0) {
      throw "Could not install the desktop development dependencies (pnpm exit code $LASTEXITCODE)."
    }
  }

  $env:Path = "$workspaceBin;$env:Path"
  if (-not $env:T3CODE_WEB_SOURCEMAP) {
    $env:T3CODE_WEB_SOURCEMAP = "0"
  }
  if ($devArgs.Count -eq 0) {
    $devArgs = @("--reuse-desktop-session")
  }
  # Call the package script's entry point directly so pnpm exec cannot trigger an unfiltered install.
  & $node "scripts/dev-runner.ts" dev:desktop --home-dir .t3 --no-seed @devArgs
  $exitCode = $LASTEXITCODE
} catch {
  [Console]::Error.WriteLine("Shazeuscode development: $($_.Exception.Message)")
} finally {
  $env:Path = $originalPath
  $env:T3CODE_WEB_SOURCEMAP = $originalSourcemap
  Pop-Location
}
exit $exitCode
