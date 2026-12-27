// Settles & Meeder, ACL 2016. The public file is licensed CC BY-NC 4.0.
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createGunzip } from 'node:zlib'
import assert from 'node:assert/strict'
import { features } from '../../engine/memory.mjs'

const url = 'https://dataverse.harvard.edu/api/access/datafile/:persistentId?persistentId=doi:10.7910/DVN/N8XJME/UEPJVH'
const sha256 = '26cf9b33f2e9b2e8aa9a8f262a017b30699ca2f625c56a12ce699d4ea7076873'
const cutoff = Date.parse('2013-03-10T00:00:00Z') / 1000
const iso = n => new Date(n * 1000).toISOString()

export async function load(input = join(tmpdir(), 'settles.acl16.learning_traces.13m.csv.gz')) {
  if (!existsSync(input)) {
    if (!process.argv.includes('--download')) throw new Error('Provide a local CSV.gz path or use --download')
    console.log('Downloading 379 MB from Harvard Dataverse to', input)
    const response = await fetch(url)
    if (!response.ok) throw new Error('Dataverse returned HTTP ' + response.status)
    await pipeline(response.body, createWriteStream(input, { flags: 'wx' }))
  }
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(input)) hash.update(chunk)
  assert.equal(hash.digest('hex'), sha256, 'Download checksum mismatch')

  const known = new Map(), trained = new Set(), tested = new Set()
  const train = [], test = []
  let rows = 0, english = 0, first = Infinity, last = 0, invalid = 0
  let buffer = ''
  const source = createReadStream(input).pipe(createGunzip({ chunkSize: 256 * 1024 })).setEncoding('utf8')
  for await (const chunk of source) {
    const lines = (buffer + chunk).split('\n')
    buffer = lines.pop()
    for (const line of lines) {
      if (!rows++) {
        assert.equal(line.trim(), 'p_recall,timestamp,delta,user_id,learning_language,ui_language,lexeme_id,lexeme_string,history_seen,history_correct,session_seen,session_correct')
        continue
      }
      const columns = line.split(',')
      assert.ok(columns.length >= 12)
      if (columns[4] !== 'en') continue
      english++
      const user = columns[3], ts = +columns[1], delta = +columns[2]
      const [seen, correct, trials, hits] = columns.slice(-4).map(Number)
      if (!(seen > 0 && correct >= 0 && correct <= seen && delta >= 0 &&
        trials > 0 && hits >= 0 && hits <= trials)) { invalid++; continue }
      first = Math.min(first, ts)
      last = Math.max(last, ts)
      // Partition by learner before applying the time split. No ID is a model feature.
      if (!known.has(user)) known.set(user, createHash('sha256').update(user).digest()[0] < 128)
      const earlier = ts < cutoff
      if (earlier !== known.get(user)) continue
      const r = { correct, wrong: seen - correct, days: delta / 86400 }
      const y = hits / trials
      if (earlier) {
        trained.add(user)
        train.push([...features(r), y])
      } else {
        tested.add(user)
        test.push({ ...r, y, user, ts })
      }
    }
  }
  assert.equal(buffer, '')
  assert.ok(train.length && test.length)
  for (const user of trained) assert.ok(!tested.has(user))
  return { train, test, data: { url, sha256, rows: rows - 1, english, invalid,
    first: iso(first), cutoff: iso(cutoff), last: iso(last),
    trainRows: train.length, trainUsers: trained.size, testRows: test.length, testUsers: tested.size } }
}
