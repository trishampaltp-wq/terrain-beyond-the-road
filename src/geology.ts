// World-space fracture networks shared across all three cliff rendering paths.
// Difference between nearest and second nearest sites marks a joint. Elongate
// the cells along gravity and erode the joint shoulders at a second scale.
export const fractureShader = `
vec2 faultSeed(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.11369,.13787));
 h+=dot(h,h.yzx+19.19);
 return .12+.76*fract((h.xx+h.yz)*h.zy);
}
float jointGap(vec2 p){
 vec2 cell=floor(p),uv=fract(p);
 float first=8.,second=8.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 k=vec2(float(i),float(j));
   vec2 v=k+faultSeed(cell+k)-uv;
   float r=dot(v,v);
   second=min(second,max(first,r));first=min(first,r);
 }
 return sqrt(second)-sqrt(first);
}
float cliffRelief(vec3 p){
 vec2 q=vec2(.83*p.x+.67*p.z+.12*p.y,p.y+.16*p.x-.09*p.z);
 q+=vec2(2.7,1.6)*sin(q.yx*.132+p.z*.043)+.67*sin(q*.56+q.yx*.32);
 float gap=jointGap(q/vec2(28.,86.));
 float hair=jointGap((q+vec2(3.,8.))/vec2(8.,14.));
 float seam=1.-smoothstep(.012,.09+fwidth(gap),gap);
 float chips=(1.-smoothstep(.025,.087+fwidth(hair),hair))*(1.-smoothstep(.1,.55,fwidth(hair)));
 float geologyMask=smoothstep(145.,260.,-p.z)*(1.-smoothstep(1000.,1190.,-p.z))*smoothstep(180.,270.,abs(p.x));
 float bedding=.08*sin(.51*q.y+.082*q.x)+.05*sin(1.31*q.y+.18*q.x);
 float split=1.-smoothstep(.012,.105+fwidth(gap),gap);
 float erosion=.29+bedding-.26*split*(.26+.74*smoothstep(.09,.35,hair))-.08*chips;
 return mix(.54*smoothstep(0.,.42,gap)-.37*seam-.21*chips+.17*smoothstep(.02,.4,hair),erosion,geologyMask);
}
vec3 faultNormal(vec3 p,vec3 n,float relief){
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec3 a=cross(dy,n),b=cross(n,dx);
 float det=dot(dx,a);
 vec3 slope=(a*dFdx(relief)+b*dFdy(relief))*sign(det)/max(.000001,abs(det));
 return normalize(n-slope*min(2.4,.84/max(.001,length(slope))));
}
`;
