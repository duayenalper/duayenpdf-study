#!/usr/bin/env bash
set -euo pipefail
app=$(cd "$(dirname "$0")/.." && pwd)
platform=${1:-}
if [[ -z "$platform" ]]; then
  >&2 echo 'Kullanım: scripts/build_mobile.sh android|android-debug|android-aab|ios|ipa [flutter seçenekleri]'
  exit 2
fi
shift
case "$platform" in
  android|android-debug|android-aab) native=android ;;
  ios|ipa) native=ios ;;
  *) >&2 echo 'Geçersiz derleme hedefi.'; exit 2 ;;
esac
node "$app/scripts/prepare_bundle.mjs"
"$app/scripts/build_native.sh" "$native"
cd "$app"
flutter pub get --enforce-lockfile
case "$platform" in
  android) flutter build apk --release "$@" ;;
  android-debug) flutter build apk --debug "$@" ;;
  android-aab) flutter build appbundle --release "$@" ;;
  ios) flutter build ios --release --no-codesign "$@" ;;
  ipa) flutter build ipa --release "$@" ;;
esac
