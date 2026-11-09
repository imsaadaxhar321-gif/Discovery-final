# Inspect index.html structure — footer, header, nav links
Write-Output "=== index.html: href links ==="
Select-String -Path 'c:\Projects\Discovery final\index.html' -Pattern 'href="' | ForEach-Object { "$($_.LineNumber): $($_.Line.Trim())" }

Write-Output "`n=== index.html: footer area ==="
$lines = Get-Content 'c:\Projects\Discovery final\index.html'
$footerIdx = ($lines | Select-String -Pattern '<footer|</footer>').LineNumber
foreach ($idx in $footerIdx) {
    $start = [Math]::Max(1, $idx - 3)
    $end = [Math]::Min($lines.Count, $idx + 3)
    Write-Output "--- around line $idx ---"
    for ($i = $start; $i -le $end; $i++) {
        Write-Output "$i`: $($lines[$i-1].Trim())"
    }
}

Write-Output "`n=== index.html: header area ==="
$headerIdx = ($lines | Select-String -Pattern '<header|</header>').LineNumber
foreach ($idx in $headerIdx) {
    $start = [Math]::Max(1, $idx - 2)
    $end = [Math]::Min($lines.Count, $idx + 2)
    Write-Output "--- around line $idx ---"
    for ($i = $start; $i -le $end; $i++) {
        Write-Output "$i`: $($lines[$i-1].Trim())"
    }
}
