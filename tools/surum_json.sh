#!/bin/bash
# Oyun dosyasının sürüm bilgisi (Android uygulaması güncellemeyi bununla anlar). Kullanım: [SURUM=211] bash tools/surum_json.sh <oyun.html> > surum.json (SURUM: son sürümün kendi parçası yoksa)
R="$(cd "$(dirname "$0")/.." && pwd)"
AD=$SURUM; [ -n "$AD" ] || AD=$(grep -o '_v[0-9]\{3\}_' "$R/src/manifest.txt" | tr -d '_v' | sort -n | tail -1)
printf '{"ad":"v%s","t":%s,"boyut":%s,"sha256":"%s"}\n' "$AD" "$(date +%s)" "$(stat -c %s "$1")" "$(sha256sum "$1" | cut -c1-64)"
