import * as T from "three";
import {hash,noise,nearest,surface} from "./terrain.ts";
// Recycle 8 m patches, only resample the leading edge of the moving window.
export function scree(scene:T.Scene){
 const cells=new Map<string,T.InstancedMesh>(),pool:T.InstancedMesh[]=[];
 const geo=new T.DodecahedronGeometry(1),mat=new T.MeshStandardMaterial({roughness:.94});
 const o=new T.Object3D(),c=new T.Color(); let last="";
 return (x:number,z:number,density:number)=>{
 const X=Math.floor(x/8),Z=Math.floor(z/8),radius=z<240? -1:density<.6?2:3,key=X+":"+Z+":"+radius;
 if(last===key)return;last=key;
 for(const [id,m] of cells)if(Math.max(Math.abs(m.position.x/8-X),Math.abs(m.position.z/8-Z))>radius){cells.delete(id);pool.push(m);m.visible=false}
 for(let i=X-radius;i<=X+radius;i++)for(let j=Z-radius;j<=Z+radius;j++){
 const id=i+":"+j;if(cells.has(id))continue;
 let m=pool.pop();if(!m){m=new T.InstancedMesh(geo,mat,156);m.receiveShadow=true;scene.add(m)}
 cells.set(id,m);m.position.set(i*8,0,j*8);m.visible=true;let n=0;
 for(let k=0;k<156;k++){
 const seed=i*371+k,u=8*hash(seed,j+97),v=8*hash(j-77,seed),a=i*8+u,b=j*8+v;
 const d=nearest(a,b).dist,patch=noise(a,b,3.2);
 if(hash(seed,j+236)>(Math.abs(d-.92)<.38?.073:d<1.65?.34:.38+patch*.83))continue;
 const r=(.014+.13*hash(seed,j-18)**4)*(d<1.65?.42:1);o.position.set(u,surface(a,b)-.08*r,v);o.scale.set(r,r*.54,r*.77);o.rotation.set(hash(j,seed)*.62,seed*4.19,v*.12);o.updateMatrix();
 m.setMatrixAt(n,o.matrix);m.setColorAt(n++,c.setHex(k%3?0x91775e:0xaaa398).multiplyScalar(.33+hash(seed,j+48)*.99))
 }
 m.count=n;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.computeBoundingSphere()
 }
 }
}