# Phase 0.5 Step 1: Copy all new page sources to project root
$src = 'C:\Projects\Discovery final\Checkout,ui states and others\stitch_discovery'
$dest = 'c:\Projects\Discovery final'

$map = @{
    'discovery_premium_single_page_checkout\code.html' = 'checkout.html'
    'discovery_premium_order_confirmation_tracking_overview\code.html' = 'order-confirmation.html'
    'discovery_premium_minimalist_wishlist_desktop\code.html' = 'wishlist.html'
    'discovery_premium_full_screen_search_experience\code.html' = 'search.html'
    'discovery_premium_contact_us_hub_desktop\code.html' = 'contact.html'
    'discovery_premium_about_us_story_desktop\code.html' = 'about.html'
    'discovery_premium_faq_support_hub_desktop\code.html' = 'faq.html'
    'discovery_premium_editorial_404_experience\code.html' = '404.html'
}

foreach ($key in $map.Keys) {
    $sourceFile = Join-Path $src $key
    $destFile = Join-Path $dest $map[$key]
    Copy-Item -Path $sourceFile -Destination $destFile -Force
    $size = (Get-Item $destFile).Length
    Write-Output ("{0} -> {1} ({2} bytes)" -f $key, $destFile, $size)
}
