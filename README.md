# Daymark

A macOS and web app that keeps your month, deadlines and notes in one place, with NSW public holidays built in. No account and no analytics, and your data stays on your device.

**Website:** <https://kashw1n.github.io/daymark/> · **Web app:** <https://kashw1n.github.io/daymark/app/> · **Download:** [latest release](https://github.com/kashw1n/daymark/releases/latest)

![Daymark showing a month with events, deadlines, holidays and notes](Previews/MacBook.png)

It also fits [portrait](Previews/Portrait.png) and [desktop](Previews/Desktop.png) monitors. All previews use fictional entries.

## Install

Requires macOS 13 or later. The release runs on Apple silicon and Intel Macs, but has only been tested on Apple silicon.

1. Download the `.dmg` from the [latest release](https://github.com/kashw1n/daymark/releases/latest), open it, and drag **Daymark** to **Applications**.
2. Open Daymark. macOS blocks the first launch because the app is ad-hoc signed, not notarized by Apple.
3. Go to **System Settings → Privacy & Security**, scroll down, and click **Open Anyway**.

## Use it in a browser

The [web app](https://kashw1n.github.io/daymark/app/) has the same calendar and works on phones. Entries are saved in that browser only. They aren't shared with the Mac app or other devices, and clearing your browsing data deletes them. Browsers reserve **⌘N**, so press **N** for a new item.

## Appearance

Click the half-filled circle between Search and Display mode. Choose **Light**, **Dark** or **System**. Daymark starts in Light and remembers your choice. System follows the current macOS appearance. See the dark [laptop](Previews/Dark.png) and [portrait](Previews/Dark-Portrait.png) previews.

## NSW public holidays

Look for the lavender cells marked **OFF**. Click **NSW holidays** beside Today to [browse a year](Previews/Holidays.png), then select a holiday to jump to its date. The item editor also shows a reminder when you choose a public holiday. You can still add events, notes and deadlines on those dates.

The built-in calendar starts in 2012 and works offline. Daymark uses [NSW statewide holidays](https://www.nsw.gov.au/about-nsw/public-holidays), including the [additional Anzac Day holidays for 2026 and 2027](https://www.nsw.gov.au/ministerial-releases/minns-labor-government-announces-extra-public-holiday-year). It excludes council-specific holidays and the August bank closure. Dates beyond 2027 follow the current [Public Holidays Act](https://legislation.nsw.gov.au/view/html/inforce/current/act-2010-115#sec.4). New declarations require an app update.

## Plan a day

- Select a date, then press **⌘N** or click **New item**. Pick Event, Deadline or Note. Times are optional and follow the local clock.
- Click an existing item to edit or delete it. You can undo a deletion for eight seconds.
- Click the flag beside a deadline in the selected day or upcoming list to complete it. Open the original day and click the checkmark to reopen it. Upcoming includes unfinished overdue deadlines and future events and deadlines.
- Write in the lined monthly notepad for anything that belongs to the whole month. Changes save automatically. Use the expand button for more space.
- To [cross off an item](Previews/Strikethrough.png), place the cursor on a monthly note line and press **⌘⇧X** or click the crossed-out **S**. Repeat to clear it. Select multiple lines to toggle them together. Formatting saves separately from the text and follows lines when you move them.
- [Reorder monthly notes](Previews/Reorder.png) by dragging the dots beside a line. Use **Esc** to cancel a drag. You can also place the cursor on a line and use the arrow buttons or **⌥↑** and **⌥↓**. Select several lines first to move them together. Wrapped text stays on the same line until you press Return.
- Press **⌘F** to search titles, details, dates in YYYY-MM-DD format and monthly notes.
- Use **←** and **→** to move one month or week. Press **T** for today, **M** for month or **W** for week.

## On a monitor or TV

The layout responds to the window dimensions. Maximize the window to use the full height of a portrait monitor.

Use the monitor button or **⌘⇧D** to enter display mode. Dated notes and the side panel disappear. Event and deadline titles remain visible. Use **Esc** or move your pointer to the top right and choose **Exit display**.

For Chromecast, use Chrome on the same Wi-Fi network. Choose **⋮ → Cast, save, and share → Cast → Sources → Cast screen** and select the receiver. Follow [Google’s mirroring instructions](https://support.google.com/chromecast/answer/3228332?hl=en) for macOS permissions. This shares the entire selected screen, so other windows and notifications may appear. Stop casting before leaving display mode. The Mac must stay awake.

## Your data

Daymark saves a local JSON file at `~/Library/Application Support/Daymark/calendar.json`. Quit Daymark before copying or restoring this file. There is no cloud sync, external calendar integration or system reminders.

## Build from source

You need the Xcode command line tools (`xcode-select --install`). The app itself has no other dependencies.

| Command | Result |
|---|---|
| `./build.sh` | Builds `Daymark.app` in the project folder |
| `./build.sh --install` | Installs to `/Applications` and links `Daymark.app` to it. Later `./build.sh` runs update the installed app |
| `./build.sh --dmg` | Packages a universal `.build/Daymark_<version>_universal.dmg` and leaves the installed app alone |

Quit and reopen Daymark to load a new build. Your calendar is kept.

The Swift window in `Native/` hosts the plain HTML, CSS and JavaScript in `Web/`. You can open `Web/index.html` in a browser while developing. It uses separate browser storage.

## Tests

| Command | Checks |
|---|---|
| `npm test` | Calendar math and holiday dates. Needs only Node.js |
| `npm run test:native` | The Mac app saves and restores data, using an isolated calendar file |
| `npm run test:ui` | Workflows, monthly notes and the website in Chromium |
| `npm run previews` | Writes fresh screenshots to `.build/` |
| `npm run site` | Assembles the website in `.build/site/` |

The UI tests and previews use Playwright. Run `npm install` and `npx playwright install chromium` first.

## Release

1. Update both version values in `Native/Info.plist`, plus `package.json` and the download link in `docs/index.html`.
2. Run the tests, then `./build.sh --dmg`.
3. Create a GitHub release tagged `v<version>` and attach the `.dmg`.

Every push to `main` deploys the website: `docs/` is the landing page and `Web/` becomes the web app at `/app/`.

## License

[MIT](LICENSE)
