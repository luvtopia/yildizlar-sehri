import {useEffect,useRef} from 'react'
import {canWalk,project,renderWorld,phase,WORLD_SCALE,nearbyDoor,doorPoint,type Point} from '../engine/world'
export type Motion={position:Point;keys:Set<string>;joystick:Point;remote:Point[];identity:string;emote:string;look:string;remoteLook:string;bubble:string;remoteBubble:string;remoteEmote:string;follow:boolean;moving?:boolean;facing?:number;sitting?:boolean;remoteSitting?:boolean;dancing?:boolean;remoteDancing?:boolean;paused:boolean;onMove?:(p:Point)=>void}
export function TownCanvas({motion,onEnter}:{motion:React.RefObject<Motion>;onEnter:(id:string)=>void}){
 const ref=useRef<HTMLCanvasElement>(null),prompt=useRef<HTMLButtonElement>(null),near=useRef('')
 useEffect(()=>{
  const canvas=ref.current!,ctx=canvas.getContext('2d')!;let frame=0,last=0,send=0,zoom=1
  let cam=project(motion.current.position.x,motion.current.position.y)
  const bubu={x:12.4,y:27.2};let goal={...bubu},nextGoal=0
  const draw=(t:number)=>{
   if(last&&t-last<30){frame=requestAnimationFrame(draw);return}
   const dt=Math.min(40,t-last||16);last=t;const m=motion.current,w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h){frame=requestAnimationFrame(draw);return}
   const iw=Math.ceil(w/2),ih=Math.ceil(h/2)
   if(canvas.width!==iw||canvas.height!==ih){canvas.width=iw;canvas.height=ih}
   m.moving=false
   if(!m.paused){
    const dx=(m.keys.has('d')||m.keys.has('arrowright')?1:0)-(m.keys.has('a')||m.keys.has('arrowleft')?1:0)+m.joystick.x
    const dy=(m.keys.has('s')||m.keys.has('arrowdown')?1:0)-(m.keys.has('w')||m.keys.has('arrowup')?1:0)+m.joystick.y
    if(dx||dy){m.moving=true;m.facing=dx?(dx<0?-1:1):dy<0?2:0
     const n=Math.max(1,Math.hypot(dx,dy)),vx=(dx+dy)*.707/n*dt*.0027,vy=(dy-dx)*.707/n*dt*.0027
     if(canWalk(m.position.x+vx,m.position.y))m.position.x+=vx
     if(canWalk(m.position.x,m.position.y+vy))m.position.y+=vy
     if(t-send>100){m.onMove?.({...m.position});send=t}
    }
   }
   if(t>nextGoal){goal={x:Math.max(1,Math.min(28,bubu.x+(Math.random()-.5)*5)),y:Math.max(1,Math.min(28,bubu.y+(Math.random()-.5)*5))};nextGoal=t+2500+Math.random()*4000}
   const dist=Math.hypot(goal.x-bubu.x,goal.y-bubu.y)
   if(dist>.08){const vx=(goal.x-bubu.x)/dist*dt*.00075,vy=(goal.y-bubu.y)/dist*dt*.00075
    if(canWalk(bubu.x+vx,bubu.y+vy)){bubu.x+=vx;bubu.y+=vy}else nextGoal=0}
   const p=project(m.position.x,m.position.y)
   const center=project(15,14.5)
   const target={x:p.x+Math.max(-90,Math.min(90,(center.x-p.x)*.16)),y:p.y+Math.max(-60,Math.min(60,(center.y-p.y)*.20))}
   cam.x+=(target.x-cam.x)*.16;cam.y+=(target.y-cam.y)*.16;zoom+=((m.follow?1:.72)-zoom)*.10
   const scale=Math.max(.62,Math.min(1.9,w/1150))*zoom*WORLD_SCALE,ox=w*.5-cam.x*scale,oy=h*.62-cam.y*scale
   ctx.setTransform(iw/w,0,0,ih/h,0,0);ctx.imageSmoothingEnabled=false
   ctx.fillStyle='#355b43';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale)
   renderWorld(ctx,Date.now()/1000,m.position,m.remote,m.identity,m.emote,m.look,m.remoteLook,m.bubble,m.remoteBubble,m.remoteEmote,m.moving,m.facing,bubu)
   ctx.restore()
   const light=phase(Date.now()/1000).light
   ctx.fillStyle=light>.55?'rgba(255,185,91,'+((light-.55)*.13)+')':'rgba(20,28,67,'+((.55-light)*.43)+')';ctx.fillRect(0,0,w,h)
   if(light<.65)for(let i=0;i<45;i++){const x=(i*173.7+Math.sin(t*.0005+i)*24+w*2)%w,y=(i*97.3+Math.cos(t*.0008+i)*18+h*2)%h
    ctx.globalAlpha=(.25+.3*Math.sin(t*.002+i))*(1-light);ctx.fillStyle='#ffe7a2';ctx.fillRect(Math.round(x),Math.round(y),3,3)}
   ctx.globalAlpha=1
   const door=nearbyDoor(m.position),el=prompt.current
   if(el){near.current=door?.id||'';el.style.display=door&&!m.paused?'block':'none'
    if(door){const d=doorPoint(door),q=project(d.x,d.y);el.style.left=(ox+q.x*scale)+'px';el.style.top=(oy+q.y*scale-18)+'px'}}
   frame=requestAnimationFrame(draw)
  }
  frame=requestAnimationFrame(draw);return()=>cancelAnimationFrame(frame)
 },[motion])
 return <><canvas className="town-canvas" ref={ref} aria-label="Interactive town"/><button ref={prompt} className="enter-prompt pixel-frame" style={{display:'none'}} onClick={()=>{if(near.current)onEnter(near.current)}}>Enter? <kbd>E</kbd></button></>
}
