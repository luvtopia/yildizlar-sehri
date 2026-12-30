import {useEffect,useRef,useState} from 'react'
import {supabase,entries,saveEntry,type Entry} from '../../lib/supabase'
import {playGameSound,setGameSoundMuted} from '../../lib/gameSounds'
type Props={identity:string;notify:(s:string)=>void}
const shuffle=<T,>(a:T[])=>{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b}
const winner=(b:string[])=>{for(const [a,c,d] of [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]])if(b[a]&&b[a]===b[c]&&b[a]===b[d])return b[a];return b.every(Boolean)?'Draw':''}
const moves=['Rock','Paper','Scissors']
export function Multiplayer({identity,notify,game}:Props&{game:string}){
 const [muted,setMuted]=useState(false)
 const [online,setOnline]=useState(false),[ready,setReady]=useState(false),[prepared,setPrepared]=useState(false),[board,setBoard]=useState<string[]>(Array(9).fill('')),[rounds,setRounds]=useState<string[]>([]),[choice,setChoice]=useState(''),[other,setOther]=useState(''),[ships,setShips]=useState<number[][]>([]),[shots,setShots]=useState<Record<number,string>>({}),[incoming,setIncoming]=useState<Record<number,string>>({}),[vertical,setVertical]=useState(false),[turn,setTurn]=useState('alinur'),[result,setResult]=useState('')
 const channel=useRef<ReturnType<NonNullable<typeof supabase>['channel']>|null>(null)
 const current=useRef({ships,board,choice,other,rounds,incoming,prepared,turn,result});current.current={ships,board,choice,other,rounds,incoming,prepared,turn,result}
 const send=(event:string,data:Record<string,unknown>={})=>{void channel.current?.send({type:'broadcast',event:'game',payload:{event,identity,...data}})}
 useEffect(()=>{
  if(!supabase)return
  const ch=supabase.channel('town-game-'+game,{config:{presence:{key:identity}}});channel.current=ch
  ch.on('presence',{event:'sync'},()=>setOnline(Object.keys(ch.presenceState()).some(k=>k!==identity)))
   .on('broadcast',{event:'game'},({payload:p})=>{
    if(p.identity===identity)return
    if(p.event==='sync-request'){const v=current.current;if(v.board.some(Boolean))send('board',{board:v.board,turn:v.turn});if(v.prepared)send('ready');if(v.rounds.length)send('round-sync',{rounds:v.rounds});if(v.choice)send('choice',{choice:v.choice});if(v.result)send('game-over',{winner:v.result==='You won!'?identity:(identity==='alinur'?'nailee':'alinur')})}
    if(p.event==='round-sync')setRounds(p.rounds)
    if(p.event==='board'){setBoard(p.board);setTurn(p.turn)}
    if(p.event==='reset'){setBoard(Array(9).fill(''));setRounds([]);setChoice('');setOther('');setShips([]);setShots({});setIncoming({});setReady(false);setPrepared(false);setTurn('alinur');setResult('')}
    if(p.event==='game-over'){
     if(p.winner===identity){setResult('You won!');playGameSound('win')}
     else {setResult('You lost · '+p.winner+' won');playGameSound('lose')}
    }
    if(p.event==='ready')setReady(true)
    if(p.event==='choice')setOther(p.choice)
    if(p.event==='shot'){
     const cells=current.current.ships.flat(),hit=cells.includes(p.cell)
     const updated={...current.current.incoming,[p.cell]:hit?'Hit':'Miss'}
     setIncoming(updated)
     const ship=current.current.ships.find(s=>s.includes(p.cell))
     const sunk=!!ship&&ship.every(n=>updated[n]==='Hit')
     const lost=cells.length>0&&cells.every(n=>updated[n]==='Hit')
     send('reply',{cell:p.cell,hit,sunk,lost});setTurn(identity)
     if(hit)playGameSound(sunk?'sunk':'hit');else playGameSound('miss')
     if(lost){setResult('You lost · Fleet sunk');playGameSound('lose');send('game-over',{winner:p.identity})}
    }
    if(p.event==='reply'){setShots(s=>({...s,[p.cell]:p.hit?(p.sunk?'Sunk':'Hit'):'Miss'}));setTurn(identity=== 'alinur'?'nailee':'alinur');if(p.hit)playGameSound(p.sunk?'sunk':'hit');else playGameSound('miss');if(p.lost){setResult('You won!');playGameSound('win');send('game-over',{winner:identity})}}
   }).subscribe(s=>{if(s==='SUBSCRIBED')void ch.track({identity}).then(()=>send('sync-request'))})
  return()=>{channel.current=null;void supabase!.removeChannel(ch)}
 },[identity,game])
 useEffect(()=>{if(game!=='Rock-Paper-Scissors'||!choice||!other)return
  const a=identity==='alinur'?choice:other,b=identity==='alinur'?other:choice
  const win=a===b?'Draw':(
   (a==='Rock'&&b==='Scissors') ||
   (a==='Paper'&&b==='Rock') ||
   (a==='Scissors'&&b==='Paper')
  )?(identity==='alinur'?'alinur':'nailee'):(identity==='alinur'?'nailee':'alinur')
  setRounds(r=>[...r,win]);setChoice('');setOther('')
  if(win==='Draw')playGameSound('move')
  else if(win===identity)playGameSound('win')
  else playGameSound('lose')
 },[choice,other,game,identity])
 const reset=()=>{playGameSound('click');send('reset');setBoard(Array(9).fill(''));setRounds([]);setChoice('');setOther('');setShips([]);setShots({});setIncoming({});setReady(false);setPrepared(false);setTurn('alinur');setResult('')}
 const w=winner(board)
 const playCell=(i:number)=>{if(board[i]||w||online&&turn!==identity)return
  const mark=online?(identity==='alinur'?'X':'O'):board.filter(Boolean).length%2?'O':'X'
  const b=board.map((v,j)=>j===i?mark:v),next=identity==='alinur'?'nailee':'alinur';setBoard(b);setTurn(next);send('board',{board:b,turn:next});playGameSound(winner(b)?'win':'move')
 }
 const lengths=[5,4,3,3,2]
 const place=(i:number)=>{if(ships.length>=5)return;const n=lengths[ships.length],x=i%10,y=Math.floor(i/10)
  if(vertical?y+n>10:x+n>10)return
  const ship=Array.from({length:n},(_,j)=>i+j*(vertical?10:1))
  if(ship.some(c=>ships.flat().includes(c)))return
  setShips(s=>[...s,ship])
 }
 const a=rounds.filter(r=>r==='alinur').length,b=rounds.filter(r=>r==='nailee').length
 const done=a>=3||b>=3
 const choose=(v:string)=>{if(choice||done)return;playGameSound('click');setChoice(v);send('choice',{choice:v});if(!online)setOther(moves[Math.floor(Math.random()*3)])}
 const toggleMute=()=>{const next=!muted;setMuted(next);setGameSoundMuted(next)}
 return <div onPointerDown={e=>{if((e.target as HTMLElement).closest('button')&&!muted)playGameSound('click')}}><div className="game-toolbar"><button onClick={toggleMute}>{muted?'Sound off':'Sound on'} · {muted?'♪':'♫'}</button></div><p className="game-status"><i className={online?'online':''}/> {online?'Partner online':'Partner offline'} · {online?'Live game':'Local practice'}</p>
 {game==='Tic-Tac-Toe'&&<><p>{w?'Result · '+w:online?'Turn · '+turn:'Take turns placing X and O'}</p><div className="ttt">{board.map((v,i)=><button key={i} onClick={()=>playCell(i)}>{v||'·'}</button>)}</div></>}
 {game==='Rock-Paper-Scissors'&&<><p>Best of 5 · alinur {a} — {b} nailee</p><p>Round {Math.min(5,a+b+1)} / 5</p>{!done&&moves.map(v=><button key={v} disabled={!!choice} onClick={()=>choose(v)}>{v}</button>)}{choice&&<p>Waiting for your partner…</p>}{done&&<p>Result · {a===b?'Draw':a>b?'alinur wins':'nailee wins'}</p>}</>}
 {game==='Battleship'&&<>{result&&<div className={'battleship-result '+(result==='You won!'?'won':'lost')} role="status"><strong>{result==='You won!'?'VICTORY':'DEFEAT'}</strong><span>{result}</span></div>}<p>{result||(!ships.length||ships.length<5?'Place ship '+(ships.length+1)+' of 5 · length '+lengths[ships.length]:prepared&&ready?'Turn · '+turn:prepared?'Waiting for partner':'Fleet placed')}</p>
 {ships.length<5?<><button onClick={()=>setVertical(!vertical)}>Direction · {vertical?'Vertical':'Horizontal'}</button><div className="battle-grid">{Array.from({length:100},(_,i)=><button key={i} className={ships.flat().includes(i)?'occupied':''} onClick={()=>place(i)} />)}</div><button disabled={!ships.length} onClick={()=>setShips(s=>s.slice(0,-1))}>Undo</button></>:!prepared?<button onClick={()=>{setPrepared(true);send('ready')}}>Ready to play</button>:!ready?<p>Waiting for partner to ready their fleet.</p>:<><p>Your fleet</p><div className="battle-grid">{Array.from({length:100},(_,i)=><span key={i} className={incoming[i]==='Hit'?'hit':ships.flat().includes(i)?'occupied':''}/>)}</div><p>Target grid</p><div className="battle-grid">{Array.from({length:100},(_,i)=><button key={i} className={shots[i]==='Miss'?'miss':shots[i]?'hit':''} onClick={()=>{if(!online){notify('A partner is needed for Battleship');return}if(turn!==identity||shots[i]||result||!prepared||!ready)return;setShots(s=>({...s,[i]:'Pending'}));send('shot',{cell:i});setTurn(identity==='alinur'?'nailee':'alinur')}}/>)}</div></>}</>}
 <button onClick={reset}>Rematch / reset</button></div>
}
export function Solo({identity,notify,game}:Props&{game:string}){
 const [scores,setScores]=useState<Entry[]>([]),[score,setScore]=useState(0),[running,setRunning]=useState(false),[ended,setEnded]=useState(false)
 const [muted,setMuted]=useState(false)
 const [cards,setCards]=useState<number[]>(()=>shuffle([...Array(8).keys(),...Array(8).keys()])),[flips,setFlips]=useState<number[]>([]),[matched,setMatched]=useState<number[]>([])
 const [size,setSize]=useState(3),[tiles,setTiles]=useState<number[]>(()=>[1,2,3,4,5,6,7,0,8])
 const snake=useRef<number[]>([210,209,208]),dir=useRef(1),pending=useRef(1),food=useRef(115)
 const [snakeFrame,setSnakeFrame]=useState(0)
 const refresh=()=>{entries('arcade_scores').then(e=>setScores(e.filter(x=>x.data.game===game).sort((a,b)=>Number(b.data.score)-Number(a.data.score)).slice(0,10))).catch(()=>notify('Could not load scores'))}
 useEffect(refresh,[game])
 const finish=async(n:number)=>{setRunning(false);setEnded(true);playGameSound(n>0?'win':'lose');try{await saveEntry('arcade_scores',identity,{game,score:n});refresh();notify('Score saved')}catch{notify('Could not save score')}}
 useEffect(()=>{
  if(game!=='Snake'||!running)return
  const key=(e:KeyboardEvent)=>{const d:Record<string,number>={ArrowUp:-20,w:-20,ArrowDown:20,s:20,ArrowLeft:-1,a:-1,ArrowRight:1,d:1};const v=d[e.key]||d[e.key.toLowerCase()];if(v&&v!==-dir.current){e.preventDefault();pending.current=v}}
  window.addEventListener('keydown',key)
  const timer=setInterval(()=>{
   dir.current=pending.current;const body=snake.current,head=body[0],next=head+dir.current
   if(next<0||next>=400||(dir.current===1&&head%20===19)||(dir.current===-1&&head%20===0)||body.slice(0,-1).includes(next)){clearInterval(timer);void finish((body.length-3)*10);return}
   const ate=next===food.current;snake.current=[next,...body];if(!ate)snake.current.pop()
   else {setScore(s=>s+10);playGameSound('score');const free=Array.from({length:400},(_,i)=>i).filter(i=>!snake.current.includes(i));food.current=free[Math.floor(Math.random()*free.length)]??-1}
   setSnakeFrame(n=>n+1)
  },140)
  return()=>{clearInterval(timer);window.removeEventListener('keydown',key)}
 },[running,game])
 useEffect(()=>{if(flips.length!==2)return;const [a,b]=flips;const t=setTimeout(()=>{if(cards[a]===cards[b]){setMatched(m=>[...m,a,b]);setScore(s=>s+10);playGameSound('score');if(matched.length===14)void finish(80)}setFlips([])},650);return()=>clearTimeout(t)},[flips])
 const reset=()=>{setScore(0);setEnded(false);setRunning(false);snake.current=[210,209,208];dir.current=1;pending.current=1;food.current=115;setCards(shuffle([...Array(8).keys(),...Array(8).keys()]));setFlips([]);setMatched([])}
 const puzzle=(n:number)=>{const a=Array.from({length:n*n},(_,i)=>(i+1)%(n*n));let z=a.length-1,prev=-1
  for(let k=0;k<120;k++){const opts=[z-n,z+n,z% n?z-1:-1,z%n<n-1?z+1:-1].filter(i=>i>=0&&i<a.length&&i!==prev);const q=opts[Math.floor(Math.random()*opts.length)];[a[z],a[q]]=[a[q],a[z]];prev=z;z=q}
  setTiles(a);setSize(n);setScore(0);setEnded(false)
 }
 const toggleMute=()=>{const next=!muted;setMuted(next);setGameSoundMuted(next)}
 return <div onPointerDown={e=>{if((e.target as HTMLElement).closest('button')&&!muted)playGameSound('click')}}>
 <div className="game-toolbar"><button onClick={toggleMute}>{muted?'Sound off':'Sound on'} · {muted?'♪':'♫'}</button></div>
 {game==='Snake'&&<><p>Use arrow keys or WASD to collect stars. Score · {score}</p><div className="snake-grid" data-frame={snakeFrame}>{Array.from({length:400},(_,i)=><span key={i} className={snake.current.includes(i)?'snake-body':i===food.current?'snake-food':''}/>)}</div><button onClick={()=>{reset();setRunning(true)}}>{ended?'Play again':'Start / restart'}</button>{running&&<div className="tabs">{[-20,-1,1,20].map((d,i)=><button key={d} onClick={()=>{if(d!==-dir.current)pending.current=d}}>{['↑','←','→','↓'][i]}</button>)}</div>}</>}
 {game==='Memory'&&<><p>Find matching stars · {matched.length/2} / 8 pairs</p><div className="memory-grid">{cards.map((v,i)=><button key={i} className={matched.includes(i)?'occupied':''} onClick={()=>{if(flips.length<2&&!flips.includes(i)&&!matched.includes(i))setFlips(f=>[...f,i])}}>{flips.includes(i)||matched.includes(i)?['✦','☾','❀','♧','★','◇','☀','✿'][v]:'?'}</button>)}</div><button onClick={reset}>Restart</button></>}
 {game==='Sliding Puzzle'&&<><div className="tabs">{[3,4].map(n=><button key={n} onClick={()=>puzzle(n)}>{n} × {n}</button>)}</div><p>Moves · {score}</p><div className="puzzle-grid" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>{tiles.map((v,i)=><button key={i} onClick={()=>{const z=tiles.indexOf(0);if(Math.abs(i%size-z%size)+Math.abs(Math.floor(i/size)-Math.floor(z/size))!==1)return;const a=[...tiles];[a[i],a[z]]=[a[z],a[i]];setTiles(a);setScore(score+1);playGameSound('move');if(a.every((x,j)=>x===(j+1)%(size*size)))void finish(1000-score-1)}}>{v||' '}</button>)}</div><button onClick={()=>puzzle(size)}>Shuffle</button></>}
 <h3>Shared leaderboard</h3>{scores.length?scores.map((s,i)=><p key={s.id}>{i+1}. {s.author} · {String(s.data.score)}</p>):<p>No scores yet.</p>}
 </div>
}
