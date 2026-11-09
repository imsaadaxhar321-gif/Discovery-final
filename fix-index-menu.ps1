# fix-index-menu.ps1
# Rebuild the mangled mega menu in index.html to match site-shell.js structure
$path = 'c:\Projects\Discovery final\index.html'
$content = [System.IO.File]::ReadAllText($path)

$startMarker = '<!-- Mega Menu Dropdown -->'
$endMarker = '<a class="font-label-md text-label-md text-on-surface hover:text-primary transition-colors duration-300" href="categories/collectors-vault.html">'

$start = $content.IndexOf($startMarker)
$end = $content.IndexOf($endMarker)
if ($start -lt 0 -or $end -lt 0) { Write-Host "MARKERS NOT FOUND - aborting"; exit 1 }

$newBlock = @'
<!-- Mega Menu Dropdown -->
<div class="mega-menu absolute left-0 top-[80px] w-full bg-white/95 backdrop-blur-xl border-b border-outline-variant/20 shadow-2xl z-50 py-12 px-margin-desktop opacity-0 hidden transition-all duration-300 group-hover:opacity-100 group-hover:block">
<div class="max-w-max-width mx-auto grid grid-cols-5 gap-y-10 gap-x-8">
<div class="space-y-4">
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2"><a href="categories/build-it.html" class="hover:text-primary transition-colors">Build It</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/build-it.html">LEGO Sets</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/build-it.html">Magnetic Kits</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/build-it.html">Building Blocks</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/build-it.html">Engineering Sets</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/build-it.html">Science Projects</a></li>
</ul>
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2 mt-6"><a href="categories/cars.html" class="hover:text-primary transition-colors">Cars</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/cars.html">RC Cars</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/cars.html">Model Cars</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/cars.html">Die-Cast Cars</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/cars.html">Construction Vehicles</a></li>
</ul>
</div>
<div class="space-y-4">
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2"><a href="categories/drones.html" class="hover:text-primary transition-colors">Drones</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/drones.html">RC Drones</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/drones.html">Jet Drones</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/drones.html">Helicopters</a></li>
</ul>
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2 mt-6"><a href="categories/action-outdoor.html" class="hover:text-primary transition-colors">Action &amp; Outdoor</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/action-outdoor.html">Foam Dart Toys</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/action-outdoor.html">Water Blasters</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/action-outdoor.html">Water Bead Toys</a></li>
</ul>
</div>
<div class="space-y-4">
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2"><a href="categories/sports.html" class="hover:text-primary transition-colors">Sports</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/sports.html">Football</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/sports.html">Basketball</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/sports.html">Volleyball</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/sports.html">Cricket</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/sports.html">Badminton</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/sports.html">Table Tennis</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/sports.html">Swimming</a></li>
</ul>
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2 mt-6"><a href="categories/schools-everyday.html" class="hover:text-primary transition-colors">Schools &amp; Everyday</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/schools-everyday.html">Backpacks &amp; Bags</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/schools-everyday.html">Water Bottles</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/schools-everyday.html">School Supplies</a></li>
</ul>
</div>
<div class="space-y-4">
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2"><a href="categories/game-night.html" class="hover:text-primary transition-colors">Game Night</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/game-night.html">Rubik's Cubes</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/game-night.html">Board Games</a></li>
</ul>
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2 mt-6"><a href="categories/pretend-play.html" class="hover:text-primary transition-colors">Pretend Play</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/pretend-play.html">Dolls</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/pretend-play.html">Doll Houses</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/pretend-play.html">Kitchen Sets</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/pretend-play.html">Doctor Sets</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/pretend-play.html">Makeup Sets</a></li>
</ul>
</div>
<div class="space-y-4">
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2"><a href="categories/creative-corner.html" class="hover:text-primary transition-colors">Creative Corner</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/creative-corner.html">Art Supplies</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/creative-corner.html">Coloring Kits</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/creative-corner.html">DIY Crafts</a></li>
</ul>
<h4 class="font-label-md text-primary uppercase tracking-widest border-b border-primary/10 pb-2 mt-6"><a href="categories/collectors-vault.html" class="hover:text-primary transition-colors">Collector's Vault</a></h4>
<ul class="space-y-2">
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/collectors-vault.html">Premium Collectibles</a></li>
<li><a class="text-on-surface-variant hover:text-primary transition-colors block py-1" href="categories/collectors-vault.html">Limited Editions</a></li>
</ul>
</div>
</div>
</div>
</div>
'@

$newContent = $content.Substring(0, $start) + $newBlock + $content.Substring($end)
[System.IO.File]::WriteAllText($path, $newContent)
Write-Host "index.html mega menu rebuilt successfully"
