// Everything a plugin can use.
//
// Put this line above your function to get autocompletion:
//   /** @param {import('../../WavelyConfig/wavely').Wavely} wavely */
//   export default function (wavely) { … }
//
// When the plugin is turned off, Wavely removes what you added.
// If you started something else, stop it in `onStop`.
//
// Contents: Wavely · Ui · Actions · Theme · Page · Window · System · Track · Player · Sound · LyricsApi · Library · Downloads · Settings
//           Files · Storage · Plugins · Discord

import type { Part } from './parts'

export type Plugin = (wavely: Wavely) => void | (() => void) | Promise<void | (() => void)>

/** Something to display: text, an element… */
export type Node = any
/** A React component. Hooks work. */
export type Component<Props = {}> = (props: Props) => Node
/** SVG code, 24 × 24. You can copy one from https://lucide.dev */
export type Icon = string
/** Call it to remove what you added */
export type Off = () => void

export interface Wavely {
  /** Wavely version, like `1.3.7` */
  version: string
  /** Language of the app */
  language: 'en' | 'fr'
  /** Picks the text in the language of the app: `text({ en: 'Hello', fr: 'Bonjour' })` */
  text(words: { en: string; fr?: string }): string
  plugin: {
    id: string
    name: string
    version: string
    /** Link to a file of your plugin: `url('sounds/click.mp3')` */
    url(path: string): string
  }

  /** React. Use this one, not your own copy. */
  React: any
  /** Creates an element: `h('div', { className: 'box' }, 'Hello')` */
  h: (type: any, props?: any, ...children: any[]) => Node

  /** Buttons, pages, menus, windows, and changing any part of the app */
  ui: Ui
  /** Changes what the app does, just before it does it */
  actions: Actions
  /** Colors */
  theme: Theme
  /** The page on screen */
  page: Page
  /** The window of the app: size, place, always on top… */
  window: Window
  /** Outside the window: notifications, shortcuts that work everywhere, the icon near the clock */
  system: System
  /** What is playing */
  player: Player
  /** Effects, and drawings that move with the music */
  sound: Sound
  lyrics: LyricsApi
  /** Search, albums, playlists, liked tracks */
  library: Library
  downloads: Downloads
  /** The settings of Wavely */
  settings: Settings
  /** Opens and saves files the user chooses */
  files: Files
  /** Saves your data */
  storage: Storage
  /** Talks to other plugins */
  plugins: Plugins
  discord: Discord

  /** Calls a website. Needs the `network:<host>` permission, like `network:api.example.com`. The normal `fetch` is blocked. */
  fetch(url: string, request?: { method?: string; headers?: Record<string, string>; body?: string | Uint8Array }): Promise<Response>
  /** Opens a connection that stays open (WebSocket): `wss://`, or `ws://localhost`. Needs the `network:<host>` permission. */
  socket(url: string, options?: { protocols?: string[]; onOpen?: () => void; onMessage?: (data: string | Uint8Array) => void; onClose?: (why: string) => void }): Socket
  /** A picture of a website, as a link that `<img>` and covers can show. Needs the `network:<host>` permission. */
  picture(url: string): string
  /** Link to share a track. `null` if it is not on Tidal or YouTube. */
  share(track: Track): string | null
  /** Opens a page: `tidal`, `search?q=daft punk`, `settings`… */
  navigate(path: string): void

  /** Runs your function again and again. Stops with the plugin. */
  every(milliseconds: number, run: () => void): Off
  /** Runs your function once, later */
  after(milliseconds: number, run: () => void): Off
  /** Like `addEventListener`: `listen(window, 'keydown', (event) => …)` */
  listen(target: EventTarget, event: string, run: (event: any) => void, options?: AddEventListenerOptions): Off
  /** Runs your function when the plugin is turned off */
  onStop(undo: Off): void
}

export interface Socket {
  isOpen(): boolean
  send(data: string | Uint8Array): void
  close(): void
}

// ─── Interface ───

