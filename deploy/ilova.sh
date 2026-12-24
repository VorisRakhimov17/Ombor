#!/usr/bin/env bash
# Android ilovasini yig'ib, serverga joylash (kompyuterda ishga tushiriladi):  bash deploy/ilova.sh
# Avval client/package.json dagi "version" ni oshiring — telefonlarda «Yangi versiya chiqdi» chiqadi.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f kalit/keystore.properties ] || { echo "Imzo kaliti (kalit/) topilmadi"; exit 1; }
VER=$(node -p "require('./client/package.json').version")
npm run build:app -w client
(cd client && npx cap sync android && cd android && ./gradlew assembleRelease --console=plain -q)
APK=client/android/app/build/outputs/apk/release/app-release.apk
HOST=${HOST_ALIAS:-quvnoq}; DIR=/home/ombor/app/server/ilova
ssh "$HOST" "install -d -o ombor -g ombor $DIR"
scp "$APK" "$HOST:$DIR/levyonok.apk.new"
ssh "$HOST" "mv $DIR/levyonok.apk.new $DIR/levyonok.apk && printf '{\"version\":\"$VER\"}\n' > $DIR/version.json && chown ombor:ombor $DIR/* && chmod 644 $DIR/*"
echo "Joylandi: v$VER"
