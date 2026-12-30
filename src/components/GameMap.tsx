import {useEffect,useState} from 'react'
import {allBuildings,buildingSize,isRoad,places,project} from '../engine/world'
import type {Motion} from './TownCanvas'
type Props={motion:React.RefObject<Motion>;large?:boolean;openMap?:()=>void;visit?:(id:string)=>void}
export function GameMap({motion,large=false,openMap,visit}:Props){
 const [pos,setPos]=useState({...motion.current.position})
 useEffect(()=>{const timer=setInterval(()=>setPos({...motion.current.position}),200);return()=>clearInterval(timer)},[motion])
 const p=project(pos.x,pos.y)
 const diamond=(x:number,y:number,w:number,d:number)=>[project(x,y),project(x+w,y),project(x+w,y+d),project(x,y+d)].map(q=>q.x+','+q.y).join(' ')
 return <div className={'game-map-frame '+(large?'large':'mini')}>
 {!large&&<button className="map-open" onClick={openMap} aria-label="Open town map"><span className="map-heading">Town map <kbd>M</kbd></span></button>}
 <svg viewBox="-1000 -45 2000 1050" className="game-map-svg" role="img" aria-label="Town map">
 <polygon points={diamond(0,0,30,30)} fill="#42664b" stroke="#a28b58" strokeWidth="8"/>
 {Array.from({length:30*30},(_,i)=>{const x=i%30,y=Math.floor(i/30);return isRoad(x,y)?<polygon key={i} points={diamond(x,y,1,1)} fill={i%3?'#938087':'#82747a'}/>:null})}
 {Array.from({length:95},(_,i)=>{const x=(i*17.13)%30,y=(i*11.71)%30,q=project(x,y);return <rect key={i} x={q.x} y={q.y} width="10" height="7" fill="#72915b"/>})}
 {allBuildings.map(b=>{const {w,d}=buildingSize(b.id),q=project(b.x+w/2,b.y+d/2);return <g key={b.id} onClick={()=>visit?.(b.id)} style={{cursor:visit?'pointer':undefined}}>
 <polygon points={diamond(b.x,b.y,w,d)} fill="#d4a778" stroke="#493a3c" strokeWidth="4"/>
 <polygon points={diamond(b.x-.15,b.y-.15,w+.3,d+.3)} fill={b.roof} transform="translate(0 -16)"/>
 {large&&<text x={q.x} y={q.y-30} fill="#f4dcaa" fontSize="25" fontFamily="monospace" textAnchor="middle" stroke="#26202a" strokeWidth="5" paintOrder="stroke">{b.name}</text>}
 </g>})}
 <circle cx={p.x} cy={p.y} r="22" fill="#f9d482" stroke="#302330" strokeWidth="7"/><circle cx={p.x} cy={p.y} r="8" fill="#fff0be"/>
 </svg>
 {!large&&<button className="map-expand" onClick={openMap} aria-label="Expand town map"/>}
 </div>
}
