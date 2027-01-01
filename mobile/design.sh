#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
scene=${1:-empty}
case "$scene" in empty|partial|complete) ;; *) echo 'empty | partial | complete' >&2; exit 1;; esac
if [ "$#" -gt 0 ]; then shift; fi
# Standalone project keeps design builds away from the real bundle and app ID.
dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT
flutter create --platforms=web --project-name=study_design --no-pub "$dir"
mkdir -p "$dir/lib/design" "$dir/lib/lesson"
cp lib/design/sample.dart "$dir/lib/design/"
cp lib/lesson/*.dart "$dir/lib/lesson/"
ln -s "$PWD"/lib/study_preview.dart "$dir/lib/"
cp lib/design_main.dart "$dir/lib/main.dart"
cd "$dir"
if [ "${STUDY_DESIGN_BUILD:-0}" = 1 ]; then
  flutter build web --debug --dart-define="SCENE=$scene"
else
  flutter run -d web-server --dart-define="SCENE=$scene" "$@"
fi
