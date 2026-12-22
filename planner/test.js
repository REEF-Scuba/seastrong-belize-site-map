require('./model.js'); const M=globalThis.SM, R=require('./test-reference.json').units_60;
const b={own:true,own1:70,own2:40,m1:'elkFrag',m2:'elkBred',sites:1,arr:'blocks',reps:16,control:true,layered:false,pieces:60,genets:10,gsd:0,between:0,eff:1};
let worst=0; const n=12000, cmp=(l,x,y)=>{worst=Math.max(worst,Math.abs(x-y));console.log(l.padEnd(26),x.toFixed(3),y.toFixed(3))};
for(const [k,s] of [['uniform',0],['moderate',.5],['strong',1]]){const c=o=>({...b,patch:s,...o}),p=[.7,.4];
 cmp(k+' plan',M.power(c({arr:'pair',sites:3}),p,n).diff,R[k].plan);
 cmp(k+' A',M.power(c({arr:'areas',reps:3}),p,n).diff,R[k].B_3areas.sex_vs_asex);
 let r=M.power(c({}),p,n); cmp(k+' B',r.diff,R[k].D.sex_vs_asex); cmp(k+' B control',r.plant,R[k].D.planting_vs_control);
 r=M.power(c({layered:true,reps:12}),p,n); cmp(k+' C',r.diff,R[k].F.sex_vs_asex); cmp(k+' C control',r.plant,R[k].F.planting_vs_control); cmp(k+' C layered',r.layer,R[k].F.layered_vs_mean);
 cmp(k+' A x3',M.power(c({arr:'areas',reps:3,sites:3}),p,4000).diff,R[k].three_cayes.A);
 cmp(k+' naive 1 site',M.naive(c({arr:'pair',sites:1}),.7,n),R[k].naive_false_pos);}
console.log('largest gap',worst.toFixed(3)); console.log('t crit',[2,4,14,15].map(d=>M.tcrit(d).toFixed(3)));
