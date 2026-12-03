# Downloads verified official reference PDFs for Abracon, Taitien, and Kyocera AVX
# Local-only audit library; validates %PDF- magic header before saving.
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

# 1. Abracon Official Datasheets
$abraconTargets = @(
  @{ file='abracon_ABM12_crystal_1612.pdf'; url='https://abracon.com/Resonators/ABM12.pdf' },
  @{ file='abracon_ABM11_crystal_2016.pdf'; url='https://abracon.com/Resonators/ABM11.pdf' },
  @{ file='abracon_ABM10_crystal_2520.pdf'; url='https://abracon.com/Resonators/ABM10.pdf' },
  @{ file='abracon_ABM8_crystal_3225.pdf'; url='https://abracon.com/Resonators/ABM8.pdf' },
  @{ file='abracon_ABM8AIG_auto_crystal_3225.pdf'; url='https://abracon.com/Resonators/ABM8AIG.pdf' },
  @{ file='abracon_ABM3B_crystal_5032.pdf'; url='https://abracon.com/Resonators/ABM3B.pdf' },
  @{ file='abracon_ABS07_32khz_3215.pdf'; url='https://abracon.com/Resonators/ABS07.pdf' },
  @{ file='abracon_ASA_xo_2016.pdf'; url='https://abracon.com/Oscillators/ASA.pdf' },
  @{ file='abracon_ASD_xo_2520.pdf'; url='https://abracon.com/Oscillators/ASD.pdf' },
  @{ file='abracon_ASE_xo_3225.pdf'; url='https://abracon.com/Oscillators/ASE.pdf' },
  @{ file='abracon_ASFL1_xo_5032.pdf'; url='https://abracon.com/Oscillators/ASFL1.pdf' },
  @{ file='abracon_ASEMB_mems_3225.pdf'; url='https://abracon.com/Oscillators/ASEMB.pdf' },
  @{ file='abracon_AX3_diff_3225.pdf'; url='https://abracon.com/Oscillators/AX3.pdf' },
  @{ file='abracon_AX5_diff_5032.pdf'; url='https://abracon.com/Oscillators/AX5.pdf' },
  @{ file='abracon_AK3A_diff_3225.pdf'; url='https://abracon.com/Oscillators/AK3A.pdf' },
  @{ file='abracon_ASEV_vcxo_3225.pdf'; url='https://abracon.com/Oscillators/ASEV.pdf' },
  @{ file='abracon_AX5V_vcxo_5032.pdf'; url='https://abracon.com/Oscillators/AX5V.pdf' },
  @{ file='abracon_ASTX-H11_tcxo_3225.pdf'; url='https://abracon.com/Oscillators/ASTX-H11.pdf' },
  @{ file='abracon_ASTX-13_tcxo_2016.pdf'; url='https://abracon.com/Oscillators/ASTX-13.pdf' },
  @{ file='abracon_AST3TQ53_stratum3_5032.pdf'; url='https://abracon.com/Oscillators/AST3TQ53.pdf' },
  @{ file='abracon_ASGTX_diff_tcxo.pdf'; url='https://abracon.com/Oscillators/ASGTX.pdf' }
)
foreach ($t in $abraconTargets) { Download-PdfIfValid 'abracon' $t.file $t.url | Out-Null }

# 2. Taitien Official Model Numbering Guides
$taitienTargets = @(
  @{ file='taitien_model_guide_crystals.pdf'; url='https://www.taitien.com/wp-content/uploads/Model-Numbering-Guide-Crystal-Units.pdf' },
  @{ file='taitien_model_guide_oscillators.pdf'; url='https://www.taitien.com/wp-content/uploads/Model-Numbering-Guide-%E2%80%93-Crystal-Oscillator.pdf' },
  @{ file='taitien_model_guide_vcxo.pdf'; url='https://www.taitien.com/wp-content/uploads/Model-Numbering-Guide-VCXO.pdf' },
  @{ file='taitien_model_guide_ocxo.pdf'; url='https://www.taitien.com/wp-content/uploads/Model-Numbering-Guide-OCXO.pdf' }
)
foreach ($t in $taitienTargets) { Download-PdfIfValid 'taitien' $t.file $t.url | Out-Null }

# 3. Kyocera AVX Official Product Pages -> Discover & Download PDFs
$kyoceraPages = @(
  @{ file='kyocera_CX1612DB_crystal.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/mhz/cx1612db.html' },
  @{ file='kyocera_CX2016DB_crystal.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/mhz/cx2016db.html' },
  @{ file='kyocera_CX2016SA_auto_crystal.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/mhz/cx2016sa.html' },
  @{ file='kyocera_CX3225GB_crystal.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/mhz/cx3225gb.html' },
  @{ file='kyocera_CX3225SA_auto_crystal.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/mhz/cx3225sa.html' },
  @{ file='kyocera_ST3215FB_32khz.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/khz/st3215fb.html' },
  @{ file='kyocera_KC2520Z_cmos_xo.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/spxo/kc2520z.html' },
  @{ file='kyocera_MC2520Z_auto_xo.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/spxo/mc2520z.html' },
  @{ file='kyocera_KC3225F_diff_xo.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/spxo/kc3225f.html' },
  @{ file='kyocera_KC3225X_ulj_xo.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/spxo/kc3225x.html' },
  @{ file='kyocera_KT2016K_tcxo.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/tcxo/kt2016k.html' },
  @{ file='kyocera_KT2520K_tcxo.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/tcxo/kt2520k.html' },
  @{ file='kyocera_KT5032F_stratum3_tcxo.pdf'; page='https://ele.kyocera.com/en/products/el/crystal/tcxo/kt5032f.html' }
)
foreach ($k in $kyoceraPages) {
  $html = (& curl.exe -sSL --max-time 20 -A "Mozilla/5.0" $k.page) -join "`n"
  $pdfUrl = $null
  if ($html -match 'href="(https?://[^"]+\.pdf)"') { $pdfUrl = $Matches[1] }
  elseif ($html -match 'href="(/[^"]+\.pdf)"') { $pdfUrl = 'https://ele.kyocera.com' + $Matches[1] }
  if ($pdfUrl) { Download-PdfIfValid 'kyocera_avx' $k.file $pdfUrl | Out-Null }
  else { Write-Host ("SKIP [kyocera_avx] {0} (no PDF link found)" -f $k.file) }
}

Write-Host ("Total verified PDFs across all vendors: " + (Get-ChildItem -Recurse -File (Join-Path $baseDir 'sources') -Filter '*.pdf').Count)
