import {usePlayer} from '../CafePlayer'
export function Cafe(){
 const p=usePlayer(),track=p.tracks.find(t=>t.id===p.state.trackId)
 return <div className="cafe-library">
  <p>Choose a track for the whole town to hear.</p>
  <div className="player"><small className="eyebrow">NOW PLAYING</small>
   <h3>{track?String(track.data.name):'The café is quiet'}</h3>
   <div className="tabs"><button onClick={()=>p.skip(-1)} disabled={!p.tracks.length}>Previous</button>
    <button onClick={p.toggle} disabled={!p.tracks.length}>{p.state.playing?'Pause':'Play'}</button>
    <button onClick={()=>p.skip(1)} disabled={!p.tracks.length}>Next</button><button onClick={p.stop}>Stop</button>
    <button className={p.state.loop?'selected':''} onClick={p.setLoop}>Loop</button>
    <button className={p.state.shuffle?'selected':''} onClick={p.setShuffle}>Shuffle</button></div>
   {p.blocked&&p.state.playing&&<button onClick={p.enable}>Enable audio</button>}
   <label>Volume <input type="range" min="0" max="1" step=".01" value={p.volume} onChange={e=>p.setVolume(+e.target.value)}/></label>
  </div>
  <label className="upload-label">Add MP3 <input disabled={p.busy} type="file" accept=".mp3,audio/mpeg" onChange={e=>{const f=e.target.files?.[0];if(f)void p.upload(f);e.target.value=''}}/></label>
  {p.busy&&<progress aria-label="Uploading"/>}
  {!p.tracks.length&&<p>No tracks yet. Add an MP3 to start the playlist.</p>}
  {p.tracks.map(t=><article key={t.id}><strong>{String(t.data.name)}</strong><small> · {t.author}</small>
   <div className="tabs"><button onClick={()=>p.play(t.id)}>Play</button><button onClick={()=>void p.remove(t)}>Delete</button></div></article>)}
 </div>
}
