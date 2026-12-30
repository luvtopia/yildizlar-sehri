import {createClient} from '@supabase/supabase-js'
const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_ANON_KEY
export const connectionMode:'remote'|'local'|'misconfigured'=url&&key?'remote':url||key?'misconfigured':'local'
export const supabase=connectionMode==='remote'?createClient(url,key):null
export type Entry={id:string;kind:string;author:string;data:Record<string,any>;created_at:string}
export type PlayerSession={username:string;outfit:string}
export const tables=['chat_messages','garden_items','post_letters','arcade_scores','library_notes','discovered_constellations','cafe_tracks','player_settings'] as const
const tableFor=(kind:string)=>({chat:'chat_messages',garden:'garden_items',post:'post_letters',arcade_scores:'arcade_scores',library:'library_notes',observatory:'discovered_constellations',cafe:'cafe_tracks',player:'player_settings'}[kind.split(':')[0]]||'library_notes')
export function readLocal<T>(key:string,fallback:T):T{try{const v=localStorage.getItem('town:'+key);return v?JSON.parse(v):fallback}catch{return fallback}}
export function writeLocal(key:string,value:unknown){localStorage.setItem('town:'+key,JSON.stringify(value))}

export async function loginPlayer(username:string,password:string):Promise<PlayerSession>{
 const normalized=username.trim().toLowerCase()
 if(!['alinur','nailee'].includes(normalized))throw new Error('Unknown player')
 if(supabase){
  const {data,error}=await supabase.rpc('login_player',{p_username:normalized,p_password:password})
  if(error)throw error
  const row=Array.isArray(data)?data[0]:data
  if(!row)throw new Error('Invalid password')
  return {username:row.username||normalized,outfit:row.outfit||'Hoodie'}
 }
 const defaults:Record<string,string>={
  alinur:import.meta.env.VITE_DEFAULT_ALINUR_PASSWORD||'nailee123',
  nailee:import.meta.env.VITE_DEFAULT_NAILEE_PASSWORD||'alinur123'
 }
 if(password!==defaults[normalized])throw new Error('Invalid password')
 return {username:normalized,outfit:readLocal('outfit:'+normalized,normalized==='nailee'?'Casual':'Hoodie')}
}
function changed(){window.dispatchEvent(new Event('town-update'))}
export async function entries(kind:string):Promise<Entry[]>{
 if(!supabase)return readLocal<Entry[]>('entries',[]).filter(e=>e.kind===kind)
 const {data,error}=await supabase.from(tableFor(kind)).select('*').eq('kind',kind).order('created_at',{ascending:false})
 if(error)throw error;return data as Entry[]
}
export async function saveEntry(kind:string,author:string,data:Record<string,any>){
 const e:Entry={id:crypto.randomUUID(),kind,author,data,created_at:new Date().toISOString()}
 if(supabase){const {error}=await supabase.from(tableFor(kind)).insert(e);if(error)throw error}
 else {writeLocal('entries',[e,...readLocal<Entry[]>('entries',[])]);changed()}
 return e
}
export async function updateEntry(e:Entry,data:Record<string,any>){
 if(supabase){const {error}=await supabase.from(tableFor(e.kind)).update({data}).eq('id',e.id);if(error)throw error}
 else {writeLocal('entries',readLocal<Entry[]>('entries',[]).map(x=>x.id===e.id?{...x,data}:x));changed()}
}
export async function deleteEntry(id:string,kind:string){
 if(supabase){const {error}=await supabase.from(tableFor(kind)).delete().eq('id',id);if(error)throw error}
 else {writeLocal('entries',readLocal<Entry[]>('entries',[]).filter(e=>e.id!==id));changed()}
}
if(typeof window!=='undefined')window.addEventListener('storage',e=>{if(e.key?.startsWith('town:'))changed()})
