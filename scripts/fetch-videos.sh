#!/usr/bin/env bash
# Fetches the videos published by gh-intel/sisakulint-video: every release video-<name> holds
# <name>.mp4 and <name>.json. The mp4 goes to static/videos/ and the JSON to data/videos/, where
# the shortcode "videos" lists them. Neither directory is committed.
# Tries three times and fails the build when the releases cannot be read, so a failed fetch
# never deploys a site without its videos. No video-* release at all is not an error.
# Needs GH_TOKEN (any token that can read a public repository).
set -euo pipefail
REPO=gh-intel/sisakulint-video
cd "$(dirname "$0")/.."

fetch() {
  local tmp tags tag name
  # A failed command substitution in the word list of "for" does not stop the script, so read
  # the list first.
  tags=$(gh release list -R "$REPO" --limit 1000 --json tagName --jq '.[].tagName | select(startswith("video-"))') || return 1
  tmp=$(mktemp -d)
  rm -rf static/videos data/videos
  mkdir -p static/videos data/videos
  for tag in $tags; do
    name=${tag#video-}
    gh release download "$tag" -R "$REPO" --dir "$tmp/$name" --pattern "$name.mp4" --pattern "$name.json" --clobber || return 1
    # A release that lacks one of the two files (an upload that failed half way) is not fixed by
    # trying again: stop, rather than list a video whose file is missing.
    if [ ! -f "$tmp/$name/$name.mp4" ] || [ ! -f "$tmp/$name/$name.json" ]; then
      echo "the release $tag lacks $name.mp4 or $name.json" >&2
      return 2
    fi
    if [ "$(jq -r .name "$tmp/$name/$name.json")" != "$name" ]; then
      echo "the JSON of $tag does not name the video $name" >&2
      return 2
    fi
    mv "$tmp/$name/$name.mp4" static/videos/ || return 1
    mv "$tmp/$name/$name.json" data/videos/ || return 1
    echo "fetched $tag"
  done
  rm -rf "$tmp"
}

for attempt in 1 2 3; do
  rc=0
  fetch || rc=$?
  [ "$rc" -eq 0 ] && exit 0
  [ "$rc" -eq 2 ] && exit 1
  echo "fetching the videos failed (attempt $attempt)" >&2
  [ "$attempt" -lt 3 ] && sleep 10
done
exit 1
