const ICON = '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2M12 13h6M12 17h4"/>'

/** 83.456 → 01:23.45 */
function time(seconds) {
  const hundredths = Math.max(0, Math.floor(seconds * 100))
  const two = (n) => String(n).padStart(2, '0')
  return `${two(Math.floor(hundredths / 6000))}:${two(Math.floor(hundredths / 100) % 60)}.${two(hundredths % 100)}`
}

/** @param {import('../../WavelyConfig/wavely').Wavely} wavely */
export default function (wavely) {
  const { ui, lyrics, player, storage, h } = wavely

  function write(track, { sync, lines }) {
    const timed = storage.get('times', false) && sync !== 'none'
    const text = lines.map((line) => (timed ? `[${time(line.start)}]${line.text}` : line.text)).join('\n').trim()
    if (!storage.get('header', true)) return text
    const artists = track.artists.join(', ')
    return timed ? `[ti:${track.title}]\n[ar:${artists}]\n${text}` : `${track.title} - ${artists}\n\n${text}`
  }

  async function copy(track) {
    if (!track) return ui.toast('Nothing is playing')
    const found = await lyrics.get(track).catch(() => undefined)
    if (found === undefined) return ui.toast(track.title, { kind: 'error', detail: 'Lyrics can’t be reached right now' })
    if (!found?.lines.length) return ui.toast(track.title, { detail: 'No lyrics for this track' })
    await ui.copy(write(track, found), 'Lyrics copied')
  }
  const copyCurrent = () => copy(player.now().track)

  ui.addButton({ where: 'lyrics', icon: ICON, label: 'Copy the lyrics', onClick: copyCurrent })
  ui.addMenuItem({ icon: ICON, label: 'Copy the lyrics', onClick: copy })
  ui.addCommand({ label: 'Copy the lyrics of this track', keywords: 'text words lrc karaoke', run: copyCurrent })

  ui.addSettings(function Settings() {
    const [header, setHeader] = storage.use('header', true)
    const [times, setTimes] = storage.use('times', false)
    return h(
      ui.Group,
      { title: 'What is copied' },
      h(ui.Row, { label: 'Title and artists', hint: 'Before the lyrics' }, h(ui.Toggle, { label: 'Title and artists', checked: header, onChange: setHeader })),
      h(ui.Row, { label: 'Times', hint: 'As in .lrc files, when the lyrics have them' }, h(ui.Toggle, { label: 'Times', checked: times, onChange: setTimes }))
    )
  })
}
