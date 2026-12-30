import {drawCharacter} from './character'
export type Point = { x: number; y: number }
export type Place = { id: string; name: string; x: number; y: number; color: string; roof: string }
export const places: Place[] = [
 {id:'tower',name:'Wish Tower',x:11,y:4,color:'#d1a56c',roof:'#7654a1'},
 {id:'cafe',name:'Moonlight Café',x:3,y:8,color:'#a9744d',roof:'#995d4a'},
 {id:'arcade',name:'Star Arcade',x:21,y:8,color:'#bb91ae',roof:'#526fa9'},
 {id:'library',name:'Dream Library',x:3,y:16,color:'#c69b6c',roof:'#477b82'},
 {id:'post',name:'Little Post Office',x:21,y:16,color:'#d5a377',roof:'#a35a6d'},
 {id:'observatory',name:'Star Observatory',x:3,y:1,color:'#a9a6c9',roof:'#465997'},
 {id:'garden',name:'Dream Garden',x:21,y:1,color:'#95ac7d',roof:'#51846f'},
 {id:'dance',name:'Dancing Room',x:24,y:23,color:'#bd92ad',roof:'#76578d'},
 {id:'alinur',name:"alinur’s Cottage",x:8,y:23,color:'#aa7952',roof:'#536d89'},
 {id:'nailee',name:"nailee’s Cottage",x:15,y:23,color:'#ddbc8e',roof:'#855a79'}
]
export const WORLD_SCALE=1.7
export const decorPlaces:Place[]=[
 {id:'mill',name:'Windmill Shed',x:26,y:8,color:'#c19865',roof:'#986148'},
 {id:'orchard',name:'Orchard House',x:1,y:23,color:'#ba8b69',roof:'#8d646f'},
 {id:'bakery',name:'Bakery Annex',x:26,y:15,color:'#c8a77d',roof:'#9c6251'}
]
export const allBuildings=[...places,...decorPlaces]
const plazaBeds=[{x:10.6,y:10.1},{x:17.1,y:10.1},{x:10.6,y:17.4},{x:17.1,y:17.4}]
export const isRoad=(x:number,y:number)=>
 (x>=9&&x<=19&&y>=9&&y<=20)||
 (x>=8&&x<=10&&y>=6&&y<=27)||
 (x>=18&&x<=20&&y>=6&&y<=27)||
 (y>=6&&y<=7&&x>=4&&x<=25)||
 (x>=4&&x<=6&&y>=4&&y<=7)||
 (x>=22&&x<=24&&y>=4&&y<=7)||
 (y>=11&&y<=13&&x>=4&&x<=25)||
 (y>=19&&y<=21&&x>=4&&x<=25)||
 (y>=26&&y<=28&&x>=9&&x<=27)||
 (x>=12&&x<=14&&y>=6&&y<=10)||
 (x>=24&&x<=27&&y>=25&&y<=27)
