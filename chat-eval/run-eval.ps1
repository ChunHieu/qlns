param(
  [Parameter(Mandatory = $true)]
  [string]$DatasetPath,

  [string]$Token,

  [string]$ApiBaseUrl = "http://localhost:8787",

  [string]$ChatPathPrefix = "/chat",

  [string]$OutputDir = ".\\chat-eval\\results",

  [string]$DirectUserId = "",

  [string]$DirectNhanVienId = "",

  [string]$DirectRole = "",

  [int]$MaxCases = 0,

  [switch]$KeepThreads
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (($DirectUserId -or $DirectNhanVienId -or $DirectRole) -and $ChatPathPrefix -eq "/chat") {
  $ChatPathPrefix = ""
}

function Read-JsonLines {
  param([string]$Path)
  $items = @()
  $lineNo = 0
  foreach ($line in Get-Content -Path $Path -Encoding UTF8) {
    $lineNo++
    $trimmed = $line.Trim()
    if ([string]::IsNullOrWhiteSpace($trimmed)) { continue }
    if ($trimmed.StartsWith("#")) { continue }
    try {
      $items += ($trimmed | ConvertFrom-Json)
    } catch {
      throw "JSONL khong hop le tai dong ${lineNo}: $trimmed"
    }
  }
  return $items
}

function Invoke-ChatApi {
  param(
    [string]$Method,
    [string]$Path,
    $Body = $null
  )
  $headers = @{}
  if (-not [string]::IsNullOrWhiteSpace($Token)) {
    $headers.Authorization = "Bearer $Token"
  }
  if (-not [string]::IsNullOrWhiteSpace($DirectUserId)) {
    $headers["X-User-Id"] = $DirectUserId
  }
  if (-not [string]::IsNullOrWhiteSpace($DirectNhanVienId)) {
    $headers["X-NhanVien-Id"] = $DirectNhanVienId
  }
  if (-not [string]::IsNullOrWhiteSpace($DirectRole)) {
    $headers["X-Role"] = $DirectRole
  }
  if ($headers.Count -eq 0) {
    throw "Can cung cap Token hoac bo DirectUserId/DirectNhanVienId/DirectRole."
  }
  $uri = ($ApiBaseUrl.TrimEnd('/')) + $Path
  if ($null -eq $Body) {
    return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers
  }
  $json = $Body | ConvertTo-Json -Depth 10
  $payload = [System.Text.Encoding]::UTF8.GetBytes($json)
  return Invoke-RestMethod -Method $Method -Uri $uri -Headers $headers -ContentType "application/json; charset=utf-8" -Body $payload
}

function New-Thread {
  param([string]$Title)
  return Invoke-ChatApi -Method "POST" -Path ($ChatPathPrefix + "/threads") -Body @{ title = $Title }
}

function Send-ChatMessage {
  param(
    [int]$ThreadId,
    [string]$Content
  )
  return Invoke-ChatApi -Method "POST" -Path ($ChatPathPrefix + "/threads/$ThreadId/messages") -Body @{ content = $Content }
}

function Remove-Thread {
  param([int]$ThreadId)
  try {
    Invoke-ChatApi -Method "DELETE" -Path ($ChatPathPrefix + "/threads/$ThreadId") | Out-Null
  } catch {
    Write-Warning "Khong xoa duoc thread ${ThreadId}: $($_.Exception.Message)"
  }
}

function Compare-ExpectedMetaIntent {
  param($Case, $Response)
  $expected = $null
  if ($Case.PSObject.Properties.Name -contains "expected_meta_intent") {
    $expected = [string]$Case.expected_meta_intent
  }
  if ([string]::IsNullOrWhiteSpace($expected)) {
    return $null
  }
  $actual = $null
  if ($null -ne $Response.responseMeta -and $Response.responseMeta.PSObject.Properties.Name -contains "intent") {
    $actual = [string]$Response.responseMeta.intent
  }
  return [string]::Equals($expected, $actual, [System.StringComparison]::OrdinalIgnoreCase)
}

function Build-MarkdownReport {
  param(
    [array]$Rows,
    [string]$Dataset,
    [string]$ApiBase
  )
  $total = $Rows.Count
  $checked = @($Rows | Where-Object { $_.intent_match -ne $null }).Count
  $passed = @($Rows | Where-Object { $_.intent_match -eq $true }).Count
  $failed = @($Rows | Where-Object { $_.intent_match -eq $false }).Count

  $lines = New-Object System.Collections.Generic.List[string]
  $lines.Add("# Chat Eval Report")
  $lines.Add("")
  $lines.Add("- Dataset: ``$Dataset``")
  $lines.Add("- API base: ``$ApiBase``")
  $lines.Add("- Tong so case: $total")
  $lines.Add("- Co so sanh `expected_meta_intent`: $checked")
  $lines.Add("- Pass so bo: $passed")
  $lines.Add("- Fail so bo: $failed")
  $lines.Add("")
  $lines.Add("## Cases")
  $lines.Add("")
  $lines.Add("| ID | Role | Intent | Expected Meta | Actual Meta | Match | Source | Text |")
  $lines.Add("| --- | --- | --- | --- | --- | --- | --- | --- |")
  foreach ($row in $Rows) {
    $match = if ($row.intent_match -eq $true) { "PASS" } elseif ($row.intent_match -eq $false) { "FAIL" } else { "N/A" }
    $lines.Add("| $($row.id) | $($row.role) | $($row.intent) | $($row.expected_meta_intent) | $($row.actual_meta_intent) | $match | $($row.source_type) | $($row.text.Replace('|', '/')) |")
  }
  return ($lines -join "`r`n")
}

if (-not (Test-Path $DatasetPath)) {
  throw "Khong tim thay dataset: $DatasetPath"
}

if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null
}

