import { useEffect, useRef } from 'react';

/** Moving light backgrounds, drawn by one small shader. Looks:
 * silk = pale folded cloth with coloured edges, eclipse = blue light behind a disc, streak = long exposure amber, horizon = glowing bands. */
export type Look = 'silk' | 'eclipse' | 'streak' | 'horizon';
const LOOKS: Record<Look, number> = { silk: 0, eclipse: 1, streak: 2, horizon: 3 };

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform vec2 res,ptr;uniform vec3 disc;uniform float t;uniform int look;
float h(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.1;a*=.5;}return s;}
void main(){
  vec2 uv=gl_FragCoord.xy/res;float asp=res.x/res.y;vec2 p=vec2(uv.x*asp,uv.y);vec2 m=(ptr-.5)*vec2(asp,1.);vec3 c;
  if(look==0){
    vec2 q=p*1.05+vec2(t*.034,-t*.026)+m*.06;float w=fbm(q*1.1);
    float a=q.x*2.6+q.y*3.6+w*8.5;float f=.5+.5*sin(a);
    float shade=smoothstep(0.,1.,f);
    c=mix(vec3(.868,.850,.842),vec3(.975,.966,.955),shade);
    float edge=pow(f,7.)*(1.-smoothstep(.93,1.,f)*.5);float k=fbm(q*.7+9.);
    vec3 tint=mix(vec3(1.,.70,.50),vec3(.60,.68,1.),smoothstep(.38,.56,k));tint=mix(tint,vec3(.84,.95,.38),smoothstep(.56,.7,k));
    c=mix(c,tint,edge*.62);
  }else if(look==1){
    vec2 d=p-vec2(disc.x*asp,disc.y);float r=length(d),R=disc.z;float a=atan(d.y,d.x);
    float wob=fbm(vec2(cos(a),sin(a))*1.3+vec2(t*.12,t*.1))*.10;float e=r-R-wob*.4;
    float side=.35+.65*pow(max(.5+.5*cos(a-.5-m.x*1.2+sin(t*.22)*.7),0.),1.4);
    float blur=mix(5.,13.,side);
    float g=e>0.?exp(-e*blur*.72):exp(e*26.);
    float st=.72+.5*fbm(vec2(p.x*3.,p.y*.7+t*.05)*2.);
    g*=side*st;
    c=vec3(.035,.034,.045)+vec3(.05,.19,.95)*g*1.25+vec3(.55,.75,1.)*pow(g,3.)*.9;
    float lo=exp(-max(e,0.)*7.)*pow(max(.5+.5*cos(a+2.35+sin(t*.17)*.4),0.),4.);c+=vec3(1.,.42,.16)*lo*.55;
  }else if(look==2){
    vec2 q=p-vec2(asp*.5,0.)+m*.05;float bend=q.x*q.x*.55;float y=q.y+bend+.05*sin(q.x*2.+t*.1);
    float s=fbm(vec2(q.x*.7+t*.05,y*13.))*fbm(vec2(q.x*1.6-t*.04,y*34.+4.))*2.6;
    float env=exp(-pow((y-.80)*4.2,2.))+.75*exp(-pow((y-.34+.22*q.x)*5.5,2.))*smoothstep(-.1,.9,abs(q.x));
    float g=pow(clamp(s*env,0.,1.),1.35);
    c=vec3(.045,.041,.040)+vec3(.86,.60,.38)*g*1.05+vec3(1.,.92,.80)*pow(g,3.)*.9;
    c+=vec3(.10,.06,.045)*env*.6;
  }else{
    float y=uv.y+.10*sin((uv.x-.5)*3.+t*.08)*(.6+m.x*.4)-pow(uv.x-.5,2.)*.55+fbm(vec2(uv.x*2.+t*.04,uv.y*2.))*.10;
    vec3 k0=vec3(.05,.045,.06),k1=vec3(.10,.19,.62),k2=vec3(.63,.77,1.),k3=vec3(1.,.55,.20),k4=vec3(.55,.13,.07);
    c=mix(k0,k4,smoothstep(.02,.26,y));c=mix(c,k3,smoothstep(.22,.40,y));c=mix(c,k2,smoothstep(.42,.56,y));c=mix(c,k1,smoothstep(.56,.74,y));c=mix(c,k0,smoothstep(.74,1.02,y));
  }
  c+=(h(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(c,1.);
}`;

/** Fills its positioned parent. `behind` centres the eclipse on an element. Falls back to the CSS colour underneath if WebGL is off. */
export function LightField({ look, behind, className = '' }: { look: Look; behind?: React.RefObject<HTMLElement>; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    let gl: WebGLRenderingContext | null = null;
    try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch { /* off */ }
    if (!gl) return;
    const g = gl, prog = g.createProgram()!;
    for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) { const s = g.createShader(type)!; g.shaderSource(s, src); g.compileShader(s); g.attachShader(prog, s); }
    g.linkProgram(prog);
    if (!g.getProgramParameter(prog, g.LINK_STATUS)) return;
    g.useProgram(prog);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const u = (k: string) => g.getUniformLocation(prog, k), U = { res: u('res'), ptr: u('ptr'), disc: u('disc'), t: u('t'), look: u('look') };
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, last = 0, on = true;
    const want = { x: 0.5, y: 0.5 }, ptr = { x: 0.5, y: 0.5 };
    const size = () => {
      // Full sharpness, held back only on very big screens so it stays smooth.
      const b = cv.getBoundingClientRect(), k = Math.min(Math.min(window.devicePixelRatio || 1, 1.5), Math.sqrt(1.8e6 / Math.max(1, b.width * b.height)));
      cv.width = Math.max(2, Math.round(b.width * k)); cv.height = Math.max(2, Math.round(b.height * k));
      g.viewport(0, 0, cv.width, cv.height); g.uniform2f(U.res, cv.width, cv.height);
      const d = behind?.current?.getBoundingClientRect();
      if (d && b.height) g.uniform3f(U.disc, (d.left + d.width / 2 - b.left) / b.width, 1 - (d.top + d.height / 2 - b.top) / b.height, d.width / 2 / b.height);
      else g.uniform3f(U.disc, 0.5, 0.5, 0.35);
    };
    const paint = (ms: number) => {
      ptr.x += (want.x - ptr.x) * 0.06; ptr.y += (want.y - ptr.y) * 0.06;
      g.uniform1i(U.look, LOOKS[look]); g.uniform1f(U.t, 20 + ms / 1000); g.uniform2f(U.ptr, ptr.x, ptr.y); g.drawArrays(g.TRIANGLES, 0, 3);
    };
    const tick = (ms: number) => {
      raf = 0; if (!on || document.hidden) return;
      if (ms - last > 32) { last = ms; paint(ms); }
      raf = requestAnimationFrame(tick);
    };
    const start = () => { if (!calm && !raf && on && !document.hidden) raf = requestAnimationFrame(tick); };
    const ro = new ResizeObserver(() => { size(); paint(calm ? 0 : performance.now()); }); ro.observe(cv); if (behind?.current) ro.observe(behind.current);
    size(); paint(calm ? 0 : performance.now());
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; start(); }); io.observe(cv);
    const move = (e: PointerEvent) => { want.x = e.clientX / window.innerWidth; want.y = 1 - e.clientY / window.innerHeight; };
    window.addEventListener('pointermove', move, { passive: true }); document.addEventListener('visibilitychange', start);
    start();
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); window.removeEventListener('pointermove', move); document.removeEventListener('visibilitychange', start); g.getExtension('WEBGL_lose_context')?.loseContext(); };
  }, [look, behind]);
  // A lost context can't be reused, so a new look gets a new canvas.
  return <canvas key={look} ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}

/** Page background: moving silk behind everything. */
export const Backdrop = () => <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-[1]"><LightField look="silk" /><span className="rd-weave absolute inset-0" /></div>;
