import { qr } from './qr.js'

const ICON = '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3M21 21v.01M12 7v3a2 2 0 0 1-2 2H7M3 12h.01M12 3h.01M12 16v.01M16 12h1M21 12v.01M12 21v-1"/>'
/** Around the code, in squares: cameras need it */
const QUIET = 4

/** One path for all the squares: no thin line shows between them. */
const pathOf = (grid) => grid.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x + QUIET} ${y + QUIET}h1v1h-1z`] : []))).join('')

/** The code with the track under it, to send or to print */
function picture(grid, track) {
  const WIDTH = 1000
  const FOOT = 150
  const canvas = Object.assign(document.createElement('canvas'), { width: WIDTH, height: WIDTH + FOOT })
  const draw = canvas.getContext('2d')
  draw.fillStyle = '#fff'
  draw.fillRect(0, 0, canvas.width, canvas.height)
  draw.fillStyle = '#000'
  const size = Math.floor(WIDTH / (grid.length + QUIET * 2))
  const start = Math.round((WIDTH - size * grid.length) / 2)
  grid.forEach((row, y) => row.forEach((dark, x) => dark && draw.fillRect(start + x * size, start + y * size, size, size)))
  draw.textAlign = 'center'
  draw.font = '600 46px system-ui, sans-serif'
  draw.fillText(track.title, WIDTH / 2, WIDTH + 10, WIDTH - 120)
  draw.fillStyle = '#555'
  draw.font = '400 36px system-ui, sans-serif'
  draw.fillText(track.artists.join(', '), WIDTH / 2, WIDTH + 66, WIDTH - 120)
  return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('This picture can’t be made'))), 'image/png'))
}

/** @param {import('../../WavelyConfig/wavely').Wavely} wavely */
export default function (wavely) {
  const { ui, player, share, h } = wavely

  function show(track) {
    if (!track) return ui.toast('Nothing is playing')
    const link = share(track)
    if (!link) return ui.toast(track.title, { detail: 'This file is only on your computer: it has no link' })
    const grid = qr(link)
    const side = grid.length + QUIET * 2

    const copyPicture = async () => {
      // Given as a promise: the clipboard only opens during the click.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': picture(grid, track) })])
      ui.toast('Picture copied', { kind: 'ok' })
    }

    ui.open(
      'Scan to listen',
      () =>
        h(
          'div',
          { style: { display: 'grid', justifyItems: 'center', gap: 20 } },
          h(
            'svg',
            { viewBox: `0 0 ${side} ${side}`, role: 'img', 'aria-label': `QR code of ${link}`, style: { width: 'min(300px, 100%)', background: '#fff', borderRadius: 'var(--radius-sm)' } },
            h('path', { d: pathOf(grid), fill: '#000' })
          ),
          h(
            'div',
            { style: { display: 'flex', alignItems: 'center', gap: 12, maxWidth: '100%' } },
            h(ui.Cover, { src: track.cover, alt: '', size: 44 }),
            h(
              'div',
              { style: { minWidth: 0 } },
              h('p', { className: 'truncate text-body font-medium' }, track.title),
              h('p', { className: 'truncate text-sub text-muted' }, track.artists.join(', '))
            )
          ),
          h(
            'div',
            { style: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 } },
            h(ui.Button, { variant: 'primary', onClick: () => copyPicture().catch((err) => ui.toast('This picture can’t be copied', { kind: 'error', detail: err.message })) }, 'Copy the picture'),
            h(ui.Button, { onClick: () => ui.copy(link, 'Link copied') }, 'Copy the link')
          )
        ),
      { width: 420 }
    )
  }
  const showCurrent = () => show(player.now().track)

  ui.addButton({ where: 'player', icon: ICON, label: 'Share with a QR code', onClick: showCurrent })
  ui.addButton({ where: 'big-player', icon: ICON, label: 'Share with a QR code', onClick: showCurrent })
  ui.addMenuItem({ icon: ICON, label: 'Share with a QR code', onClick: show, when: (track) => share(track) !== null })
  ui.addCommand({ label: 'Share this track with a QR code', keywords: 'scan phone link', run: showCurrent })
}
