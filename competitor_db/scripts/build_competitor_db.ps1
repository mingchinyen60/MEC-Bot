# ============================================================================
# Mercury Crystal Competitor Database Validator & UMD Bundle Compiler
# Reads all competitor_db/vendors/*.json -> validates schema & Mercury series
# cross-references -> outputs UMD JS bundle for chatbot & JSON export.
# ============================================================================
$ErrorActionPreference = 'Stop'

$baseDir = Split-Path -Parent $PSScriptRoot
$rootDir = Split-Path -Parent $baseDir
$vendorsDir = Join-Path $baseDir 'vendors'
$chatbotDir = Join-Path $rootDir 'chatbot'

# 1. Load Mercury 286-series catalog for cross-reference integrity validation
$mcRaw = Get-Content -Raw -Encoding UTF8 (Join-Path $chatbotDir 'mercury_catalog.js')
$mcJson = ($mcRaw -split 'return ', 2)[1].Trim() -replace ';\s*\}\)\);\s*$', ''
$mercuryCatalog = $mcJson | ConvertFrom-Json
$mercurySeriesSet = @{}
foreach ($m in $mercuryCatalog) { $mercurySeriesSet[$m.series] = $true }
Write-Host ("Loaded Mercury Catalog: {0} series." -f $mercurySeriesSet.Count)

# 2. Load & validate all vendor JSON files
$vendorFiles = Get-ChildItem -Path $vendorsDir -Filter '*.json' | Sort-Object Name
if (-not $vendorFiles.Count) { throw "No vendor JSON files found in $vendorsDir" }

$vendorsList = @()
$allSeries = @()
$errors = @()
$pdfVerifiedCount = 0

foreach ($vf in $vendorFiles) {
  Write-Host ("Validating {0}..." -f $vf.Name)
  $obj = Get-Content -Raw -Encoding UTF8 $vf.FullName | ConvertFrom-Json

  if ($obj.schemaVersion -ne '1.0.0') { $errors += "$($vf.Name): unsupported schemaVersion '$($obj.schemaVersion)'" }
  if (-not $obj.vendor.id) { $errors += "$($vf.Name): missing vendor.id" }

  $vendorsList += $obj.vendor

  foreach ($s in $obj.series) {
    # Required field checks
    foreach ($req in @('id','series','technology','category','frequency','freqRangesMHz','packages','applications','crossGuidance','sourceRef')) {
      if ($null -eq $s.$req) { $errors += "$($vf.Name)/$($s.id): missing required field '$req'" }
    }

    # Validate every preferredMercurySeries actually exists in Mercury's 286-series catalog!
    foreach ($ms in $s.crossGuidance.preferredMercurySeries) {
      if (-not $mercurySeriesSet.ContainsKey($ms)) {
        $errors += "$($vf.Name)/$($s.series): preferredMercurySeries '$ms' NOT found in mercury_catalog.js!"
      }
    }

    # Verify localPdf truthfulness (never emit broken local path)
    $localPdfVerified = $false
    if ($s.sourceRef.localPdf) {
      $fullPdf = Join-Path $baseDir ($s.sourceRef.localPdf -replace '/', '\')
      if (Test-Path $fullPdf) {
        $localPdfVerified = $true
        $pdfVerifiedCount++
      } else {
        $s.sourceRef.localPdf = $null
      }
    }

    # Enrich flat vendor metadata onto each series for fast O(1) lookup in JS engine
    $enriched = [ordered]@{
      id = $s.id
      vendorId = $obj.vendor.id
      vendorName = $obj.vendor.name
      vendorFullName = $obj.vendor.fullName
      series = $s.series
      aliases = @($s.aliases)
      technology = $s.technology
      category = $s.category
      subCategory = $s.subCategory
      status = $s.status
      frequency = $s.frequency
      freqRangesMHz = @($s.freqRangesMHz)
      packages = @($s.packages)
      voltages = @($s.voltages)
      outputs = @($s.outputs)
      stabilityPpmOptions = @($s.stabilityPpmOptions)
      stabilityPpbOptions = @($s.stabilityPpbOptions)
      minTempC = $s.minTempC
      maxTempC = $s.maxTempC
      jitterFsTyp = $s.jitterFsTyp
      powerTyp = $s.powerTyp
      loadCapPfOptions = @($s.loadCapPfOptions)
      pullRangePpm = $s.pullRangePpm
      aecQ = $s.aecQ
      pinout = $s.pinout
      keyFeatures = $s.keyFeatures
      tags = @($s.tags)
      applications = $s.applications
      crossGuidance = $s.crossGuidance
      sourceRef = [ordered]@{
        datasheetUrl = $s.sourceRef.datasheetUrl
        localPdf = $s.sourceRef.localPdf
        localPdfVerified = $localPdfVerified
        verifiedDate = $s.sourceRef.verifiedDate
      }
    }
    $allSeries += $enriched
  }
}

if ($errors.Count -gt 0) {
  Write-Host "VALIDATION FAILED:" -ForegroundColor Red
  $errors | ForEach-Object { Write-Host ("  - " + $_) -ForegroundColor Red }
  exit 1
}

$compiled = [ordered]@{
  schemaVersion = '1.0.0'
  generatedAt = (Get-Date).ToString('yyyy-MM-ddTHH:mm:ssK')
  stats = [ordered]@{
    vendorCount = $vendorsList.Count
    seriesCount = $allSeries.Count
    verifiedLocalPdfs = $pdfVerifiedCount
  }
  vendors = $vendorsList
  series = $allSeries
}

# Export clean JSON
$jsonPretty = $compiled | ConvertTo-Json -Depth 12
$jsonCompact = $compiled | ConvertTo-Json -Depth 12 -Compress

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $baseDir 'competitor_db_compiled.json'), $jsonPretty, $utf8NoBom)

# Export UMD JS bundle (dual-safe: works offline file:/// + Stage 2 mercury-crystal.com + Node.js)
$umdHeader = @"
/* ============================================================================
 * Mercury Electronic Industrial Co., Ltd. — Competitor Product Database (UMD)
 * Auto-compiled from competitor_db/vendors/*.json by scripts/build_competitor_db.ps1
 * Vendors: $(($vendorsList | ForEach-Object { $_.name }) -join ', ') | Series: $($allSeries.Count)
 * ============================================================================ */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MercuryCompetitorDB = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  return $jsonCompact;
}));
"@

[System.IO.File]::WriteAllText((Join-Path $baseDir 'mercury_competitor_db.js'), $umdHeader, $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $chatbotDir 'mercury_competitor_db.js'), $umdHeader, $utf8NoBom)

Write-Host ("SUCCESS: Built competitor DB with {0} vendors, {1} series, {2} linked local PDFs." -f $vendorsList.Count, $allSeries.Count, $pdfVerifiedCount)
Write-Host "  -> competitor_db/competitor_db_compiled.json"
Write-Host "  -> competitor_db/mercury_competitor_db.js"
Write-Host "  -> chatbot/mercury_competitor_db.js"
