#!/usr/bin/env bash
# The package as a new app gets it: packed, installed into a fresh Expo app with
# the commands of the README, type-checked, bundled for both platforms and
# tested with Jest.
#
# Usage: scripts/check-consumer.sh <Expo SDK> [work directory]
set -euo pipefail

sdk=${1:?Usage: check-consumer.sh <Expo SDK> [work directory]}
root=$(cd "$(dirname "$0")/.." && pwd)
work=${2:-$(mktemp -d)}
app="$work/app"
mkdir -p "$work"
rm -rf "$app"

# The package ships what `pnpm build` wrote, so build before this.
cd "$root"
tarball="$work/$(npm pack --silent --ignore-scripts --pack-destination "$work" | tail -1)"

cd "$work"
npx --yes create-expo-app@latest app --template "blank-typescript@sdk-$sdk" --no-install
cd "$app"
npm install
npx expo install uniwind tailwindcss @gorhom/bottom-sheet \
  react-native-gesture-handler react-native-reanimated react-native-worklets \
  react-native-safe-area-context react-native-svg expo-font @expo-google-fonts/inter \
  @expo-google-fonts/jetbrains-mono
# After the others, so that npm does not pick their newest versions for it.
npm install "$tarball"
# A native app has no use for react-dom, which a web primitive would bring.
if [ -d node_modules/react-dom ]; then
  npm ls react-dom >&2 || true
  echo "The package brings react-dom into the app." >&2
  exit 1
fi

cp "$root"/scripts/consumer/* .
# The first bundle writes uniwind-types.d.ts, which the type check needs.
npx expo export --platform ios --platform android --output-dir "$work/export"
# expo-asset is what expo-font loads with, and Jest does not find the copy under expo.
npx expo install expo-asset jest-expo jest @testing-library/react-native test-renderer
npx tsc --noEmit
npx jest
echo "Expo SDK $sdk installs, bundles, type-checks and tests."
