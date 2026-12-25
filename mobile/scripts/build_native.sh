#!/usr/bin/env bash
set -euo pipefail
app=$(cd "$(dirname "$0")/.." && pwd)
cd "$app/rust"

case "${1:-}" in
  android)
    sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
    ndk=${ANDROID_NDK_HOME:-"$sdk/ndk/28.2.13676358"}
    for host in "$ndk"/toolchains/llvm/prebuilt/*; do
      if [[ -d "$host/bin" ]]; then break; fi
    done
    if [[ ! -d "${host:-}/bin" ]]; then
      >&2 echo 'Android NDK 28.2.13676358 gerekli.'
      exit 1
    fi
    android_lib() {
      local target=$1 abi=$2 compiler=$3 linker_env
      linker_env="CARGO_TARGET_$(echo "$target" | tr '[:lower:]-' '[:upper:]_')_LINKER"
      env "$linker_env=$host/bin/$compiler" cargo build --locked --release --target "$target" --target-dir target
      mkdir -p "$app/android/app/src/main/jniLibs/$abi"
      cp "target/$target/release/libduayen_study_core.so" "$app/android/app/src/main/jniLibs/$abi/"
    }
    android_lib aarch64-linux-android arm64-v8a aarch64-linux-android24-clang
    android_lib armv7-linux-androideabi armeabi-v7a armv7a-linux-androideabi24-clang
    android_lib x86_64-linux-android x86_64 x86_64-linux-android24-clang
    ;;
  ios)
    if [[ "$(uname -s)" != Darwin ]]; then >&2 echo 'iOS için macOS ve Xcode gerekli.'; exit 1; fi
    for target in aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios; do
      cargo build --locked --release --target "$target" --target-dir target
    done
    sim="$app/rust/target/ios-simulator-universal/libduayen_study_core.a"
    mkdir -p "$(dirname "$sim")"
    xcrun lipo -create \
      "$app/rust/target/aarch64-apple-ios-sim/release/libduayen_study_core.a" \
      "$app/rust/target/x86_64-apple-ios/release/libduayen_study_core.a" -output "$sim"
    out="$app/ios/Rust/StudyCore.xcframework"
    mkdir -p "$(dirname "$out")"
    rm -rf "$out"
    xcodebuild -create-xcframework \
      -library "$app/rust/target/aarch64-apple-ios/release/libduayen_study_core.a" -headers "$app/rust/include" \
      -library "$sim" -headers "$app/rust/include" -output "$out"
    ;;
  *) >&2 echo 'Kullanım: scripts/build_native.sh android|ios'; exit 2 ;;
esac
