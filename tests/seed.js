global.GP=require('../src/02-engine.js');
const prof={name:'Álvaro',age:39,height:175,weightStart:89,duration:45,weeklyTarget:3,units:'kg',sound:true,vibrate:true,equipment:{maquina:true,polea:true,mancuerna:true,peso:true,cardio:true},limits:[],days:[0,2,4],cardioPref:'treadmill',welcomed:true};
const D=GP.DAY,now=Date.now();let t=now-100*D;const S={v:1,profile:prof,sessions:[],body:[],active:null};
prof.goals=[{id:'g1',type:'peso',target:84,start:89,created:t,deadline:t+150*D},{id:'g2',type:'sesiones',target:24,created:t,deadline:t+70*D},{id:'g3',type:'carga',ex:'leg_press',target:90,start:20,created:t,deadline:t+120*D}];
for(let i=0;i<34;i++){const plan=GP.build(prof,S.sessions,{minutes:45,energy:4,sleep:4,soreness:'ninguna'},t);
 S.sessions.push({id:'s'+i,date:t,end:t+47*6e4,dur:47,planned:45,phase:plan.phase,week:plan.week,type:'full',rpe:7,warm:true,cool:i%3!=0,cardio:{machine:'treadmill',min:11,dist:1,speed:5.5},exercises:plan.exercises.map(e=>({id:e.id,action:e.action,target:{sets:e.sets,lo:e.lo,hi:e.hi,kind:e.kind},rpe:i%4?6:7,sets:Array.from({length:e.sets},()=>({w:e.w??15,r:e.hi,done:true}))}))});
 if(i%3==0)S.body.push({id:'b'+i,date:t+3600e3,weight:+(89-i*0.11).toFixed(1),waist:+(104-i*0.09).toFixed(1),energy:4,sleep:3});
 t+=(i==14?16:2.6)*D; if(t>now-D) break;}
require('fs').writeFileSync('seed.json',JSON.stringify(S));console.log(S.sessions.length);
