const art:Record<string,React.ReactNode>={
 tower:<><path fill="#67588d" d="M9 3h6v2h2v3H7V5h2z"/><path fill="#c7a273" d="M8 8h8v12H8z"/><path fill="#ffe1a0" d="M11 10h3v4h-3zm0 7h3v4h-3z"/><path fill="#e9b86d" d="M11 1h2v4h-2z"/></>,
 cafe:<><path fill="#a96672" d="M4 8l3-4h10l3 4z"/><path fill="#c49b70" d="M5 9h14v11H5z"/><path fill="#f2ce92" d="M6 12h5v5H6zm8 0h3v8h-3z"/><path fill="#e6b27b" d="M3 8h18v3H3z"/><path fill="#9d5965" d="M5 8h3v3H5zm6 0h3v3h-3zm6 0h3v3h-3z"/></>,
 arcade:<><path fill="#5c719e" d="M5 4h14v3H5z"/><path fill="#8d80ae" d="M4 7h16v12H4z"/><path fill="#30344d" d="M7 8h10v7H7z"/><path fill="#e3b777" d="M11 9h2v5h-2zm-2 2h6v1H9z"/><path fill="#d09883" d="M5 16h14v3H5z"/></>,
 library:<><path fill="#607399" d="M3 8l9-5 9 5v2H3z"/><path fill="#b99671" d="M5 10h14v10H5z"/><path fill="#634b48" d="M7 11h10v7H7z"/><path fill="#dfa97c" d="M8 12h2v5H8zm5 0h2v5h-2z"/><path fill="#857268" d="M3 20h18v2H3z"/></>,
 post:<><path fill="#875d79" d="M3 8l9-5 9 5v2H3z"/><path fill="#c49b78" d="M5 10h14v10H5z"/><path fill="#f2d6a6" d="M7 11h10v6H7z"/><path fill="#9a7266" d="M7 11l5 3 5-3v2l-5 3-5-3z"/></>,
 observatory:<><path fill="#68759e" d="M5 11V8l3-4h8l3 4v3z"/><path fill="#9aa4c2" d="M8 6h3v4H8z"/><path fill="#a998ad" d="M5 12h14v8H5z"/><path fill="#f0c58b" d="M10 13h4v5h-4z"/></>,
 garden:<><path fill="#735845" d="M3 16h18v5H3z"/><path fill="#6b9c72" d="M6 10h2v8H6zm5-3h2v11h-2zm6 5h2v6h-2z"/><path fill="#e3a5bb" d="M4 8h6v4H4zm11 2h6v4h-6z"/><path fill="#ebbd72" d="M9 5h6v5H9z"/></>,
 dance:<><path fill="#b29169" d="M11 1h2v5h-2z"/><path fill="#b796be" d="M8 5h8l4 4v7l-4 4H8l-4-4V9z"/><path fill="#e9c88e" d="M8 7h3v3H8zm5 4h4v3h-4zm-5 4h3v3H8z"/><path fill="#78689f" d="M12 6h3v4h-3zm5 4h3v5h-3zm-5 5h3v4h-3z"/></>
};
export function PixelIcon({name}:{name:string}){return <svg viewBox="0 0 24 24" width="27" height="27" aria-hidden="true" shapeRendering="crispEdges">{art[name]}</svg>}
