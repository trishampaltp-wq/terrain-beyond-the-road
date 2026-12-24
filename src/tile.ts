import {height,nearest,hash} from './terrain.ts'
export const span=96
export function sampleTile(tx:number,tz:number,step:number){
 const n=span/step
 const pos=new Float32Array((n+3)**2*3),colors=new Float32Array(pos.length)
 for(let j=-1,k=0;j<=n+1;j++)for(let i=-1;i<=n+1;i++,k+=3){
 const x=tx*span+Math.max(0,Math.min(n,i))*step,z=tz*span-Math.max(0,Math.min(n,j))*step
 const y=height(x,z)
 const skirt=i<0||i>n||j<0||j>n
 pos[k]=x;pos[k+1]=y-(skirt?step*4:0);pos[k+2]=z
 const {id,dist}=nearest(x,z),seed=hash(x,z)
 const slope=Math.hypot(height(x+step,z)-y,height(x,z+step)-y)/step
 const mottling=.79+.32*seed+.11*Math.sin(x*.29+z*.38)+.09*Math.cos(x*.062-z*.071)
 const snow=Math.max(0,Math.min(1,(y+6*Math.sin(z*.08)+seed*10-207)/22))*(1-Math.max(0,Math.min(1,slope-1)))
 const rock=Math.max(0,Math.min(1,(slope-.33)*1.9+Math.max(0,y-125)*.007))
 const road=Math.min(1,Math.max(0,(id?3.1:4.2)-dist-seed*.25))
 const wet=Math.abs(z+1130)<9&&y<55
 for(let c=0;c<3;c++){
 const grass=[.155,.193,.059][c]
 const stone=[.23,.205,.182][c]
 const base=(grass*(1-rock)+stone*rock)*(1-snow)+[.77,.85,.91][c]*snow
 const gravel=(wet?.39:1)*(id?[.31,.212,.135]:[.54,.384,.238])[c]+snow*.16
 colors[k+c]=(base*(1-road)+gravel*road)*mottling
 }
 }
 return {pos,colors}
}
