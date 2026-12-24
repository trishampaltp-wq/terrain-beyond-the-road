export const start=128,end=-3712,size=768,finish=3500
export const forks=[
 {name:'Ibex Ridge',from:110,to:970,side:-1,rise:64},
 {name:'Eagle Traverse',from:1280,to:2460,side:1,rise:103}
]
export const stops=[
 {name:'Karu Pass',s:0,id:0},
 {name:'Ibex Ridge',s:230,id:1},
 {name:'Glacial Ford',s:1070,id:0},
 {name:'Eagle Traverse',s:1450,id:2},
 {name:'Snowline',s:2800,id:0}
]
const clamp=(v:number)=>Math.max(0,Math.min(1,v))
const smooth=(v:number)=>{v=clamp(v);return v*v*(3-2*v)}
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function hash(x:number,z:number){
 let n=Math.imul(x,374761393)+Math.imul(z,668265263)+875
 n=Math.imul(n^(n>>>13),1274126177)
 return ((n^(n>>>16))>>>0)/4294967296
}
function noise(x:number,z:number,scale:number){
 x/=scale;z/=scale
 const i=Math.floor(x),j=Math.floor(z),a=smooth(x-i),b=smooth(z-j)
 return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b)
}
export function road(z:number){
 const s=-z
 return 12*Math.sin(z*.028)+8*Math.sin(z*.052)-.752*z*Math.exp(-z*z/500)+smooth((s-720)/370)*(58*Math.sin(s*.009)+19*Math.cos(s*.019))
}
export function branch(z:number,id:number){
 if(!id)return road(z)
 const f=forks[id-1],u=clamp((-z-f.from)/(f.to-f.from))
 return road(z)+f.side*Math.sin(Math.PI*u)*(id===1?155:205)+Math.sin(Math.PI*u)**2*(16*Math.sin(z*.031)+4*Math.cos(z*.063))
}
export function nearest(x:number,z:number){
 let id=0,dist=Math.abs(x-road(z))
 for(let i=0;i<forks.length;i++){
 const f=forks[i]
 if(-z<=f.from||-z>=f.to)continue
 const d=Math.abs(x-branch(z,i+1))
 if(d<dist){id=i+1;dist=d}
 }
 return {dist,id}
}
function base(s:number){
 return s*.044-1.2*Math.sin(s*.036)+Math.max(0,s-1530)*.078+smooth((s-1450)/500)*12*Math.sin(s*.006)
}
export const waterY=base(1130)-1.02
export function height(x:number,z:number){
 const s=-z,dx=x-road(z),a=Math.abs(dx)
 const rough=.04*Math.sin(x*2+z*.7)+.032*Math.sin(z*1.6)
 const valley=base(s)
 let y=valley+rough
 if(a>4){
 const t=a-4
 const low=.45*Math.sin(x*.42+z*.19)+.25*Math.cos(z*.52)+.12*Math.sin(3*x-z)+t*(.21+.13*Math.sin(z*.041+x*.024))
 const broad=noise(x,z,210),ridge=1-Math.abs(noise(x,z,96)*2-1)
 const relief=(.18+broad*.66+ridge*.21)*Math.min(540,t)+
 (noise(x,z,33)-.5)*15+(noise(x,z,8)-.5)*2.8+(noise(x,z,3)-.5)*.54
 const meadow=smooth((s-750)/170)*(1-smooth((s-1250)/160))
 y+=smooth(t/6)*mix(low,relief*(1-.82*meadow),smooth(t/90))
 }
 for(let i=0;i<forks.length;i++){
 const f=forks[i]
 if(s<=f.from||s>=f.to)continue
 const d=Math.abs(x-branch(z,i+1))
 const u=(s-f.from)/(f.to-f.from)
 const climb=Math.sin(Math.PI*u)**2
 const bed=valley+climb*(f.rise+5*Math.sin(s*.024)+1.6*Math.sin(s*.057))+rough*1.5+.052*Math.cos(x*1.4-z*1.83)
 const bank=mix(bed,y,smooth((d-2.5)/(10+climb*23)))
 y=mix(y,bank,smooth((a-4)/6))
 }
 // Shallow channel cuts through the meadow from west to east.
 const channel=Math.abs(s-1130-3*Math.sin(dx*.048))
 if(channel<19) y=mix(y,waterY-.24+rough+.2*(channel/6)**2,(1-smooth((channel-4)/15))*(1-smooth((a-45)/35)))
 return y
}
export function surface(x:number,z:number){
 const a=Math.floor(x),b=Math.ceil(z),u=x-a,v=b-z
 return u+v<=1?height(a,b)*(1-u-v)+height(a+1,b)*u+height(a,b-1)*v:
 height(a+1,b-1)*(u+v-1)+height(a,b-1)*(1-u)+height(a+1,b)*(1-v)
}
