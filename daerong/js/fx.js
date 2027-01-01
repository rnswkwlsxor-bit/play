// 스프라이트, 입자, 휘어지는 세상
import * as THREE from 'three';
const rnd = (a, b) => a + Math.random() * (b - a);
/* 멀리 갈수록 길이 휘어 보이게 한다: 모든 재질이 같은 값을 쓴다 */
export const B = { value: new THREE.Vector2() };
THREE.ShaderChunk.common += '\n#ifndef BEND\n#define BEND\nuniform vec2 uBend;\n#endif\n';
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;', 'mvPosition.xy += uBend * mvPosition.z * mvPosition.z;\ngl_Position = projectionMatrix * mvPosition;');
THREE.Material.prototype.onBeforeCompile = function (s) { s.uniforms.uBend = B; };
export const S = { SOFT: 0, FOAM: 1, CHEV: 2, RING: 3, STAR: 4, DROP: 5, PAD: 6 };
const VERT = `uniform vec2 uBend;attribute vec4 aPos,aSize,aCol;varying vec2 vU;varying vec4 vC;varying vec2 vS;
void main(){vU=position.xy*2.;vC=aCol;vS=aSize.zw;float c=cos(aPos.w),s=sin(aPos.w);vec2 p=vU*aSize.xy;p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);
#ifdef FLAT
vec4 m=viewMatrix*vec4(aPos.x+p.x,aPos.y,aPos.z+p.y,1.);m.xy+=uBend*m.z*m.z;gl_Position=projectionMatrix*m;
#else
vec4 m=viewMatrix*vec4(aPos.xyz,1.);m.xy+=p+uBend*m.z*m.z;gl_Position=projectionMatrix*m;
#endif
}`;
const FRAG = `precision highp float;uniform float uT;varying vec2 vU;varying vec4 vC;varying vec2 vS;
void main(){float d=length(vU);int k=int(vS.x+.5);vec3 c=vC.rgb;float a=0.;
if(k==0)a=pow(max(0.,1.-d),2.);
else if(k==1){float n=.72+.16*sin(vU.x*9.+vS.y*7.)*sin(vU.y*8.-vS.y*5.);a=smoothstep(n,n-.22,d)*(1.-.5*smoothstep(.45,.1,d));}
else if(k==2){float y=vU.x-(1.-abs(vU.y))*.55;float r=fract(y*1.1-uT*1.8);a=smoothstep(.36,.42,r)*smoothstep(.86,.8,r)*step(abs(vU.y),.95)*step(abs(vU.x),.96);}
else if(k==3)a=smoothstep(1.,.93,d)*smoothstep(.72,.9,d);
else if(k==4){float q=pow(abs(vU.x),.55)+pow(abs(vU.y),.55);a=smoothstep(1.,.4,q);}
else if(k==5){a=smoothstep(.95,.7,d);c+=.5*smoothstep(.4,.0,length(vU-vec2(-.3,.35)));}
else if(k==6){a=step(max(abs(vU.x),abs(vU.y)),1.)*(.55+.45*smoothstep(.8,.95,max(abs(vU.x),abs(vU.y))));}
a*=vC.a;if(a<.004)discard;gl_FragColor=vec4(c,min(a,1.));
#include <colorspace_fragment>
#ifdef GLOW
float m=max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));gl_FragColor=vec4(gl_FragColor.rgb*min(1.,1.45/max(m,.001))*gl_FragColor.a,gl_FragColor.a*.5); // 겹쳐도 하얗게 타지 않게
#endif
}`;
export class Sprites {
  constructor(scene, max, { flat, add, order = 0 }) {
    const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.setAttribute('position', p.attributes.position);
    this.p = new Float32Array(max * 4); this.s = new Float32Array(max * 4); this.c = new Float32Array(max * 4);
    this.at = [['aPos', this.p], ['aSize', this.s], ['aCol', this.c]].map(([n, a]) => { const b = new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); return b; });
    this.m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uT: { value: 0 }, uBend: B }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.CustomBlending : THREE.NormalBlending, blendSrc: add ? THREE.OneFactor : THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, defines: { ...(flat ? { FLAT: 1 } : {}), ...(add ? { GLOW: 1 } : {}) }, polygonOffset: !!flat, polygonOffsetFactor: -3, polygonOffsetUnits: -8 });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.g = g; this.max = max; this.n = 0; scene.add(this.mesh);
  }
  add(x, y, z, sx, sy, rot, k, r, g, b, a = 1, t = 0) { if (this.n >= this.max) return; const i = this.n++ * 4, { p, s, c } = this; p[i] = x; p[i + 1] = y; p[i + 2] = z; p[i + 3] = rot; s[i] = sx; s[i + 1] = sy; s[i + 2] = k; s[i + 3] = t; c[i] = r; c[i + 1] = g; c[i + 2] = b; c[i + 3] = a; }
  flush(t) { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; this.m.uniforms.uT.value = t; for (const b of this.at) { b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 4); b.needsUpdate = true; } this.n = 0; }
}
export class Particles {
  constructor(max) { this.max = max; this.a = []; this.f = []; }
  emit(x, y, z, vx, vy, vz, l, s, r, g, b, k = 0, gr = 9, grow = 0, add = false) { if (this.a.length >= this.max) return; const o = this.f.pop() || {}; o.x = x; o.y = y; o.z = z; o.vx = vx; o.vy = vy; o.vz = vz; o.t = o.l = l; o.s = s; o.r = r; o.g = g; o.b = b; o.k = k; o.gr = gr; o.w = grow; o.ad = add; this.a.push(o); }
  update(dt, nor, add) { const A = this.a; for (let i = A.length - 1; i >= 0; i--) { const o = A[i]; o.t -= dt; if (o.t <= 0) { A[i] = A[A.length - 1]; A.pop(); this.f.push(o); continue; } o.vy -= o.gr * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const f = o.t / o.l, s = o.w ? o.s + o.w * (1 - f) : o.s * (.4 + .6 * f); (o.ad ? add : nor).add(o.x, o.y, o.z, s, s, 0, o.k, o.r, o.g, o.b, Math.min(1, f * 1.8)); } }
}

