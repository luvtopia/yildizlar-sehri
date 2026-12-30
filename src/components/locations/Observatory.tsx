import {useEffect,useRef,useState} from 'react'
import {entries,saveEntry,type Entry} from '../../lib/supabase'
const patterns:Record<string,number[][]>={
 Orion:[[0,0],[3,1],[1,3],[2,3],[3,3],[0,6],[4,6]],
 Cassiopeia:[[0,1],[1,4],[3,2],[5,5],[7,1]],
 Lyra:[[0,0],[2,2],[5,2],[6,5],[3,5],[2,2]],
 'Ursa Major':[[0,1],[2,2],[4,3],[5,6],[8,5],[8,2],[4,3]],
 Cygnus:[[3,0],[3,3],[0,3],[6,3],[3,7]],
 Andromeda:[[0,4],[3,3],[6,2],[8,0],[3,5],[5,7]],
 Pegasus:[[0,0],[6,1],[6,6],[0,5],[0,0]],
 Aquila:[[0,1],[3,3],[6,0],[3,3],[4,6]]
}
const rad=Math.PI/180
function moon(){
 const d=Date.now()/86400000+2440587.5-2451545,t=d/36525
 const sun=(280.46646+36000.76983*t+1.914602*Math.sin((357.52911+35999.05029*t)*rad)+.019993*Math.sin((357.52911+35999.05029*t)*2*rad))%360
 const l=218.3164477+481267.88123421*t,m=134.9633964+477198.8675055*t,elong=297.8501921+445267.1114034*t
 const lon=l+6.288774*Math.sin(m*rad)+1.274027*Math.sin((2*elong-m)*rad)+.658314*Math.sin(2*elong*rad)+.213618*Math.sin(2*m*rad)-.185116*Math.sin((357.52911+35999.05029*t)*rad)
 const phase=((lon-sun)%360+360)%360
 const labels=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']
 return {phase,label:labels[Math.round(phase/45)%8],lit:Math.round((1-Math.cos(phase*rad))*50)}
}
export function Observatory({identity,notify}:{identity:string;notify:(s:string)=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),[found,setFound]=useState<Entry[]>([]),[selected,setSelected]=useState('')
 const m=moon(),names=Object.keys(patterns)
 const positions=(i:number)=>({x:15+(i%4)*113,y:22+Math.floor(i/4)*105})
 const load=()=>{entries('observatory:stars').then(setFound).catch(()=>notify('Could not load discoveries'))}
 useEffect(()=>{load();window.addEventListener('town-update',load);return()=>window.removeEventListener('town-update',load)},[])
 useEffect(()=>{const c=canvas.current?.getContext('2d');if(!c)return
  let frame=0,last=0
  const draw=(time:number)=>{if(time-last<100){frame=requestAnimationFrame(draw);return}last=time
  c.setTransform(2,0,0,2,0,0);c.imageSmoothingEnabled=false
  const sky=c.createLinearGradient(0,0,480,230);sky.addColorStop(0,'#101932');sky.addColorStop(.5,'#262342');sky.addColorStop(1,'#101a35')
  c.fillStyle=sky;c.fillRect(0,0,480,230)
  for(let i=0;i<650;i++){
   const x=(i*137.13+19)%480,y=(i*73.71+7)%230,band=95+Math.sin(x*.012)*45
   if(Math.abs(y-band)<28){c.fillStyle=i%3?'#36304e':'#49405d';c.fillRect(Math.floor(x),Math.floor(y),i%5?2:4,2)}
  }
  for(let i=0;i<650;i++){const x=(i*137.31+19)%480,y=(i*73.17+7)%230
   c.globalAlpha=.55+Math.sin(time*.001+i)*.25;c.fillStyle=i%3?'#9ca9cf':'#f2d4a0'
   c.fillRect(Math.floor(x),Math.floor(y),i%13?1:2,i%13?1:2)
  }c.globalAlpha=1
  names.forEach((n,i)=>{const p=positions(i),pts=patterns[n].map(([x,y])=>[p.x+x*9,p.y+y*8]),known=found.some(e=>e.data.name===n)
   if(known){c.strokeStyle='#b29469';c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
   pts.forEach(([x,y])=>{c.fillStyle=known?'#ffda92':'#c8b6a0';c.fillRect(x-2,y-2,4,4);c.fillRect(x-3,y,6,1)})
   if(known){c.fillStyle='#f2d5a2';c.font='10px monospace';c.fillText(n,p.x,p.y+79)}
  })
  frame=requestAnimationFrame(draw)
  };frame=requestAnimationFrame(draw);return()=>cancelAnimationFrame(frame)
 },[found])
 const discover=async(n:string)=>{setSelected(n);if(found.some(e=>e.data.name===n))return
  try{await saveEntry('observatory:stars',identity,{name:n});load();notify('Constellation discovered · '+n)}catch{notify('Could not save discovery')}}
 return <><p>Sky chart · {new Date().toLocaleDateString('en',{month:'long',day:'numeric',year:'numeric'})}</p><p>☾ {m.label} · {m.lit}% illuminated</p>
 <canvas className="sky-canvas" ref={canvas} width={960} height={460} onClick={e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left)*480/r.width,y=(e.clientY-r.top)*230/r.height
  const hit=names.findIndex((n,i)=>{const p=positions(i);return patterns[n].some(([a,b])=>Math.hypot(p.x+a*9-x,p.y+b*8-y)<15)})
  if(hit>=0)void discover(names[hit])
 }}/>
 <p>{selected?'Chart entry · '+selected:'Select a sparkling star to discover its constellation.'}</p>
 <div className="tabs">{names.map(n=><button key={n} disabled={!found.some(e=>e.data.name===n)} onClick={()=>setSelected(n)}>{found.some(e=>e.data.name===n)?n:'Undiscovered'}</button>)}</div></>
}
