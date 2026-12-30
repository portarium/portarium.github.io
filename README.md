# [Portarium](https://portarium.github.io/)

[![Six classic PC games in your browser](preview.png)](https://portarium.github.io/)

This static gallery links to six WebAssembly ports using the [Portarium web launcher](https://github.com/portarium/web-launcher). Players supply the original game files. The gallery works without JavaScript. Google Analytics is optional.

## Update the gallery

Edit the relevant port’s `web/portarium.json`. Once its Pages deployment finishes, put the matching screenshot in `art/` and run these commands with Python 3.9 or newer.

```sh
python3 tools/gallery.py
python3 tools/gallery.py --check
python3 -m unittest discover -s tools
git diff -- index.html
```

Use `--ports ../` to read metadata from sibling checkouts. The generator sorts cards by release year and preserves the header and footer. To add a title, include its repository in `LAYOUT` in `tools/gallery.py`. Open `index.html` in a browser to preview the layout. GitHub Pages publishes the root of `main`.

To refresh `preview.png`, capture `tools/gallery-preview.html` at 1280 × 640 CSS pixels with the local font loaded.

Use `python3 tools/gallery.py --previews /tmp/portarium-previews` to render social cards for individual repositories with Chrome. Set `CHROME_BIN` if Chrome is installed outside its standard macOS location.

## Credits

The [Portarium mark](https://github.com/portarium/.github/blob/main/assets/portarium.svg) and the [Jersey 10 font](fonts/jersey-10.txt) are served locally. Game imagery belongs to its respective owners.

- [Master of Orion](https://portarium.github.io/1oom-web/) · [Screenshot](https://github.com/portarium/1oom-web/blob/master/assets/screenshots/02-choose-race.png)
- [Fallout](https://store.steampowered.com/app/38400/) · [Screenshot](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38400/ss_87e2a0835387d9a01b1dbcd51f5baa68bc95fe1b.1920x1080.jpg?t=1572025441)
- [Fallout 2](https://store.steampowered.com/app/38410/) · [Screenshot](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/38410/ss_3f91a8940ad9f3db99e604dbbb2f36dc189395fa.1920x1080.jpg?t=1572025546)
- [Heroes of Might and Magic III](https://store.steampowered.com/app/4921760/) · [Screenshot](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4921760/57ed37533ce66ab28d511ebecf6ecbc7c7800d1f/ss_57ed37533ce66ab28d511ebecf6ecbc7c7800d1f.1920x1080.jpg?t=1790180698)
- [Arcanum](https://www.gog.com/en/game/arcanum_of_steamworks_and_magick_obscura) · [Screenshot](https://images-4.gog-statics.com/516e51a4cd518c59801ba5c4402870a756014870ecfd1549985fb56ce826953e.png)
- [Space Rangers HD: A War Apart](https://store.steampowered.com/app/214730/) · [Screenshot](https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/214730/ss_5cd1bf7ca5252f1356ffe0bd471c65cb45b9764b.1920x1080.jpg?t=1796994652)

## Analytics

The gallery and production ports load the same `/analytics.js`. Google Tag Manager loads only after opt-in. The Analytics footer control changes the preference for the entire origin. The demo and self-hosted copies are excluded. Keep the Google tag in GTM and avoid adding a second event forwarding tag.

| Event | Meaning |
| --- | --- |
| `gallery_view` | Gallery opened with consent or consent granted there |
| `select_game` | Gallery Play selection, handed to the destination on same-tab navigation for up to two minutes |
| `launcher_view` | Launcher opened after any required isolation reload |
| `game_files_ready`, `game_files_rejected` | Import accepted or rejected |
| `game_files_saved`, `game_files_restored`, `game_files_cleared` | Local installation stored, restored or cleared |
| `game_launch_attempt` | Play invoked with files ready |
| `game_start`, `game_launch_failed` | Adapter started and game view opened, or startup failed |
| `game_restart_requested`, `game_exit` | Restart requested or explicit exit after flushing saves |
| `save_imported`, `save_exported` | Save imported or download initiated |
| `game_installed` | Browser reported PWA installation |

For launch counts in GA4, filter Event name to `game_start` and group Event count by Page path or by the event-scoped custom dimension `game_id` (repository slug). Register `game_name` for display titles. Use once per event if marking launches as a key event. A launch does not certify gameplay beyond startup. Offline or blocked hits are not replayed. Event parameters exclude game files, save contents, filenames, logs and error messages.
