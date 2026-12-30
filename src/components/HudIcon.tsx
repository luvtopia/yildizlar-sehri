export function HudIcon({name,identity}:{name:string;identity?:string}){
 const girl=identity==='nailee'
 const art:Record<string,React.ReactNode>={
  star:<><path fill="#b67e39" d="M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z"/><path fill="#ffe29a" d="M7 2h2v4h2v2h3v1h-4v2H8v3H7v-4H5V8H3V7h3V5h1z"/></>,
  moon:<><path fill="#e8b968" d="M6 1h5v2H7v2H5v5h2v2h6v-3h2v4h-3v2H5v-2H3v-3H1V5h2V3h3z"/><path fill="#ffe1a0" d="M5 3h2v2H5v5h2v2H5v-2H3V5h2z"/><path fill="#f6d18b" d="M12 2h2v2h2v1h-2v2h-2V5h-2V4h2z"/></>,
  sun:<><path fill="#e7b365" d="M7 0h2v3H7zm0 13h2v3H7zM0 7h3v2H0zm13 0h3v2h-3zM2 2h2v2H2zm10 0h2v2h-2zM2 12h2v2H2zm10 0h2v2h-2z"/><path fill="#ffe19a" d="M5 4h6v2h2v5h-2v2H5v-2H3V6h2z"/></>,
  chat:<><path fill="#a5734e" d="M1 2h14v10H8l-4 3v-3H1z"/><path fill="#f2ce8e" d="M2 3h12v7H7l-3 3v-3H2z"/><path fill="#8c634d" d="M4 6h2v2H4zm4 0h2v2H8zm4 0h1v2h-1z"/></>,
  wardrobe:<><path fill="#b58a59" d="M4 3h8v2h2v3h2v6H0V8h2V5h2z"/><path fill="#7289a2" d="M4 4h2v2h4V4h2v2h2v2h2v4h-4v3H4v-3H0V8h2V6h2z"/><path fill="#a4b0b8" d="M4 5h2v7H4zm7 2h2v6h-2z"/></>,
  emote:<><path fill="#be8a45" d="M5 1h6v2h3v3h1v5h-2v3h-3v1H5v-2H2v-3H1V5h2V3h2z"/><path fill="#f2ca79" d="M5 3h6v1h2v3h1v3h-2v2h-2v1H6v-2H3V6h2z"/><path fill="#80543c" d="M5 6h2v3H5zm5 0h2v3h-2zm-4 4h5v2H6z"/></>,
  portrait:<><path fill="#56413a" d="M3 2h10v2h2v10H1V5h2z"/><path fill={girl?'#86563a':'#40302b'} d="M3 2h9v2h2v4H2V4h1z"/><path fill={girl?'#e4ae87':'#b97c54'} d="M4 6h8v5h-2v2H6v-2H4z"/><path fill="#382b29" d="M5 7h2v2H5zm5 0h2v2h-2z"/><path fill={girl?'#a87595':'#67829f'} d="M4 12h3v2h3v-2h3v2h2v2H1v-2h3z"/><path fill={girl?'#b47c4c':'#65453a'} d="M3 3h7v2H4v3H2V5h1z"/></>
 };
 return <svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true" shapeRendering="crispEdges">{art[name]}</svg>
}
