#!/usr/bin/env node
// Extracts the Bündnis Bürgerenergie map snapshot into
// public/data/energiegenossenschaften.json (gitignored, regenerate before deploy).
// Keeps Energiegenossenschaften: name contains "eG" or category01.
//
//   node scripts/extract-energiegenossenschaften.mjs

import { writeFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const BASE = 'https://www.buendnis-buergerenergie.de'
const DETAIL_TYPE = '1770980085'
const OUT = path.join(ROOT, 'public/data/energiegenossenschaften.json')

// Accept the Google Maps consent cookie so the map markup (locations array) is rendered.
const cookie = 'wwdCookieConfig_GM=1; wwdCookieConfig_GA=1'

const htmlEntities = (s) =>
  s
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#039;', "'")
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('&nbsp;', ' ')

async function fetchMapEntries() {
  const res = await fetch(`${BASE}/karte/`, { headers: { Cookie: cookie } })
  if (!res.ok) throw new Error(`BBE map request failed: ${res.status}`)
  const html = await res.text()
  const block = html.match(/var locations\s*=\s*\[([\s\S]*?)\n\s*\]/)?.[1]
  if (!block) throw new Error('BBE map: locations array not found')
  const entries = []
  const row =
    /\["((?:[^"\\]|\\.)*)",\s*(-?[\d.]+),\s*(-?[\d.]+),\s*"(\d+)",\s*"(kategorie\d+)"\]/g
  for (const m of block.matchAll(row)) {
    entries.push({
      name: JSON.parse(`"${m[1]}"`),
      lat: Number(m[2]),
      lon: Number(m[3]),
      uid: m[4],
      category: m[5],
    })
  }
  if (entries.length === 0) throw new Error('BBE map: no entries parsed')
  return entries
}

function isCooperative(entry) {
  return entry.category === 'kategorie01' || /\be\.?G\.?\b/i.test(entry.name)
}

function parseDetail(html, fallbackName) {
  const name = htmlEntities(
    html.match(/<h3>([\s\S]*?)<\/h3>/)?.[1]?.trim() ?? fallbackName,
  )
  const address = htmlEntities(
    html
      .match(/<div class="adresse">[\s\S]*?<span>([\s\S]*?)<\/span>/)?.[1]
      ?.trim() ?? '',
  )
  const city =
    address.match(/\b\d{5}\s+(.+?)(?:\s+Deutschland)?$/)?.[1]?.trim() ?? ''
  const website =
    html
      .match(/<div class="webseite">[\s\S]*?<a href="([^"]+)"/)?.[1]
      ?.trim() ?? ''
  const activities = [
    ...(
      html.match(/<p class="aktivitaeten">[\s\S]*?<ul>([\s\S]*?)<\/ul>/)?.[1] ??
      ''
    ).matchAll(/<li>([\s\S]*?)<\/li>/g),
  ].map((m) => htmlEntities(m[1].trim()))
  return { name, address, city, website, activities }
}

async function fetchDetail(uid) {
  const res = await fetch(`${BASE}/karte?type=${DETAIL_TYPE}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `uid=${uid}`,
  })
  if (!res.ok) throw new Error(`BBE detail ${uid} failed: ${res.status}`)
  return res.text()
}

async function main() {
  const entries = (await fetchMapEntries()).filter(isCooperative)
  const result = []
  const batchSize = 5
  for (let i = 0; i < entries.length; i += batchSize) {
    const batch = entries.slice(i, i + batchSize)
    const details = await Promise.all(
      batch.map(async (e) => {
        const html = await fetchDetail(e.uid)
        return { ...e, ...parseDetail(html, e.name) }
      }),
    )
    result.push(...details)
    console.log(`${result.length}/${entries.length}`)
  }
  mkdirSync(path.dirname(OUT), { recursive: true })
  writeFileSync(OUT, JSON.stringify(result, null, 2))
  console.log(`Wrote ${result.length} entries to ${path.relative(ROOT, OUT)}`)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
