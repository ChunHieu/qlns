param(
  [Parameter(Mandatory = $true)]
  [string]$ReportJsonPath,

  [string]$OutputDir = ".\\chat-eval\\results"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Test-Path $ReportJsonPath)) {
  throw "Khong tim thay report: $ReportJsonPath"
}

if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$raw = Get-Content -Raw -Path $ReportJsonPath -Encoding UTF8
$rows = $raw | ConvertFrom-Json
if ($rows -isnot [System.Collections.IEnumerable]) {
  $rows = @($rows)
}

$runId = Get-Date -Format "yyyyMMdd-HHmmss"
$baseName = [System.IO.Path]::GetFileNameWithoutExtension($ReportJsonPath)

$failRows = @($rows | Where-Object { $_.intent_match -eq $false })
$clarifyRows = @($rows | Where-Object { $_.expected_behavior -eq "clarify" })
$forbidRows = @($rows | Where-Object { $_.expected_behavior -eq "forbid" })
$unknownSourceRows = @($rows | Where-Object { [string]::IsNullOrWhiteSpace([string]$_.source_type) -or $_.source_type -eq "AI_CONTEXT" })

$summary = [pscustomobject]@{
  source_report = $ReportJsonPath
  total = @($rows).Count
  failed_intent_cases = $failRows.Count
  clarify_cases = $clarifyRows.Count
  forbid_cases = $forbidRows.Count
  ai_context_cases = $unknownSourceRows.Count
}

$summaryPath = Join-Path $OutputDir "$baseName-summary-$runId.json"
$failPath = Join-Path $OutputDir "$baseName-failures-$runId.json"
$clarifyPath = Join-Path $OutputDir "$baseName-clarify-$runId.json"
$forbidPath = Join-Path $OutputDir "$baseName-forbid-$runId.json"
$mdPath = Join-Path $OutputDir "$baseName-summary-$runId.md"

$summary | ConvertTo-Json -Depth 5 | Set-Content -Path $summaryPath -Encoding UTF8
$failRows | ConvertTo-Json -Depth 10 | Set-Content -Path $failPath -Encoding UTF8
$clarifyRows | ConvertTo-Json -Depth 10 | Set-Content -Path $clarifyPath -Encoding UTF8
$forbidRows | ConvertTo-Json -Depth 10 | Set-Content -Path $forbidPath -Encoding UTF8

$lines = New-Object System.Collections.Generic.List[string]
$lines.Add("# Chat Eval Summary")
$lines.Add("")
$lines.Add("- Source report: ``$ReportJsonPath``")
$lines.Add("- Total: $($summary.total)")
$lines.Add("- Failed intent cases: $($summary.failed_intent_cases)")
$lines.Add("- Clarify cases: $($summary.clarify_cases)")
$lines.Add("- Forbid cases: $($summary.forbid_cases)")
$lines.Add("- AI_CONTEXT / empty source cases: $($summary.ai_context_cases)")
$lines.Add("")
$lines.Add("## Outputs")
$lines.Add("")
$lines.Add("- ``$summaryPath``")
$lines.Add("- ``$failPath``")
$lines.Add("- ``$clarifyPath``")
$lines.Add("- ``$forbidPath``")
$lines.Add("")
$lines.Add("## Top Failed Cases")
$lines.Add("")
$lines.Add("| ID | Role | Intent | Expected Meta | Actual Meta | Text |")
$lines.Add("| --- | --- | --- | --- | --- | --- |")
foreach ($row in ($failRows | Select-Object -First 20)) {
  $lines.Add("| $($row.id) | $($row.role) | $($row.intent) | $($row.expected_meta_intent) | $($row.actual_meta_intent) | $($row.text.Replace('|','/')) |")
}
$lines -join "`r`n" | Set-Content -Path $mdPath -Encoding UTF8

Write-Host "Da xuat tong hop:"
Write-Host "- $summaryPath"
Write-Host "- $failPath"
Write-Host "- $clarifyPath"
Write-Host "- $forbidPath"
Write-Host "- $mdPath"
