// 화면 마무리: 빛 번짐, 색 보정, 가장자리 어둡게
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
const GRADE = { uniforms: { tDiffuse: { value: null }, sat: { value: 1.1 }, vig: { value: .32 }, ex: { value: 1.04 }, tint: { value: new THREE.Color(1, 1, 1) }, zoom: { value: 0 }, dk: { value: 0 }, px: { value: new THREE.Vector2(.001, .001) }, sh: { value: .34 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform float sat,vig,ex,zoom,dk,sh;uniform vec3 tint;uniform vec2 px;varying vec2 u;
vec3 neu(vec3 c){float s=.76,d=.15;float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float D=1.-s,n=1.-D*D/(p+D-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
void main(){vec2 q=u-.5;vec3 c;if(zoom>.001){c=vec3(0.);for(int i=0;i<8;i++)c+=texture2D(tDiffuse,.5+q*(1.-zoom*float(i)/8.)).rgb;c/=8.;}else{c=texture2D(tDiffuse,u).rgb;vec3 b=(texture2D(tDiffuse,u+vec2(px.x,0.)).rgb+texture2D(tDiffuse,u-vec2(px.x,0.)).rgb+texture2D(tDiffuse,u+vec2(0.,px.y)).rgb+texture2D(tDiffuse,u-vec2(0.,px.y)).rgb)*.25;c=max(c+clamp((c-b)*sh,-.12,.12),0.);}c*=ex*tint*(1.-dk);c=neu(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=mix(c,c*c*(3.-2.*c),.2);c*=mix(vec3(.94,.97,1.08),vec3(1.045,1.012,.955),smoothstep(.04,.62,l));c*=1.-vig*smoothstep(.32,.95,length(q*vec2(1.05,1.)));c=max(c,0.);c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}` };
export class Gfx {
  constructor(r, scene, cam) { this.r = r; this.s = scene; this.c = cam; this.on = false; this.b = [.32, .5, 1.12]; }
  size(w, h, pr, on) { this.on = on; if (!on) return; if (!this.k) { const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.k = new EffectComposer(this.r, t); this.k.addPass(new RenderPass(this.s, this.c)); this.bl = new UnrealBloomPass(new THREE.Vector2(256, 256), ...this.b); this.k.addPass(this.bl); this.g = new ShaderPass(GRADE); this.g.renderToScreen = true; this.k.addPass(this.g); } this.k.setPixelRatio(pr); this.k.setSize(w, h); this.bl.setSize(w * pr * .5, h * pr * .5); this.g.uniforms.px.value.set(1 / (w * pr), 1 / (h * pr)); }
  bloom(a, b, c) { this.b = [a, b, c]; if (this.bl) { this.bl.strength = a; this.bl.radius = b; this.bl.threshold = c; } }
  u(k, v) { if (this.g) this.g.uniforms[k].value = v; }
  render() { if (this.on) this.k.render(); else this.r.render(this.s, this.c); }
}