export interface Ui {
  /**
   * Adds a button.
   * `player`: bottom bar. `big-player`: full player. `lyrics`: lyrics view. `title-bar`: top of the window. `sidebar`: left menu.
   * `active` lights it up. Hooks work in it: `active: () => player.use((now) => now.shuffle)`
   */
  addButton(button: { where: 'player' | 'big-player' | 'lyrics' | 'title-bar' | 'sidebar'; icon: Icon; label: string; onClick: () => void; active?: () => boolean }): Off
  /**
   * Adds a page, with its link in the sidebar. `sidebar: false` hides the link.
   * `open({ id: '5' })` opens it, and your component gets `params.id`.
   */
  addPage(page: { id: string; title: string; icon: Icon; Component: Component<{ params: Record<string, string> }>; sidebar?: boolean }): { open(params?: Record<string, string>): void; remove: Off }
  /** Adds a section to the Tidal home page */
  addHomeSection(section: { title: string; Component: Component; where?: 'top' | 'bottom' }): Off
  /** Adds an entry to the right-click menu of tracks. `when` chooses which tracks have it. */
  addMenuItem(item: { on?: 'track'; icon: Icon; label: string; onClick: (track: Track) => void; when?: (track: Track) => boolean }): Off
  /** The same for albums, playlists, artists or mixes */
  addMenuItem(item: { on: 'album' | 'playlist' | 'artist' | 'mix'; icon: Icon; label: string; onClick: (collection: Collection) => void; when?: (collection: Collection) => boolean }): Off
  /** Adds a command to the Ctrl+K search */
  addCommand(command: { label: string; keywords?: string; run: () => void }): Off
  /** Adds a keyboard shortcut: `Ctrl+Shift+Y`, `Alt+1`, `B`… It wins over the one of Wavely. Ctrl+K can't be taken. */
  addShortcut(shortcut: { keys: string; label: string; run: () => void }): Off
  /** Adds a settings window to your plugin */
  addSettings(Component: Component): Off
  /**
   * Draws on top of the whole app, or `behind` it (a live wallpaper).
   * On top, to make something clickable, give it the style `pointerEvents: 'auto'`.
   */
  addOverlay(Component: Component, where?: 'front' | 'behind'): Off

  // Change any part of the app, by its name. To find a name: « Inspect the interface » in Ctrl+K. They need the `app` permission.

  /**
   * Draws a part of Wavely your way. `Original` is that part, and `props` is what it receives.
   * Keep it and add something: `ui.change('PlayerBar', ({ Original, props }) => h('div', null, h(Original, props), 'Hello'))`
   * Give it other props: `h(Original, { ...props, title: 'Hi' })`. Or don't draw it at all.
   * If your part breaks, Wavely shows the original again.
   */
  change(part: Part, Component: Component<{ Original: Component<any>; props: any }>): Off
  /** All the names `change` takes */
  parts(): string[]
  /**
   * Shows your page instead of one of Wavely: `tidal` (home), `tidal/album/:id`, `tidal/playlist/:uuid`, `search`, `settings`…
   * `h(Original)` draws the normal page.
   */
  replacePage(page: string, Component: Component<{ params: Record<string, string>; Original: Component }>): Off
  /** All the names `replacePage` takes */
  pages(): string[]
  /** Changes the screen shown when Wavely starts. It is used from the next start. */
  setSplash(splash: Splash): Promise<void>

  // Change any part of the app, with a CSS selector. Names to use: see GUIDE.md.

  /** Adds your component inside an element (`start`, `end`) or next to it (`before`, `after`) */
  mount(selector: string, Component: Component<{ element: Element }>, where?: 'start' | 'end' | 'before' | 'after'): Off
  /** Shows your component instead of an element */
  replace(selector: string, Component: Component<{ element: Element }>): Off
  /** Hides elements */
  hide(selector: string): Off
  /**
   * Changes words of the app: `replaceText({ Playlists: 'Mixtapes' })`. The whole text must match.
   * Or give a function. It gets each text, and returns the new one: `replaceText((text) => text.toUpperCase())`
   */
  replaceText(words: Record<string, string> | ((text: string) => string | void)): Off
  /** Adds CSS. Your `style.css` is already loaded for you. */
  addStyle(css: string): Off

  // Messages and windows

