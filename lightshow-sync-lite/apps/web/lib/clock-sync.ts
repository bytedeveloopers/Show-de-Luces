export async function calibrateClock(timeUrl: string): Promise<number> {
  const results: number[] = [];
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    const res = await fetch(timeUrl, { cache: 'no-store' });
    const t1 = performance.now();
    const { serverNowMs } = await res.json();
    const rtt = t1 - t0;
    const offset = serverNowMs - (Date.now() + rtt / 2);
    results.push(offset);
    await new Promise(r => setTimeout(r, 80 + Math.random() * 40));
  }
  // Descarta outliers (>2*std)
  const avg = results.reduce((a,b) => a+b,0)/results.length;
  const std = Math.sqrt(results.reduce((a,b) => a + (b-avg)**2,0)/results.length);
  const filtered = results.filter(x => Math.abs(x-avg) < 2*std);
  return Math.round(filtered.reduce((a,b) => a+b,0)/filtered.length);
}
// Recalibrar cada 30–60s, drift correction si |Δoffset| > 20ms
