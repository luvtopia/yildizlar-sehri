import {useEffect,useState} from 'react'
import {Multiplayer,Solo} from '../games/Arcade'
import {Cafe} from './Cafe'
import {Library,Post} from './Shared'
import {Observatory} from './Observatory'
import {wishLetters,letterUnlock} from '../../data/wishLetters'
import {places} from '../../engine/world'
export function Location({id,identity,close,notify,game='Tic-Tac-Toe'}:{id:string;identity:string;close:()=>void;notify:(s:string)=>void;game?:string}){
 const [selected,setSelected]=useState(0),[now,setNow]=useState(Date.now())
 useEffect(()=>{const fn=(e:KeyboardEvent)=>{if(e.key==='Escape')close()};const timer=setInterval(()=>setNow(Date.now()),30000);window.addEventListener('keydown',fn);return()=>{clearInterval(timer);window.removeEventListener('keydown',fn)}},[close])
 const games=['Tic-Tac-Toe','Battleship','Rock-Paper-Scissors','Snake','Memory','Sliding Puzzle']
 const active=wishLetters.find(l=>l.month===selected)
 return <div className="overlay" onMouseDown={close}><div className={'modal location-'+id} role="dialog" aria-modal="true" aria-label={places.find(p=>p.id===id)?.name} onMouseDown={e=>e.stopPropagation()}>
 <button className="close" aria-label="Close" onClick={close}>×</button><p className="eyebrow">TOWN DESTINATION</p><h2>{places.find(p=>p.id===id)?.name}</h2>
 {id==='tower'&&<><p>One letter opens on the first day of each month in Turkey.</p><div className="letter-grid">{wishLetters.map(l=>{const date=letterUnlock(l.year,l.calendarMonth),ready=now>=+date;return <button key={l.month} disabled={!ready} onClick={()=>setSelected(l.month)}>{ready?'✉':'🔒'} Month {l.month}<small>{ready?l.title:'Opens '+date.toLocaleDateString('en',{timeZone:'Europe/Istanbul',month:'short',day:'numeric',year:'numeric'})}</small></button>})}</div>
 {active&&<article><h3>{active.title}</h3><p>{active.body}</p></article>}</>}
 {id==='cafe'&&<Cafe/>}
 {id==='library'&&<Library identity={identity} notify={notify}/>}
 {id==='post'&&<Post identity={identity} notify={notify}/>}
 {id==='observatory'&&<Observatory identity={identity} notify={notify}/>}
 {id==='arcade'&&<><h3>{game==='Memory'?'Memory Cards':game}</h3><div key={game}>{games.slice(0,3).includes(game)?<Multiplayer game={game} identity={identity} notify={notify}/>:<Solo game={game} identity={identity} notify={notify}/>}</div></>}
 {['alinur','nailee'].includes(id)&&<article><h3>Welcome home</h3><p>{id}’s cozy cottage sits beside the town entrance.</p></article>}
 </div></div>
}
