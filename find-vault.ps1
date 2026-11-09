# Find all VAULT occurrences in the Checkout/ui-states source screens
$files = Get-ChildItem -Path 'C:\Projects\Discovery final\Checkout,ui states and others\stitch_discovery' -Recurse -Filter 'code.html'
foreach ($f in $files) {
    $matches = Select-String -Path $f.FullName -Pattern 'VAULT' -CaseSensitive
    foreach ($m in $matches) {
        Write-Output ("{0}:{1}: {2}" -f $f.FullName, $m.LineNumber, $m.Line.Trim())
    }
}
