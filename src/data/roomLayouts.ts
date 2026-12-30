export const arcadeMachines=[
 {game:'Tic-Tac-Toe',label:'Tic-Tac-Toe',x:2,y:2,color:'#71b5c8',shared:true},
 {game:'Battleship',label:'Battleship',x:5.2,y:2,color:'#719bd0',shared:true},
 {game:'Rock-Paper-Scissors',label:'Rock Paper Scissors',x:8.4,y:2,color:'#c88da8',shared:true},
 {game:'Snake',label:'Snake',x:2,y:6.1,color:'#86b67d',shared:false},
 {game:'Memory',label:'Memory Cards',x:5.2,y:6.1,color:'#be9bd1',shared:false},
 {game:'Sliding Puzzle',label:'Sliding Puzzle',x:8.4,y:6.1,color:'#d4ac73',shared:false}
]
export const gardenSeasons=['Spring','Summer','Autumn','Winter'] as const
export type GardenSeason=typeof gardenSeasons[number]
export const gardenTools=['Tulip','Sunflower','Rose','Pine','Mushroom','Lantern','Remove']
// The saved 6 × 6 coordinates wrap around the room in reading order.
export const gardenPlots=Array.from({length:36},(_,i)=>{
 // Keep the original saved slot IDs while arranging beds around an open entrance.
 const edge:[number,number][]=[
  ...Array.from({length:6},(_,n)=>[2+n*1.6,1.25] as [number,number]),
  ...Array.from({length:5},(_,n)=>[1.25,2.7+n*1.6] as [number,number]),
  ...Array.from({length:5},(_,n)=>[10.75,2.7+n*1.6] as [number,number]),
  [2.2,10.7],[3.7,10.7],[8.3,10.7],[9.8,10.7]
 ]
 const [x,y]=i<20?edge[i]:[3.3+((i-20)%4)*1.7,3+Math.floor((i-20)/4)*1.7]
 return {x,y,slotX:i%6,slotY:Math.floor(i/6),flowerBed:i>=20}
})
