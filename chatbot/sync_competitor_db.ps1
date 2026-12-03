<#
.SYNOPSIS
  Convenience wrapper that invokes competitor_db/scripts/build_competitor_db.ps1
  to recompile chatbot/mercury_competitor_db.js from competitor_db/vendors/*.json.
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$builder = Join-Path $root 'competitor_db\scripts\build_competitor_db.ps1'
if (-not (Test-Path $builder)) {
  throw "Competitor DB builder not found at $builder"
}
& $builder
