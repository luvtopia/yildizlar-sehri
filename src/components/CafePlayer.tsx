import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {supabase,entries,saveEntry,updateEntry,deleteEntry,type Entry} from '../lib/supabase'
import {localFile} from '../lib/cafeAudio'

type Playback={trackId:string;playing:boolean;offset:number;at:number;version:number;loop:boolean;shuffle:boolean}
const empty:Playback={trackId:'',playing:false,offset:0,at:0,version:0,loop:false,shuffle:false}
type Player={tracks:Entry[];state:Playback;volume:number;blocked:boolean;busy:boolean;
 play:(id:string)=>void;toggle:()=>void;skip:(d:number)=>void;stop:()=>void;
 setLoop:()=>void;setShuffle:()=>void;setVolume:(n:number)=>void;enable:()=>void;
 upload:(f:File)=>Promise<void>;remove:(e:Entry)=>Promise<void>}
const Context=createContext<Player|null>(null)
export const usePlayer=()=>{const p=useContext(Context);if(!p)throw Error('Player unavailable');return p}
export function PlayerProvider({identity,notify,children}:{identity:string;notify:(s:string)=>void;children:ReactNode}){
 const [tracks,setTracks]=useState<Entry[]>([]),[state,setState]=useState<Playback>(empty)
 const [volume,setVolume]=useState(.65),[source,setSource]=useState<{id:string;url:string}|null>(null),[blocked,setBlocked]=useState(false),[busy,setBusy]=useState(false)
 const src=source?.id===state.trackId?source.url:''
 const audio=useRef<HTMLAudioElement>(null),current=useRef(state),list=useRef(tracks),identityRef=useRef(identity),notice=useRef(notify)
 const channel=useRef<ReturnType<NonNullable<typeof supabase>['channel']>|null>(null)
 identityRef.current=identity;notice.current=notify;list.current=tracks
 const accept=(s:Playback)=>{
  if(!s||s.version<current.current.version)return
  const normalized={...s,at:Date.now()}
  current.current=normalized
  setState(normalized)
 }
 useEffect(()=>{
  let alive=true
  const load=()=>{void entries('cafe:tracks').then(t=>{if(alive)setTracks(t)}).catch(()=>{if(alive)notice.current('Could not load café tracks')})
   void entries('cafe:playback').then(t=>{if(alive&&t[0])accept(t[0].data as Playback)}).catch(()=>{if(alive)notice.current('Could not load café playback')})}
  load();window.addEventListener('town-update',load)
  if(supabase&&identity){
   const ch=supabase.channel('town-cafe-player');channel.current=ch
   ch.on('broadcast',{event:'playback'},({payload})=>accept(payload as Playback))
    .on('broadcast',{event:'playback-request'},()=>{void ch.send({type:'broadcast',event:'playback',payload:current.current})})
    .subscribe(status=>{
     if(status==='SUBSCRIBED')void ch.send({type:'broadcast',event:'playback-request',payload:{identity}})
    })
  }
  return()=>{alive=false;window.removeEventListener('town-update',load);if(channel.current){void supabase?.removeChannel(channel.current);channel.current=null}}
 },[identity])
 const commit=(patch:Partial<Playback>)=>{
  const next={...current.current,...patch,version:current.current.version+1}
  current.current=next;setState(next)
  void channel.current?.send({type:'broadcast',event:'playback',payload:next})
  void (async()=>{try{
   const rows=await entries('cafe:playback')
   if(rows[0])await updateEntry(rows[0],next)
   else await saveEntry('cafe:playback',identityRef.current,next)
  }catch{notice.current('Could not save shared playback')}})()
 }
 const position=()=>{const s=current.current;return s.offset+(s.playing?Math.max(0,(Date.now()-s.at)/1000):0)}
 const play=(id:string)=>{if(!id)return
  const s=current.current
  if(s.trackId===id&&!s.playing){commit({playing:true,at:Date.now()})}
  else commit({trackId:id,playing:true,offset:0,at:Date.now()})
  if(audio.current?.src&&s.trackId===id)void audio.current.play().catch(()=>setBlocked(true))
 }
 const toggle=()=>{const s=current.current
  if(s.playing){commit({playing:false,offset:position(),at:Date.now()});audio.current?.pause()}
  else play(s.trackId||list.current[0]?.id||'')
 }
 const skip=(d:number)=>{const t=list.current;if(!t.length)return
  const s=current.current,i=t.findIndex(v=>v.id===s.trackId)
  const next=s.shuffle&&t.length>1?(Math.max(0,i)+1+(s.version%(t.length-1)))%t.length:(i+d+t.length)%t.length
  commit({trackId:t[next].id,playing:s.playing,offset:0,at:Date.now()})
 }
 const track=tracks.find(t=>t.id===state.trackId)
 useEffect(()=>{
  let alive=true,objectUrl='';setSource(null);setBlocked(false)
  if(!track)return
  const load=async()=>{
   const path=String(track.data.path)
   let blob:Blob|undefined
   if(supabase){const result=await supabase.storage.from('cafe-audio').download(path);if(result.error)throw result.error;blob=result.data||undefined}
   else blob=await localFile(path)
   if(!alive||!blob)return
   objectUrl=URL.createObjectURL(blob);setSource({id:track!.id,url:objectUrl})
  }
  void load().catch(()=>notice.current('Audio unavailable'))
  return()=>{alive=false;if(objectUrl)URL.revokeObjectURL(objectUrl)}
 },[track?.id])
 useEffect(()=>{
  const el=audio.current;if(!el||!src)return
  el.volume=volume
  const sync=()=>{
   const s=current.current,desired=position()
   if(Number.isFinite(el.duration)&&desired>=el.duration&&s.playing){el.currentTime=0;return}
   if(Math.abs(el.currentTime-desired)>1.3)try{el.currentTime=desired}catch{}
  }
  if(state.playing){
   sync();void el.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true))
  }else el.pause()
  const timer=window.setInterval(()=>{if(!el.paused)sync()},1500)
  return()=>clearInterval(timer)
 },[src,state,volume])
 useEffect(()=>{
  const unlock=()=>{
   const el=audio.current
   if(!el||!src||!current.current.playing)return
   void el.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true))
  }
  window.addEventListener('pointerdown',unlock,{passive:true})
  window.addEventListener('keydown',unlock)
  return()=>{window.removeEventListener('pointerdown',unlock);window.removeEventListener('keydown',unlock)}
 },[src])
 const enable=()=>{const el=audio.current;if(el&&src)void el.play().then(()=>setBlocked(false)).catch(()=>setBlocked(true))}
 const upload=async(f:File)=>{
  if(!f.name.toLowerCase().endsWith('.mp3')||f.size>20*1024*1024){notice.current('Choose an MP3 up to 20 MB');return}
  setBusy(true);const path=crypto.randomUUID()+'.mp3'
  try{
   if(supabase){const {error}=await supabase.storage.from('cafe-audio').upload(path,f);if(error)throw error}
   else await localFile(path,f)
   await saveEntry('cafe:tracks',identity,{name:f.name,path})
   setTracks(await entries('cafe:tracks'));notice.current('Track added')
  }catch{notice.current('Upload failed')}finally{setBusy(false)}
 }
 const remove=async(t:Entry)=>{
  try{
   if(current.current.trackId===t.id)commit({trackId:'',playing:false,offset:0,at:Date.now()})
   if(supabase){const {error}=await supabase.storage.from('cafe-audio').remove([String(t.data.path)]);if(error)throw error}
   else await localFile(String(t.data.path),null)
   await deleteEntry(t.id,t.kind);setTracks(await entries('cafe:tracks'));notice.current('Track deleted')
  }catch{notice.current('Could not delete track')}
 }
 const value:Player={tracks,state,volume,blocked,busy,play,toggle,skip,stop:()=>commit({playing:false,offset:0,at:Date.now()}),
  setLoop:()=>commit({loop:!current.current.loop}),setShuffle:()=>commit({shuffle:!current.current.shuffle}),setVolume,enable,upload,remove}
 return <Context.Provider value={value}>
  <audio ref={audio} src={src||undefined} onLoadedMetadata={()=>{const el=audio.current;if(el&&Number.isFinite(el.duration))try{el.currentTime=Math.min(position(),el.duration)}catch{}}}
   onEnded={()=>{const s=current.current;if(!s.playing)return
    if(s.loop)commit({offset:0,at:Date.now()})
    else skip(1)
   }}/>
  {children}
 </Context.Provider>
}
export function MusicHud(){
 const p=usePlayer(),[open,setOpen]=useState(false),track=p.tracks.find(t=>t.id===p.state.trackId)
 return <div className="music-hud">
  <button className="pixel-frame music-toggle" onClick={()=>setOpen(!open)} aria-expanded={open}>♫ {p.state.playing?'Music playing':'Music'}</button>
  {open&&<div className="music-pop pixel-frame">
   <strong>{track?String(track.data.name):'No track selected'}</strong>
   {p.blocked&&p.state.playing&&<button onClick={p.enable}>Enable audio</button>}
   <div className="music-buttons"><button onClick={()=>p.skip(-1)} disabled={!p.tracks.length}>Previous</button>
    <button onClick={p.toggle} disabled={!p.tracks.length}>{p.state.playing?'Pause':'Play'}</button>
    <button onClick={()=>p.skip(1)} disabled={!p.tracks.length}>Next</button><button onClick={p.stop}>Stop</button></div>
   <label>Volume <input type="range" min="0" max="1" step=".01" value={p.volume} onChange={e=>p.setVolume(+e.target.value)}/></label>
   <div className="music-buttons"><button className={p.state.loop?'selected':''} onClick={p.setLoop}>Loop</button><button className={p.state.shuffle?'selected':''} onClick={p.setShuffle}>Shuffle</button></div>
  </div>}
 </div>
}
