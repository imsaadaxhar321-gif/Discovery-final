# Find glass-nav / mega-menu CSS definitions across all pages
$files = Get-ChildItem -Path 'c:\Projects\Discovery final' -Recurse -Filter '*.html' | Where-Object { $_.FullName -notmatch 'stitch_discovery|categories-backup|Checkout,ui' }
foreach ($f in $files) {
    $content = Get-Content -Path $f.FullName -Raw
    $found = @()
    if ($content -match '\.glass-nav\s*\{') { $found += 'glass-nav CSS' }
    if ($content -match '\.mega-menu\s*\{') { $found += 'mega-menu CSS' }
    if ($found.Count -gt 0) {
        Write-Output ("{0}: {1}" -f $f.FullName, ($found -join ', '))
    }
}