  /** Shows a small message */
  toast(text: string, options?: { kind?: 'info' | 'ok' | 'error'; detail?: string; cover?: string | null; icon?: Icon; button?: { label: string; onClick: () => void }; milliseconds?: number }): void
  /** Opens a window */
  open(title: string, Component: Component<{ close: () => void }>, options?: { width?: number }): { close(): void }
  /** Asks a question. `true` if the user says yes. */
  confirm(question: { title: string; text: string; yes: string; danger?: boolean }): Promise<boolean>
  /** Asks for a text. `null` if the user closes the window. `yes` is the button, `OK` if you give none. */
  prompt(question: { title: string; label: string; value?: string; placeholder?: string; yes?: string }): Promise<string | null>
  /** Opens a menu where the mouse is: `onContextMenu: (event) => ui.menu(event, [{ label: 'Hi', onClick }])` */
  menu(event: any, entries: MenuEntry[]): void
  /** Copies text or a picture, and shows a message. `done` is that message. */
  copy(what: string | Blob, done?: string): Promise<void>

  // Ready-made components, with the look of Wavely

  Button: Component<{ variant?: 'primary' | 'outline' | 'ghost' | 'danger'; icon?: Icon; disabled?: boolean; busy?: boolean; title?: string; onClick?: (event: any) => void; children?: Node }>
  IconButton: Component<{ icon: Icon; label: string; active?: boolean; disabled?: boolean; onClick?: (event: any) => void }>
  Icon: Component<{ icon: Icon; size?: number }>
  Toggle: Component<{ label: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }>
  CheckBox: Component<{ label: string; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }>
  Input: Component<{ label: string; value: string; onChange: (text: string) => void; placeholder?: string; type?: string; maxLength?: number; disabled?: boolean }>
  TextArea: Component<{ label: string; value: string; onChange: (text: string) => void; placeholder?: string; rows?: number; disabled?: boolean }>
  /** A search field. Escape clears it. */
  Search: Component<{ value: string; onChange: (text: string) => void; placeholder?: string }>
  Slider: Component<{ label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number; disabled?: boolean }>
  /** A few choices, side by side */
  Choice: Component<{ label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void }>
  /** Many choices, in a list that opens */
  Select: Component<{ label: string; value: string; options: Array<{ value: string; label: string }>; onChange: (value: string) => void; disabled?: boolean }>
  /** Colors look like `#ff0066` */
  ColorPicker: Component<{ value: string; onChange: (color: string) => void }>
  /** A progress bar. `value` goes from 0 to 1. */
  Progress: Component<{ value: number; label?: string }>
  /** A small label */
  Tag: Component<{ tone?: 'muted' | 'signal' | 'ok' | 'bad' | 'warn'; children?: Node }>
  /** A grey block to show while something loads. `height` is in pixels. */
  Loading: Component<{ rows?: number; height?: number }>
  /** What to show when there is nothing */
  Empty: Component<{ title: string; children?: Node; action?: Node }>
  /** Shows `**bold**`, lists and titles */
  Markdown: Component<{ text: string }>
  /** The big title of a page */
  Title: Component<{ title: string; actions?: Node; children?: Node }>
  /** A part of a page */
  Section: Component<{ title: string; count?: number; action?: Node; children?: Node }>
  /** A box with a title. Put `Row`s in it. */
  Group: Component<{ title: string; children?: Node }>
  /** A line with a label. `stacked` puts the content below the label. */
  Row: Component<{ label: string; hint?: Node; stacked?: boolean; children?: Node }>
  /** A cover picture */
  Cover: Component<{ src: string | null; alt: string; size?: number; round?: boolean }>
  /** Puts `Card`s in columns. `rows` shows only the first ones, with a button to see the rest. */
  Grid: Component<{ rows?: number; children?: Node }>
  /** A cover with its title, like the albums */
  Card: Component<{ title: string; detail?: string; cover: string | null; round?: boolean; onOpen: () => void; onPlay?: () => void; menu?: MenuEntry[] }>
  /** A list of tracks. Playing and the right-click menu already work. */
  Tracks: Component<{ tracks: Track[]; onPlay?: (index: number) => void; empty?: string }>
}

export type MenuEntry =
  | { label: string; icon?: Icon; onClick: () => void; on?: boolean; danger?: boolean; disabled?: boolean }
  /** Opens a second menu */
  | { label: string; icon?: Icon; items: MenuEntry[] }
  | 'line'

/** Each thing is optional. What you don't give stays like in Wavely. */
export interface Splash {
  /** A picture: `plugin.url('logo.svg')`, or a file. 1.5 MB at most. */
  image?: string | Blob
  /** In pixels */
  width?: number
  /** A sound. 1.5 MB at most. */
  sound?: string | Blob
  /** The word below the picture. Empty: nothing. */
  text?: string
  /** CSS colors. `background` can be a gradient. */
  background?: string
  color?: string
  /** How long it stays: from 300 to 10000 */
  milliseconds?: number
}

