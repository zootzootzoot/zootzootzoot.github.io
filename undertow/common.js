import * as T from './three.js';
export const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
export const {sin, cos, PI, exp, sqrt, abs, pow, max, min} = Math;
export const TAU=2*PI;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const saturate=v=>max(0,min(1,v));
export function smooth(a,b,t) { const q=saturate((t-a)/(b-a)); return q*q*(3-2*q) }
export function seed(n) {
  return function() {
    n=Math.imul(1664525,n)+1013904223|0;
    return (n>>>0)/4294967296;
  };
}
export const vertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export const shared = `
uniform float clock,depth,lift,dark,journey,effort;
uniform vec2 resolution,tilt;
uniform sampler2D grain;
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
float sat(float v){return clamp(v,0.,1.);}
float sq(float v){return v*v;}
float hash21(vec2 a) {
 vec3 p=fract(vec3(a.xyx)*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
`;
// Periodic value noise at several frequencies. The texture is small enough to
// stay resident during the long, curved lookups in the atmospheric shader.
export function noiseMap() {
  const N=512, data=new Uint8Array(N*N*4), rand=seed(247);
  const lattice=Float32Array.from({length:N*N},()=>rand());
  const g=(x,y)=>(x&511)+((y&511)<<9);
  for(let c=0;c<4;c++){
    const d=[8,4,2,1][c];
    for(let y=0;y<N;y++){
      const j=y/d|0, v=smooth(0,1,(y/d)%1);
      for(let x=0;x<N;x++){
        const i=x/d|0, u=smooth(0,1,(x/d)%1),w=N/d-1;
        const v0=lerp(lattice[g(i,j)],lattice[g((i+1)&w,j)],u);
        const v1=lerp(lattice[g(i,(j+1)&w)],lattice[g((i+1)&w,(j+1)&w)],u);
        data[4*(x+N*y)+c]=Math.floor(255*lerp(v0,v1,v));
      }
    }
  }
  const tex=new T.DataTexture(data,N,N,T.RGBAFormat);
  tex.magFilter=T.LinearFilter; tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true; tex.wrapS=tex.wrapT=T.RepeatWrapping; tex.needsUpdate=true;
  return tex;
}
