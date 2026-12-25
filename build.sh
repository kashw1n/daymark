#!/bin/zsh
set -eu
cd "$(dirname "$0")"
# --dmg packages a universal release image and leaves any installed app alone.
dmg=false
archs=("$(uname -m)")
if [[ "${1:-}" == "--dmg" ]]; then
  dmg=true
  archs=(arm64 x86_64)
fi
mkdir -p .build/Daymark.iconset
stage=$(mktemp -d "$PWD/.build/package.XXXXXXXX")
app="$stage/Daymark.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources/Web"
binaries=()
for arch in $archs; do
  swiftc -O -target "$arch-apple-macosx13.0" -module-cache-path .build/Modules Native/main.swift -o "$stage/Daymark-$arch"
  binaries+=("$stage/Daymark-$arch")
done
lipo -create $binaries -output "$app/MacOS/Daymark"
rm $binaries
swiftc -module-cache-path .build/Modules Native/Icon.swift -o .build/DrawIcon
.build/DrawIcon
iconutil -c icns .build/Daymark.iconset -o "$app/Resources/Daymark.icns"
cp Native/Info.plist "$app/"
cp Web/* "$app/Resources/Web/"
codesign --force --sign - "$stage/Daymark.app"
codesign --verify --strict "$stage/Daymark.app"
if $dmg; then
  version=$(plutil -extract CFBundleShortVersionString raw Native/Info.plist)
  image=".build/Daymark_${version}_universal.dmg"
  mkdir "$stage/image"
  mv "$stage/Daymark.app" "$stage/image/"
  ln -s /Applications "$stage/image/Applications"
  hdiutil create -volname Daymark -srcfolder "$stage/image" -format UDZO -ov -quiet "$image"
  rm -rf "$stage"
  echo "Packaged $image"
  exit
fi
swiftc -module-cache-path .build/Modules Native/Publish.swift -o .build/Publish
.build/Publish "$stage/Daymark.app" "$@"
if [[ -L Daymark.app ]]; then
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f /Applications/Daymark.app
  mdimport /Applications/Daymark.app
fi
