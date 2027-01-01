// From what the user wrote to the card Discord shows.

export const LOGO = 'https://listen.wavely.art/icon-512.png'

/** Every setting, and what it is at first: close to the usual card of Wavely */
export const DEFAULTS = {
  appId: '',
  type: 'listening',
  show: 'details',
  details: '{title}',
  detailsUrl: '{link}',
  state: '{artists}',
  stateUrl: '',
  largeImage: '{cover}',
  largeText: '{album}',
  smallImage: LOGO,
  smallText: 'Wavely',
  time: 'bar',
  button1: 'Listen on Wavely',
  url1: '{link}',
  button2: 'Discover Wavely',
  url2: 'https://wavely.art',
  paused: 'hide',
  pausedState: 'Paused',
  idle: 'hide',
  idleDetails: 'Choosing the next track',
  idleState: ''
}

export const PRESETS = {
  Classic: {},
  Minimal: { details: '{title} - {artists}', detailsUrl: '', state: '', largeText: '', smallImage: '', smallText: '', time: 'none', button1: '', url1: '', button2: '', url2: '' },
  Detailed: { state: 'by {artists}', largeText: '{album} ({duration})', smallText: 'Next: {next}', paused: 'show', idle: 'show' }
}

export const WORDS = ['title', 'artist', 'artists', 'album', 'cover', 'link', 'duration', 'source', 'next']

const SOURCES = { tidal: 'Tidal', youtube: 'YouTube', local: 'My files' }
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

function wordsOf({ track, duration, upcoming }, share) {
  const [next] = upcoming
  return {
    title: track.title,
    artist: track.artists[0] ?? '',
    artists: track.artists.join(', '),
    album: track.album ?? '',
    // Only pictures that are online: those of your files stay on your computer.
    cover: track.cover?.startsWith('https://') ? track.cover : LOGO,
    link: share(track) ?? '',
    duration: duration || track.duration ? clock(duration || track.duration) : '',
    source: SOURCES[track.source] ?? '',
    next: next ? `${next.title} - ${next.artists.join(', ')}` : ''
  }
}

/** `{title}` becomes the title. What is left of `()` or `-` around an empty word goes with it. */
export function fill(text, words) {
  const filled = text.replace(/\{(\w+)\}/g, (all, name) => (Object.hasOwn(words, name) ? words[name] : all))
  return filled === text ? text.trim() : filled.replace(/\(\s*\)|\[\s*\]/g, '').replace(/^[\s\-–·|,:]+|[\s\-–·|,:]+$/g, '').trim()
}

/**
 * `now`: what Wavely says is playing. Null: nothing is shown.
 * @param {import('../../WavelyConfig/wavely').Playing} now
 * @returns {import('../../WavelyConfig/wavely').DiscordCard | null}
 */
export function cardOf(now, settings, share) {
  const s = { ...DEFAULTS, ...settings }
  const base = { appId: s.appId.trim(), type: s.type, show: s.show }
  if (!now.track) return s.idle === 'show' ? { ...base, details: s.idleDetails, state: s.idleState, largeImage: LOGO } : null
  const playing = now.playing || now.loading
  if (!playing && s.paused === 'hide') return null

  const words = wordsOf(now, share)
  const put = (key) => fill(s[key], words)
  const start = Date.now() - now.position * 1000
  const length = now.duration || now.track.duration
  const end = length ? start + length * 1000 : undefined
  const times = { bar: { start, end }, elapsed: { start }, left: { end }, none: {} }
  return {
    ...base,
    details: put('details'),
    detailsUrl: put('detailsUrl'),
    state: playing ? put('state') : fill(s.pausedState, words) || put('state'),
    stateUrl: put('stateUrl'),
    largeImage: put('largeImage'),
    largeText: put('largeText'),
    smallImage: put('smallImage'),
    smallText: put('smallText'),
    // In pause, a clock would go on by itself.
    ...(playing && times[s.time]),
    buttons: [1, 2].map((n) => ({ label: put(`button${n}`), url: put(`url${n}`) })).filter((b) => b.label && /^https?:\/\//.test(b.url))
  }
}
