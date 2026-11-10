import { computeGearPair } from '../src/geometry.js';
import { interferenceCheck } from '../src/interference.js';
const [Z1,Z2]=JSON.parse(process.argv[2]); const res=[]; let n=0;
for (const sense of [1,-1]) for (const t of [0.3,0.38,0.46]) for (const pa of [15,22,30,38]) for (const b of [0.5,1.5,4]) for (const h of [0.5,0.7,0.9]) for (const cp of [0,0.4,0.6]) for (const cr of [0,0.4,0.6]) {
 if (cp>h||cr>h) continue;
 const o={ringTeeth:Z1,pinionTeeth:Z2,spiralSense:sense,toothThickness:t,pressureAngle:pa,spiralB:b,addendum:h,topland:0.05,ringMethod:'path'};
 if (cp||cr) o.tipClip={pinion:cp||h,ring:cr||h};
 try{const g=computeGearPair(o);const r=interferenceCheck({__geometry:g,contactTolerance:0.0002},80,2*Math.PI/Z2);n++;
  if(r.minRadialGap<-0.0002*g.m) continue;
  res.push([Math.max(...r.measured.meanContacts),Math.max(...r.measured.coverage),Math.min(...r.measured.meanContacts),g.contactRatio,JSON.stringify({spiralSense:sense,toothThickness:t,pressureAngle:pa,spiralB:b,addendum:h,tipClip:o.tipClip})])}catch(e){}
}
res.sort((x,y)=>y[0]-x[0]);
console.log('evaluated',n,'valid',res.length);
res.slice(0,15).forEach(r=>console.log(r.slice(0,4).map(v=>v.toFixed(2)).join(' '),r[4]));
