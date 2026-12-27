// Adapted from SkyWingDN (c) 2026. SPDX-License-Identifier: LicenseRef-MITNC-1.0
import { readFile, stat } from 'node:fs/promises'
import { join } from 'node:path'
import { homedir } from 'node:os'

const EVA_MAX_AGE = 15 * 60_000
function evaPlan(rows, now, provider, plan, title, periods) {
  const matches = rows.filter(row => {
    const q = row?.quota
    if (q?.provider !== provider || !Array.isArray(q.windows)) return false
    const model = provider === 'codex' ? 'gpt-6.3-astra' : 'glm-5.3-flash'
    const spans = row.spans
    if (Array.isArray(spans) && spans.length && spans.every(s =>
      Array.isArray(s?.models) && s.models.length && !s.models.some(m => String(m).toLowerCase() === model))) return false
    const age = now - Date.parse(q.readAt ?? row.at)
    return age >= -60_000 && age <= EVA_MAX_AGE && (q.until == null || Date.parse(q.until) > now)
  })
  // A provider name alone cannot disambiguate two active accounts.
  if (matches.length !== 1 || matches[0].quota.plan !== plan) return null
  const windows = []
  for (const [name, label] of periods) {
    const candidates = matches[0].quota.windows.filter(w => w?.name === name && !w.aside)
    if (candidates.length !== 1) continue
    const { used, amount, limit, resetsAt } = candidates[0]
    const reset = Date.parse(resetsAt)
    if (!(reset > now) || !Number.isFinite(used) || used < 0 || used > 100) continue
    const counted = Number.isSafeInteger(amount) && Number.isSafeInteger(limit) && limit > 0 && amount >= 0 && amount <= limit
    windows.push({ label, remaining: Math.round((100 - used) * 10) / 10,
      count: counted ? limit - amount : null, limit: counted ? limit : null, reset })
  }
  return windows.length ? { plan: title, windows } : null
}

export async function readQuota(file = join(homedir(), '.config', 'magpie', 'quotas.json')) {
  try {
    const info = await stat(file)
    if (!info.isFile() || info.size > 4 * 1024 * 1024) return { codex: null, zcode: null }
    const data = JSON.parse(await readFile(file, 'utf8'))
    const rows = Object.values(data)
    const now = Date.now()
    return {
      codex: evaPlan(rows, now, 'codex', 'prolite', 'Codex Pro Lite', [['7 days', '7 天']]),
      zcode: evaPlan(rows, now, 'zcode', 'GLM Coding Lite', 'GLM Coding Lite', [['5 hours', '5 小时'], ['Weekly', '每周']]),
    }
  } catch {
    return { codex: null, zcode: null }
  }
}
