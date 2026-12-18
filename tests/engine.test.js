const G=require('../src/02-engine.js');
console.log('EX',G.EX.length, G.EX.filter(e=>e.e!=='cardio').length);
for(const e of G.EX){for(const a of e.alt) if(!G.EXM[a]) console.log('bad alt',e.id,a);}
const prof={duration:45,equipment:{maquina:true,polea:true,mancuerna:true,peso:true,cardio:true},limits:[],days:[0,2,4]};
const now=Date.now();
for(const m of [20,30,45,60]){const p=G.build(prof,[],{minutes:m,energy:3,sleep:3,soreness:'ninguna'},now);console.log(m,p.split,p.exercises.map(e=>e.id+'x'+e.sets).join(','),p.cardio.min, p.warm.reduce((a,b)=>a+b.s,0)/60, p.cool.reduce((a,b)=>a+b.s,0)/60);}
const p=G.build(prof,[],{minutes:45,energy:2,sleep:2,soreness:'fuertes',pain:true,painLevel:5,zones:['hombro','rodilla']},now);
console.log(p.msgs,p.exercises.map(e=>e.id+'<'+e.from),p.cardio.machine);
console.log(G.build(prof,[],{minutes:45,pain:true,painLevel:8,zones:['lumbar']},now).exercises.length);
// simulate sessions
let S=[];const D=G.DAY;let t=now-60*D;
for(let i=0;i<20;i++){const plan=G.build(prof,S,{minutes:45,energy:4,sleep:4,soreness:'ninguna'},t);
 const s={id:i,date:t,end:t+45*6e4,rpe:6,exercises:plan.exercises.map(e=>({id:e.id,target:{sets:e.sets,lo:e.lo,hi:e.hi},rpe:6,action:e.action,sets:Array.from({length:e.sets},()=>({w:e.w??20,r:e.hi,done:true}))}))};
 S.push(s); if(i%5==0) console.log('w',plan.week,plan.phaseName,plan.exercises.map(e=>e.id.slice(0,6)+':'+e.w+':'+e.action).join(' ')); t+= (i==10?30:3)*D;}
console.log(G.nextUp(prof,S,now));
console.log(G.records(S).leg_press);
