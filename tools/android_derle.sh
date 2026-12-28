#!/bin/bash
# Android uygulamasını derler: dist/futbol-kariyeri.html uygulamanın içine konur, imzalı APK ve (Play Store için) AAB üretilir.
# Kullanım: ANDROID_HOME=<sdk> bash tools/android_derle.sh <anahtar.jks> <anahtar şifresi dosyası> <çıktı klasörü>
# Anahtar: aynı uygulamanın güncellemesi AYNI anahtarla imzalanmalı; anahtar depoya konmaz. SDK: platforms;android-36, build-tools;36.0.0
set -e
R="$(cd "$(dirname "$0")/.." && pwd)"; J="$(realpath "$1")"; P="$(cat "$2")"; O="$(mkdir -p "$3" && realpath "$3")"; A="$R/android/app/src/main/assets"
[ -f "$R/dist/futbol-kariyeri.html" ] || { echo "önce: bash build.sh"; exit 1; }
mkdir -p "$A/yazi"; cp "$R/dist/futbol-kariyeri.html" "$A/index.html"; bash "$R/tools/surum_json.sh" "$A/index.html" > "$A/surum.json"
# yazı tipleri (Google Fonts, SIL Open Font License): sayfadaki adreslerden bir kez indirilir
if [ ! -f "$A/yazi/mac.css" ]; then
  UA="Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36"
  for x in "oyun $R/src/shell/head.html" "mac $R/src/adoball/head.html"; do set -- $x
    U=$(grep -o 'https://fonts.googleapis.com/css2[^"]*' "$2" | head -1); curl -fsS -A "$UA" "$U" -o "$A/yazi/$1.css"; done
  # yalnız Türkçe/Avrupa harfleri (latin, latin-ext) kalır
  python3 - "$A/yazi" <<'PY'
import re,sys,glob
for f in glob.glob(sys.argv[1]+'/*.css'):
    s=open(f).read();b=re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})',s,re.S);open(f,'w').write('\n'.join(x for k,x in b if k in('latin','latin-ext')))
PY
  cat "$A"/yazi/*.css | grep -o 'https://fonts.gstatic.com/[^)]*' | sort -u | while read u; do curl -fsS "$u" -o "$A/yazi/$(basename "$u")"; done
fi
KOD=$(( ($(date +%s) - 1735689600) / 600 )); AD=$(grep -o '"ad":"[^"]*' "$A/surum.json" | cut -d'"' -f4)
cd "$R/android"; "${GRADLE:-gradle}" -q --console=plain assembleRelease bundleRelease -PsurumKod=$KOD -PsurumAd="$AD" -Panahtar="$J" -PanahtarSifre="$P"
cp app/build/outputs/apk/release/app-release.apk "$O/futbol-kariyeri.apk"; cp app/build/outputs/bundle/release/app-release.aab "$O/futbol-kariyeri.aab"
ls -la "$O"/futbol-kariyeri.a*; echo "ANDROID_OK $AD ($KOD)"
