#!/usr/bin/env bash
# unity-sample-check.sh — compile the C# samples in docs/engine-reference/unity/ against a real
# Unity editor and report the ones the compiler rejects. Meant to be re-run when the Unity
# reference docs change or the pinned editor moves, so a doc that shows code Unity no longer
# accepts is found by the compiler. It reports; what a finding means is the reader's call.
#
# Usage: bash .claude/scripts/unity-sample-check.sh [--exe EDITOR] [--docs DIR] [--package ID@VER]...
#            [--work DIR] [--keep] [--verbose] [--config FILE.json] [--root DIR]
#   --exe EDITOR      the Unity EDITOR executable (not the lowercase `unity` CLI). Default: the
#                     Hub install matching engine.version in project.yaml, else the newest 6000.x
#   --docs DIR        where the docs are; default docs/engine-reference/unity
#   --package ID@VER  add a registry package to the scratch project, e.g.
#                     com.unity.netcode.gameobjects@3.3.0 or com.unity.addressables@5.0.0.
#                     This DOWNLOADS the package through Unity's package manager. Without it,
#                     samples that need such a package are listed as skipped, and nothing is
#                     downloaded: only packages bundled with the editor are used.
#   --work DIR        keep the scratch project here (default: a temp folder, removed after)
#   --keep            keep the temp folder and print where it is
#   --verbose         also list the compiler messages that are not API or unknown-type findings
#   --config FILE     JSON {"<doc name>": ["Namespace", ...]} to change which usings a doc's
#                     samples get on top of System and UnityEngine
#   --root DIR        the project; default the current folder
# A sample that is deliberately the old form carries a `// sample-check: skip` comment and is not compiled.
# Exit: 1 when the compiler reports an API error in a sample; 0 otherwise (unknown types are listed to be
# read, they do not change the exit code); 2 when it could not run (no editor, packages did not resolve).
# Needs node. Takes a few minutes: the editor starts once to resolve packages and then up to four
# times to compile (a sample that cannot parse alone is retried as a class member, then dropped).
# Written on Linux against editor 6000.7.1f1; the macOS and Windows paths are untested.
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
command -v node >/dev/null 2>&1 || { echo "unity-sample-check: node is not installed"; exit 2; }
case "${1:-}" in -h|--help) sed -n '2,/^# Written on Linux/p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 0 ;; esac
exec node "$HERE/unity-sample-check.js" "$@"
