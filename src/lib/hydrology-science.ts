/** Steady groundwater-fed flow between storms (m³/s); kept out of the storm water balance. */
export const BASEFLOW=.05;
/** Illustrative 1 km² catchment. Explicit losses + delay + a mass-conserving linear reservoir, on top of a constant baseflow. */
export function stormHydrograph(urban:number,rainMultiplier:number){
  const c=.25+.6*Math.max(0,Math.min(1,urban)),tau=6-4.8*urban,delay=2-1.7*urban,dt=.05,area=1e6;
  const rain=(h:number)=>h>=0&&h<4?Math.max(0,20*(1-Math.abs(h-2)/2))*rainMultiplier:0;
  const rows=[];let storage=0,outflow=0,precipitation=0,loss=0,translated=0;
  for(let i=0;i<960;i++){
    const h=(i+.5)*dt,precip=rain(h)*dt*area/1000,input=rain(h-delay)*c*area/1000;
    precipitation+=precip;loss+=precip*(1-c);translated+=input*dt;
    const next=storage*Math.exp(-dt/tau)+input*tau*(1-Math.exp(-dt/tau));
    const volume=storage+input*dt-next;outflow+=volume;storage=next;
    rows.push({hour:(i+1)*dt,rain:rain(h),q:BASEFLOW+volume/(dt*3600),stormflow:volume/(dt*3600),storage,outflow,precipitation,loss});
  }
  const peak=rows.reduce((a,b)=>a.q>b.q?a:b),queued=precipitation*c-translated;
  return {rainAt:rain,rows,peak,lag:peak.hour-2,tau,delay,coefficient:c,precipitation,loss,outflow,storage,queued};
}

/** Steady radial well: homogeneous aquifer, fixed head at R, fully penetrating well. */
export function wellHead(radius:number,pump:number,boundaryHead:number,confined:boolean){
  const K=10,R=500,rw=.2,b=12,r=Math.max(rw,Math.min(R,radius)),Q=Math.max(0,pump)*800;
  const logarithm=Math.log(R/r);
  return confined?boundaryHead-Q/(2*Math.PI*K*b)*logarithm:Math.sqrt(Math.max(0,boundaryHead**2-Q/(Math.PI*K)*logarithm));
}

// Partition the existing loss term for a conceptual, delayed water-table response.
// Volumes in m³. Half enters a soil store, the rest stays intercepted or retained.
// A 3 h percolation time, 18 h recession and 20% specific yield are teaching choices.
// Deep drainage leaves this view, so the original constant river baseflow is unchanged.
export function stormSection(storm: ReturnType<typeof stormHydrograph>) {
  let soil = 0, aquifer = 0, drainage = 0, previousLoss = 0;
  return storm.rows.map((row) => {
    const dt = 0.05;
    soil += (row.loss - previousLoss) * 0.5;
    previousLoss = row.loss;
    const recharge = soil * -Math.expm1(-dt / 3);
    soil -= recharge;
    aquifer += recharge;
    const drained = aquifer * -Math.expm1(-dt / 18);
    aquifer -= drained;
    drainage += drained;
    // Excess rain still travelling to the channel, normalized for the visual footprint.
    const transit = Math.max(0, row.precipitation - row.loss - row.storage - row.outflow);
    return {
      soil, aquifer, drainage, transit,
      riseCm: aquifer / (1e6 * 0.2) * 100,
      spread: Math.min(1, Math.sqrt(transit / 18000)),
    };
  });
}
