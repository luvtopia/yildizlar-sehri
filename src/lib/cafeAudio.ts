function audioDB():Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open('town-audio',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('files')
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
 })
}
export async function localFile(key:string,file?:Blob|null):Promise<Blob|undefined>{
 const db=await audioDB()
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('files',file===undefined?'readonly':'readwrite'),store=tx.objectStore('files')
  const r=file===undefined?store.get(key):file===null?store.delete(key):store.put(file,key)
  let result:Blob|undefined
  r.onsuccess=()=>{result=r.result instanceof Blob?r.result:undefined}
  tx.oncomplete=()=>{db.close();resolve(result)};tx.onerror=()=>reject(tx.error)
 })
}
