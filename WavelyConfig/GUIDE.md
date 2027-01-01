# Guide for plugin authors

To install a plugin or make your first one, start with the [README](../README.md). Every function is in [`wavely.d.ts`](wavely.d.ts), with a comment.

[What a plugin can do](#what-a-plugin-can-do) · [Permissions](#permissions) · [Changing the app](#changing-the-app) · [Changing what it does](#changing-what-it-does) · [Your own music](#your-own-music) · [Window and desktop](#window-and-desktop) · [Themes](#themes) · [Debugging](#debugging) · [Limits](#limits)

## What a plugin can do

`index.js` exports a function. Wavely calls it with one object, which contains:

| | |
| --- | --- |
| `ui` | Buttons, pages, sections on the home page, menu entries, commands, keyboard shortcuts, settings, windows, messages. Redraws, replaces or hides any part of the app, its pages, its words and its launch screen. Ready-made `Button`, `Slider`, `Tracks`… |
| `actions` | Changes or stops what the app is about to do: play, skip, like, open a page… |
| `theme` | The main color, the CSS variables, the color of a cover |
| `page` | The page on screen, and going to another |
| `player` | What is playing and what comes next, and control over it, speed included. Adds your own music. |
| `sound` | Drawings that move with the music, effects, equalizer |
| `lyrics` | Reads the lyrics, adds yours or a new place to find them |
| `library` | Search, albums, artists, mixes, liked tracks, playlists |
| `downloads` | Starts downloads and follows them |
| `settings` | The settings of Wavely |
| `window` | Size, place, always on top, opacity, icon |
| `system` | Notifications, shortcuts that work everywhere, entries near the clock |
| `discord` | The card on the Discord profile |
| `files` | Opens and saves files the user chooses |
| `storage` | Keeps your data on this computer |
| `plugins` | Talks to the other plugins |
| `fetch`, `socket`, `picture` | Ask the internet, stay connected to it, show its pictures |
| `every`, `after`, `listen` | Timers and events that stop with the plugin |
| `React`, `h` | Components with hooks, without JSX: `h('p', null, 'Hello')` |

What you add with these goes away by itself when the plugin is turned off. If you started something else, stop it in `onStop`, or return a function from `index.js`.

## Permissions

List them in `plugin.json`. They are shown before installing. Without the right one, the call throws an error that says what to add.

| Permission | Needed to |
| --- | --- |
| `app` | Redraw a part of the app, replace a page or the launch screen, change what the app does |
| `player` | Play, pause, skip, seek, change the volume, the speed or the queue, add your own music. Reading is free. |
| `sound` | Add an effect, change the equalizer. Drawing with the sound is free. |
| `lyrics` | Read lyrics and add some |
| `library` | Search, and read the albums, artists, playlists and liked tracks |
| `library-edit` | Like tracks, create and change playlists |
| `downloads` | Start, follow and cancel downloads |
| `settings` | Read and change the settings |
| `window` | Change the window and the icon of the app |
| `system` | Show notifications, add shortcuts that work everywhere and entries near the clock |
| `discord` | Change the Discord card |
| `network:api.example.com` | Reach this host with `fetch`, `socket`, `picture` and `addSource`. `network:*.example.com` covers its subdomains, `network:localhost:8080` a program on this computer. |

Everything that isn't about security or someone's private data is open. What stays closed:

- the account, its e-mail, passwords and keys, and the linked accounts;
- friends, what they listen to, and Waves;
- the files of the computer, except those the user chooses;
- installing plugins and updates, and the page where plugins are turned off.

Please don't look for a way around it.

## Changing the app

**To find the name of something**, turn on **Developer tools** in **Settings › About**, then press **Ctrl+K** and run **Inspect the interface**. Point at anything: Wavely shows its names, and a click copies one.

There are three ways, from the strongest to the simplest.

### Redraw a part

Wavely is made of about 230 parts. [`parts.d.ts`](parts.d.ts) lists them, and your editor completes their names. `ui.change` draws one your way. `Original` is the part as it was, and `props` is what it receives.

```js
export default function ({ ui, player, h }) {
  // Keep it, and add a line above
  ui.change('PlayerBar', ({ Original, props }) => {
    const title = player.use((now) => now.track?.title)
    return h('div', null, h('p', null, title), h(Original, props))
  })
  // Draw something else
  ui.change('Cover', ({ props }) => h('img', { src: props.src, className: props.className, style: { borderRadius: '50%' } }))
}
```

If your part breaks, Wavely shows the original again. Names and `props` follow the code of Wavely, so they may change in a new version: test your plugin again after an update.

### Replace a page

```js
ui.replacePage('tidal', ({ Original }) => h('div', null, h('h1', null, 'My home'), h(Original)))
ui.replacePage('tidal/album/:id', ({ params }) => h('p', null, `Album ${params.id}`))
```

`ui.pages()` gives all the names: `tidal` (home), `tidal/favorites`, `tidal/playlists`, `tidal/playlist/:uuid`, `tidal/albums`, `tidal/album/:id`, `tidal/artists`, `tidal/artist/:id`, `tidal/track/:id`, `tidal/mixes`, `tidal/mix/:id`, `search`, `settings`, `downloads`, `youtube`…

### Use a selector

`ui.mount`, `ui.replace` and `ui.hide` take a CSS selector, and need no permission. These names stay the same from one version to the next, in code as in CSS: `[data-ui="player"]`.

| | |
| --- | --- |
| Window | `title-bar` `breadcrumb` `search` `window-controls` `backdrop` `wallpaper` `overlays` |
| Left menu | `sidebar` `logo` `nav-group` `nav-link` `status` |
| Page | `page` `home-header` `page-header` `hero` `section` `group` `row` |
| Music | `card` `cover` `track` |
| Player | `player` `now-playing` `play-button` `seek` `volume` `big-player` `lyrics` `lyrics-line` `queue` `queue-header` |
| On top | `modal` `palette` `popover` `menu` `menu-item` `toast` |
| Controls | `button` `icon-button` `toggle` `choice` `tag` |

Other classes may change from one version to the next.

```js
export default function ({ ui, h }) {
  ui.hide('[data-ui="volume"]')
  ui.replaceText({ Playlists: 'Mixtapes' })
  ui.mount('[data-ui="sidebar"]', () => h('p', null, 'Hello'))
}
```

## Changing what it does

`actions.before` runs just before Wavely does something, whoever asked for it. Return `false` to stop it, or what you want to change.

```js
// Never louder than 60 %
actions.before('volume', ({ volume }) => ({ volume: Math.min(volume, 0.6) }))
// Skip long tracks
actions.before('play', ({ tracks }) => ({ tracks: tracks.filter((track) => track.duration < 600) }))
// Open your page instead of the settings
actions.before('open', ({ path }) => (path === 'settings' ? { path: 'search?q=' } : undefined))
```

The actions: `play` `toggle` `next` `previous` `seek` `volume` `queue` `like` `download` `open` `message`. Your function must answer at once: it can't be `async`.

## Your own music

`player.addSource` adds a radio, your server, or files. The tracks play like the others, with the queue, the effects and the lyrics. With `search`, they are on the search page too.

```js
const radio = player.addSource({
  id: 'radio',
  name: 'My radio',
  stream: (id) => `https://radio.example.com/${id}.mp3`,
  search: async (text) => (await (await wavely.fetch(`https://radio.example.com/search?q=${text}`)).json()).map(radio.track)
})
player.play([radio.track({ id: 'jazz', title: 'Jazz all day' })])
```

This one needs `player` and `network:radio.example.com`. `stream` can also return a file (a `Blob`).

## Window and desktop

```js
// A tiny player that stays on top
await wavely.window.set({ size: { width: 420, height: 120 }, onTop: true })
// Works even when another app is in front
system.addHotkey({ keys: 'Ctrl+Alt+P', label: 'Pause', run: player.toggle })
system.notify({ title: 'Hello', onClick: () => page.open('tidal') })
```

The window goes back to how it was when your plugin is turned off.

`ui.setSplash({ image: plugin.url('logo.svg'), text: 'My app', background: '#000' })` changes the screen shown when Wavely starts.

## Themes

Your `style.css` is read after Wavely's and wins over its utility classes. A plugin can be only that file.

```css
:root {
  --color-signal: #f06 !important; /* the main color: it needs !important */
  --color-bg: #000;
  --radius-sm: 0;
}
[data-ui="player"] {
  border: 2px solid var(--color-signal);
}
```

- **Variables**: `--color-bg`, `--color-surface`, `--color-text`, `--color-muted`, `--color-line`, `--color-signal`, `--color-on-signal` (text on the main color), `--radius-sm`, `--font-sans`…
- **Materials**: `.glass`, `.pop`, `.card`, `.backdrop`
- **Light or dark**: `[data-theme="light"]` and `[data-theme="dark"]`, on the page itself

## Debugging

- Add your folder in **Plugins**: it reloads each time you save, and errors show under its name.
- **Ctrl+K › Open the console** shows your `console.log`, and lets you look at the page. It is there as soon as you have added a folder, or turned on **Developer tools** in **Settings › About**.

## Limits

- 5 MB and 200 files per plugin.
- No Node, no `eval`, no script from another site: put your libraries in your folder and import them, `import { qr } from './qr.js'`.
- Pictures, fonts and sounds come from your folder too: `wavely.plugin.url('logo.png')`.
- Never bring your own React, hooks would break: use `wavely.React`.
- Plugins start once someone is signed in. They can't change the sign-in screen.
- The name of the folder has letters, digits, `-` and `_`, and starts with a letter.