// ─── What the app does ───

export interface Actions {
  /**
   * Runs your function just before Wavely does something. Needs the `app` permission.
   * Return `false` to stop it, or what you want to change. Return nothing to let it happen.
   *   actions.before('play', ({ tracks }) => ({ tracks: tracks.filter((track) => track.duration < 600) }))
   *   actions.before('next', () => confirmed)
   * It must answer at once: no `async`.
   */
  before<Name extends keyof ActionValues>(name: Name, run: (value: ActionValues[Name]) => false | Partial<ActionValues[Name]> | void): Off
}

export interface ActionValues {
  /** Tracks start playing, from number `start` */
  play: { tracks: Track[]; start: number }
  /** Play or pause */
  toggle: {}
  /** `auto`: the track ended by itself */
  next: { auto: boolean }
  previous: {}
  seek: { seconds: number }
  /** From 0 to 1 */
  volume: { volume: number }
  /** Tracks are added to the queue */
  queue: { tracks: Track[]; where: 'next' | 'end' }
  /** A Tidal track is liked, or not any more */
  like: { id: string; liked: boolean }
  /** The download window is about to open */
  download: { tracks: Track[]; title: string }
  /** Another page is about to open */
  open: { path: string }
  /** A small message is about to show */
  message: { text: string; detail?: string; kind: 'info' | 'ok' | 'error' }
}

// ─── Theme and page ───

export interface Theme {
  now(): { mode: 'light' | 'dark'; accent: string }
  /** Same as `now`, for a component. It updates by itself. */
  use(): { mode: 'light' | 'dark'; accent: string }
  onChange(tell: (theme: { mode: 'light' | 'dark'; accent: string }) => void): Off
  /** Changes the main color, like `#ff0066`. Text stays readable. */
  setAccent(color: string): Off
  /** Changes CSS variables: `setVariables({ '--color-bg': '#000', '--radius-sm': '0' })` */
  setVariables(variables: Record<string, string>): Off
  /** The main color of a cover. `null` if it can't be read. */
  colorOf(cover: string | null): Promise<string | null>
  /** Same as `colorOf`, for a component */
  useColorOf(cover: string | null): string | null
}

export interface Page {
  /** Address of the page, like `tidal/album/123` */
  path(): string
  /** Same as `path`, for a component. It updates by itself. */
  use(): string
  onChange(tell: (path: string) => void): Off
  open(path: string): void
  back(): void
  forward(): void
  /** Opens or closes the full player */
  showBigPlayer(open: boolean): void
}

// ─── The window, and outside of it ───

/** Needs the `window` permission. Everything is put back when your plugin is turned off. */
export interface Window {
  now(): Promise<WindowState>
  /** Only give what changes: `window.set({ size: { width: 360, height: 120 }, onTop: true })` */
  set(change: {
    /** In pixels: 160 × 48 at least */
    size?: { width: number; height: number }
    position?: { x: number; y: number }
    center?: true
    /** Stays above the other apps */
    onTop?: boolean
    /** From 0.2 to 1 */
    opacity?: number
    resizable?: boolean
    title?: string
    /** On the taskbar button: from 0 to 1. `null` removes it. */
    progress?: number | null
    /** The taskbar button blinks */
    flash?: boolean
    fullscreen?: boolean
    maximized?: boolean
    /** `false` also brings the window to the front */
    minimized?: boolean
  }): Promise<WindowState>
  /** Runs your function when the window is moved to another size, or gets or loses the focus */
  onChange(tell: (now: WindowState) => void): Off
  /** Changes the icon of the app: `setIcon(plugin.url('icon.png'))` */
  setIcon(picture: string): Off
}

export interface WindowState {
  x: number
  y: number
  width: number
  height: number
  onTop: boolean
  fullscreen: boolean
  maximized: boolean
  minimized: boolean
  focused: boolean
}

/** Needs the `system` permission */
export interface System {
  /** Shows a notification, with the name of your plugin. 5 every 10 seconds at most. */
  notify(message: { title: string; text?: string; onClick?: () => void }): Promise<void>
  /** Adds an entry to the menu of the icon near the clock */
  addTrayItem(item: { label: string; run: () => void }): Off
  /** A keyboard shortcut that works even when another app is in front: `Ctrl+Alt+P` */
  addHotkey(shortcut: { keys: string; label: string; run: () => void }): Off
}