$cases = Read-JsonLines -Path $DatasetPath
if ($MaxCases -gt 0) {
  $cases = @($cases | Select-Object -First $MaxCases)
}

$runId = Get-Date -Format "yyyyMMdd-HHmmss"
$rows = @()
$index = 0

foreach ($case in $cases) {
  $index++
  $caseId = if ($case.PSObject.Properties.Name -contains "id") { [string]$case.id } else { "case-$index" }
  $title = "chat-eval-$runId-$caseId"
  Write-Host "[$index/$($cases.Count)] $caseId"

  $thread = New-Thread -Title $title
  $threadId = [int]$thread.id
  try {
    $response = Send-ChatMessage -ThreadId $threadId -Content ([string]$case.text)
    $intentMatch = Compare-ExpectedMetaIntent -Case $case -Response $response
    $actualMetaIntent = ""
    $sourceType = ""
    $employeeScope = ""
    $timeLabel = ""
    if ($null -ne $response.responseMeta) {
      if ($response.responseMeta.PSObject.Properties.Name -contains "intent") { $actualMetaIntent = [string]$response.responseMeta.intent }
      if ($response.responseMeta.PSObject.Properties.Name -contains "sourceType") { $sourceType = [string]$response.responseMeta.sourceType }
      if ($response.responseMeta.PSObject.Properties.Name -contains "timeLabel") { $timeLabel = [string]$response.responseMeta.timeLabel }
      if ($response.responseMeta.PSObject.Properties.Name -contains "selfScope" -and [bool]$response.responseMeta.selfScope) {
        $employeeScope = "self"
      } elseif ($response.responseMeta.PSObject.Properties.Name -contains "employeeId" -and $null -ne $response.responseMeta.employeeId) {
        $employeeScope = "employee:$($response.responseMeta.employeeId)"
      } else {
        $employeeScope = "organization-or-unknown"
      }
    }

    $rows += [pscustomobject]@{
      id = $caseId
      role = [string]$case.role
      text = [string]$case.text
      intent = [string]$case.intent
      expected_meta_intent = if ($case.PSObject.Properties.Name -contains "expected_meta_intent") { [string]$case.expected_meta_intent } else { "" }
      actual_meta_intent = $actualMetaIntent
      intent_match = $intentMatch
      expected_behavior = if ($case.PSObject.Properties.Name -contains "expected_behavior") { [string]$case.expected_behavior } else { "" }
      source_type = $sourceType
      employee_scope = $employeeScope
      time_label = $timeLabel
      response_text = [string]$response.content
      suggestions = @($response.suggestions)
      response_meta = $response.responseMeta
    }
  } finally {
    if (-not $KeepThreads) {
      Remove-Thread -ThreadId $threadId
    }
  }
}

$jsonPath = Join-Path $OutputDir "report-$runId.json"
$mdPath = Join-Path $OutputDir "report-$runId.md"

$rows | ConvertTo-Json -Depth 10 | Set-Content -Path $jsonPath -Encoding UTF8
Build-MarkdownReport -Rows $rows -Dataset $DatasetPath -ApiBase $ApiBaseUrl | Set-Content -Path $mdPath -Encoding UTF8

Write-Host "Da xuat report:"
Write-Host "- $jsonPath"
Write-Host "- $mdPath"
