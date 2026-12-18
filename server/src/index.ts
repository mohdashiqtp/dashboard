import express from 'express';
import cors from 'cors';
import { loadDataset } from './data.js';
const app = express(); app.use(cors()); app.use(express.json());
const dataset = loadDataset();
const services = [...new Set(dataset.rows.map((r:any) => r.service))].sort();
const round = (n:number, d=2) => Number(n.toFixed(d));
function filtered(query:any) {
  const { service, startDate, endDate, search } = query;
  return dataset.cleanRows.filter((r:any) => (!service || service === 'all' || r.service === service) && (!startDate || r.date >= startDate) && (!endDate || r.date <= endDate) && (!search || r.service.includes(String(search).toLowerCase())));
}
function summarize(rows:any[]) {
  const requests = rows.reduce((s,r)=>s+r.requests,0), errors=rows.reduce((s,r)=>s+r.errors,0), cost=rows.reduce((s,r)=>s+r.cost_usd,0);
  const latency = rows.filter(r=>Number.isFinite(r.p95_ms)).map(r=>r.p95_ms).sort((a,b)=>a-b);
  return { requests, errors, errorRate: requests ? round(errors/requests*100,3) : 0, cost: round(cost), avgP95: latency.length ? round(latency.reduce((a,b)=>a+b,0)/latency.length) : null, records: rows.length };
}
app.get('/api/health', (_req,res)=>res.json({status:'ok'}));
app.get('/api/services', (_req,res)=>res.json(services));
app.get('/api/quality', (_req,res)=>res.json({rawRecords:dataset.rows.length+dataset.issues.exactDuplicates, usableRecords:dataset.cleanRows.length, excludedAmbiguousRecords:dataset.ambiguousCount, ...dataset.issues}));
app.get('/api/metrics', (req,res)=>{
  const rows=filtered(req.query); const summary=summarize(rows);
  const serviceRows=services.map((service:string)=>({service,...summarize(rows.filter((r:any)=>r.service===service))}));
  const byDate=Object.values(rows.reduce((acc:any,r:any)=>{const x=acc[r.date] ||= {date:r.date,requests:0,errors:0,cost:0,latencies:[]};x.requests+=r.requests;x.errors+=r.errors;x.cost+=r.cost_usd;if(Number.isFinite(r.p95_ms))x.latencies.push(r.p95_ms);return acc;},{})).map((d:any)=>({...d,errorRate:d.requests?round(d.errors/d.requests*100,3):0,cost:round(d.cost),p95:d.latencies.length?round(d.latencies.reduce((a:number,b:number)=>a+b,0)/d.latencies.length):null})).sort((a:any,b:any)=>a.date.localeCompare(b.date));
  res.json({summary,services:serviceRows,trend:byDate});
});
const env = (globalThis as any).process?.env ?? {};
const port=Number(env.PORT)||4000;
if (!env.VERCEL) {
  app.listen(port,()=>console.log(`API running at http://localhost:${port}`));
}
export default app;