export function buildingSize(id:string){
 const sizes:Record<string,[number,number,number]>={tower:[2.1,2.1,102],cafe:[2.9,2.4,83],arcade:[3,2.4,60],library:[3.05,2.5,64],post:[2.65,2.35,52],observatory:[2.7,2.5,58],garden:[2.65,2.25,45],dance:[3,2.3,46]}
 const [w,d,h]=sizes[id]||[2.65,2.25,49];return {w,d,h}
}
export const enterable=(b:Place)=>places.some(p=>p.id===b.id)&&!['alinur','nailee'].includes(b.id)
export function doorPoint(b:Place):Point{const {w,d}=buildingSize(b.id);return {x:b.x+w*.68,y:b.y+d+.78}}
export function nearbyDoor(p:Point):Place|undefined{return places.filter(enterable).find(b=>{const q=doorPoint(b);return Math.abs(p.x-q.x)<.55&&Math.abs(p.y-q.y)<.55})}
export const project = (x:number,y:number,z=0):Point => ({x:(x-y)*32,y:(x+y)*16-z})
const buildingCache=new Map<string,{canvas:HTMLCanvasElement;left:number;top:number}>()
const hash = (x:number,y:number) => Math.abs(Math.sin(x*127.1+y*311.7)*43758.5453)%1
const shade = (hex:string,k:number) => {
 const n=parseInt(hex.slice(1),16); return 'rgb('+[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k)))).join(',')+')'
}
export function renderWorld(c:CanvasRenderingContext2D, time:number, player:Point, others:Point[], identity:string, emote:string, look:string, remoteLook:string, bubble:string, remoteBubble:string, remoteEmote:string, moving=false, facing=0, bubu?:Point) {
 const poly=(pts:Point[], color:string) => {c.fillStyle=color;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.closePath();c.fill()}
 const wp=(a:number[][],color:string)=>poly(a.map(([x,y,z])=>project(x,y,z)),color)
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h)}
 const box=(x:number,y:number,w:number,d:number,h:number,col:string,z=0)=>{
  wp([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],shade(col,.72))
  wp([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],shade(col,.52))
  wp([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],col)
 }
 const glow=(x:number,y:number,r:number,col:string)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(255,180,65,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
 const tile=(x:number,y:number,col:string)=>wp([[x,y,0],[x+1,y,0],[x+1,y+1,0],[x,y+1,0]],col)
 const daylight=phase(time).light
 const tr=c.getTransform(), left=-tr.e/tr.a-100,right=(c.canvas.width-tr.e)/tr.a+100,top=-tr.f/tr.d-110,bottom=(c.canvas.height-tr.f)/tr.d+100
 const visible=(p:Point)=>p.x>left&&p.x<right&&p.y>top&&p.y<bottom
 const road=isRoad
 const grasses=['#355b43','#365d45','#386047','#3a6248','#345940']
 const stones=['#82747a','#938087','#897b82','#a08b8b']
 // The ground continues beyond the village, so the camera can roam without showing a floating edge.
 for(let x=-16;x<40;x++)for(let y=-16;y<40;y++){
  const p=project(x+.5,y+.5);if(!visible(p))continue
  const r=hash(x,y),path=road(x,y)
  tile(x,y,path?'#70636d':grasses[Math.floor(r*grasses.length)])
  if(path){
   // Irregular, softly rounded cobbles.
   for(let row=0;row<3;row++){
    const cuts=row%2?[0,.15,.46,.77,1]:[0,.29,.63,1]
    for(let col=0;col<cuts.length-1;col++){
     const xx=x+cuts[col]+.015,xx1=x+cuts[col+1]-.015,yy=y+row/3+.015,yy1=y+(row+1)/3-.015
     const k=hash(x*9+col,y*9+row),e=Math.min(.045,(xx1-xx)/5)
     wp([[xx+e,yy,0],[xx1-e,yy,0],[xx1,yy+e,0],[xx1,yy1-e,0],[xx1-e,yy1,0],[xx+e,yy1,0],[xx,yy1-e,0],[xx,yy+e,0]],stones[Math.floor(k*4)])
     if(k>.4)wp([[xx+e,yy,.3],[xx1-e,yy,.3],[xx1-e,yy+.018,.3],[xx+e,yy+.018,.3]],'#999096')
    }
   }
   // Pale curb stones mark the edge of each pedestrian street.
   if(!road(x-1,y))wp([[x,y,1],[x+.065,y,1],[x+.065,y+1,1],[x,y+1,1]],'#b39a87')
   if(!road(x+1,y))wp([[x+.935,y,1],[x+1,y,1],[x+1,y+1,1],[x+.935,y+1,1]],'#b39a87')
   if(!road(x,y-1))wp([[x,y,1],[x+1,y,1],[x+1,y+.065,1],[x,y+.065,1]],'#b39a87')
   if(!road(x,y+1))wp([[x,y+.935,1],[x+1,y+.935,1],[x+1,y+1,1],[x,y+1,1]],'#b39a87')
  }else{
   for(let k=0;k<5;k++){
    const q=project(x+.08+hash(x*7+k,y)*.82,y+.08+hash(y*7+k,x)*.82)
    rect(q.x,q.y,2,1,k%2?'#48734e':'#294b38')
   }
   if(r>.34){const q=project(x+.3,y+.6);rect(q.x,q.y-3,1,4,'#527b50');rect(q.x-2,q.y-2,1,3,'#527b50');rect(q.x+2,q.y-2,1,3,'#527b50')}
   if(r>.75){for(let j=0;j<3;j++){
    const q=project(x+.18+j*.25,y+.25+hash(x+j,y)*.5),col=['#e9b76e','#d88fa8','#c3a0d0','#e7d9a6'][Math.floor(hash(x+2*j,y)*4)]
    rect(q.x,q.y-5-j,1,6+j,'#59834b');rect(q.x-2,q.y-7-j,5,3,col);rect(q.x,q.y-8-j,2,2,'#f1d48b')
   }}
  }
 }
 // A brass and slate compass mosaic surrounds the fountain in the square.
 const fx=14.65,fy=14.75
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,b=(i+.75)*Math.PI/16
  const ring=(r:number,t:number)=>[fx+Math.cos(t)*r,fy+Math.sin(t)*r,1.2]
  wp([ring(2.1,a),ring(2.23,a),ring(2.23,b),ring(2.1,b)],i%4?'#aa9180':'#d1af76')
  if(i%4===0)wp([ring(2.3,a-.035),ring(2.65,a),ring(2.3,a+.035)],'#c5a171')
 }
 for(let x=9;x<19;x+=.5)for(const y of [9.1,19.8]){
  wp([[x,y,1.3],[x+.15,y-.1,1.3],[x+.3,y,1.3],[x+.15,y+.1,1.3]],'#b89b77')
 }
 const tree=(x:number,y:number,s=1)=>{
  const p=project(x,y);if(!visible(p))return
  const variant=Math.floor(hash(x,y)*3),sprite=treeSprite(variant)
  c.imageSmoothingEnabled=false;c.drawImage(sprite,p.x-38*s,p.y-75*s,76*s,80*s)
 }
 const lamp=(x:number,y:number)=>{
  const p=project(x,y);c.save();c.translate(p.x,p.y);c.scale(1,.43);glow(0,0,58,'rgba(255,183,79,'+(.10+(1-daylight)*.18)+')');c.restore();rect(p.x-4,p.y-3,8,4,'#373545');rect(p.x-2,p.y-36,4,34,'#514b52')
  glow(p.x,p.y-39,29,'rgba(255,183,77,'+(.2+.48*(1-daylight))+')')
  rect(p.x-6,p.y-46,12,13,'#ffc76d');rect(p.x-3,p.y-44,6,9,'#fff1ab');rect(p.x-8,p.y-48,16,3,'#564047');rect(p.x-5,p.y-51,10,3,'#765347')
 }
 const building=(b:Place)=>{
  const {x,y}=b, tower=b.id==='tower',{w,d,h}=buildingSize(b.id)
  c.save();c.globalAlpha=.32;wp([[x-.25,y-.2,0],[x+w+.7,y-.2,0],[x+w+.7,y+d+.6,0],[x-.25,y+d+.6,0]],'#1d3029');c.restore()
  box(x-.12,y-.12,w+.24,d+.24,5,'#665c61')
  box(x,y,w,d,h,b.color)
  // Timber corner posts and stone foundation courses.
  for(const xx of [x+.03,x+w-.08]){
   wp([[xx,y+d+.01,5],[xx+.09,y+d+.01,5],[xx+.09,y+d+.01,h],[xx,y+d+.01,h]],'#70503a')
  }
  for(let k=0;k<8;k++){const p=project(x+k*w/8,y+d+.04,3);rect(p.x-2,p.y-2,5,2,k%2?'#94878a':'#81787c')}
  // horizontal wooden siding
  for(let z=9;z<h;z+=7) {
   wp([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+1],[x,y+d,z+1]],shade(b.color,.59))
   wp([[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+1],[x+w,y,z+1]],shade(b.color,.43))
  }
  // Doors and glass lie on the two visible wall planes.
  const wall=(u:number,v:number,z:number,wide:number,high:number,side:boolean,col:string)=>{
   const e=.018
   if(side)wp([[u+e,v,z],[u+e,v+wide,z],[u+e,v+wide,z+high],[u+e,v,z+high]],col)
   else wp([[u,v+e,z],[u+wide,v+e,z],[u+wide,v+e,z+high],[u,v+e,z+high]],col)
  }
  const win=(u:number,v:number,z:number,side:boolean)=>{
   const layer=(du:number,dz:number,ww:number,hh:number,col:string)=>wall(u+(side?0:du),v+(side?du:0),z+dz,ww,hh,side,col)
   layer(-.11,-2,.79,21,'#553b30')
   layer(-.08,-1,.73,19,'#a57446')
   layer(0,1,.55,15,'#684834')
   layer(.04,2,.47,13,'#efb765')
   layer(.08,10,.13,4,'#ffe2a0')
   layer(.26,2,.045,13,'#85573a');layer(.04,8,.47,1.4,'#85573a')
   layer(-.13,-3,.83,2,'#be925b')
   for(const k of [-.21,.67]){layer(k,0,.12,16,'#77503a');for(let j=0;j<4;j++)layer(k,2+j*3,.12,.7,'#a7784a')}
   const p=side?project(u,v+.27,z+8):project(u+.27,v,z+8)
   glow(p.x,p.y,18,'rgba(255,185,83,.22)')
  }
  win(x+.24,y+d,24,false);win(x+w,y+.25,24,true);win(x+w,y+1.35,24,true)
  if(tower){win(x+w,y+.25,70,true)}
  const doorX=x+w*.68-.375
  const front=(u:number,z:number,ww:number,hh:number,col:string)=>wall(doorX+u,y+d+.025,z,ww,hh,false,col)
  front(-.07,0,.89,38,'#49322d');front(-.04,1,.83,36,'#a57a4c')
  front(0,1,.75,34,'#67432e')
  for(let i=0;i<4;i++)front(.025+i*.18,2,.15,19,i%2?'#805338':'#8c5d3d')
  front(.09,23,.56,9,'#573d2d');front(.13,24,.48,7,'#f5c477');front(.35,24,.055,7,'#906039')
  front(.61,13,.075,2,'#f9d189');front(-.08,35,.91,3,'#b28a59')
  box(doorX-.1,y+d+.04,.95,.35,2,'#8d8180')
  const rise=tower?32:24
  if(tower){
   // Four sloping faces meet beneath the lantern, with stepped gold cornices.
   box(x-.23,y-.23,w+.46,d+.46,5,'#b48a53',h)
   const peak=[x+w/2,y+d/2,h+rise]
   wp([[x-.23,y+d+.23,h+5],[x+w+.23,y+d+.23,h+5],peak],b.roof)
   wp([[x+w+.23,y-.23,h+5],[x+w+.23,y+d+.23,h+5],peak],shade(b.roof,.62))
   wp([[x-.23,y-.23,h+5],[x-.23,y+d+.23,h+5],peak],shade(b.roof,1.17))
   for(let i=1;i<5;i++){
    const t=i/5,zz=h+5+(rise-5)*t,ww=(w+.46)*(1-t),dd=(d+.46)*(1-t)
    box(x+w/2-ww/2,y+d/2-dd/2,ww,dd,1.2,shade(b.roof,1.2),zz)
   }
  }else if(b.id!=='cafe'){
  wp([[x+w,y,h],[x+w,y+d,h],[x+w,y+d/2,h+24]],shade(b.color,.62))
  // pitched roof with individual shingle courses
  wp([[x-.3,y-.3,h],[x+w+.3,y-.3,h],[x+w+.3,y+d/2,h+rise],[x-.3,y+d/2,h+rise]],shade(b.roof,.83))
  wp([[x-.3,y+d/2,h+rise],[x+w+.3,y+d/2,h+rise],[x+w+.3,y+d+.3,h],[x-.3,y+d+.3,h]],b.roof)
  // Individual staggered shingles and their lower edges.
  for(let row=0;row<6;row++)for(let col=0;col<8;col++){
   const t=row/6,t1=(row+1)/6,xx=x-.3+(w+.6)*(col+(row%2)*.35)/8
   const xx1=Math.min(x+w+.3,xx+(w+.6)/8-.035)
   if(xx>=xx1)continue
   const y0=y+d/2+(d/2+.3)*t,y1=y+d/2+(d/2+.3)*t1
   const z0=h+rise*(1-t)+.7,z1=h+rise*(1-t1)+.7
   const k=hash(x*19+col,y*17+row)
   wp([[xx,y0,z0],[xx1,y0,z0],[xx1,y1,z1],[xx,y1,z1]],shade(b.roof,.78+k*.42))
   wp([[xx,y1-.025,z1+1],[xx1,y1-.025,z1+1],[xx1,y1,z1],[xx,y1,z1]],shade(b.roof,.62))
   if(k>.48)wp([[xx+.02,y0,z0+1],[xx1-.02,y0,z0+1],[xx1-.02,y0+.018,z0],[xx+.02,y0+.018,z0]],shade(b.roof,1.33))
  }
  wp([[x-.3,y+d+.3,h],[x+w+.3,y+d+.3,h],[x+w+.3,y+d+.3,h-5],[x-.3,y+d+.3,h-5]],'#694839')
  wp([[x+w+.3,y-.3,h],[x+w+.3,y+d+.3,h],[x+w+.3,y+d+.3,h-4],[x+w+.3,y-.3,h-4]],'#503b35')
  }
  if(!tower&&b.id!=='cafe'){box(x+.25,y+.2,.35,.35,13,'#78636a',h+rise*.6)}
  // Distinct details for each destination
  if(b.id==='observatory'){
   const p=project(x+w/2,y+d/2,h+15)
   rect(p.x-25,p.y-7,50,10,'#474b70')
   for(let row=0;row<25;row++){let half=Math.sqrt(1-(row/25)**2)*23;rect(p.x-half,p.y-7-row,half*2,2,row<9?'#7b83ac':'#646e98')}
   rect(p.x-8,p.y-27,5,14,'#9ca5c1');rect(p.x+1,p.y-30,3,23,'#444e78')
  }
  if(tower){
   // The clock is painted onto the front wall plane.
   const u=x+.65,v=y+d+.04
   wall(u-.1,v,65,1,30,false,'#70503a')
   wall(u-.05,v+.01,67,.9,26,false,'#d1a55b')
   for(let row=0;row<9;row++)for(let col=0;col<9;col++){
    const dx=col-4,dy=row-4;if(dx*dx+dy*dy>17)continue
    wall(u+col*.089,v+.025,69+row*2.45,.09,2.5,false,dx*dx+dy*dy>11?'#997344':'#f4d897')
   }
   wall(u+.35,v+.04,79,.07,8,false,'#5c4850')
   wall(u+.39,v+.05,79,.24,2,false,'#5c4850')
  }
  if(b.id==='cafe'||b.id==='arcade'||b.id==='post'||b.id==='library'||b.id==='dance'){
   const p=project(x+w*.48,y+d+.05,42)
   rect(p.x-34,p.y-10,68,19,'#4a3540');rect(p.x-32,p.y-8,64,15,b.id==='arcade'?'#514777':'#77553f')
   c.font='bold 11px monospace';c.textAlign='center';c.fillStyle='#ffe0a3'
   c.fillText(({cafe:'CAFÉ',arcade:'ARCADE',post:'POST',library:'BOOKS',dance:'DANCE'} as Record<string,string>)[b.id],p.x,p.y+1)
  }
  if(b.id==='cafe'){
   // Second-storey arched windows and an open rooftop terrace.
   for(const xx of [x+.24,x+1.35])win(xx,y+d,54,false)
   for(const yy of [y+.25,y+1.35])win(x+w,yy,54,true)
   box(x-.18,y-.18,w+.36,d+.36,5,'#a67b4b',h)
   box(x-.12,y-.12,w+.24,d+.24,2,'#705039',h+5)
   for(let i=0;i<=8;i++){
    const xx=x-.07+(w+.14)*i/8
    box(xx,y+d+.03,.045,.045,9,'#795333',h+7)
   }
   for(let i=0;i<=6;i++)box(x+w+.03,y-.07+(d+.14)*i/6,.045,.045,9,'#795333',h+7)
   wp([[x-.07,y+d+.06,h+15],[x+w+.07,y+d+.06,h+15],[x+w+.07,y+d+.06,h+17],[x-.07,y+d+.06,h+17]],'#bb925c')
   wp([[x+w+.06,y-.07,h+15],[x+w+.06,y+d+.07,h+15],[x+w+.06,y+d+.07,h+17],[x+w+.06,y-.07,h+17]],'#9b754a')
   for(const xx of [x+.35,x+w-.35])for(const yy of [y+.25,y+d-.35])box(xx,yy,.075,.075,19,'#855b38',h+7)
   wp([[x+.2,y+.1,h+27],[x+w-.2,y+.1,h+27],[x+w-.2,y+d-.2,h+27],[x+.2,y+d-.2,h+27]],'#bf9671')
   for(let i=0;i<6;i++){
    const xx=x+.2+(w-.4)*i/6
    wp([[xx,y+.1,h+28],[xx+(w-.4)/6-.035,y+.1,h+28],[xx+(w-.4)/6-.035,y+d-.2,h+28],[xx,y+d-.2,h+28]],i%2?'#dfbe94':'#c9a27b')
   }
   // A timber veranda, striped canopy, hanging lights and flower planters.
   box(x-.08,y+d+.02,w+.16,.72,4,'#976b43')
   for(const xx of [x+.06,x+w*.48,x+w-.06]){
    box(xx,y+d+.62,.075,.075,31,'#795137',4)
    const p=project(xx,y+d+.66,31);glow(p.x,p.y,13,'rgba(255,185,76,.48)');rect(p.x-2,p.y-3,4,6,'#ffd782')
   }
   for(let k=0;k<12;k++){let xx=x-.08+k*(w+.16)/12,ww=(w+.16)/12
    wp([[xx,y+d,40],[xx+ww,y+d,40],[xx+ww,y+d+.8,34],[xx,y+d+.8,34]],k%2?'#e7c391':'#97504e')
    wp([[xx,y+d+.8,34],[xx+ww,y+d+.8,34],[xx+ww,y+d+.8,30],[xx,y+d+.8,30]],k%2?'#cba477':'#793e42')
   }
   for(const xx of [x+.1,x+w-.42]){
    box(xx,y+d+.2,.32,.3,6,'#a46b40',4)
    const p=project(xx+.15,y+d+.35,12)
    for(let j=0;j<5;j++){rect(p.x-5+j*2,p.y-3-j%2,3,3,'#729452');rect(p.x-5+j*2,p.y-6-j%2,2,3,j%2?'#e9a0b4':'#f1bb71')}
   }
   // Gold-edged café sign on the front wall.
   wall(x+.18,y+d+.04,43,1.25,9,false,'#60402e')
   wall(x+.21,y+d+.05,44,1.19,7,false,'#d4a35d')
   const cp=project(x+.8,y+d+.06,47);c.font='bold 9px monospace';c.textAlign='center';c.fillStyle='#493226';c.fillText('MOONLIGHT',cp.x,cp.y+1)
  }
  if(tower){
   // Tiered lantern spire with gilded cornices and a star finial.
   const cx=x+w/2,cy=y+d/2
   box(cx-.57,cy-.57,1.14,1.14,5,'#b9945a',h+rise-1)
   box(cx-.44,cy-.44,.88,.88,19,'#b78a58',h+rise+4)
   wall(cx-.35,cy+.44,h+rise+7,.7,12,false,'#f8c878')
   wall(cx+.44,cy-.35,h+rise+7,.7,12,true,'#c58b52')
   const z=h+rise+23,tip=[cx,cy,z+23]
   wp([[cx-.57,cy+.57,z],[cx+.57,cy+.57,z],tip],'#8962ae')
   wp([[cx+.57,cy-.57,z],[cx+.57,cy+.57,z],tip],'#513b80')
   wp([[cx-.57,cy-.57,z],[cx-.57,cy+.57,z],tip],'#a27dc1')
   const p=project(cx,cy,z+47);glow(p.x,p.y,22,'rgba(255,203,105,.45)')
   rect(p.x-1,p.y-4,3,9,'#f5d583');rect(p.x-4,p.y-1,9,3,'#ffe6a5')
  }
  // Warm fairy lights follow the eaves in perspective.
  if(!['alinur','nailee'].includes(b.id))for(let i=0;i<=12;i++){
   const p=project(x-.15+(w+.3)*i/12,y+d+.31,h-3-Math.sin(i/12*Math.PI)*3)
   rect(p.x-1,p.y,2,3,i%3?'#f1c575':'#ffe5aa')
  }
  if(b.id==='post'){const p=project(x+w+.45,y+d+.25);rect(p.x-2,p.y-14,4,15,'#66483e');rect(p.x-7,p.y-23,14,11,'#a95f67');rect(p.x-5,p.y-20,10,2,'#ecd1a0')}
  if(b.id==='library'){for(let k=0;k<5;k++){const p=project(x+.2+k*.16,y+d+.05,14);rect(p.x,p.y-5,3,7,['#aa7470','#75899a','#b6a073'][k%3])}}
  if(b.id==='garden'){for(let k=0;k<4;k++){let p=project(x+.2+k*.65,y+d+.6);rect(p.x-7,p.y-4,14,6,'#73533e');rect(p.x-5,p.y-8,3,5,'#69966a');rect(p.x-6,p.y-10,5,3,k%2?'#e8a7bd':'#f0c57d')}}
  if(b.id==='dance'){
   for(const xx of [x+.2,x+w-.3]){const p=project(xx,y+d+.3,20);rect(p.x-4,p.y-7,8,14,'#664976');rect(p.x-2,p.y-5,4,4,'#e6adce')}
  }
  if(b.id==='alinur'||b.id==='nailee'){
   // A lit porch, window boxes and chimney smoke.
   const porch=project(x+w*.68,y+d+.45)
      const doorX=x+w*.68
   for(const xx of [doorX-.42,doorX+.42]){const p=project(xx,y+d+.7);rect(p.x-2,p.y-25,4,26,'#6e4b32');rect(p.x-1,p.y-24,1,23,'#a27649')}
   wp([[doorX-.52,y+d,35],[doorX+.52,y+d,35],[doorX+.52,y+d+.85,26],[doorX-.52,y+d+.85,26]],shade(b.roof,.9))
   wp([[doorX-.52,y+d+.85,26],[doorX+.52,y+d+.85,26],[doorX+.52,y+d+.85,22],[doorX-.52,y+d+.85,22]],'#79543c')
   for(let i=0;i<4;i++){const xx=doorX-.5+i*.25;wp([[xx,y+d,35.5],[xx+.2,y+d,35.5],[xx+.2,y+d+.83,27],[xx,y+d+.83,27]],shade(b.roof,i%2?1.15:.83))}

   const q=project(x+.4,y+d+.18,11)
   rect(q.x-10,q.y,21,5,'#76513a');rect(q.x-9,q.y-2,19,2,'#a5784b')
   for(let i=0;i<6;i++){rect(q.x-9+i*3,q.y-5-i%2,2,4,'#547b45');rect(q.x-10+i*3,q.y-7-i%2,3,3,i%2?'#dc93a6':'#e9bc70')}
   const ch=project(x+.4,y+.35,h+rise*.6+15)
   for(let i=0;i<4;i++){const t=(time*.22+i*.25)%1;c.save();c.globalAlpha=(1-t)*.22
    rect(ch.x+Math.sin(t*5+time*.3)*7+t*11,ch.y-t*33,4+t*6,3+t*4,'#d6cfbd');c.restore()}
  }
  const lp=project(x+.1,y+d+.25);glow(lp.x,lp.y-21,42,'rgba(255,177,65,.4)');rect(lp.x-2,lp.y-24,4,6,'#ffd47a')
  if(b.id==='nailee'||b.id==='garden'){box(x+.1,y+d+.04,.8,.28,6,'#765442');for(let i=0;i<5;i++){const p=project(x+.15+i*.15,y+d+.15,9);rect(p.x,p.y,4,4,i%2?'#e7a6bc':'#f7c877')}}
  if(b.id==='alinur'||b.id==='nailee'){const p=project(x+w+.2,y+d+.25);rect(p.x-1,p.y-9,2,10,'#77543d');rect(p.x-23,p.y-22,46,15,'#99704d');c.font='bold 12px monospace';c.fillStyle='#f3d6a1';c.textAlign='center';c.fillText(b.id,p.x,p.y-11)}
 }
 // Entry tiles are drawn on the ground before the buildings.
 places.filter(enterable).forEach(b=>{
  const p=doorPoint(b),a=.37,alpha=.65+Math.sin(time*3+b.x)*.16
  c.save();c.globalAlpha=alpha
  wp([[p.x-a,p.y-a,1],[p.x+a,p.y-a,1],[p.x+a,p.y+a,1],[p.x-a,p.y+a,1]],'#dfb65c')
  wp([[p.x-a+.07,p.y-a+.07,2],[p.x+a-.07,p.y-a+.07,2],[p.x+a-.07,p.y+a-.07,2],[p.x-a+.07,p.y+a-.07,2]],'#977e43')
  const q=project(p.x,p.y,3);rect(q.x-2,q.y-1,4,2,'#fff0a7');c.restore()
 })
 const fountain=()=>{box(13.8,13.9,1.7,1.7,7,'#77798b');box(14,14.1,1.3,1.3,2,'#4e8799',7);box(14.55,14.65,.23,.23,23,'#888a9c',9);box(14.2,14.3,.9,.9,4,'#9295a4',30)
  const p=project(14.65,14.75,38);glow(p.x,p.y,13,'rgba(151,219,233,.24)');for(let i=0;i<5;i++){let a=time*.002+i*1.256;rect(p.x+Math.cos(a)*12,p.y+5+Math.sin(a)*5,2,3,'#b2e2df')}}
 const avatar=(p:Point,who:string)=>{
  const q=project(p.x,p.y),girl=who==='nailee',local=who===identity,lookNow=local?look:remoteLook,action=local?emote:remoteEmote,speech=local?bubble:remoteBubble
  c.fillStyle='#294333';c.beginPath();c.ellipse(q.x+1,q.y-1,9,3,0,0,Math.PI*2);c.fill()
  c.save();c.translate(Math.round(q.x),Math.round(q.y))
  drawCharacter(c,who,lookNow,action,time,local&&moving,local?facing:0,WORLD_SCALE)
  c.restore()
  c.save();c.translate(q.x,q.y);c.scale(1/WORLD_SCALE,1/WORLD_SCALE);c.translate(-q.x,-q.y)
  c.font='bold 15px monospace';c.textAlign='center'
  if(!local){const w=c.measureText(who).width;rect(q.x-w/2-5,q.y-82,w+10,19,'#332a35');c.fillStyle='#f5d69a';c.fillText(who,q.x,q.y-67)}
  if(action==='Laugh'){c.fillStyle='#ffe0a0';c.fillText('LOL',q.x,q.y-70)}
  if(speech){const msg=speech.length>24?speech.slice(0,23)+'…':speech,w=c.measureText(msg).width;rect(q.x-w/2-6,q.y-105,w+12,23,'#f3dfb7');rect(q.x-2,q.y-83,4,4,'#f3dfb7');c.fillStyle='#332b38';c.fillText(msg,q.x,q.y-88)};c.restore()
 }
 const objs:{depth:number;draw:()=>void}[]=[]
 const drawBuilding=(b:Place)=>{
  let sprite=buildingCache.get(b.id)
  const {w,d,h}=buildingSize(b.id)
  if(!sprite){
   const corners=[project(b.x-.8,b.y-.8),project(b.x+w+.8,b.y-.8),project(b.x-.8,b.y+d+.8),project(b.x+w+.8,b.y+d+.8)]
   const left=Math.floor(Math.min(...corners.map(p=>p.x))-35),top=Math.floor(Math.min(...corners.map(p=>p.y))-h-105)
   const canvas=document.createElement('canvas')
   canvas.width=Math.ceil(Math.max(...corners.map(p=>p.x))-left+35)
   canvas.height=Math.ceil(Math.max(...corners.map(p=>p.y))-top+25)
   const original=c,layer=canvas.getContext('2d')!
   try{c=layer;c.imageSmoothingEnabled=false;c.translate(-left,-top);building(b)}finally{c=original}
   sprite={canvas,left,top};buildingCache.set(b.id,sprite)
  }
  c.drawImage(sprite.canvas,sprite.left,sprite.top)
 }
 allBuildings.forEach(b=>{if(visible(project(b.x+1,b.y+1,30))){const {w,d}=buildingSize(b.id);objs.push({depth:b.x+b.y+w+d-.25,draw:()=>drawBuilding(b)})}})
 for(let x=-12;x<36;x++)for(let y=-12;y<36;y++){
  const p=project(x+.5,y+.5);if(!visible(p))continue
  const near=allBuildings.some(b=>{const {w,d}=buildingSize(b.id);return x>b.x-1.1&&x<b.x+w+1.1&&y>b.y-1.1&&y<b.y+d+1.1})
  const outside=x<0||y<0||x>29||y>29
  if(!near&&!road(x,y)&&hash(x+8,y+2)>(outside?.88:.93))
   objs.push({depth:x+y,draw:()=>tree(x+.5,y+.5,.85+hash(x,y)*.4)})
 }
 // Flower beds and low shrubs around the cottages.
 const bed=(x:number,y:number,variant:number)=>{
  const p=project(x,y);if(!visible(p))return
  box(x,y,.8,.52,4,'#76543a');box(x+.04,y+.04,.72,.43,1,'#554337',4)
  for(let i=0;i<7;i++){
   const q=project(x+.1+(i%4)*.16,y+.13+Math.floor(i/4)*.23,6)
   rect(q.x,q.y-6,2,7,'#4b7643');rect(q.x-3,q.y-8,6,3,variant?'#e6a1b8':'#e5b574')
   rect(q.x-1,q.y-9,2,2,'#f6d897')
  }
 }
 const plazaBed=(x:number,y:number)=>{
  box(x-.1,y-.1,1.35,.95,4,'#a28b78')
  box(x,y,1.15,.75,2,'#574638',4)
  for(let i=0;i<12;i++){
   const xx=x+.1+(i%4)*.27,yy=y+.12+Math.floor(i/4)*.23,p=project(xx,yy,8)
   rect(p.x-2,p.y-7,5,8,'#527b48')
   rect(p.x-3,p.y-9,6,4,i%3===0?'#d99aaf':i%3===1?'#e5b777':'#bca0ca')
   rect(p.x-1,p.y-10,2,2,'#f0d89a')
  }
 }
 plazaBeds.forEach(({x,y})=>objs.push({depth:x+y+1.8,draw:()=>plazaBed(x,y)}))
 ;[[7.4,25.8,0],[7.4,26.7,1],[11.1,25.8,1],[14.3,25.8,1],[18.2,25.8,0],[18.2,26.7,1],
 [10.1,9,1],[16.2,9,0],[10.1,19.2,0],[16.2,19.2,1]].forEach(([x,y,v])=>objs.push({depth:x+y+1,draw:()=>bed(x,y,v)}))
 ;[[7.7,26.4],[14.7,26.4],[10,8],[16.2,8],[10,18.5],[17.5,18.5]].forEach(([x,y])=>objs.push({depth:x+y+1,draw:()=>lamp(x,y)}))
 // Small cottage fences and planted borders
 const fence=(x:number,y:number,len:number)=>{
  for(let i=0;i<=len;i++){const p=project(x+i*.35,y);rect(p.x-2,p.y-13,4,14,'#805b38');rect(p.x-2,p.y-14,4,2,'#bb8954')}
  wp([[x,y,7],[x+len*.35,y,7],[x+len*.35,y,10],[x,y,10]],'#b48350')
 }
 ;[[7.5,24,3],[18.5,24,3],[7.5,22.5,3],[15,22.5,3]].forEach(([x,y,n])=>objs.push({depth:x+y+1,draw:()=>fence(x,y,n)}))
 ;[[5,6],[22,6],[7,14],[20,14],[7,22],[22,22],[12,10],[17,11],[12,19],[17,20]].forEach(([x,y])=>objs.push({depth:x+y,draw:()=>lamp(x,y)}))
 objs.push({depth:29,draw:fountain})
 objs.push({depth:player.x+player.y+1,draw:()=>avatar(player,identity)})
 others.forEach(p=>objs.push({depth:p.x+p.y+1,draw:()=>avatar(p,identity==='alinur'?'nailee':'alinur')}))
 if(bubu&&visible(project(bubu.x,bubu.y))){
  objs.push({depth:bubu.x+bubu.y+1,draw:()=>{
   const p=project(bubu.x,bubu.y);c.save();c.translate(p.x,p.y);c.scale(1/WORLD_SCALE,1/WORLD_SCALE)
   c.fillStyle='#283e32';c.beginPath();c.ellipse(2,0,12,4,0,0,Math.PI*2);c.fill()
   const tail=Math.sin(time*4)*2
   rect(8,-14,4,11,'#67432d');rect(11,-20+tail,4,9,'#91603a');rect(14,-22+tail,4,5,'#ad7847')
   rect(-7,-8,5,8,'#573a29');rect(2,-8,5,8,'#573a29');rect(-8,-18,16,13,'#795031')
   rect(-5,-17,10,10,'#bb8956');rect(-11,-16,4,12,'#795031');rect(7,-16,4,11,'#795031')
   rect(-9,-28,18,13,'#563822');rect(-11,-25,4,7,'#9c693d');rect(7,-25,4,7,'#9c693d')
   rect(-6,-25,12,9,'#d4a16a');rect(-4,-23,2,3,'#352920');rect(3,-23,2,3,'#352920')
   rect(-3,-18,7,3,'#b77d49');c.font='bold 14px monospace';c.textAlign='center'
   rect(-24,-46,48,18,'#392c27');c.fillStyle='#f1d396';c.fillText('bubu',0,-32);c.restore()
  }})
 }
 objs.sort((a,b)=>a.depth-b.depth).forEach(o=>o.draw())
}
export function canWalk(x:number,y:number) {
 return x>.6&&y>.6&&x<29.3&&y<29.3&&isRoad(Math.floor(x),Math.floor(y))&&
  !plazaBeds.some(b=>x>b.x-.2&&x<b.x+1.45&&y>b.y-.2&&y<b.y+.95)&&
  !(x>13.65&&x<15.65&&y>13.75&&y<15.75)&&!allBuildings.some(b=>{const {w,d}=buildingSize(b.id);return x>b.x-.16&&x<b.x+w+.16&&y>b.y-.16&&y<b.y+d+.16})
}
export function phase(t:number) {
 const f=((t%5400)+5400)%5400/5400
 const keys=[[0,.3],[.1,1],[.32,1],[.43,.35],[.52,.12],[.88,.12],[1,.3]]
 let light=.12
 for(let i=1;i<keys.length;i++)if(f<=keys[i][0]){const [a,x]=keys[i-1],[b,y]=keys[i];let u=(f-a)/(b-a);u=u*u*(3-2*u);light=x+(y-x)*u;break}
 const label=f<.1?'Sunrise':f<.32?'Day':f<.43?'Sunset':f<.52?'Twilight':f<.88?'Night':'Twilight'
 return {light,label}
}

