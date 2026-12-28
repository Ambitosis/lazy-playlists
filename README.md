# Lazy Playlists

A Foundry VTT 14 module that stops the Playlists sidebar freezing in worlds with thousands of tracks.

Foundry builds a row for every track in every playlist, including closed ones, and rebuilds the whole list on each play, stop or edit.
This module builds a playlist's rows only when it is opened or matches a search.

Local test, 61 playlists and 9,215 tracks:

| Action | Before | After |
|---|---|---|
| Open the Playlists tab | 1,199 ms | 68 ms |
| Redraw after a change | 1,400 ms | 71 ms |
| Play or stop, tab open | 1,351 ms | no freeze over 50 ms |
| Sidebar elements | 65,221 | 716 |

**One visible difference:** while searching, each closed playlist shows its first 100 matches. Open the playlist to see the rest.

**Limits:** a module that decorates track rows when the sidebar renders will miss rows built later. Tested on Foundry 14.365.

## Install

Copy this folder to `Data/modules/lazy-playlists`, relaunch the world, and turn it on in Manage Modules. It changes no world data.

## How it works

`scripts/main.mjs` replaces `CONFIG.ui.playlists` with a subclass during `setup`. `_preparePlaylistContext` leaves out the rows of closed
playlists; `_onClickEntry` and `_onMatchSearchEntry` build them from the core row template.
