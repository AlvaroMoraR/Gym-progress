global.GP=require('../src/02-engine.js');const GM=require('../src/025-game.js');
const prof={duration:45,weeklyTarget:3,equipment:{},limits:[],days:[],goals:[]};
let S={profile:prof,sessions:[],body:[]};const D=GP.DAY;let now=Date.now();let t=now-120*D;
prof.goals=[{id:'g1',type:'peso',target:85,start:89,created:t,deadline:t+90*D},{id:'g2',type:'sesiones',target:20,created:t,deadline:t+70*D},{id:'g3',type:'carga',ex:'leg_press',target:60,start:0,created:t}];
for(let i=0;i<45;i++){const plan=GP.build(prof,S.sessions,{minutes:45,energy:4,sleep:4,soreness:'ninguna'},t);
 S.sessions.push({id:'s'+i,date:t,end:t+48*6e4,dur:48,rpe:6,warm:true,cool:true,cardio:{machine:'bike',min:11},exercises:plan.exercises.map(e=>({id:e.id,action:e.action,target:{sets:e.sets,lo:e.lo,hi:e.hi,kind:e.kind},rpe:6,sets:Array.from({length:e.sets},()=>({w:e.w??20,r:e.hi,done:true}))}))});
 if(i%4==0)S.body.push({id:'b'+i,date:t+3600e3,weight:89-i*0.12,waist:104-i*0.1});
 t+=(i==20?20:2.5)*D;}
console.time('compute');const g=GM.compute(S,now);console.timeEnd('compute');
console.log('xp',g.xp,g.lv,'streak',g.streak);console.log('week',JSON.stringify(g.week,null,0).slice(0,900));
console.log('badges',Object.keys(g.badges).join(','));console.log('goals',g.goalsDone);
console.log('top weeks',g.weeks.slice(0,5).map(w=>w.p));
console.log(g.log.slice(0,6));
for(const w of [0,1,2,3]) console.log(GM.challengesFor(GP.weekStart(now)-w*7*D,S.sessions,prof).map(c=>c.title));