// Cached pixel sprites keep the forest crisp at every camera zoom.
const treeCache:HTMLCanvasElement[]=[]
function treeSprite(variant:number){
 if(treeCache[variant])return treeCache[variant]
 const canvas=document.createElement('canvas');canvas.width=76;canvas.height=80
 const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false
 const r=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 c.fillStyle='#264632';c.beginPath();c.ellipse(40,73,29,6,0,0,Math.PI*2);c.fill()
 r(33,46,10,28,'#59412e');r(35,46,4,27,'#89603a');r(40,53,2,17,'#6b4d32')
 const lobes=variant===0?[[24,35,16,20],[48,35,18,22],[36,19,19,16],[36,43,24,15]]:
  [[23,36,17,18],[48,34,18,20],[34,19,18,16],[36,46,23,13]]
 if(variant<2){
  for(let y=2;y<61;y+=2)for(let x=3;x<72;x+=2){
   const ds=lobes.map(([a,b,rx,ry])=>((x-a)/rx)**2+((y-b)/ry)**2),d=Math.min(...ds)
   if(d>1+(hash(x,y)-.5)*.13)continue
   const n=hash(x+variant*17,y),light=(1-y/65)*.55+(1-x/80)*.25+n*.3
   const col=d>.86&&y>29?'#294b32':light>.85?'#78a25b':light>.69?'#648f4f':light>.52?'#527d44':light>.37?'#426b3d':'#355c35'
   r(x,y,2,2,col)
  }
  if(variant===1)for(const [x,y] of [[21,35],[47,27],[36,43],[53,43],[28,19]]){r(x,y,3,3,'#bd7750');r(x,y,2,1,'#f0ba6b')}
 }else{
  for(let layer=0;layer<5;layer++){
   const top=3+layer*10,half=8+layer*4,base=top+20
   for(let y=top;y<base;y+=2){const w=Math.min(half,(y-top)*half/13+2)
    for(let x=Math.round(38-w);x<38+w;x+=2){
     const n=hash(x+layer,y);r(x,y,2,2,y>base-4?'#315b38':x<36&&n>.52?'#719654':n>.65?'#54804a':'#426d40')
    }
   }
  }
 }
 treeCache[variant]=canvas;return canvas
}
