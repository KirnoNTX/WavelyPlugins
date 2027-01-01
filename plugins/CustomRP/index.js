import { cardOf, DEFAULTS, LOGO, PRESETS, WORDS } from './card.js'

/** While someone types, Discord isn't told each letter. */
const SETTLED = 800

/** @type {import('../../WavelyConfig/wavely').Playing} */
const SAMPLE = {
  track: { source: 'tidal', id: '1', title: 'Midnight Drive', artists: ['Nova Lights', 'Aurora'], album: 'City Glow', cover: null, duration: 214 },
  playing: true,
  loading: false,
  position: 72,
  duration: 214,
  volume: 1,
  shuffle: false,
  repeat: 'off',
  upcoming: []
}

const VERBS = { playing: 'Playing', listening: 'Listening to', watching: 'Watching', competing: 'Competing in' }

/** @param {import('../../WavelyConfig/wavely').Wavely} wavely */
export default function (wavely) {
  const { ui, player, storage, share, discord, onStop, h, React } = wavely

  const settings = () => storage.get('card', {})
  const card = discord.customize((now) => cardOf(now, settings(), share))

  let timer
  storage.onChange(() => {
    clearTimeout(timer)
    timer = setTimeout(card.refresh, SETTLED)
  })
  onStop(() => clearTimeout(timer))

  // ─── Settings ───

  function Picture({ src, size, style }) {
    const [broken, setBroken] = React.useState(false)
    React.useEffect(() => setBroken(false), [src])
    if (!src) return null
    const box = { width: size, height: size, flexShrink: 0, objectFit: 'cover', background: '#4e5058', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 11, ...style }
    // The name of a picture of your own application: only Discord knows it.
    if (broken || !src.startsWith('https://')) return h('span', { style: box, title: src }, size > 30 ? 'Picture' : '')
    // Wavely only shows pictures of its own music services, and those of a plugin: here, a copy of its logo.
    return h('img', { src: src === LOGO ? wavely.plugin.url('logo.png') : src, alt: '', style: box, onError: () => setBroken(true) })
  }

  const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

  /** What others see. The colours are those of Discord, whatever the theme of Wavely. */
  function Preview({ value }) {
    const [, tick] = React.useState(0)
    React.useEffect(() => {
      const every = setInterval(() => tick((n) => n + 1), 1000)
      return () => clearInterval(every)
    }, [])
    const now = player.now()
    const shown = cardOf(now.track ? now : SAMPLE, value, share)
    const line = (text, style) => text && h('p', { className: 'truncate', style: { fontSize: 14, lineHeight: '18px', ...style } }, text)
    const at = Date.now()
    const done = shown?.start && shown.end ? Math.min(1, Math.max(0, (at - shown.start) / (shown.end - shown.start))) : null
    return h(
      'div',
      { style: { background: '#232428', color: '#f2f3f5', borderRadius: 8, padding: 16, maxWidth: 360, border: '1px solid #3f4147' } },
      shown
        ? [
            h('p', { key: 'type', style: { fontSize: 12, fontWeight: 600, marginBottom: 10 } }, `${VERBS[shown.type]} ${shown.appId ? 'your application' : 'Wavely'}`),
            h(
              'div',
              { key: 'card', style: { display: 'flex', gap: 12, alignItems: 'center' } },
              shown.largeImage &&
                h(
                  'span',
                  { style: { position: 'relative', flexShrink: 0 }, title: shown.largeText },
                  h(Picture, { src: shown.largeImage, size: 72, style: { borderRadius: 8 } }),
                  shown.smallImage && h('span', { title: shown.smallText, style: { position: 'absolute', right: -5, bottom: -5, border: '3px solid #232428', borderRadius: '50%' } }, h(Picture, { src: shown.smallImage, size: 22, style: { borderRadius: '50%' } }))
                ),
              h(
                'div',
                { style: { minWidth: 0, flex: 1 } },
                line(shown.details, { fontWeight: 600 }),
                line(shown.state),
                line(shown.type === 'listening' && shown.largeText),
                done !== null
                  ? h(
                      'div',
                      { style: { display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 12 } },
                      clock(at - shown.start),
                      h('span', { style: { flex: 1, height: 4, borderRadius: 2, background: '#4e5058' } }, h('span', { style: { display: 'block', height: '100%', borderRadius: 2, width: `${done * 100}%`, background: '#fff' } })),
                      clock(shown.end - shown.start)
                    )
                  : line((shown.start && `${clock(at - shown.start)} elapsed`) || (shown.end && `${clock(Math.max(0, shown.end - at))} left`), { color: '#57f287', fontSize: 12 })
              )
            ),
            ...(shown.buttons ?? []).map((b, i) => h('p', { key: i, className: 'truncate', title: b.url, style: { marginTop: i ? 8 : 14, padding: '7px 12px', borderRadius: 4, background: '#4e5058', fontSize: 14, fontWeight: 500, textAlign: 'center' } }, b.label))
          ]
        : h('p', { style: { fontSize: 14, color: '#b5bac1' } }, 'Nothing is shown')
    )
  }

  ui.addSettings(function Settings() {
    const [saved, save] = storage.use('card', {})
    const value = { ...DEFAULTS, ...saved }
    const set = (key) => (next) => save({ ...saved, [key]: next })
    const text = (key, label, placeholder) => h(ui.Input, { label, value: value[key], onChange: set(key), ...(placeholder && { placeholder }) })
    const line = (label, key, url, hint) =>
      h(ui.Row, { label, stacked: true, ...(hint && { hint }) }, h('div', { style: { display: 'grid', gap: 8 } }, text(key, label, 'Empty: not shown'), url && text(url, `${label}: link`, 'Link when it is clicked (optional)')))
    const choice = (label, key, options, hint) => h(ui.Row, { label, stacked: true, ...(hint && { hint }) }, h(ui.Choice, { label, value: value[key], options: Object.entries(options).map(([v, l]) => ({ value: v, label: l })), onChange: set(key) }))

    return h(
      'div',
      null,
      h('div', { style: { position: 'sticky', top: -12, zIndex: 1, paddingBlock: '12px 20px', background: 'var(--pop)' } }, h(Preview, { value })),
      h(
        ui.Group,
        { title: 'Start from' },
        h(
          ui.Row,
          { label: 'A ready-made card', hint: 'Replaces everything below, except your application', stacked: true },
          h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8 } }, ...Object.entries(PRESETS).map(([name, preset]) => h(ui.Button, { key: name, onClick: () => save({ ...DEFAULTS, ...preset, appId: value.appId }) }, name)))
        ),
        h(ui.Row, { label: 'Words you can use anywhere', hint: WORDS.map((w) => `{${w}}`).join('  ') })
      ),
      h(
        ui.Group,
        { title: 'Text' },
        line('First line', 'details', 'detailsUrl'),
        line('Second line', 'state', 'stateUrl'),
        choice('In the list of members', 'show', { name: 'Name', details: 'First line', state: 'Second line' })
      ),
      h(
        ui.Group,
        { title: 'Pictures' },
        h(ui.Row, { label: 'Large', hint: '{cover}, an https address, or the name of a picture of your application', stacked: true }, h('div', { style: { display: 'grid', gap: 8 } }, text('largeImage', 'Large picture', 'Empty: not shown'), text('largeText', 'Large picture: text', 'Text under the mouse'))),
        h(ui.Row, { label: 'Small', stacked: true }, h('div', { style: { display: 'grid', gap: 8 } }, text('smallImage', 'Small picture', 'Empty: not shown'), text('smallText', 'Small picture: text', 'Text under the mouse')))
      ),
      h(ui.Group, { title: 'Time' }, choice('What the clock shows', 'time', { bar: 'Progress', elapsed: 'Elapsed', left: 'Left', none: 'Nothing' })),
      h(
        ui.Group,
        { title: 'Buttons' },
        ...[1, 2].map((n) => h(ui.Row, { key: n, label: n === 1 ? 'First button' : 'Second button', stacked: true, ...(n === 1 && { hint: 'Discord shows them to others, never to yourself' }) }, h('div', { style: { display: 'grid', gap: 8 } }, text(`button${n}`, `Button ${n}`, 'Empty: no button'), text(`url${n}`, `Button ${n}: link`, 'https://'))))
      ),
      h(
        ui.Group,
        { title: 'When the music stops' },
        choice('In pause', 'paused', { hide: 'Hide the card', show: 'Keep it' }),
        value.paused === 'show' && h(ui.Row, { label: 'Second line in pause', stacked: true }, text('pausedState', 'Second line in pause', 'Empty: the usual one')),
        choice('With nothing to play', 'idle', { hide: 'Hide the card', show: 'Show a text' }),
        value.idle === 'show' && h(ui.Row, { label: 'Text', stacked: true }, h('div', { style: { display: 'grid', gap: 8 } }, text('idleDetails', 'Text: first line'), text('idleState', 'Text: second line')))
      ),
      h(
        ui.Group,
        { title: 'Your own application' },
        choice('It says', 'type', VERBS),
        h(ui.Row, { label: 'Application ID', hint: 'Its name replaces “Wavely” at the top. Create one at discord.com/developers, and paste its ID here.', stacked: true }, text('appId', 'Application ID', 'Empty: Wavely'))
      )
    )
  })
}
