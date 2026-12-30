import {useEffect,useRef,useState} from 'react'
import {project,WORLD_SCALE,type Point} from '../engine/world'
import {drawCharacter} from '../engine/character'
import type {Motion} from './TownCanvas'
import {arcadeMachines,gardenPlots,gardenSeasons,gardenTools,type GardenSeason} from '../data/roomLayouts'
import {entries,saveEntry,deleteEntry,type Entry} from '../lib/supabase'
type Furn={x:number;y:number;w:number;d:number;h:number;type:string}
const themes:Record<string,{floor:string;wall:string;trim:string;rug:string;furniture:Furn[]}>={
 tower:{floor:'#856d99',wall:'#665481',trim:'#c39b63',rug:'#8b638b',furniture:[
  {x:4.7,y:4.7,w:2.1,d:2.1,h:36,type:'letter-altar'},
  {x:1.2,y:2,w:1,d:1,h:24,type:'pillar'},{x:9.3,y:2,w:1,d:1,h:24,type:'pillar'},
  {x:1.2,y:8,w:1,d:1,h:24,type:'pillar'},{x:9.3,y:8,w:1,d:1,h:24,type:'pillar'}]},
 cafe:{floor:'#9b7657',wall:'#9b645b',trim:'#d1a36c',rug:'#a6555e',furniture:[
  {x:2,y:2,w:5,d:1,h:35,type:'counter'},
  {x:2,y:6,w:1.5,d:1.5,h:19,type:'table'},{x:7,y:3.5,w:1.5,d:1.5,h:19,type:'table'},
  {x:7.1,y:7.2,w:1.5,d:1.5,h:19,type:'table'},
  ...[[1.2,6.4],[3.8,6.4],[7.4,2.65],[8.75,3.9],[7.5,6.35],[6.25,7.6],[8.85,7.6]].map(([x,y])=>({x,y,w:.65,d:.65,h:18,type:'chair'}))
 ]},
 arcade:{floor:'#69769a',wall:'#505c83',trim:'#bc8f99',rug:'#875e9c',furniture:arcadeMachines.map(m=>({x:m.x,y:m.y,w:1.7,d:1.2,h:42,type:'machine:'+m.game}))},
 library:{floor:'#89684d',wall:'#785c50',trim:'#c39b64',rug:'#648078',furniture:[
  {x:1,y:1,w:1.1,d:6,h:65,type:'shelf'},{x:3,y:1,w:6,d:1,h:65,type:'shelf'},
  {x:9.7,y:1,w:1.2,d:4,h:58,type:'shelf'},{x:4.3,y:5.1,w:2.2,d:1.5,h:23,type:'writing-desk'},
  {x:7.8,y:7,w:1.4,d:1.3,h:20,type:'table'}]},
 post:{floor:'#977557',wall:'#886579',trim:'#d1a377',rug:'#936275',furniture:[{x:2,y:2,w:5,d:1,h:31,type:'counter'},{x:7,y:4,w:1.3,d:1.2,h:25,type:'mail'}]},
 observatory:{floor:'#607491',wall:'#485780',trim:'#a3a6bb',rug:'#7478a2',furniture:[
  {x:5,y:5,w:2,d:2,h:57,type:'telescope'},{x:2.8,y:2.2,w:1.4,d:1.4,h:25,type:'saturn'},
  {x:8.2,y:2.2,w:1.4,d:1.4,h:25,type:'planetarium'}]},
 garden:{floor:'#758467',wall:'#638169',trim:'#b9a77a',rug:'#7c9e78',furniture:[]},
 dance:{floor:'#675884',wall:'#5b4775',trim:'#c99b81',rug:'#885c91',furniture:[
  {x:1.5,y:1.4,w:1.1,d:1.1,h:39,type:'speaker'},{x:9.2,y:1.4,w:1.1,d:1.1,h:39,type:'speaker'}]}
}
const floor=(x:number,y:number)=>x>.45&&y>.45&&x<11.55&&y<11.55
const center=(f:Furn):Point=>({x:f.x+f.w/2,y:f.y+f.d/2})
function chairTable(chair:Furn,tables:Furn[]){
 const p=center(chair)
 return tables.reduce((best,t)=>Math.hypot(center(t).x-p.x,center(t).y-p.y)<Math.hypot(center(best).x-p.x,center(best).y-p.y)?t:best)
}
export function InteriorCanvas({id,motion,onExit,onActivity,identity,notify}:{id:string;motion:React.RefObject<Motion>;onExit:()=>void;onActivity:(game?:string)=>void;identity:string;notify:(s:string)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),button=useRef<HTMLButtonElement>(null),action=useRef<''|'exit'|'activity'|'sit'|'stand'|'plot'|'dance'>('')
 const [season,setSeason]=useState<GardenSeason>('Spring'),[tool,setTool]=useState('Tulip')
 const garden=useRef<Entry[]>([]),gardenSettings=useRef({season,tool,identity,notify}),plotIndex=useRef(-1),machineGame=useRef(''),pending=useRef(false)
 gardenSettings.current={season,tool,identity,notify}
 useEffect(()=>{
  if(id!=='garden')return
  let alive=true
  const load=()=>{void Promise.all(gardenSeasons.map(s=>entries('garden:'+s))).then(rows=>{
   if(alive)garden.current=rows.flat().sort((a,b)=>b.created_at.localeCompare(a.created_at))
  }).catch(()=>{if(alive)gardenSettings.current.notify('Could not load garden')})}
  load();window.addEventListener('town-update',load)
  return()=>{alive=false;window.removeEventListener('town-update',load)}
 },[id])
 const selectedChair=useRef<Furn|null>(null),standPoint=useRef<Point|null>(null)
 const callbacks=useRef({onExit,onActivity});callbacks.current={onExit,onActivity}
 useEffect(()=>{
  const c=canvas.current!,ctx=c.getContext('2d')!,theme=themes[id]||themes.tower
  const chairs=theme.furniture.filter(f=>f.type==='chair'),tables=theme.furniture.filter(f=>f.type==='table')
  const activityPoint:Point=id==='observatory'?{x:7.8,y:6.3}:id==='library'?{x:5.4,y:7.35}:id==='tower'?{x:7.55,y:6.2}:{x:5.6,y:5.5}
  const stand=()=>{const m=motion.current;m.sitting=false
   m.position=standPoint.current?{...standPoint.current}:{x:9.25,y:9.25};standPoint.current=null;m.onMove?.({...m.position})}
  let frame=0,last=0,send=0,cam=project(motion.current.position.x,motion.current.position.y)
  const invoke=()=>{const m=motion.current;if(m.paused)return
   if(action.current==='exit')callbacks.current.onExit()
   else if(action.current==='activity')callbacks.current.onActivity(machineGame.current||undefined)
   else if(action.current==='dance'){m.dancing=!m.dancing;m.onMove?.({...m.position})}
   else if(action.current==='plot'&&plotIndex.current>=0&&!pending.current){
    const plot=gardenPlots[plotIndex.current],settings=gardenSettings.current
    const item=garden.current.find(e=>e.data.x===plot.slotX&&e.data.y===plot.slotY)
    if(settings.tool==='Remove'&&!item)return
    if(settings.tool!=='Remove'&&item)return
    pending.current=true
    void (async()=>{try{
     if(settings.tool==='Remove'&&item)await deleteEntry(item.id,item.kind)
     else await saveEntry('garden:'+settings.season,settings.identity,{x:plot.slotX,y:plot.slotY,plant:settings.tool,season:settings.season})
     window.dispatchEvent(new Event('town-update'))
    }catch{settings.notify('Could not update garden')}finally{pending.current=false}})()
   }
   else if(action.current==='sit'&&selectedChair.current){
    const chair=selectedChair.current,p=center(chair),target=center(chairTable(chair,tables))
    if(m.remoteSitting&&m.remote.some(r=>Math.hypot(r.x-p.x,r.y-p.y)<.5))return
    standPoint.current={...m.position};m.sitting=true;m.position=p
    const dx=target.x-p.x,dy=target.y-p.y
    m.facing=dx+dy<-.2?2:dx-dy<0?-1:1;m.onMove?.({...m.position})
   }
   else if(action.current==='stand')stand()
  }
  window.addEventListener('town-interact',invoke)
  if(button.current)button.current.onclick=invoke
  const draw=(t:number)=>{
   if(last&&t-last<30){frame=requestAnimationFrame(draw);return}
   const dt=Math.min(40,t-last||16);last=t;const m=motion.current,w=c.clientWidth,h=c.clientHeight
   if(!w||!h){frame=requestAnimationFrame(draw);return}
   const iw=Math.ceil(w/2),ih=Math.ceil(h/2);if(c.width!==iw||c.height!==ih){c.width=iw;c.height=ih}
   const free=(x:number,y:number)=>floor(x,y)&&!theme.furniture.some(f=>x>f.x-.12&&x<f.x+f.w+.12&&y>f.y-.12&&y<f.y+f.d+.12)&&
    (id!=='garden'||!gardenPlots.some(p=>Math.abs(x-p.x)<(p.flowerBed?.57:.42)&&Math.abs(y-p.y)<(p.flowerBed?.57:.42)))
   m.moving=false
   if(!m.paused){
    const dx=(m.keys.has('d')||m.keys.has('arrowright')?1:0)-(m.keys.has('a')||m.keys.has('arrowleft')?1:0)+m.joystick.x
    const dy=(m.keys.has('s')||m.keys.has('arrowdown')?1:0)-(m.keys.has('w')||m.keys.has('arrowup')?1:0)+m.joystick.y
    if((dx||dy)&&m.sitting)stand()
    if((dx||dy)&&m.dancing){m.dancing=false;m.onMove?.({...m.position})}
    if(dx||dy){m.moving=true;m.facing=dx?(dx<0?-1:1):dy<0?2:0;const n=Math.max(1,Math.hypot(dx,dy)),vx=(dx+dy)*.707/n*dt*.004,vy=(dy-dx)*.707/n*dt*.004
     if(free(m.position.x+vx,m.position.y))m.position.x+=vx
     if(free(m.position.x,m.position.y+vy))m.position.y+=vy
     if(t-send>100){m.onMove?.({...m.position});send=t}
    }
   }
   const poly=(pts:Point[],col:string)=>{ctx.fillStyle=col;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fill()}
   const wp=(a:number[][],col:string)=>poly(a.map(([x,y,z])=>project(x,y,z)),col)
   const rect=(x:number,y:number,w:number,h:number,col:string)=>{ctx.fillStyle=col;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
   const box=(x:number,y:number,ww:number,d:number,z:number,col:string,base=0)=>{
    wp([[x,y+d,base],[x+ww,y+d,base],[x+ww,y+d,z],[x,y+d,z]],'#76523d')
    wp([[x+ww,y,base],[x+ww,y+d,base],[x+ww,y+d,z],[x+ww,y,z]],'#523a30')
    wp([[x,y,z],[x+ww,y,z],[x+ww,y+d,z],[x,y+d,z]],col)
   }
   const overview=['garden','arcade','dance'].includes(id)
   const p=overview?project(6,6,48):project(m.position.x,m.position.y)
   const base=overview?Math.min(w/860,h/630)*.94:Math.min(w/830,h/540)*1.12
   cam.x+=(p.x-cam.x)*.10;cam.y+=(p.y-cam.y)*.10
   const ox=w/2-cam.x*base,oy=h*(overview?.54:.56)-cam.y*base
   ctx.setTransform(iw/w,0,0,ih/h,0,0);ctx.imageSmoothingEnabled=false
   ctx.fillStyle='#292331';ctx.fillRect(0,0,w,h)
   for(let i=0;i<100;i++)rect(i*137%w,i*79%h,2,2,i%3?'#40313d':'#59403c')
   ctx.save();ctx.translate(ox,oy);ctx.scale(base,base)
   // The two back walls form a cutaway room.
   wp([[0,0,0],[12,0,0],[12,0,132],[0,0,132]],theme.wall)
   wp([[0,0,0],[0,12,0],[0,12,132],[0,0,132]],theme.wall)
   for(let z=8;z<130;z+=17){
    wp([[0,0,z],[12,0,z],[12,0,z+2],[0,0,z+2]],'#715343')
    wp([[0,0,z],[0,12,z],[0,12,z+2],[0,0,z+2]],'#62493c')
   }
   for(let n=0;n<13;n+=2){
    wp([[n,0,0],[n+.12,0,0],[n+.12,0,132],[n,0,132]],theme.trim)
    wp([[0,n,0],[0,n+.12,0],[0,n+.12,132],[0,n,132]],theme.trim)
   }
   wp([[0,0,132],[12,0,132],[12,0,138],[0,0,138]],theme.trim)
   wp([[0,0,132],[0,12,132],[0,12,138],[0,0,138]],theme.trim)
   // Arched windows set into each wall.
   for(const n of [1.4,4.7,8]){
    const windowPlane=(side:boolean)=>{
     const plane=(u:number,z:number,ww:number,hh:number,col:string)=>side?
      wp([[.015,u,z],[.015,u+ww,z],[.015,u+ww,z+hh],[.015,u,z+hh]],col):
      wp([[u,.015,z],[u+ww,.015,z],[u+ww,.015,z+hh],[u,.015,z+hh]],col)
     plane(n,51,1.65,54,'#4a3430');plane(n+.1,54,1.45,48,theme.trim)
     plane(n+.2,58,1.25,39,'#7085a6');plane(n+.27,84,.35,9,'#afbbca')
     plane(n+.79,57,.1,41,'#72533c');plane(n+.2,75,1.25,3,'#72533c');plane(n-.1,50,1.85,4,theme.trim)
    };windowPlane(false);windowPlane(true)
   }
   if(id==='cafe'){
    // Brass shelves, cups and a chalkboard on the back wall.
    const panel=(x:number,z:number,w:number,h:number,col:string)=>wp([[x,.03,z],[x+w,.03,z],[x+w,.03,z+h],[x,.03,z+h]],col)
    panel(2.9,38,5.1,12,'#ba8951');panel(3.05,40,4.8,8,'#394642')
    for(let i=0;i<3;i++)panel(3.4+i*1.45,43,.9,1,'#e1c797')
    for(const z of [12,27]){
     panel(2.8,z,5.4,3,'#c19155')
     for(let i=0;i<9;i++){
      const x=3+i*.55
      panel(x,z+3,.28,5,'#e8cda3');panel(x+.28,z+5,.12,2,'#c1a17a')
     }
    }
   }
   if(id==='tower'){
    for(const side of [false,true])for(const n of [1.3,4.5,7.7]){
     const pane=(u:number,z:number,w:number,h:number,col:string)=>side?
      wp([[.04,u,z],[.04,u+w,z],[.04,u+w,z+h],[.04,u,z+h]],col):
      wp([[u,.04,z],[u+w,.04,z],[u+w,.04,z+h],[u,.04,z+h]],col)
     pane(n,44,2,76,'#c3975a');pane(n+.12,47,1.76,70,'#493c71')
     for(let k=0;k<4;k++){
      pane(n+.2,50+k*16,.72,14,k%2?'#8867a1':'#6f7bb0')
      pane(n+1.05,50+k*16,.72,14,k%2?'#aa789c':'#8e72ad')
     }
     pane(n+.94,47,.12,70,'#bf975c')
    }
   }
   if(id==='library'){
    // Gilded shelf rails and a rolling ladder on the back wall.
    for(let z=30;z<=115;z+=17)wp([[1,.035,z],[11,.035,z],[11,.035,z+2],[1,.035,z+2]],'#bb9057')
    for(const x of [7.2,7.9])wp([[x,.06,0],[x+.08,.06,0],[x+.08,.06,65],[x,.06,65]],'#d0a36d')
    for(let z=6;z<65;z+=8)wp([[7.2,.07,z],[7.98,.07,z],[7.98,.07,z+2],[7.2,.07,z+2]],'#a67b50')
   }
   if(id==='observatory'){
    for(const side of [false,true])for(let n=1;n<12;n+=.45){
     const z=115+Math.sin(n*2.7)*6
     if(side)wp([[.04,n,z],[.04,n+.07,z],[.04,n+.07,z+3],[.04,n,z+3]],'#e1c184')
     else wp([[n,.04,z],[n+.07,.04,z],[n+.07,.04,z+3],[n,.04,z+3]],'#e1c184')
    }
   }
   // Hand-laid floorboards.
   for(let x=0;x<12;x++)for(let y=0;y<12;y++){
    const colors=id==='garden'?['#657e5c','#708966','#68825c','#78906a']:id==='dance'?['#64517c','#715a89','#59496f','#79628e']:id==='tower'?['#806c96','#8e76a3','#79688f','#957ca9']:
     id==='observatory'?['#596d8a','#627796','#526783','#6b7f9b']:[theme.floor,'#8f7258','#96785c','#846950']
    wp([[x,y,0],[x+1,y,0],[x+1,y+1,0],[x,y+1,0]],colors[(x*7+y*11)%4])
    for(let k=0;k<3;k++){
     const a=y+k/3
     wp([[x,a,0],[x+1,a,0],[x+1,a+.018,0],[x,a+.018,0]],'#705542')
    }
   }
   // Woven rug with a contrasting border.
   for(const [inset,col,z] of (id==='garden'||id==='dance'||id==='arcade'?[]:[[0,theme.trim,.4],[.12,theme.rug,.7],[.25,'#a48a70',1],[.31,theme.rug,1.2]]) as [number,string,number][]){
    wp([[3+inset,4+inset,z],[8.5-inset,4+inset,z],[8.5-inset,8.5-inset,z],[3+inset,8.5-inset,z]],col)
   }
   const pad=(x:number,y:number,col:string)=>{const a=.36;wp([[x-a,y-a,2],[x+a,y-a,2],[x+a,y+a,2],[x-a,y+a,2]],col);wp([[x-a+.08,y-a+.08,3],[x+a-.08,y-a+.08,3],[x+a-.08,y+a-.08,3],[x-a+.08,y+a-.08,3]],'#a28454')}
   if(id==='observatory'||id==='library'||id==='tower'){
    const r=id==='tower'?2.25:id==='observatory'?2.5:2
    for(let i=0;i<40;i++){
     const a=i*Math.PI/20,b=(i+.6)*Math.PI/20
     const pt=(rad:number,t:number)=>[5.8+Math.cos(t)*rad,5.8+Math.sin(t)*rad,1.5]
     wp([pt(r,a),pt(r+.09,a),pt(r+.09,b),pt(r,b)],i%4?'#ae9067':'#e5c584')
    }
   }
   if(!['arcade','garden','dance'].includes(id))pad(activityPoint.x,activityPoint.y,'#e0b96e')
   pad(10.5,10.5,'#e0b96e')
   if(id==='dance'){
    const beat=Math.floor(Date.now()/420)
    for(let x=2;x<10;x++)for(let y=3;y<9;y++){
     const colors=['#a16aa2','#6d8db6','#b986a5','#7864a0','#c09b78']
     const col=colors[(x*3+y*7+Math.floor(beat/2))%colors.length]
     wp([[x+.035,y+.035,1],[x+.965,y+.035,1],[x+.965,y+.965,1],[x+.035,y+.965,1]],col)
     wp([[x+.15,y+.15,1.2],[x+.85,y+.15,1.2],[x+.85,y+.19,1.2],[x+.15,y+.19,1.2]],'#d9b8d1')
    }
    pad(6,6,'#e3b3df')
    const q=project(6,6,112),top=project(6,6,138)
    rect(q.x,top.y,2,q.y-top.y-8,'#bd9b73')
    for(let yy=-11;yy<=11;yy+=2)for(let xx=-11;xx<=11;xx+=2){
     if(xx*xx+yy*yy>125)continue
     const col=['#b4a6cc','#e0c6a3','#8c8fbd','#cf91b8'][(Math.round(xx+yy+40)+Math.floor(beat/3))%4]
     rect(q.x+xx,q.y+yy,2,2,col)
    }
   }
   if(id==='arcade')for(const machine of arcadeMachines){
    const y=machine.y+2
    pad(machine.x+.85,y,machine.color)
    if(machine.shared){pad(machine.x-.05,y,machine.color);pad(machine.x+1.75,y,machine.color)}
   }
   const furniture=(f:Furn)=>{
    if(f.type.startsWith('machine:')){
     const machine=arcadeMachines.find(m=>m.game===f.type.slice(8))!
     box(f.x,f.y,f.w,f.d,27,'#675575')
     box(f.x+.08,f.y+.08,f.w-.16,f.d-.16,44,machine.color,27)
     box(f.x-.04,f.y-.04,f.w+.08,f.d+.08,48,'#d8b487',44)
     const q=project(f.x+f.w/2,f.y+f.d+.02,37)
     rect(q.x-13,q.y-8,26,15,'#343048');rect(q.x-10,q.y-6,20,11,machine.color)
     rect(q.x-7,q.y-4,5,4,'#f0d79f');rect(q.x+2,q.y-2,5,4,'#eac7dc')
     const sign=project(f.x+f.w/2,f.y+f.d+.04,46)
     ctx.font='bold 10px monospace';ctx.textAlign='center'
     const width=ctx.measureText(machine.label).width+8
     rect(sign.x-width/2,sign.y-12,width,13,'#3b3048');ctx.fillStyle='#ffe1a5';ctx.fillText(machine.label,sign.x,sign.y-2)
     return
    }
    if(f.type==='speaker'){
     box(f.x,f.y,f.w,f.d,35,'#44374d')
     const q=project(f.x+f.w/2,f.y+f.d,22)
     for(const yy of [q.y-7,q.y+4]){rect(q.x-5,yy-4,10,9,'#766089');rect(q.x-3,yy-2,6,5,'#b08cae')}
     return
    }
    if(f.type==='telescope'||f.type==='saturn'||f.type==='planetarium'||f.type==='letter-altar'||f.type==='pillar'||f.type==='writing-desk'){
     box(f.x,f.y,f.w,f.d,5,'#aa895d')
     if(f.type==='pillar'){
      box(f.x+.18,f.y+.18,f.w-.36,f.d-.36,25,'#b18eae',5);box(f.x+.08,f.y+.08,f.w-.16,f.d-.16,29,'#d0a666',25);return
     }
     if(f.type==='writing-desk'){
      box(f.x+.1,f.y+.1,f.w-.2,f.d-.2,21,'#795238',5)
      box(f.x,f.y,f.w,f.d,25,'#bd925d',21)
      const q=project(f.x+.7,f.y+.7,25);rect(q.x-7,q.y-2,14,5,'#e5cba2');rect(q.x+4,q.y-8,2,8,'#d0ac67');return
     }
     box(f.x+f.w*.24,f.y+f.d*.24,f.w*.52,f.d*.52,22,'#867995',5)
     const q=project(f.x+f.w/2,f.y+f.d/2,22)
     if(f.type==='telescope'){
      // Brass mount and angled telescope tube.
      rect(q.x-5,q.y-13,10,15,'#a58153');rect(q.x-8,q.y-17,16,7,'#d7b777')
      poly([{x:q.x-13,y:q.y-16},{x:q.x+17,y:q.y-43},{x:q.x+28,y:q.y-32},{x:q.x-3,y:q.y-8}],'#778bb4')
      poly([{x:q.x-13,y:q.y-16},{x:q.x+17,y:q.y-43},{x:q.x+21,y:q.y-39},{x:q.x-9,y:q.y-12}],'#b2c2d4')
      poly([{x:q.x+14,y:q.y-41},{x:q.x+19,y:q.y-46},{x:q.x+31,y:q.y-33},{x:q.x+26,y:q.y-29}],'#d3a45e')
      poly([{x:q.x+19,y:q.y-43},{x:q.x+22,y:q.y-44},{x:q.x+29,y:q.y-34},{x:q.x+26,y:q.y-33}],'#506689')
     }else{
      const rad=f.type==='letter-altar'?10:9
      for(let y=-rad;y<=rad;y+=2)for(let x=-rad;x<=rad;x+=2){
       if(x*x+y*y<=rad*rad)rect(q.x+x,q.y-10+y,2,2,x+y< -3?'#e7c67e':x+y>5?'#806391':'#b38bb8')
      }
      if(f.type!=='letter-altar'){
       ctx.save();ctx.translate(q.x,q.y-10);ctx.rotate(-.35);ctx.strokeStyle='#e4ba76';ctx.lineWidth=3
       ctx.beginPath();ctx.ellipse(0,0,17,5,0,0,Math.PI);ctx.stroke();ctx.restore()
      }else{rect(q.x-6,q.y-15,12,8,'#f1d7a1');rect(q.x-5,q.y-14,10,2,'#b18a68')}
     }
     return
    }
    if(f.type==='chair'){
     for(const x of [f.x+.05,f.x+.51])for(const y of [f.y+.05,f.y+.51])box(x,y,.09,.09,12,'#815334')
     box(f.x,f.y,f.w,f.d,14,'#b67c4e',11)
     const p=center(f),target=center(chairTable(f,tables)),dx=target.x-p.x,dy=target.y-p.y
     const bx=Math.abs(dx)>=Math.abs(dy)?(dx>0?f.x:f.x+f.w-.12):f.x
     const by=Math.abs(dx)>=Math.abs(dy)?f.y:(dy>0?f.y:f.y+f.d-.12)
     const bw=Math.abs(dx)>=Math.abs(dy)?.12:f.w,bd=Math.abs(dx)>=Math.abs(dy)?f.d:.12
     box(bx,by,bw,bd,26,'#8d5839',14)
     box(bx,by,bw,bd,28,'#bf8d58',24)
     return
    }
    if(f.type==='table'){
     for(const x of [f.x+.1,f.x+f.w-.2])for(const y of [f.y+.1,f.y+f.d-.2])box(x,y,.1,.1,f.h-3,'#855638')
     box(f.x,f.y,f.w,f.d,f.h,'#bc8b58',f.h-4)
     const q=project(f.x+f.w/2,f.y+f.d/2,f.h)
     if(id==='cafe'){
      rect(q.x-4,q.y-5,8,6,'#b77b51');rect(q.x-3,q.y-12,2,8,'#568253')
      rect(q.x-6,q.y-13,6,4,'#e19bb0');rect(q.x-1,q.y-15,5,5,'#f1c47b')
     }else{rect(q.x-3,q.y-4,6,4,'#e9d2aa');rect(q.x+3,q.y-3,2,2,'#c09a70')}
     return
    }
    box(f.x,f.y,f.w,f.d,f.h,'#a5784c')
    if(f.type==='shelf'||f.type==='mail'){
     if(f.type==='shelf'){
      const side=f.d>f.w
      for(let row=0;row<5;row++){
       const z=5+row*(f.h-6)/5
       for(let k=0;k<16;k++){
        const len=(side?f.d:f.w)/16,u=k*len,hh=(f.h-6)/5-2-(k*7+row*3)%4
        const col=['#ad7069','#738ca0','#c19c60','#819278','#a380a4'][((k*3+row*7)%5)]
        if(side)wp([[f.x+f.w+.01,f.y+u,z],[f.x+f.w+.01,f.y+u+len-.02,z],[f.x+f.w+.01,f.y+u+len-.02,z+hh],[f.x+f.w+.01,f.y+u,z+hh]],col)
        else wp([[f.x+u,f.y+f.d+.01,z],[f.x+u+len-.02,f.y+f.d+.01,z],[f.x+u+len-.02,f.y+f.d+.01,z+hh],[f.x+u,f.y+f.d+.01,z+hh]],col)
       }
      }
      return
     }
     for(let row=0;row<3;row++)for(let k=0;k<8;k++){
      const x=f.x+k*f.w/8,z=5+row*(f.h-5)/3
      wp([[x+.02,f.y+f.d+.01,z],[x+f.w/8-.02,f.y+f.d+.01,z],[x+f.w/8-.02,f.y+f.d+.01,z+f.h/4],[x+.02,f.y+f.d+.01,z+f.h/4]],['#bd816d','#8092a0','#c1a169','#8c819f'][k%4])
     }
    }else if(f.type==='plants'){
     for(let k=0;k<8;k++){const q=project(f.x+.15+(k%4)*f.w/4,f.y+.2+Math.floor(k/4)*f.d/2,f.h)
      rect(q.x-2,q.y-12,4,13,'#56814a');rect(q.x-5,q.y-15,9,5,k%2?'#d98da8':'#e7bd74')}
    }else if(f.type==='cabinet'||f.type==='telescope'||f.type==='pedestal'){
     const q=project(f.x+f.w/2,f.y+f.d,f.h-6);rect(q.x-8,q.y-10,16,14,'#4c3b43');rect(q.x-6,q.y-8,12,9,'#8db8b8');rect(q.x-3,q.y-7,4,3,'#e4d396')
    }else if(f.type==='counter'){
     const q=project(f.x+f.w*.5,f.y+f.d*.5,f.h);rect(q.x-4,q.y-5,8,5,'#e6bd78')
     if(id==='cafe'){
      box(f.x-.05,f.y-.05,f.w+.1,f.d+.1,f.h+3,'#c3935b',f.h)
      box(f.x+.35,f.y+.1,.7,.6,13,'#758288',f.h+3)
      for(let i=0;i<4;i++){const p=project(f.x+1.5+i*.55,f.y+.45,f.h+6);rect(p.x-2,p.y-4,4,4,'#eed3a6')}
     }
    }
   }
   const drawPlot=(i:number)=>{
    const p=gardenPlots[i],item=garden.current.find(e=>e.data.x===p.slotX&&e.data.y===p.slotY)
    const a=p.flowerBed?.55:.4
    box(p.x-a,p.y-a,a*2,a*2,6,'#aa865f');box(p.x-a+.08,p.y-a+.08,a*2-.16,a*2-.16,7,'#594334',6)
    if(p.flowerBed&&!item){
     // Wildflowers fill the central beds before either player plants anything.
     const colors=['#e4a0bd','#e9c077','#a996d4','#efc3a2']
     for(let k=0;k<7;k++){
      const q=project(p.x+Math.cos(k*2.4)*.34,p.y+Math.sin(k*2.4)*.34,8)
      const yy=q.y-8-(k%3)*3
      rect(q.x-1,yy+3,2,q.y-yy,'#527c4b');rect(q.x-4,yy+5,4,3,'#73965b')
      rect(q.x-4,yy-1,8,4,colors[(i+k)%4]);rect(q.x-2,yy-3,4,8,colors[(i+k)%4])
      rect(q.x-1,yy,2,2,'#f9dd91')
     }
     return
    }
    if(!item)return
    const q=project(p.x,p.y,7),plant=String(item.data.plant)
    if(plant==='Pine'){
     rect(q.x-2,q.y-10,4,11,'#795439')
     for(let n=0;n<3;n++){const yy=q.y-12-n*6,half=9-n*2
      poly([{x:q.x-half,y:yy+5},{x:q.x+half,y:yy+5},{x:q.x,y:yy-7}],n===2?'#8aa96b':'#4b7950')}
    }else if(plant==='Lantern'){
     rect(q.x-2,q.y-17,4,18,'#735440');rect(q.x-5,q.y-25,10,10,'#e3ae61');rect(q.x-3,q.y-23,6,6,'#ffe3a1')
    }else if(plant==='Mushroom'){
     rect(q.x-3,q.y-9,6,10,'#e1c9a0');rect(q.x-9,q.y-13,18,5,'#b66e71');rect(q.x-6,q.y-17,12,5,'#d98d8c')
    }else{
     const color=plant==='Sunflower'?'#e5b45d':plant==='Rose'?'#ce7185':'#d891b7'
     for(const dx of [-5,0,5]){
      const yy=q.y-15+(dx===0?-4:0)
      rect(q.x+dx-1,yy+3,2,q.y-yy-2,'#527c4b');rect(q.x+dx-3,yy,6,5,color)
      rect(q.x+dx-1,yy-1,2,2,'#f4d58e')
     }
    }
   }
   const hero=()=>{const q=project(m.position.x,m.position.y);ctx.save();ctx.translate(q.x,q.y);ctx.scale(1/WORLD_SCALE,1/WORLD_SCALE)
    ctx.fillStyle='#513d36';ctx.beginPath();ctx.ellipse(1,0,14,5,0,0,Math.PI*2);ctx.fill()
    ctx.restore();ctx.save();ctx.translate(q.x,q.y)
    drawCharacter(ctx,m.identity,m.look,m.dancing?'Dance':m.emote,Date.now()/1000,!!m.moving,m.facing,WORLD_SCALE,m.sitting)
    ctx.restore()}
   const objs=theme.furniture.map(f=>({depth:f.x+f.y+f.w+f.d,draw:()=>furniture(f)}))
   if(id==='garden')gardenPlots.forEach((p,i)=>objs.push({depth:p.x+p.y+.5,draw:()=>drawPlot(i)}))
   if(id==='garden')objs.push({depth:18,draw:()=>{
    // An open arch marks the path back to town.
    for(const x of [5.15,6.85]){
     box(x-.13,11.05,.26,.35,5,'#b8966b')
     box(x-.09,11.09,.18,.27,34,'#a78055',5)
     box(x-.16,11.02,.32,.4,37,'#d4ad71',33)
    }
    box(5.02,11.02,2.1,.4,43,'#b99461',37)
    const q=project(6.07,11.43,41)
    ctx.font='bold 15px monospace';ctx.textAlign='center'
    rect(q.x-27,q.y-13,54,17,'#49382f');ctx.fillStyle='#ffe1a0';ctx.fillText('EXIT',q.x,q.y)
   }})
   if(id==='tower'||id==='library'||id==='observatory'){
    const lantern=(x:number,y:number)=>{
     const top=project(x,y,133),q=project(x,y,91)
     rect(top.x,top.y,2,q.y-top.y-5,'#bd975f')
     rect(q.x-6,q.y-5,13,3,'#bd975f');rect(q.x-4,q.y-2,9,11,'#f5cb81')
     rect(q.x-2,q.y,4,7,'#ffe7ac');rect(q.x-6,q.y+9,13,3,'#a37c4b')
    }
    objs.push({depth:1,draw:()=>{lantern(2,2);lantern(9,2);lantern(2,9)}})
   }
   objs.push({depth:m.position.x+m.position.y+1,draw:hero})
   if(m.remote[0]){const r=m.remote[0];objs.push({depth:r.x+r.y+1,draw:()=>{const q=project(r.x,r.y);ctx.save();ctx.translate(q.x,q.y)
    drawCharacter(ctx,m.identity==='alinur'?'nailee':'alinur',m.remoteLook,m.remoteDancing?'Dance':m.remoteEmote,Date.now()/1000,false,0,WORLD_SCALE,m.remoteSitting);ctx.restore()}})}
   objs.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw())
   ctx.restore()
   const exitPoint=id==='garden'?{x:6.07,y:10.1}:{x:10.5,y:10.5}
   const nearExit=Math.hypot(m.position.x-exitPoint.x,m.position.y-exitPoint.y)<.8,nearActivity=Math.hypot(m.position.x-activityPoint.x,m.position.y-activityPoint.y)<.8
   const nearest=chairs.filter(f=>{
    const p=center(f)
    return Math.hypot(m.position.x-p.x,m.position.y-p.y)<.95&&
     !(m.remoteSitting&&m.remote.some(r=>Math.hypot(r.x-p.x,r.y-p.y)<.5))
   }).sort((a,b)=>Math.hypot(center(a).x-m.position.x,center(a).y-m.position.y)-Math.hypot(center(b).x-m.position.x,center(b).y-m.position.y))[0]
   selectedChair.current=nearest||null
   const nearSeat=!!nearest
   const machine=id==='arcade'?arcadeMachines.filter(a=>Math.abs(m.position.x-(a.x+.85))<(a.shared?1.45:.85)&&Math.abs(m.position.y-(a.y+2))<.8)
    .sort((a,b)=>Math.hypot(m.position.x-a.x-.85,m.position.y-a.y-2)-Math.hypot(m.position.x-b.x-.85,m.position.y-b.y-2))[0]:undefined
   machineGame.current=machine?.game||''
   const plot=id==='garden'?gardenPlots.map((p,i)=>({i,d:Math.hypot(m.position.x-p.x,m.position.y-p.y)})).filter(p=>p.d<1.15).sort((a,b)=>a.d-b.d)[0]:undefined
   plotIndex.current=plot?.i??-1
   const danceNear=id==='dance'&&Math.hypot(m.position.x-6,m.position.y-6)<1.5
   action.current=m.sitting?'stand':nearExit?'exit':nearSeat?'sit':plot?'plot':danceNear?'dance':machine?'activity':
    !['arcade','garden','dance'].includes(id)&&nearActivity?'activity':''
   const el=button.current;if(el){el.style.display=action.current&&!m.paused?'block':'none'
    const seatHint=['sit','stand','plot','dance'].includes(action.current)
    el.classList.toggle('seat-prompt',seatHint)
    el.textContent=action.current==='stand'?'E · Stand':action.current==='sit'?'E · Sit':action.current==='exit'?'Exit? [E]':
     action.current==='plot'?'E · '+gardenSettings.current.tool:action.current==='dance'?(m.dancing?'E · Stop dancing':'E · Dance'):
     machine?'Play · '+machine.label:id==='observatory'?'Observe [E]':id==='library'?'Notebook [E]':id==='tower'?'Letters [E]':'Interact [E]'
    const target=m.sitting||action.current==='plot'?m.position:nearest?center(nearest):nearExit?exitPoint:
     machine?{x:machine.x+.85,y:machine.y+2}:action.current==='dance'?{x:6,y:6}:activityPoint
    const q=project(target.x,target.y);el.style.left=(ox+q.x*base)+'px';el.style.top=(oy+q.y*base-(seatHint?42:18))+'px'}
   frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw);return()=>{cancelAnimationFrame(frame);window.removeEventListener('town-interact',invoke)}
 },[id,motion])
 return <><canvas ref={canvas} className="town-canvas" aria-label="Building interior"/><button ref={button} className="enter-prompt pixel-frame" style={{display:'none'}}>{/* Updated by the scene */}Interact <kbd>E</kbd></button>
  {id==='garden'&&<div className="garden-tools pixel-frame">
   <label>Season <select value={season} onChange={e=>setSeason(e.target.value as GardenSeason)}>{gardenSeasons.map(s=><option key={s}>{s}</option>)}</select></label>
   <label>Plant <select value={tool} onChange={e=>setTool(e.target.value)}>{gardenTools.map(s=><option key={s}>{s}</option>)}</select></label>
   <small>Approach an edge plot and press E.</small>
  </div>}
  {id==='garden'&&<button className="garden-exit pixel-frame" onClick={onExit}>← Exit garden</button>}
 </> 
}