// ─── Music ───

export interface Track {
  /** `local` is a file on this computer. `plugin` comes from `player.addSource`. */
  source: 'tidal' | 'youtube' | 'local' | 'plugin'
  id: string
  title: string
  artists: string[]
  album: string | null
  cover: string | null
  /** In seconds */
  duration: number
}

/** An album, a playlist, an artist or a mix */
export interface Collection {
  kind: 'album' | 'playlist' | 'artist' | 'mix'
  id: string
  title: string
  cover: string | null
  /** Artist of the album, or owner of the playlist. `null` for the user's own playlists. */
  by: string | null
}

export interface Playing {
  track: Track | null
  playing: boolean
  loading: boolean
  /** In seconds */
  position: number
  /** In seconds */
  duration: number
  /** From 0 to 1 */
  volume: number
  shuffle: boolean
  repeat: 'off' | 'all' | 'one'
  /** Next tracks */
  upcoming: Track[]
}

/** `now`, `use`, `onChange` and `watch` need no permission. The rest needs the `player` permission. */
export interface Player {
  /** What is playing right now */
  now(): Playing
  /** Same as `now`, for a component. It updates by itself: `player.use((now) => now.track)` */
  use<T>(pick: (now: Playing) => T): T
  /** Runs your function on a new track, on play and on pause */
  onChange(tell: (now: Playing) => void): Off
  /** Runs your function when one thing changes: `player.watch((now) => now.volume, (volume) => …)` */
  watch<T>(pick: (now: Playing) => T, tell: (value: T, before: T) => void): Off

  /** Plays these tracks, from number `start`. Without tracks: resumes. */
  play(tracks?: Track[], start?: number): void
  pause(): void
  /** Play or pause */
  toggle(): void
  next(): void
  previous(): void
  /** Goes to a moment of the track, in seconds */
  seek(seconds: number): void
  /** From 0 to 1 */
  setVolume(volume: number): void
  toggleMute(): void
  setShuffle(on: boolean): void
  setRepeat(mode: 'off' | 'all' | 'one'): void
  /** From 0.5 to 2. 1 is normal. `keepPitch: false` also changes the voices (nightcore, slowed). Always 1 in a Wave. */
  setSpeed(speed: number, options?: { keepPitch?: boolean }): void

  addToQueue(tracks: Track[], where?: 'next' | 'end'): void
  // Next three: `index` is the place in `upcoming`. 0 is the next track.
  skipTo(index: number): void
  removeFromQueue(index: number): void
  playNext(index: number): void
  /** Removes all the next tracks */
  clearQueue(): void

  /**
   * Adds your own music: a radio, your server, files…
   * `stream` gives the sound of a track, from its `id`: a link (needs the `network:<host>` permission), or a file.
   * With `search`, your music also shows up on the search page.
   *   const radio = player.addSource({ id: 'radio', name: 'My radio', stream: (id) => `https://radio.example.com/${id}.mp3` })
   *   player.play([radio.track({ id: 'jazz', title: 'Jazz' })])
   * These tracks can't be downloaded, liked or sent to other people.
   */
  addSource(source: {
    /** Letters, digits, - and _ */
    id: string
    name: string
    icon?: Icon
    stream: (id: string) => string | Blob | Promise<string | Blob>
    search?: (text: string) => Track[] | Promise<Track[]>
  }): { track(about: { id: string; title: string; artists?: string[]; album?: string | null; cover?: string | null; duration?: number }): Track; remove: Off }
}

export interface Sound {
  /**
   * Reads the sound, to draw with it. Call the functions at each frame, and `stop` when you are done.
   * `bars`: how many values `frequencies` gives (32 to 4096, a power of 2).
   */
  listen(bars?: number): {
    /** Low sounds first, each from 0 to 255 */
    frequencies(): Uint8Array
    /** The wave, each from 0 to 255. Silence is 128. */
    wave(): Uint8Array
    /** From 0 to 1 */
    level(): number
    stop: Off
  }
  /**
   * Adds an effect to everything that plays. Needs the `sound` permission.
   * Connect `input` to your Web Audio nodes, and return the last one:
   * `addEffect((context, input) => input.connect(new StereoPannerNode(context, { pan: -1 })))`
   */
  addEffect(make: (context: AudioContext, input: AudioNode) => AudioNode): Off
  /** Sets the equalizer: 8 values from -12 to 12, low sounds first. Needs the `sound` permission. */
  setEqualizer(bands: number[]): Promise<void>
}

