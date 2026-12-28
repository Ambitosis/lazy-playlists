# Lazy Playlists

A Foundry VTT 14 module that stops the Playlists sidebar freezing in worlds with thousands of tracks.

## Install

In Foundry's setup screen, choose **Add-on Modules > Install Module** and paste this into **Manifest URL**:

```
https://github.com/Ambitosis/lazy-playlists/releases/latest/download/module.json
```

Then turn it on in your world's **Manage Modules**. There are no settings, and it changes no world data.

## What it fixes

Foundry builds a row for every track in every playlist, including closed ones, and rebuilds the whole list on each play, stop or edit.
This module builds a playlist's rows only when it is opened or matches a search.

Timed in a test world with 61 playlists and 9,215 tracks:

| Action | Before | After |
|---|---|---|
| Open the Playlists tab | 1,256 ms | 71 ms |
| Redraw after a change | 1,421 ms | 78 ms |
| Play or stop, tab open | 1,610 ms | no freeze over 50 ms |
| Sidebar elements | 65,221 | 716 |

It mostly helps GMs, since players only get rows for tracks they own. With a few hundred tracks you probably won't notice a difference.

## Good to know

- While searching, each closed playlist shows its first 100 matches, then a count of the rest. Open the playlist to see them all.
- Works with Monk's Sound Enhancements, including its track row layout.
- A module that edits track rows when the sidebar renders will miss rows built later. If something looks wrong, please open an issue.
- Used on Foundry 14.371. Timed on 14.365. Not made for version 13.

## How it works

`scripts/main.mjs` replaces `CONFIG.ui.playlists` with a subclass of whatever class is in use during `setup`. `_preparePlaylistContext`
leaves out the rows of closed playlists; `_onClickEntry` and `_onMatchSearchEntry` build them from the active playlist template.
