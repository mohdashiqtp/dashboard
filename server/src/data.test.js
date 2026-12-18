import { describe, it, expect } from 'vitest';
import { normalizeRows } from './data.js';
describe('normalizeRows',()=>{
  it('normalizes service casing and removes exact duplicates',()=>{
    const x={date:'2026-10-01',service:'Auth-API',requests:10,errors:1,p95_ms:20,cost_usd:2};
    const result=normalizeRows([x,{...x,service:'auth-api'}]);
    expect(result.rows).toHaveLength(1); expect(result.rows[0].service).toBe('auth-api'); expect(result.issues.exactDuplicates).toBe(1);
  });
  it('excludes negative cost and ambiguous date/service collisions from aggregates',()=>{
    const base={date:'2026-10-01',service:'search',requests:10,errors:1,p95_ms:20,cost_usd:2};
    const result=normalizeRows([base,{...base,requests:11},{...base,date:'2026-10-02',cost_usd:-1}]);
    expect(result.cleanRows).toHaveLength(0); expect(result.issues.conflictingKeys).toHaveLength(1); expect(result.issues.invalidCosts).toBe(1);
  });
});