/** Needs the `lyrics` permission */
export interface LyricsApi {
  /** Lyrics of the current track, or of the one you give. `null` if there are none. */
  get(track?: Track): Promise<Lyrics | null>
  /** For a component: lyrics of the current track, and the number of the line being sung (-1: none) */
  use(): { lyrics: Lyrics | null; line: number }
  /** Shows your lyrics for this track, until Wavely is closed or your plugin turned off */
  set(track: Track, lyrics: Lyrics): void
  /**
   * Adds a place to find lyrics. Wavely asks it when it finds none itself, or before with `first`.
   * Return `null` if you have none. `name` is shown under the lyrics.
   */
  addSource(source: { name: string; first?: boolean; find: (track: Track) => Promise<Lyrics | null> }): Off
}

export interface Lyrics {
  /** What is timed: each word, each line, or nothing */
  sync: 'words' | 'lines' | 'none'
  /** Times are in seconds */
  lines: Array<{ start: number; end: number; text: string; words: Array<{ start: number; end: number; text: string }> | null }>
}

/** Reading needs the `library` permission. Changing needs `library-edit`. */
export interface Library {
  search(text: string, source?: 'tidal' | 'youtube'): Promise<{ tracks: Track[]; albums: Collection[]; artists: Collection[]; playlists: Collection[] }>
  /** Tracks of an album, a playlist or a mix. Best tracks of an artist. */
  tracks(collection: Pick<Collection, 'kind' | 'id'>): Promise<Track[]>
  /** Albums and singles of an artist */
  albumsOf(artistId: string): Promise<Collection[]>
  /** One Tidal track, from its number */
  track(id: string): Promise<Track>
  /** More about a Tidal track. `null` for the others. */
  details(track: Track): Promise<{ album: Collection | null; artists: Collection[]; explicit: boolean; quality: string; isrc: string | null } | null>
  /** Tracks that go well with this one */
  similar(track: Track): Promise<Track[]>
  liked(): Promise<Track[]>
  isLiked(track: Track): Promise<boolean>
  playlists(): Promise<Collection[]>
  albums(): Promise<Collection[]>
  artists(): Promise<Collection[]>
  /** Mixes and radios made for the user */
  mixes(): Promise<Collection[]>
  /** Opens its page */
  show(collection: Pick<Collection, 'kind' | 'id'>): void

  setLiked(track: Track, liked: boolean): Promise<void>
  createPlaylist(playlist: { title: string; description?: string; public?: boolean }, tracks?: Track[]): Promise<Collection>
  editPlaylist(id: string, change: { title?: string; description?: string; public?: boolean }): Promise<void>
  /** Any picture: Wavely cuts it to a square. `null` removes it. */
  setPlaylistCover(id: string, picture: Blob | null): Promise<void>
  /** Tracks that are already there are skipped. Returns how many were added. */
  addToPlaylist(id: string, tracks: Track[]): Promise<number>
  removeFromPlaylist(id: string, tracks: Track[]): Promise<void>
  /** Moves a track from one place to another. 0 is the first. */
  moveInPlaylist(id: string, from: number, to: number): Promise<void>
  /** The user is asked first */
  deletePlaylist(id: string): Promise<void>
}

export interface Download {
  id: string
  track: Track
  state: 'queued' | 'downloading' | 'converting' | 'done' | 'skipped' | 'error' | 'cancelled'
  /** From 0 to 1 */
  progress: number
  /** Like `FLAC`. `null` when not known yet. */
  format: string | null
}

/** Needs the `downloads` permission */
export interface Downloads {
  /** Opens the download window. The user chooses the format and the place. Give tracks of one source: all Tidal, or all YouTube. */
  start(tracks: Track[], title?: string): void
  list(): Download[]
  /** Same as `list`, for a component. It updates by itself. */
  use(): Download[]
  onChange(tell: (downloads: Download[]) => void): Off
  cancel(id: string): void
  retry(id: string): void
}

// ─── The rest ───

