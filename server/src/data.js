import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const relativeDataPath = path.resolve(here, '../../data/service-usage.json');
const defaultPath = fs.existsSync(relativeDataPath)
  ? relativeDataPath
  : path.resolve(process.cwd(), 'data/service-usage.json');

export function normalizeRows(raw) {
  const issues = { exactDuplicates: 0, conflictingKeys: [], invalidCosts: 0, missingLatency: 0, invalidRows: 0 };
  const exact = new Map();
  for (const item of raw) {
    if (!item || typeof item.date !== 'string' || typeof item.service !== 'string' || !Number.isFinite(item.requests) || !Number.isFinite(item.errors)) { issues.invalidRows++; continue; }
    const row = { ...item, service: item.service.trim().toLowerCase() };
    const signature = JSON.stringify(row);
    if (exact.has(signature)) { issues.exactDuplicates++; continue; }
    exact.set(signature, row);
  }
  const rows = [...exact.values()];
  const byKey = new Map();
  for (const row of rows) {
    const key = `${row.date}|${row.service}`;
    byKey.set(key, [...(byKey.get(key) || []), row]);
    if (row.cost_usd < 0 || !Number.isFinite(row.cost_usd)) issues.invalidCosts++;
    if (row.p95_ms == null || !Number.isFinite(row.p95_ms)) issues.missingLatency++;
  }
  // A date/service collision with different values is ambiguous. Keep it visible in
  // data-quality metadata, but omit the colliding rows from decision-making aggregates.
  const ambiguous = new Set();
  for (const [key, group] of byKey) if (group.length > 1) { ambiguous.add(key); issues.conflictingKeys.push({ key, count: group.length }); }
  const cleanRows = rows.filter(r => !ambiguous.has(`${r.date}|${r.service}`) && r.cost_usd >= 0 && Number.isFinite(r.cost_usd));
  return { rows, cleanRows, issues, ambiguousCount: [...ambiguous].reduce((n, key) => n + byKey.get(key).length, 0) };
}

export function loadDataset(file = defaultPath) { return normalizeRows(JSON.parse(fs.readFileSync(file, 'utf8'))); }
