import {HudIcon} from './components/HudIcon'
import {GameMap} from './components/GameMap'
import {InteriorCanvas} from './components/InteriorCanvas'
import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {TownCanvas,type Motion} from './components/TownCanvas'
import {places,phase,nearbyDoor,doorPoint,type Point} from './engine/world'
import {supabase,connectionMode,readLocal,writeLocal,entries,saveEntry,updateEntry,loginPlayer,tables,type Entry,type PlayerSession} from './lib/supabase'
import {Location} from './components/locations/Location'
import {PlayerProvider,MusicHud} from './components/CafePlayer'
import './style.css'
const names=places.filter(p=>!['alinur','nailee'].includes(p.id))
function App(){
 const [session,setSession]=useState<PlayerSession|null>(()=>readLocal<PlayerSession|null>('session',null))
 const [identity,setIdentity]=useState<string>(()=>session?.username||'')
 const [loginChoice,setLoginChoice]=useState<'alinur'|'nailee'|null>(null)
 const [password,setPassword]=useState('')
 const [loginError,setLoginError]=useState('')
 const [loginLoading,setLoginLoading]=useState(false)
 const [profileMenu,setProfileMenu]=useState(false),[together,setTogether]=useState(false),[follow,setFollow]=useState(true),[mapOpen,setMapOpen]=useState(false),[emoteMenu,setEmoteMenu]=useState(false)
 const [room,setRoom]=useState<string|null>(null),[transition,setTransition]=useState(false)
 const [arcadeGame,setArcadeGame]=useState('Tic-Tac-Toe')
 const sceneRef=useRef('town'),transitionRef=useRef(false),outsidePos=useRef({x:10,y:23})
 const [panel,setPanel]=useState<string|null>(null),[chat,setChat]=useState(false),[wardrobe,setWardrobe]=useState(false)
 const [outfit,setOutfit]=useState(()=>readLocal('outfit:'+identity,'Hoodie')),[emote,setEmote]=useState(''),[online,setOnline]=useState(false)
 const [messages,setMessages]=useState<Entry[]>([]),[message,setMessage]=useState(''),[unread,setUnread]=useState(0),[clock,setClock]=useState(()=>Date.now()/1000),[notice,setNotice]=useState('')
 const [connection,setConnection]=useState<'local'|'misconfigured'|'connecting'|'connected'|'error'>(()=>connectionMode==='remote'?'connecting':connectionMode)
 const motion=useRef<Motion>({position:identity==='alinur'?{x:10,y:26.5}:{x:16,y:26.5},keys:new Set(),joystick:{x:0,y:0},remote:[],identity,emote:'',look:outfit,remoteLook:'Hoodie',bubble:'',remoteBubble:'',remoteEmote:'',follow:true,paused:false})
 const channel=useRef<ReturnType<NonNullable<typeof supabase>['channel']>|null>(null)
 const joystickRef=useRef<HTMLDivElement>(null)
 const bubbleTimer=useRef<ReturnType<typeof setTimeout>|null>(null),remoteTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const chatRef=useRef(chat);chatRef.current=chat
 const notify=(s:string)=>{setNotice(s);window.setTimeout(()=>setNotice(''),2600)}
 const setJoystick=(e:React.PointerEvent<HTMLDivElement>)=>{
  const el=joystickRef.current
  if(!el)return
  const rect=el.getBoundingClientRect(),radius=Math.max(1,rect.width/2-20)
  const dx=e.clientX-(rect.left+rect.width/2),dy=e.clientY-(rect.top+rect.height/2)
  const distance=Math.hypot(dx,dy),scale=distance>radius?radius/distance:1
  const x=dx*scale,y=dy*scale,magnitude=Math.hypot(x,y)/radius
  const deadZone=.12,adjusted=magnitude<=deadZone?0:(magnitude-deadZone)/(1-deadZone)
  motion.current.joystick=adjusted?{x:x/radius*adjusted,y:y/radius*adjusted}:{x:0,y:0}
  el.style.setProperty('--stick-x',`${x}px`)
  el.style.setProperty('--stick-y',`${y}px`)
 }
 const releaseJoystick=()=>{
  motion.current.joystick={x:0,y:0}
  joystickRef.current?.style.setProperty('--stick-x','0px')
  joystickRef.current?.style.setProperty('--stick-y','0px')
 }
 const open=(id:string)=>{if(id==='fountain'){notify('A wish rises from the fountain ✨');return}setPanel(id);setWardrobe(false)}
 useEffect(()=>{motion.current.paused=!!panel||wardrobe||mapOpen||transition||!identity;motion.current.emote=emote;motion.current.look=outfit;if(motion.current.paused)motion.current.keys.clear()},[panel,wardrobe,mapOpen,transition,identity,emote,outfit])
 useEffect(()=>{
  const timer=setInterval(()=>setClock(Date.now()/1000),15000)
  const down=(e:KeyboardEvent)=>{if((e.target as HTMLElement).matches('input,textarea,select'))return
   let k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault()
   if(k==='escape'){setPanel(null);setWardrobe(false);setMapOpen(false);setEmoteMenu(false);setChat(false);return}
   if(k==='m'&&sceneRef.current==='town'){setPanel(null);setWardrobe(false);setMapOpen(v=>!v);return}
   if(motion.current.paused)return
   if(k==='e'||k==='enter'){e.preventDefault();window.dispatchEvent(new Event('town-interact'));return}
      motion.current.keys.add(k)}
  const up=(e:KeyboardEvent)=>motion.current.keys.delete(e.key.toLowerCase())
  const blur=()=>motion.current.keys.clear()
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur)
  return()=>{clearInterval(timer);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)}
 },[])
 useEffect(()=>{
  motion.current.identity=identity
  if(!supabase||!identity)return
  let ch:ReturnType<NonNullable<typeof supabase>['channel']>|null=null
  let reconnectTimer:number|null=null,retry=0,lastPresence=0
  let lastSitting=!!motion.current.sitting,lastDancing=!!motion.current.dancing,alive=true,subscribed=false
  setConnection('connecting')
  const refreshPresence=()=>{
   if(!ch)return
   const state=ch.presenceState<{identity:string;x:number;y:number;outfit:string;scene?:string;sitting?:boolean;dancing?:boolean}>()
   const others=Object.values(state).flat().filter(v=>v.identity!==identity&&(v.scene||'town')===sceneRef.current)
   setOnline(others.length>0)
   motion.current.remote=others.length>0?others.map(v=>({x:v.x,y:v.y})):[]
   motion.current.remoteLook=others[0]?.outfit||'Hoodie'
   motion.current.remoteSitting=!!others[0]?.sitting
   motion.current.remoteDancing=!!others[0]?.dancing
  }
  const track=async(p:Point)=>{
   if(!ch||!subscribed)return
   const result=await ch.track({identity,...p,outfit,scene:sceneRef.current,sitting:!!motion.current.sitting,dancing:!!motion.current.dancing})
   if(alive&&result!=='ok')setConnection('error')
  }
  const scheduleReconnect=()=>{
   if(!alive||reconnectTimer!==null)return
   setConnection('connecting')
   setOnline(false)
   motion.current.remote=[]
   const delay=Math.min(8000,750*Math.pow(2,retry++))
   reconnectTimer=window.setTimeout(async()=>{
    reconnectTimer=null
    if(!alive)return
    if(ch){const old=ch;ch=null;channel.current=null;await supabase!.removeChannel(old)}
    setupChannel()
   },delay)
  }
  const setupChannel=()=>{
   if(!alive)return
   setConnection('connecting')
   ch=supabase!.channel('star-town',{config:{presence:{key:identity},broadcast:{ack:true}}});channel.current=ch
   motion.current.onMove=p=>{const sitting=!!motion.current.sitting
    const dancing=!!motion.current.dancing
    if(!ch||!subscribed)return
    void ch.send({type:'broadcast',event:'move',payload:{identity,scene:sceneRef.current,...p,sitting,dancing}})
    if(sitting!==lastSitting||dancing!==lastDancing||Date.now()-lastPresence>1000){
     lastSitting=sitting;lastDancing=dancing;lastPresence=Date.now()
     void track(p).catch(()=>{if(alive)setConnection('error')})
    }
   }
   ch.on('presence',{event:'sync'},refreshPresence)
    .on('presence',{event:'join'},refreshPresence)
    .on('presence',{event:'leave'},refreshPresence)
    .on('broadcast',{event:'move'},({payload})=>{if(payload.identity!==identity&&(payload.scene||'town')===sceneRef.current){motion.current.remote=[{x:payload.x,y:payload.y}];motion.current.remoteSitting=!!payload.sitting;motion.current.remoteDancing=!!payload.dancing}})
    .on('broadcast',{event:'emote'},({payload})=>{if(payload.identity!==identity&&(payload.scene||'town')===sceneRef.current){motion.current.remoteEmote=payload.emote;setTimeout(()=>{motion.current.remoteEmote=''},2500)}})
    .on('broadcast',{event:'speech'},({payload})=>{if(payload.identity!==identity&&(payload.scene||'town')===sceneRef.current){motion.current.remoteBubble=payload.text;if(remoteTimer.current)clearTimeout(remoteTimer.current);remoteTimer.current=setTimeout(()=>{motion.current.remoteBubble=''},5000)}})
   tables.forEach(table=>ch!.on('postgres_changes',{event:'*',schema:'public',table},({new:row,eventType})=>{
    const e=row as Entry;if(table==='chat_messages'&&eventType==='INSERT'&&e.author!==identity){setMessages(m=>[e,...m]);if(!chatRef.current)setUnread(n=>n+1)}
    window.dispatchEvent(new Event('town-update'))
   }))
   const thisChannel=ch
   thisChannel.subscribe(status=>{
    if(!alive)return
    if(ch!==thisChannel)return
    if(status==='SUBSCRIBED'){
     subscribed=true;retry=0;setConnection('connected')
     void track(motion.current.position).then(refreshPresence).catch(()=>{if(alive)setConnection('error')})
    }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
     subscribed=false
     scheduleReconnect()
    }
   })
  }
  const onOnline=()=>{if(!subscribed)scheduleReconnect()}
  const onVisibility=()=>{if(document.visibilityState==='visible'&&!subscribed)scheduleReconnect()}
  setupChannel()
  window.addEventListener('online',onOnline)
  document.addEventListener('visibilitychange',onVisibility)
  return()=>{
   alive=false
   if(reconnectTimer!==null){window.clearTimeout(reconnectTimer);reconnectTimer=null}
   window.removeEventListener('online',onOnline)
   document.removeEventListener('visibilitychange',onVisibility)
   if(ch)void supabase!.removeChannel(ch)
   channel.current=null
  }
 },[identity,outfit,room])
 useEffect(()=>{entries('chat').then(setMessages).catch(()=>notify('Could not load chat'));if(identity)entries('player:settings').then(a=>{const e=a.find(x=>x.author===identity);if(e){setOutfit(String(e.data.outfit));writeLocal('outfit:'+identity,e.data.outfit)}}).catch(()=>notify('Could not load outfit'))},[identity])
 const send=async()=>{if(!message.trim())return;try{const e=await saveEntry('chat',identity,{text:message.trim().slice(0,300)});setMessages(m=>[e,...m]);motion.current.bubble=message.trim();if(bubbleTimer.current)clearTimeout(bubbleTimer.current);bubbleTimer.current=setTimeout(()=>{motion.current.bubble=''},5000);void channel.current?.send({type:'broadcast',event:'speech',payload:{identity,scene:sceneRef.current,text:message.trim()}});setMessage('');notify('Message sent')}catch{notify('Could not send message')}}
 const changeEmote=(v:string)=>{setEmote(v);void channel.current?.send({type:'broadcast',event:'emote',payload:{identity,scene:sceneRef.current,emote:v}});setTimeout(()=>setEmote(''),2500)}
 const selectIdentity=async(v:'alinur'|'nailee')=>{
  setLoginError('')
  setLoginLoading(true)
  try{
   const next=await loginPlayer(v,password)
   writeLocal('session',next)
   writeLocal('identity',next.username)
   setSession(next);setIdentity(next.username);setPassword('')
   motion.current.position=next.username==='alinur'?{x:10,y:26.5}:{x:16,y:26.5}
   motion.current.identity=next.username
   setOutfit(readLocal('outfit:'+next.username,next.outfit||'Hoodie'))
  }catch(error){setLoginError(error instanceof Error?error.message:'Could not log in')}
  finally{setLoginLoading(false)}
 }
 const logout=()=>{writeLocal('session',null);writeLocal('identity','');setSession(null);setIdentity('');setLoginChoice(null);setPassword('');setProfileMenu(false)}
 const chooseOutfit=(v:string)=>{setOutfit(v);writeLocal('outfit:'+identity,v);setWardrobe(false);notify('Outfit updated');void entries('player:settings').then(async a=>{const e=a.find(x=>x.author===identity);if(e)await updateEntry(e,{outfit:v});else await saveEntry('player:settings',identity,{outfit:v})}).catch(()=>notify('Could not save outfit'))}
 useEffect(()=>{const timer=setInterval(()=>{const m=motion.current;setTogether(m.remote.some(p=>Math.hypot(p.x-14.65,p.y-14.75)<2)&&Math.hypot(m.position.x-14.65,m.position.y-14.75)<2)},500);return()=>clearInterval(timer)},[])
 const enterRoom=(id:string)=>{
  const b=nearbyDoor(motion.current.position)
  if(!b||b.id!==id||transitionRef.current||sceneRef.current!=='town')return
  transitionRef.current=true;setTransition(true);motion.current.paused=true;outsidePos.current={...motion.current.position}
  setTimeout(()=>{sceneRef.current=id;motion.current.sitting=false;motion.current.remoteSitting=false;motion.current.dancing=false;motion.current.remoteDancing=false;motion.current.position=id==='garden'?{x:6.07,y:9.2}:{x:9.25,y:9.25};motion.current.remote=[];setRoom(id);setTransition(false);transitionRef.current=false},1000)
 }
 const exitRoom=()=>{
  if(transitionRef.current||sceneRef.current==='town')return
  transitionRef.current=true;setTransition(true);motion.current.paused=true
  setTimeout(()=>{sceneRef.current='town';motion.current.sitting=false;motion.current.remoteSitting=false;motion.current.dancing=false;motion.current.remoteDancing=false;motion.current.position={...outsidePos.current};motion.current.remote=[];setRoom(null);setTransition(false);transitionRef.current=false},700)
 }
 useEffect(()=>{
  const interact=()=>{if(motion.current.paused||sceneRef.current!=='town')return
   const b=nearbyDoor(motion.current.position);if(b)enterRoom(b.id)
   else if(Math.hypot(motion.current.position.x-14.65,motion.current.position.y-14.75)<2)open('fountain')
  }
  window.addEventListener('town-interact',interact);return()=>window.removeEventListener('town-interact',interact)
 },[])
 const ph=phase(clock)
 if(!identity)return <div className="game-shell login-scene"><main className="world game-world"><TownCanvas motion={motion} onEnter={()=>{}}/></main><div className="scene-vignette"/><div className="game-login-wrap"><div className="game-login pixel-frame"><div className="login-star"><HudIcon name="star"/></div><p className="eyebrow">Star Town</p><h1>Yıldızlar Şehri</h1>
  {!loginChoice?<><p>Choose your character to enter the town.</p><div className="login-choices">{(['alinur','nailee'] as const).map(v=><button key={v} onClick={()=>{setLoginChoice(v);setLoginError('')}}><HudIcon name="portrait" identity={v}/>{v}</button>)}</div></>:<form className="login-form" onSubmit={e=>{e.preventDefault();void selectIdentity(loginChoice)}}><p>Sign in as <b>{loginChoice}</b></p><label htmlFor="game-password">Password</label><input id="game-password" type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="current-password" required/><button disabled={loginLoading} type="submit">{loginLoading?'Signing in…':'Enter town'}</button>{loginError&&<small className="login-error">{loginError}</small>}<button type="button" className="login-back" onClick={()=>{setLoginChoice(null);setPassword('');setLoginError('')}}>Back</button></form>}
 </div></div></div>
 return <PlayerProvider identity={identity} notify={notify}><div className="game-shell">
  <main className="world game-world">{room?<InteriorCanvas id={room} motion={motion} identity={identity} notify={notify} onExit={exitRoom} onActivity={game=>{if(game)setArcadeGame(game);open(room)}}/>:<TownCanvas motion={motion} onEnter={enterRoom}/>}</main>
  <div className="scene-vignette"/>
  <MusicHud/>
  <div className="game-hud">
   <div className="game-left"><div className="game-title pixel-frame"><div className="title-star"><HudIcon name="star"/></div><div><strong>Yıldızlar Şehri</strong><small>Star Town</small></div></div>
   <div className="area-tag pixel-frame"><span>◆</span> {room?places.find(p=>p.id===room)?.name:"Town Square"}</div></div>
   <div className="game-right">
    <div className="game-clock pixel-frame"><span className="phase-icon"><HudIcon name={ph.label==='Day'?'sun':'moon'}/></span><div><strong>{ph.label}</strong><small>{connection==='local'?'Local preview':connection==='misconfigured'?'Supabase setup incomplete':connection==='connecting'?'Connecting…':connection==='error'?'Realtime reconnecting':online?'Partner online':'Connected · waiting for partner'}</small></div>
     <button className="portrait" aria-label="Open character menu" onClick={()=>setProfileMenu(!profileMenu)}><HudIcon name="portrait" identity={identity}/></button>
    </div>
    {profileMenu&&<div className="profile-menu game-menu pixel-frame"><button onClick={logout}>Logout</button></div>}
    {!room&&<GameMap motion={motion} openMap={()=>setMapOpen(true)}/>}
   </div>
  </div>
  {together&&<button className="wish-action pixel-frame" onClick={()=>open('fountain')}>✧ Make a wish</button>}
  <div className="game-bottom">
   <div className="game-controls pixel-frame"><div><kbd>W A S D</kbd> Move</div><div><kbd>E</kbd> Interact</div><button onClick={()=>{motion.current.follow=!follow;setFollow(!follow)}}>{follow?'− Zoom out':'+ Zoom in'}</button></div>
   <div className="game-actions">
    {emoteMenu&&<div className="emote-menu pixel-frame">{['Wave','Jump','Dance','Laugh'].map((v,i)=><button key={v} onClick={()=>{changeEmote(v);setEmoteMenu(false)}}>{['✋','↑','♫','☺'][i]} {v}</button>)}</div>}
    <div className="action-row pixel-frame">
     <button title="Emotes" aria-label="Emotes" onClick={()=>setEmoteMenu(!emoteMenu)}><HudIcon name="emote"/></button>
     <button title="Wardrobe" aria-label="Wardrobe" onClick={()=>setWardrobe(true)}><HudIcon name="wardrobe"/></button>
     <button title="Chat" aria-label="Chat" onClick={()=>{setChat(!chat);setUnread(0)}}><HudIcon name="chat"/>{unread>0&&<b>{unread}</b>}</button>
    </div>
   </div>
  </div>
  <div className="touch-controls"><div ref={joystickRef} className="joystick" role="application" aria-label="Movement joystick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setJoystick(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))setJoystick(e)}} onPointerUp={releaseJoystick} onPointerCancel={releaseJoystick} onLostPointerCapture={releaseJoystick}><span className="joystick-knob"/></div><button aria-label="Interact" onClick={()=>window.dispatchEvent(new Event('town-interact'))}>E</button></div>
  {mapOpen&&<div className="overlay" onMouseDown={()=>setMapOpen(false)}><div className="modal map-modal" role="dialog" aria-label="Town map" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>setMapOpen(false)}>×</button><p className="eyebrow">Explore</p><h2>Town map</h2><GameMap motion={motion} large/></div></div>}
  {transition&&<div className="scene-transition"><div className="transition-star">✦</div></div>}
  {panel&&<Location id={panel} game={arcadeGame} identity={identity} close={()=>setPanel(null)} notify={notify}/>}
  {wardrobe&&<div className="overlay" onMouseDown={()=>setWardrobe(false)}><div className="modal small" onMouseDown={e=>e.stopPropagation()}><button className="close" onClick={()=>setWardrobe(false)}>×</button><p className="eyebrow">PERSONAL</p><h2>Wardrobe</h2><p>Choose an outfit for {identity}.</p><div className="stack">{(identity==='nailee'?['Casual','Dress','Hoodie','Light Jacket']:['Hoodie','Shirt / Jacket']).map(v=><button key={v} onClick={()=>chooseOutfit(v)}>{v}{v===outfit?' ✓':''}</button>)}</div></div></div>}
  {chat&&<aside className="chat-panel"><button className="close" onClick={()=>setChat(false)}>×</button><h2>Town chat</h2><div className="chat-list">{messages.slice().reverse().map(m=><p key={m.id}><b>{m.author}</b><br/>{String(m.data.text)}</p>)}</div><form onSubmit={e=>{e.preventDefault();void send()}}><input value={message} onChange={e=>setMessage(e.target.value)} placeholder="Write a message…" maxLength={300}/><button>Send</button></form></aside>}
  {notice&&<div className="toast">{notice}</div>}
 </div></PlayerProvider>
}
createRoot(document.getElementById('root')!).render(<App/>)
