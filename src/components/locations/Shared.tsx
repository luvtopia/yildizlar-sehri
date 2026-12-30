import {useEffect,useState} from 'react'
import {entries,saveEntry,deleteEntry,updateEntry,type Entry} from '../../lib/supabase'
type Props={identity:string;notify:(s:string)=>void}
function useEntries(kind:string,notify:(s:string)=>void){
 const [items,setItems]=useState<Entry[]>([])
 const reload=()=>{entries(kind).then(setItems).catch(()=>notify('Could not load town storage'))}
 useEffect(()=>{reload();window.addEventListener('town-update',reload);return()=>window.removeEventListener('town-update',reload)},[kind])
 const add=async(identity:string,data:Record<string,any>)=>{try{await saveEntry(kind,identity,data);reload();return true}catch{notify('Could not save');return false}}
 const remove=async(e:Entry)=>{try{await deleteEntry(e.id,e.kind);reload()}catch{notify('Could not remove')}}
 const update=async(e:Entry,data:Record<string,any>)=>{try{await updateEntry(e,data);reload()}catch{notify('Could not update')}}
 return {items,add,remove,update}
}
export function Library({identity,notify}:Props){
 const [tab,setTab]=useState('Notes'),[note,setNote]=useState(''),[answer,setAnswer]=useState(''),[editing,setEditing]=useState('')
 const notes=useEntries('library:Notes',notify),questions=useEntries('library:question',notify),answers=useEntries('library:answers',notify)
 const question=questions.items[0]
 const draw=async()=>{const {questions:bank}=await import('../../data/questions');const all=Object.values(bank).flat().filter(q=>q!==question?.data.text)
  await questions.add(identity,{text:all[Math.floor(Math.random()*all.length)]});setAnswer('')}
 const save=async()=>{if(!note.trim())return
  const entry=notes.items.find(e=>e.id===editing)
  if(entry){await notes.update(entry,{...entry.data,note:note.trim()});setEditing('');setNote('')}
  else if(await notes.add(identity,{note:note.trim()}))setNote('')
 }
 return <><div className="tabs">{['Notes','Questions'].map(t=><button key={t} className={tab===t?'selected':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
 {tab==='Notes'?<>
  <p>A shared notebook for both of you.</p>
  <form onSubmit={e=>{e.preventDefault();void save()}}><textarea required value={note} onChange={e=>setNote(e.target.value)} placeholder="Write a shared note…" maxLength={2000}/><button>{editing?'Save changes':'Add note'}</button>
   {editing&&<button type="button" onClick={()=>{setEditing('');setNote('')}}>Cancel</button>}</form>
  {notes.items.map(e=><article key={e.id}><small>{e.author} · {new Date(e.created_at).toLocaleDateString()}</small><p>{String(e.data.note||'')}</p>
   <div className="tabs"><button onClick={()=>{setEditing(e.id);setNote(String(e.data.note||''))}}>Edit</button><button onClick={()=>void notes.remove(e)}>Remove</button></div></article>)}
 </>:<>
  <button onClick={()=>void draw()}>{question?'Draw another question':'Draw a question'}</button>
  {question&&<><article><h3>{String(question.data.text)}</h3></article>
   <form onSubmit={async e=>{e.preventDefault();if(answer.trim()&&await answers.add(identity,{questionId:question.id,text:answer.trim()}))setAnswer('')}}>
    <textarea required value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Your answer…" maxLength={2000}/><button>Share answer</button></form>
   {answers.items.filter(e=>e.data.questionId===question.id).map(e=><article key={e.id}><small>{e.author}</small><p>{String(e.data.text)}</p></article>)}
  </>}
  {questions.items.length>1&&<details><summary>Earlier questions</summary>
   {questions.items.slice(1).map(q=><article key={q.id}><h3>{String(q.data.text)}</h3>
    {answers.items.filter(a=>a.data.questionId===q.id).map(a=><p key={a.id}><b>{a.author}</b> · {String(a.data.text)}</p>)}
   </article>)}
  </details>}
 </>}</>
}
export function Post({identity,notify}:Props){
 const {items,add,update,remove}=useEntries('post:mail',notify)
 const [tab,setTab]=useState('Inbox'),[writing,setWriting]=useState(false),[subject,setSubject]=useState(''),[body,setBody]=useState('')
 const recipient=identity==='alinur'?'nailee':'alinur'
 const visible=items.filter(e=>tab==='Inbox'?e.data.to===identity:tab==='Sent'?e.author===identity:(e.data.saved||[]).includes(identity))
 const read=(e:Entry)=>{if(e.data.to===identity&&!(e.data.read||[]).includes(identity))void update(e,{...e.data,read:[...(e.data.read||[]),identity]})}
 return <><div className="tabs">{['Inbox','Sent','Saved'].map(t=><button key={t} className={t===tab?'selected':''} onClick={()=>setTab(t)}>{t}{t==='Inbox'?' · '+items.filter(e=>e.data.to===identity&&!(e.data.read||[]).includes(identity)).length:''}</button>)}</div>
 <button onClick={()=>setWriting(!writing)}>{writing?'Cancel':'Write a letter'}</button>
 {writing&&<form onSubmit={async e=>{e.preventDefault();if(await add(identity,{to:recipient,subject:subject.trim(),body:body.trim(),read:[],saved:[]})){setWriting(false);setSubject('');setBody('');setTab('Sent')}}}>
 <p>To · {recipient}</p><input required value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Subject"/><textarea required value={body} onChange={e=>setBody(e.target.value)} placeholder="Your letter…"/><button>Send letter</button></form>}
 {!visible.length&&<p>No letters here yet.</p>}
 {visible.map(e=><article key={e.id}><details onToggle={ev=>{if(ev.currentTarget.open)read(e)}}><summary>{!(e.data.read||[]).includes(identity)&&e.data.to===identity?'● ':''}{String(e.data.subject)} · {e.author}</summary><p>{String(e.data.body)}</p><small>{new Date(e.created_at).toLocaleString()}</small></details>
 <div className="tabs"><button onClick={()=>{const saved:string[]=e.data.saved||[];void update(e,{...e.data,saved:saved.includes(identity)?saved.filter(x=>x!==identity):[...saved,identity]})}}>{(e.data.saved||[]).includes(identity)?'Unsave':'Save'}</button>{e.author===identity&&<button onClick={()=>void remove(e)}>Delete</button>}</div></article>)}</>
}
export function Garden({identity,notify}:Props){
 const [season,setSeason]=useState('Spring'),[plant,setPlant]=useState('Tulip')
 const {items,add,remove}=useEntries('garden:'+season,notify)
 const options:Record<string,string>={Tulip:'🌷',Sunflower:'🌻',Pine:'🌲',Rose:'🌹,',Mushroom:'🍄',Lantern:'🏮',Remove:'×'}
 return <><div className="tabs">{['Spring','Summer','Autumn','Winter'].map(s=><button key={s} className={season===s?'selected':''} onClick={()=>setSeason(s)}>{s}</button>)}</div>
 <p>Choose an item, then select a plot. Either player can remove an item.</p><div className="tabs">{Object.entries(options).map(([n,icon])=><button key={n} className={plant===n?'selected':''} onClick={()=>setPlant(n)}>{icon} {n}</button>)}</div>
 <div className="garden-grid">{Array.from({length:36},(_,i)=>{const e=items.find(x=>x.data.x===i%6&&x.data.y===Math.floor(i/6));return <button key={i} title={e?String(e.data.plant)+' · '+e.author:'Empty plot'} onClick={()=>{if(plant==='Remove'){if(e)void remove(e)}else if(!e)void add(identity,{x:i%6,y:Math.floor(i/6),plant,season})}}>{e?options[String(e.data.plant)]:'·'}</button>})}</div></>
}
