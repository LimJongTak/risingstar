type Club = {players:{ovr:number}[]}
export function newLeague(){
 return {round:0,last:'',clubs:Array.from({length:10},()=>({
  w:0,l:0,d:0,rf:0,ra:0,
  bat:Array.from({length:9},()=>({ab:0,h:0,hr:0,rbi:0,bb:0,k:0})),
  pitch:Array.from({length:8},()=>({outs:0,er:0,k:0,h:0,bb:0}))
 }))}
}
export type League=ReturnType<typeof newLeague>
export function schedule(round:number){
 const ring=Array.from({length:9},(_,i)=>(i+round)%9);ring.push(9)
 return Array.from({length:5},(_,i)=>{const a=ring[i],b=ring[9-i];return Math.floor(round/9)%2?[b,a]:[a,b]})
}
export function advance(l:League,clubs:Club[],user:number,rng:()=>number){
 if(l.round>=144)throw Error('시즌 종료')
 for(const [away,home] of schedule(l.round)){
  const runs=[0,0],next=[0,0],ids=[away,home]
  for(let inning=1;inning<=9;inning++)for(const side of [0,1]){
   if(side===1&&inning===9&&runs[1]>runs[0])break
   const offense=ids[side],defense=ids[1-side],pi=inning<=6?l.round%5:inning-2
   const pitcher=l.clubs[defense].pitch[pi];let bases=0,outs=0
   while(outs<3){
    const i=next[side]++%9,b=l.clubs[offense].bat[i]
    const edge=(clubs[offense].players[i].ovr-clubs[defense].players[9+pi].ovr)*.0018
    const v=next[side]>150?1:rng();let scored=0
    if(v<.085){b.bb++;pitcher.bb++;if(bases===7)scored=1;bases|=(bases+1)&7}
    else {
     b.ab++
     if(v<.335+edge){
      b.h++;pitcher.h++
      const n=v<.115+edge*.2?4:v<.13?3:v<.18?2:1
      if(n===4)b.hr++
      // Bits 1..3 represent occupied bases; runners crossing home score.
      const shifted=(bases*2+1)<<n;bases=(shifted>>1)&7
      for(let x=shifted>>4;x;x>>=1)scored+=x&1
     }else{outs++;pitcher.outs++;if(v<.54){pitcher.k++;b.k++}}
    }
    runs[side]+=scored;b.rbi+=scored;pitcher.er+=scored
    if(side===1&&inning===9&&runs[1]>runs[0])break
   }
  }
  ids.forEach((id,i)=>{const c=l.clubs[id],a=runs[i],b=runs[1-i];c.rf+=a;c.ra+=b;c[a>b?'w':a<b?'l':'d']++})
  if(ids.includes(user))l.last=`${away}:${runs[0]}:${runs[1]}:${home}`
 }
 l.round++
}
