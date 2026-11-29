param(
    [string]$Output = "news.js"
)

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$root = Split-Path -Parent $PSScriptRoot
$base = 'http://www.ageofwushu.com'
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Get-Utf8Page([string]$url) {
    $tempFile = [System.IO.Path]::GetTempFileName()
    try {
        Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 40 -MaximumRedirection 8 -OutFile $tempFile -Headers @{
            'User-Agent' = 'Mozilla/5.0 (compatible; 9y-news-feed/1.0)'
        } | Out-Null
        return [System.IO.File]::ReadAllText($tempFile, [System.Text.Encoding]::UTF8)
    } finally {
        Remove-Item $tempFile -ErrorAction SilentlyContinue
    }
}

$html = Get-Utf8Page "$base/news/"
$itemRegex = [regex]'(?s)<a class="new2_item" href="//www\.ageofwushu\.com/news/(\d{4})/(\d{4})/(\d+)\.html">\s*<div class="new2_info">\s*<h3>(.*?)</h3>.*?<p class="time1">(.*?)</p>'
$seen = @{}
$items = @()

foreach ($match in $itemRegex.Matches($html)) {
    $id = $match.Groups[3].Value
    if ($seen.ContainsKey($id)) { continue }
    $seen[$id] = $true
    $year = $match.Groups[1].Value
    $mmdd = $match.Groups[2].Value
    $month = $mmdd.Substring(0, 2)
    $day = $mmdd.Substring(2, 2)
    $items += [pscustomobject]@{
        date    = "$year-$month-$day"
        title   = [System.Net.WebUtility]::HtmlDecode($match.Groups[4].Value.Trim())
        url     = "$base/news/$year/$mmdd/$id.html"
        excerpt = ''
    }
}

foreach ($item in $items) {
    try {
        $detail = Get-Utf8Page $item.url
        $dateMatch = [regex]::Match($detail, '(?s)<p class="time">\s*(\d{4}-\d{2}-\d{2})\s*</p>')
        if ($dateMatch.Success) { $item.date = $dateMatch.Groups[1].Value }
        $contentMatch = [regex]::Match($detail, '(?s)<div class="content">(.*?)</div>')
        if ($contentMatch.Success) {
            $body = [regex]::Replace($contentMatch.Groups[1].Value, '(?s)<(script|style)[^>]*>.*?</\1>', ' ')
            $body = [regex]::Replace($body, '<[^>]+>', ' ')
            $body = [System.Net.WebUtility]::HtmlDecode($body)
            $body = [regex]::Replace($body, '\s+', ' ').Trim()
            if ($body.Length -gt 220) {
                $cut = $body.Substring(0, 220)
                $space = $cut.LastIndexOf(' ')
                if ($space -gt 120) { $cut = $cut.Substring(0, $space) }
                $body = $cut.TrimEnd() + [char]0x2026
            }
            $item.excerpt = $body
        }
    } catch {
        Write-Warning "Could not fetch $($item.url): $($_.Exception.Message)"
    }
    Start-Sleep -Milliseconds 200
}

$items = @($items | Sort-Object date -Descending)
$lines = foreach ($item in $items) { '  ' + ($item | ConvertTo-Json -Compress -Depth 4) }
$js = 'window.NEWS = [' + [Environment]::NewLine + ($lines -join (',' + [Environment]::NewLine)) + [Environment]::NewLine + '];' + [Environment]::NewLine

$outputPath = $Output
if (-not [System.IO.Path]::IsPathRooted($outputPath)) { $outputPath = Join-Path $root $Output }
[System.IO.File]::WriteAllText($outputPath, $js, $utf8NoBom)
Write-Output "Wrote $($items.Count) news items to $outputPath"
