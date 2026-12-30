export function drawCharacter(c:CanvasRenderingContext2D,who:string,look:string,action:string,time:number,moving=false,facing=0,scale=1.7,sitting=false){
 const girl=who==='nailee',px=2.3,step=moving?Math.floor(time*9)%2:0
 const hair=girl?['#51362b','#805039','#b0784d']:['#302529','#4c3330','#765046']
 const cloth=look==='Dress'?['#275c48','#388765','#79bd8b']:look==='Hoodie'?(girl?['#644c74','#94729d','#c095bc']:['#364b68','#5c7595','#839bb4']):look==='Light Jacket'?['#8c704d','#c6a576','#e5c897']:girl?['#705267','#a77691','#d29db2']:['#594c44','#8d765e','#bea483']
 const palette:Record<string,string>={o:'#332b2c',h:hair[0],H:hair[1],L:hair[2],s:girl?'#d99c78':'#a96e4a',S:girl?'#f2c29a':'#ce9464',e:'#3a2c2a',b:girl?'#c47d68':'#995b43',c:cloth[1],C:cloth[2],d:cloth[0],t:'#394653',T:'#596b78',f:'#594037'}
 const rows=[
  '.....oooooo.....','...oohHHHHhoo...','..ohHHLHHHHHho..','..ohHHHhhHHHho..',
  '.ohHHhsssshHhho.','.ohHhsSSSshHhho.','.ohhssessesshho.','..ohssessessho..',
  '..ohssSSSSssho..','...ohssbbssho...','....oossssoo....','...oocCCCCCco...',
  '..ocCCcCCCCCco..','.ocCCcdCCCCCcdo.','.ocCCcdCCCCCcdo.','.ossccdCCCCcdso.',
  '.osSccdCCCCcdso.','..ooccdccccdoo..','...ooddddddoo...','...otTTtTTtto...',
  '...otTTotTTto...','...otTTotTTto...','...otTtootTto...','..offffooffffo..',
  '..offffooffffo..','...oooo..oooo...'
 ]
 const r=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)}
 c.save();c.scale(1/scale,1/scale)
 if(sitting)c.translate(0,7)
 if(action==='Jump')c.translate(0,-Math.abs(Math.sin(time*7))*13)
 if(facing===-1)c.scale(-1,1)
 if(action==='Dance'){c.translate(Math.sin(time*10)*3,-Math.abs(Math.sin(time*10))*2)}
 for(let y=0;y<rows.length;y++)for(let x=0;x<16;x++){
  let ch=rows[y][x];if(ch==='.'||(sitting&&y>=18))continue
  if(girl&&y>=7&&y<=12&&[1,2,13,14].includes(x)&&ch==='o')ch='H'
  if(facing===2&&y<11&&'sSeb'.includes(ch))ch=y<7?'H':'h'
  let xx=(x-8)*px,yy=(y-26)*px
  if(action==='Dance'&&(x<4||x>11)&&y>=12&&y<=17)yy+=Math.sin(time*10)*(x<8?-4:4)
  if(step&&y>18)yy+=(x<8?-1:1)*px
  if(look==='Dress'&&y>=17&&y<=20)ch=x%3===0?'d':'c'
  if(action==='Wave'&&x>12&&y>=12&&y<=17)continue
  r(xx,yy,px+.12,px+.12,palette[ch]||palette.o)
 }
 if(sitting){
  r(-8,-16,15,5,palette.t);r(1,-14,8,9,palette.T)
  r(3,-6,10,4,palette.f);r(-7,-13,5,7,palette.t);r(-7,-6,7,4,palette.f)
 }
 // Small garment details stay visible at the game's pixel scale.
 if(look==='Hoodie'){
  r(-9,-34,5,3,cloth[0]);r(5,-34,5,3,cloth[0])
  r(-5,-31,2,7,cloth[2]);r(4,-31,2,7,cloth[2])
  r(-6,-18,12,2,cloth[0]);r(-4,-20,8,2,cloth[2])
 }else if(look==='Light Jacket'||look==='Shirt / Jacket'){
  r(-2,-32,5,15,'#d9c5a2');r(-5,-32,3,5,cloth[2]);r(3,-32,3,5,cloth[2])
  r(-9,-24,5,2,cloth[0]);r(5,-24,5,2,cloth[0]);r(-8,-17,17,2,cloth[0])
 }else if(look==='Dress'){
  r(-9,-19,19,2,'#d8ba77');r(-10,-11,21,2,cloth[2]);r(-4,-28,3,3,'#f0c295')
  r(-6,-15,2,4,cloth[2]);r(3,-15,2,4,cloth[2])
 }else{
  r(-4,-32,3,4,cloth[2]);r(2,-32,3,4,cloth[2]);r(0,-27,2,2,'#e4c290');r(0,-22,2,2,'#e4c290')
 }
 if(girl){r(8,-45,4,3,'#e0aa79');r(10,-43,3,3,'#d18da8')}
 if(action==='Wave'){const a=Math.sin(time*10)*2;r(10,-36,4,12,cloth[1]);r(12+a,-43,5,8,palette.S);r(14+a,-46,3,5,palette.S)}
 c.restore()
}
