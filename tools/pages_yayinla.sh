#!/bin/bash
# GitHub Pages'e yayın: dist + çevrimdışı dosyaları (pages/) gh-pages dalına koyar. Kullanım: bash tools/pages_yayinla.sh <gh-pages klon klasörü> "commit mesajı"
set -e
K="$1"; M="$2"; R="$(cd "$(dirname "$0")/.." && pwd)"
[ -d "$K/.git" ] || git clone -q --depth 1 -b gh-pages "$(git -C "$R" remote get-url origin)" "$K"
git -C "$K" pull -q origin gh-pages
cp "$R/dist/futbol-kariyeri.html" "$K/index.html"
bash "$R/tools/surum_json.sh" "$K/index.html" > "$K/surum.json"
if [ -n "$APK" ]; then cp "$APK" "$K/futbol-kariyeri.apk"; fi   # APK=<dosya>: Android uygulaması da yayımlanır
cp "$R/pages/manifest.webmanifest" "$R/pages/icon-180.png" "$R/pages/icon-192.png" "$R/pages/icon-512.png" "$K/"
# giriş sayfası (Android uygulaması): sunucu ayarı oyundaki HS_AYAR satırından alınır
AYAR=$(grep -o '^const HS_AYAR={.*};' "$R/src/game/parts/238_v201_hesap.js" | sed 's/^const HS_AYAR=//;s/;$//'); [ -n "$AYAR" ] || { echo "HS_AYAR satırı bulunamadı"; exit 1; }
AYAR="$AYAR" python3 -c 'import os,sys;s=open(sys.argv[1]).read();assert "AYAR_YERI" in s;open(sys.argv[2],"w").write(s.replace("AYAR_YERI",os.environ["AYAR"]))' "$R/pages/giris.html" "$K/giris.html"
S=$(md5sum "$R/dist/futbol-kariyeri.html" | cut -c1-12); sed "s/SURUM_YER/$S/" "$R/pages/sw.js" > "$K/sw.js"
touch "$K/.nojekyll"; git -C "$K" add -A; git -C "$K" commit -qm "$M" && git -C "$K" push -q origin gh-pages; git -C "$K" log --oneline -1