/** Needs the `settings` permission */
export interface Settings {
  now(): SettingsValues
  /** Same as `now`, for a component. It updates by itself. */
  use(): SettingsValues
  onChange(tell: (settings: SettingsValues) => void): Off
  /** Only give what changes: `set({ playback: { crossfade: 5 } })` */
  set(change: { [K in keyof SettingsValues]?: SettingsValues[K] extends object ? Partial<SettingsValues[K]> : SettingsValues[K] }): Promise<void>
}

export interface SettingsValues {
  appearance: { accent: string; mode: 'light' | 'dark' | 'system' }
  /** `crossfade` is in seconds, from 0 to 12 */
  playback: { automix: boolean; crossfade: number }
  /** Keeps playing similar tracks at the end */
  autoplay: boolean
  /** Shows the playlists in the sidebar */
  sidebar: { playlists: boolean }
  /** When Wavely starts */
  launch: { animation: boolean; sound: boolean }
  /** Sound quality of Tidal */
  tidal: { quality: 'LOSSLESS' | 'HIGH' | 'LOW' }
  /** Changing it reloads the app */
  language: 'system' | 'en' | 'fr'
  /** `custom` is used when `preset` is `custom`: 8 values from -12 to 12 */
  equalizer: { preset: 'default' | 'bass' | 'club' | 'rock' | 'vocal' | 'acoustic' | 'custom'; custom: number[] }
  /** Sources that are turned on. One has to stay on. */
  sources: { tidal: boolean; youtube: boolean }
  /** Blocks the ads of the YouTube page */
  youtube: { adblock: boolean }
  /** Volume of downloads: as it is, written in the file, or made the same for all */
  loudness: 'off' | 'tags' | 'apply'
  /** Name of the downloaded files, with {artist} {albumArtist} {album} {year} {track} {disc} {title} */
  pathTemplate: string
  /** Downloads at the same time, from 1 to 8 */
  concurrency: number
  /** Puts the cover in the files */
  embedCover: boolean
  /** Writes a .m3u8 file for playlists */
  writePlaylists: boolean
  /** Closing the window keeps Wavely near the clock */
  system: { closeToTray: boolean }
}

export interface Files {
  /** The user chooses files. Empty if they choose none. `accept` is like `.json` or `image/*`. */
  pick(options?: { accept?: string; multiple?: boolean }): Promise<File[]>
  /** The user chooses where to save it */
  save(name: string, content: string | Blob | Uint8Array): void
}

/** Saves data on this computer: text, numbers, lists, objects. 1 MB at most. */
export interface Storage {
  /** `otherwise` is returned when nothing is saved */
  get<T>(key: string, otherwise: T): T
  set(key: string, value: unknown): void
  remove(key: string): void
  keys(): string[]
  clear(): void
  /** Like `React.useState`, but saved */
  use<T>(key: string, otherwise: T): [T, (value: T) => void]
  onChange(tell: () => void): Off
}

export interface Plugins {
  /** Plugins that are running */
  list(): Array<{ id: string; name: string; version: string }>
  /** Gives something to other plugins: functions, data… */
  share(value: unknown): Off
  /** What another plugin shares, from its name. `null` if it is off. */
  get(name: string): any
  /** Sends a message to all plugins */
  send(message: string, data?: unknown): void
  /** Runs your function when a plugin sends this message */
  on(message: string, tell: (data: any, from: string) => void): Off
}

/** Needs the `discord` permission */
export interface Discord {
  /**
   * Changes the Discord card. Your function runs each time the music changes.
   * Return a card, `null` to show nothing, or `undefined` to keep the normal card.
   * If the user turned Discord off in Wavely, nothing is shown.
   */
  customize(make: (now: Playing) => DiscordCard | null | undefined): { refresh(): void; stop: Off }
}

export interface DiscordCard {
  /** ID of your Discord app (discord.com/developers). Its name becomes the title of the card. */
  appId?: string
  type?: 'playing' | 'listening' | 'watching' | 'competing'
  /** Text shown in the member list: the app name, the first line (`details`) or the second (`state`) */
  show?: 'name' | 'state' | 'details'
  /** First line */
  details?: string
  detailsUrl?: string
  /** Second line */
  state?: string
  stateUrl?: string
  /** An https link, or the name of a picture in your Discord app */
  largeImage?: string
  largeText?: string
  smallImage?: string
  smallText?: string
  /** Times, like `Date.now()`. Give both for a progress bar. */
  start?: number
  end?: number
  /** 2 at most. You don't see them on your own profile, others do. */
  buttons?: Array<{ label: string; url: string }>
}
