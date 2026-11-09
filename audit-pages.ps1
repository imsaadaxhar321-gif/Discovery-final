# Audit script: analyze every HTML page for header/footer presence
$files = @()
$files += Get-ChildItem -Path 'c:\Projects\Discovery final\*.html'
$files += Get-ChildItem -Path 'c:\Projects\Discovery final\categories\*.html'

foreach ($f in $files) {
    $content = Get-Content -Path $f.FullName -Raw
    $hasHeader = $content -match '<header'
    $hasGlassNav = $content -match 'glass-nav'
    $hasMegaMenu = $content -match 'mega-menu'
    $hasFavorite = $content -match 'favorite'
    $hasBag = $content -match 'shopping_bag'
    $hasSearch = $content -match '>search<'
    $hasFooter = $content -match '<footer'
    $hasMaxW = $content -match 'max-w-max-width'
    $hasPxMargin = $content -match 'px-margin-desktop'
    $hasContactUs = $content -match 'Contact Us'
    $hasTrackOrder = $content -match 'Track'
    $size = $f.Length
    Write-Output ("{0} | size={1} | header={2} | glassNav={3} | megaMenu={4} | fav={5} | bag={6} | search={7} | footer={8} | maxW={9} | pxMarg={10} | contactUs={11} | track={12}" -f $f.Name, $size, $hasHeader, $hasGlassNav, $hasMegaMenu, $hasFavorite, $hasBag, $hasSearch, $hasFooter, $hasMaxW, $hasPxMargin, $hasContactUs, $hasTrackOrder)
}
