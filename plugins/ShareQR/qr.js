// A QR code, from a text to its squares (ISO/IEC 18004). Bytes only, medium error correction (15 % may be hidden),
// up to version 10: 213 characters, far more than a link needs.

/** By version, from 1 */
const TOTAL = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346]
const CHECK_PER_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26]
const BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5]
const ALIGNED = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]]
const dataSize = (version) => TOTAL[version] - CHECK_PER_BLOCK[version] * BLOCKS[version]

// ─── Error correction (Reed-Solomon, in the field of 256 numbers) ───

function times(a, b) {
  let out = 0
  for (let i = 7; i >= 0; i--) out = (out << 1) ^ ((out >>> 7) * 0x11d) ^ (((b >>> i) & 1) * a)
  return out
}

function divisor(degree) {
  const out = new Uint8Array(degree)
  out[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) out[j] = times(out[j], root) ^ (out[j + 1] ?? 0)
    root = times(root, 2)
  }
  return out
}

function checkOf(data, by) {
  const out = new Uint8Array(by.length)
  for (const byte of data) {
    const factor = byte ^ out[0]
    out.copyWithin(0, 1)
    out[out.length - 1] = 0
    for (let i = 0; i < out.length; i++) out[i] ^= times(by[i], factor)
  }
  return out
}

// ─── The text, as bytes in the order they are drawn ───

function encode(text) {
  const bytes = new TextEncoder().encode(text)
  const headOf = (version) => (version < 10 ? 12 : 20)
  let version = 1
  while (version <= 10 && headOf(version) + bytes.length * 8 > dataSize(version) * 8) version++
  if (version > 10) throw new Error('This text is too long for a QR code')

  const bits = []
  const put = (value, length) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1)
  }
  put(0b0100, 4) // bytes
  put(bytes.length, headOf(version) - 4)
  for (const b of bytes) put(b, 8)
  const size = dataSize(version)
  put(0, Math.min(4, size * 8 - bits.length))
  put(0, (8 - (bits.length % 8)) % 8)
  const data = []
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let pad = 0xec; data.length < size; pad ^= 0xec ^ 0x11) data.push(pad)

  // In blocks, the last ones a byte longer, then one byte of each in turn
  const count = BLOCKS[version]
  const short = Math.floor(size / count)
  const by = divisor(CHECK_PER_BLOCK[version])
  const blocks = []
  for (let i = 0, at = 0; i < count; i++) {
    const length = short + (i < count - (size % count) ? 0 : 1)
    blocks.push(data.slice(at, at + length))
    at += length
  }
  const checks = blocks.map((b) => checkOf(b, by))
  const out = []
  for (let i = 0; i <= short; i++) for (const b of blocks) if (i < b.length) out.push(b[i])
  for (let i = 0; i < by.length; i++) for (const c of checks) out.push(c[i])
  return { version, bytes: out }
}

// ─── The squares ───

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
]

/** How hard it would be to read: long runs, blocks, false corners, too much of one colour */
function penalty(grid) {
  const size = grid.length
  let score = 0
  let dark = 0
  const lines = [...grid, ...grid.map((_, x) => grid.map((row) => row[x]))]
  for (const line of lines) {
    let run = 0
    for (let i = 0; i < size; i++) {
      run = i && line[i] === line[i - 1] ? run + 1 : 1
      if (run === 5) score += 3
      else if (run > 5) score++
    }
    const text = line.map(Number).join('')
    for (let i = 0; i + 11 <= size; i++) if (text.startsWith('10111010000', i) || text.startsWith('00001011101', i)) score += 40
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (grid[y][x]) dark++
      if (x && y && grid[y][x] === grid[y - 1][x] && grid[y][x] === grid[y][x - 1] && grid[y][x] === grid[y - 1][x - 1]) score += 3
    }
  return score + Math.floor(Math.abs((dark * 100) / size ** 2 - 50) / 5) * 10
}

/** Rows of true (dark) and false. The quiet zone around it, 4 squares wide, is left to whoever draws it. */
export function qr(text) {
  const { version, bytes } = encode(text)
  const size = 17 + version * 4
  const grid = Array.from({ length: size }, () => Array(size).fill(false))
  const fixed = Array.from({ length: size }, () => Array(size).fill(false))
  const set = (x, y, dark) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return
    grid[y][x] = dark
    fixed[y][x] = true
  }

  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]])
    for (let y = -4; y <= 4; y++)
      for (let x = -4; x <= 4; x++) {
        const far = Math.max(Math.abs(x), Math.abs(y))
        set(cx + x, cy + y, far !== 2 && far !== 4)
      }
  const marks = ALIGNED[version]
  for (const cy of marks)
    for (const cx of marks) {
      if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) continue // corners
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1)
    }

  const writeFormat = (mask) => {
    // Medium correction is 00: only the mask is left.
    let rest = mask
    for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537)
    const value = ((mask << 10) | rest) ^ 0x5412
    const bit = (i) => ((value >>> i) & 1) === 1
    for (let i = 0; i <= 5; i++) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i))
    set(8, size - 8, true)
  }
  writeFormat(0)
  if (version >= 7) {
    let rest = version
    for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >>> 11) * 0x1f25)
    const value = (version << 12) | rest
    for (let i = 0; i < 18; i++) {
      const [a, b, dark] = [size - 11 + (i % 3), Math.floor(i / 3), ((value >>> i) & 1) === 1]
      set(a, b, dark)
      set(b, a, dark)
    }
  }

  // Two columns at a time from the right, up then down, around what is there already
  let at = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let i = 0; i < size; i++)
      for (const x of [right, right - 1]) {
        const y = (right + 1) & 2 ? i : size - 1 - i
        if (fixed[y][x] || at >= bytes.length * 8) continue
        grid[y][x] = ((bytes[at >>> 3] >>> (7 - (at & 7))) & 1) === 1
        at++
      }
  }

  const apply = (mask) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fixed[y][x] && MASKS[mask](x, y)) grid[y][x] = !grid[y][x]
  }
  let best = { mask: 0, score: Infinity }
  for (let mask = 0; mask < 8; mask++) {
    apply(mask)
    writeFormat(mask)
    const score = penalty(grid)
    if (score < best.score) best = { mask, score }
    apply(mask) // twice is not at all
  }
  apply(best.mask)
  writeFormat(best.mask)
  return grid
}
