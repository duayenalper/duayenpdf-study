// Read a completed Playwright list report or the raw GitHub Actions job log.
// Print only test locations and counters, never browser data or error payloads.
import { readFileSync } from 'node:fs'
import { stripVTControlCharacters } from 'node:util'

const log = stripVTControlCharacters(readFileSync(process.argv[2] ?? 0, 'utf8'))
const lines = log.split(/\r?\n/).map(line => line.replace(/^\d{4}-\d\d-\d\dT\S+Z\s+/, '').trim())
const totals = {}
const cases = new Map()
let listed = 0
for (const line of lines) {
  const count = line.match(/^(\d+) (failed|passed|skipped|flaky|interrupted|did not run)(?: \([^)]+\))?$/)
  if (count) {
    const [, n, key] = count
    if (key in totals) throw new Error('Tek bir Playwright koşusunun çıktısını ver.')
    totals[key] = Number(n)
    continue
  }
  if (!totals.failed || listed >= totals.failed) continue
  const entry = line.match(/^\[([^\]]+)\] › (tests\/[\w./-]+\.spec\.ts:\d+):\d+ › (.+)$/)
  if (!entry) continue
  const [, project, path, title] = entry
  const key = path + ' ' + title
  if (!cases.has(key)) cases.set(key, {path, projects: new Set()})
  cases.get(key).projects.add(project)
  listed++
}
if ((!totals.passed && !totals.failed) || listed !== (totals.failed ?? 0)) {
  console.error('Özet eksik veya biçim desteklenmiyor. Playwright list çıktısını kontrol et.')
  process.exitCode = 2
} else {
  console.log('Playwright', JSON.stringify(totals))
  console.log('Başarısız senaryo sayısı:', cases.size)
  for (const {path, projects} of cases.values()) console.log(path, [...projects].join(', '))
  if (totals.failed || totals.interrupted || totals['did not run'] || totals.flaky) process.exitCode = 1
}
