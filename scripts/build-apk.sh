#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export ANDROID_HOME="${ANDROID_HOME:-/home/joanrodrigues/Android/Sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$PATH:$ANDROID_HOME/platform-tools"

# Usa os 32 núcleos / muita RAM deste PC
export GRADLE_OPTS="${GRADLE_OPTS:--Dorg.gradle.workers.max=32 -Dorg.gradle.parallel=true}"

echo ">> assembleRelease (workers=32, heap Gradle ~24g)"
cd android
./gradlew assembleRelease \
  --parallel \
  --max-workers=32 \
  --build-cache

APK="app/build/outputs/apk/release/app-release.apk"
if [[ -f "$APK" ]]; then
  echo ">> APK: $ROOT/android/$APK"
  ls -lh "$APK"
else
  echo ">> APK não encontrada em $APK"
  exit 1
fi
