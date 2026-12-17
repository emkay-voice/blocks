#!/usr/bin/env bash
# ovos-gui-web (Apache-2.0) – Emkay's screen – for the face preview of *my own
# face* (facepreview.js, emkay-voice/blocks#101): its library release, as
# emkay-voice/ovos-gui-web publishes it, into vendor/ovos-gui-web/, so nothing
# of it is loaded from anyone else. Take the version Emkay has
# (emkay-voice/emkay: tools/fetch_gui_web.py).
#
#   tools/vendor_gui_web.sh [tag]
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
v="${1:-v0.2.0a31}"
tmp="$(mktemp -d)"
cd "$tmp"
gh release download "$v" -R emkay-voice/ovos-gui-web -p ovos-gui-web.tar.gz
rm -rf "$here/vendor/ovos-gui-web"
mkdir -p "$here/vendor/ovos-gui-web"
tar xzf ovos-gui-web.tar.gz -C "$here/vendor/ovos-gui-web"
echo "$v" > "$here/vendor/ovos-gui-web/VERSION"
rm -rf "$tmp"
echo "vendor/ovos-gui-web: ovos-gui-web $v"
