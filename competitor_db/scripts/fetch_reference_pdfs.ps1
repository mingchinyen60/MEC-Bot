# Downloads official reference datasheets (local audit trail only; never deployed publicly)
# Validates each downloaded file begins with %PDF- before keeping it.
$ErrorActionPreference = 'Continue'
$baseDir = Split-Path -Parent $PSScriptRoot

function Download-PdfIfValid($vendor, $file, $url) {
  $destDir = Join-Path $baseDir ("sources\" + $vendor)
  if (-not (Test-Path $destDir)) { New-Item -ItemType Directory -Force -Path $destDir | Out-Null }
  $dest = Join-Path $destDir $file
  if ((Test-Path $dest) -and (Get-Item $dest).Length -gt 2000) {
    Write-Host ("KEEP [{0}] {1}" -f $vendor, $file)
    return $true
  }
  & curl.exe -sSL --max-time 25 -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36" -o $dest $url
  if (Test-Path $dest) {
    $bytes = [System.IO.File]::ReadAllBytes($dest)
    if ($bytes.Length -gt 2000 -and $bytes[0] -eq 0x25 -and $bytes[1] -eq 0x50 -and $bytes[2] -eq 0x44 -and $bytes[3] -eq 0x46) {
      Write-Host ("OK   [{0}] {1} ({2:N0} KB)" -f $vendor, $file, ($bytes.Length / 1024))
      return $true
    }
    Remove-Item $dest -Force -ErrorAction SilentlyContinue
  }
  Write-Host ("SKIP [{0}] {1}" -f $vendor, $file)
  return $false
}

$ok = 0

# Additional TXC Official PDFs
$txcExtra = @(
  @{ file='txc_7b_crystal_5032.pdf'; url='https://www.txccrystal.com/images/pdf/7b.pdf' },
  @{ file='txc_7v_crystal_3225.pdf'; url='https://www.txccrystal.com/images/pdf/7v.pdf' },
  @{ file='txc_7n_tcxo_7050.pdf'; url='https://www.txccrystal.com/images/pdf/7n.pdf' },
  @{ file='txc_8n_xo_2016.pdf'; url='https://www.txccrystal.com/images/pdf/8n.pdf' },
  @{ file='txc_ca_lvpecl_5032.pdf'; url='https://www.txccrystal.com/images/pdf/ca.pdf' },
  @{ file='txc_cf_lvds_5032.pdf'; url='https://www.txccrystal.com/images/pdf/cf.pdf' },
  @{ file='txc_cr_vcxo_5032.pdf'; url='https://www.txccrystal.com/images/pdf/cr.pdf' },
  @{ file='txc_am_auto_crystal_3225.pdf'; url='https://www.txccrystal.com/images/pdf/am-automotive.pdf' },
  @{ file='txc_aw_auto_xo_2520.pdf'; url='https://www.txccrystal.com/images/pdf/aw.pdf' },
  @{ file='txc_9ht10_32khz_3215.pdf'; url='https://www.txccrystal.com/images/pdf/9ht10.pdf' },
  @{ file='txc_9ht11_32khz_2012.pdf'; url='https://www.txccrystal.com/images/pdf/9ht11.pdf' }
)
foreach ($t in $txcExtra) { if (Download-PdfIfValid 'txc' $t.file $t.url) { $ok++ } }

# NDK Official Product Pages -> auto-discover exact official PDF link on ndk.com
$ndkPages = @(
  @{ file='ndk_NX3225GD_auto_crystal.pdf'; page='https://www.ndk.com/en/products/search/crystal/1985_NX3225GD.html' },
  @{ file='ndk_NZ2520SH_spxo.pdf'; page='https://www.ndk.com/en/products/search/oscillator/2855_NZ2520SH.html' },
  @{ file='ndk_NZ2520SHA_auto_spxo.pdf'; page='https://www.ndk.com/en/products/search/oscillator/3472_NZ2520SHA.html' },
  @{ file='ndk_NX3225GA_crystal.pdf'; url='https://www.ndk.com/images/products/catalog/c_NX3225GA_e.pdf' },
  @{ file='ndk_NX2016SA_crystal.pdf'; url='https://www.ndk.com/images/products/catalog/c_NX2016SA_e.pdf' },
  @{ file='ndk_NX3215SA_32khz.pdf'; url='https://www.ndk.com/images/products/catalog/c_NX3215SA_e.pdf' },
  @{ file='ndk_NP3225SA_lvpecl.pdf'; url='https://www.ndk.com/images/products/catalog/c_NP3225SA_e.pdf' },
  @{ file='ndk_NP3225SB_lvds.pdf'; url='https://www.ndk.com/images/products/catalog/c_NP3225SB_e.pdf' },
  @{ file='ndk_NT3225SA_tcxo.pdf'; url='https://www.ndk.com/images/products/catalog/c_NT3225SA_e.pdf' },
  @{ file='ndk_NV3225SA_vcxo.pdf'; url='https://www.ndk.com/images/products/catalog/c_NV3225SA_e.pdf' }
)
foreach ($n in $ndkPages) {
  $pdfUrl = $n.url
  if (-not $pdfUrl -and $n.page) {
    $html = (& curl.exe -sSL --max-time 20 -A "Mozilla/5.0" $n.page) -join "`n"
    if ($html -match 'href="([^"]+\.pdf)"') {
      $rel = $Matches[1]
      if ($rel -match '^https?://') { $pdfUrl = $rel }
      elseif ($rel.StartsWith('/')) { $pdfUrl = 'https://www.ndk.com' + $rel }
      else { $pdfUrl = 'https://www.ndk.com/' + $rel }
    }
  }
  if ($pdfUrl -and (Download-PdfIfValid 'ndk' $n.file $pdfUrl)) { $ok++ }
}

# SiTime Official Product Pages -> auto-discover open PDF link from sitime.com datasheet pages
$sitimePages = @(
  @{ file='sitime_SiT8008_xo.pdf'; page='https://www.sitime.com/support/resource-library/datasheets/sit8008-datasheet' },
  @{ file='sitime_SiT8924_auto_xo.pdf'; page='https://www.sitime.com/support/resource-library/datasheets/sit8924-datasheet' },
  @{ file='sitime_SiT9501_diff_xo.pdf'; page='https://www.sitime.com/support/resource-library/datasheets/sit9501-datasheet' },
  @{ file='sitime_SiT3808_vcxo.pdf'; page='https://www.sitime.com/support/resource-library/datasheets/sit3808-datasheet' },
  @{ file='sitime_SiT5156_supertcxo.pdf'; page='https://www.sitime.com/support/resource-library/datasheets/sit5156-datasheet' },
  @{ file='sitime_SiT5356_stratum3_tcxo.pdf'; page='https://www.sitime.com/support/resource-library/datasheets/sit5356-datasheet' },
  @{ file='sitime_SiT1532_32khz_xo.pdf'; page='https://www.sitime.com/support/resource-library/datasheets/sit1532-datasheet' },
  @{ file='sitime_SiT9005_ssxo.pdf'; page='https://www.sitime.com/support/resource-library/datasheets/sit9005-datasheet' }
)
foreach ($s in $sitimePages) {
  $html = (& curl.exe -sSL --max-time 20 -A "Mozilla/5.0" $s.page) -join "`n"
  $pdfUrl = $null
  if ($html -match 'href="(https?://[^"]+\.pdf[^"]*)"') { $pdfUrl = $Matches[1] }
  elseif ($html -match 'href="(/[^"]+\.pdf[^"]*)"') { $pdfUrl = 'https://www.sitime.com' + $Matches[1] }
  if ($pdfUrl -and (Download-PdfIfValid 'sitime' $s.file $pdfUrl)) { $ok++ }
  else { Write-Host ("INFO [sitime] {0} -> no open un-gated PDF link on page (gated)" -f $s.file) }
}

Write-Host ("Total verified PDFs in sources/: " + (Get-ChildItem -Recurse -File (Join-Path $baseDir 'sources') -Filter '*.pdf').Count)
