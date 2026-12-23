import * as T from './three.module.min.js';
import {shared,U,seeded,target} from './common.js';
import {setSky} from './cosmos.js';
import {V,PI,TAU,DEG,clamp} from './astronomy.js';
import {waterLevel,pool} from './architecture.js';

const vertex=`
varying vec3 water;
varying vec4 clip;
uniform mat4 uMirror;
void main(){
    vec4 v=modelMatrix*vec4(position,1.);
    water=v.xyz;
    clip=uMirror*v;
    gl_Position=projectionMatrix*viewMatrix*v;
}`;
const ripple=shared+`
uniform sampler2D uReflection,uTile,uPlaster,uDepthSun;
uniform mat4 uMirror,uShadowMatrix;
uniform float uWind;
varying vec3 water;
varying vec4 clip;
// Concentric capillary waves radiate from each thin falling stream. The
// longer waves belong to the pool and are advected by the courtyard breeze.
vec3 surface(vec2 p){
    float t=uTime;
    vec2 st=p*.224;
    float d=length(p);
    vec2 a=texture2D(uNoise,st+vec2(t*.013,.0)).rg-.5;
    vec2 b=texture2D(uNoise,st*.53+vec2(0.,t*.022)).gb-.5;
    vec2 c=texture2D(uNoise,st*3.41-vec2(.015,.031)*t).rb-.5;
    vec2 dir=normalize(p);
    vec2 n=dir*(.018*sin(d*38.-t*11.2+3.*a.y)+.009*sin(77.*d-t*16.1+b.x))*(1.32-.58*d);
    for(int i=0;i<10;i++){
        float phi=float(i)*tau/10.;
        vec2 delta=p-.365*vec2(cos(phi),sin(phi));
        float r=length(delta);
        n+=.053*normalize(delta)*cos(91.*r-t*21.+phi*4.+a.x)*exp(-3.4*r);
        n+=.019*normalize(delta)*sin(54.*r-t*14.+phi+c.x*.6)*exp(-1.66*r);
    }
    n+=uWind*(a*.062+b*.094+c*.035);
    #ifdef PROBE_WATER
        // The static probes in polished fittings use a wider ripple slope.
        // Keep their rough-water exposure separate from the moving pool.
        n*=.37+.42*(1.-smoothstep(.371,.571,d));
    #else
        n*=.232+.558*(1.-smoothstep(.371,.749,d));
    #endif
    return normalize(vec3(n.x,1.,n.y));
}
uniform float uShadowTexel;
float waterCompare(vec2 st,float d){
    vec2 uv=st/uShadowTexel-.5;
    vec2 a=fract(uv);uv=(floor(uv)+.5)*uShadowTexel;
    vec2 r=vec2(0.,uShadowTexel);
    vec2 v0=texture2D(uDepthSun,uv).rg,v1=texture2D(uDepthSun,uv+r.yx).rg;
    vec2 v2=texture2D(uDepthSun,uv+r.xy).rg,v3=texture2D(uDepthSun,uv+r.yy).rg;
    vec4 test=smoothstep(d-.00033,d+.00044,vec4(v0.x,v1.x,v2.x,v3.x)+vec4(v0.y,v1.y,v2.y,v3.y)/255.);
    return mix(mix(test.r,test.g,a.x),mix(test.b,test.a,a.x),a.y);
}
float lightAt(vec3 x){
    vec3 p=(uShadowMatrix*vec4(x,1.)).xyz*.5+.5;
    float v=0.;
    for(int i=0;i<SOFT;i++){
        float t=float(i)+.51,a=t*2.39996;
        vec2 delta=vec2(sin(a),cos(a))*sqrt(t/float(SOFT))*.00112;
        v+=waterCompare(p.xy+delta,p.z-.00027);
    }
    return v/float(SOFT);
}
float octagon(vec2 p){
    p=abs(p);return max(max(p.x,p.y),.707107*(p.x+p.y));
}
void main(){
    vec2 p=water.xz-vec2(1.81,-.54);
    vec3 n=surface(p),v=normalize(uObserver-water);
    float dist=length(uObserver-water);
    // Project the disturbed, reflected ray back into the reflected camera
    // frustum. The mirror image has some overscan to allow for waves.
    vec3 bounce=reflect(-v,n);
    vec4 farRay=uMirror*vec4(water+7.*bounce,1.);
    vec2 uv=farRay.xy/farRay.w*.5+.5;
    vec3 refl=texture2D(uReflection,clamp(uv,.002,.998)).rgb;
    float eye=sat(dot(n,v));
    float F=.0205+.965*pow(1.-eye,4.72);
    // Snell's law and a shallow, absorbing column. The carved floor lies
    // 18 cm below the waterline, bounded by the eight faces of the well.
    vec3 transmitted=refract(-v,n,.75019);
    vec2 bottom=p+transmitted.xz*min(.273,.182/max(.01,-transmitted.y));
    float rim=octagon(bottom);
    float r=length(bottom);
    vec2 stamp=bottom*.791;
    vec3 garden=texture2D(uTile,stamp+.5).rgb;
    float patina=texture2D(uPlaster,bottom*.492).r;
    vec3 chips=texture2D(uNoise,bottom*1.17).rgb;
    float mosaic=.257+.713*garden.g+.175*garden.b;
    mosaic*=.51+1.05*patina+.29*(chips.r-.38);
    float lip=1.-smoothstep(1.07,1.206,rim);
    float well=smoothstep(.312,.557,r);
    float source=lightAt(water);
    vec3 tint=mix(vec3(.19,.229,.18),vec3(.058,.153,.145),lip);
    vec3 base=tint*mosaic*(.18+.82*well);
    base*=mix(vec3(.006,.026,.074),vec3(.206,.31,.35),uDay)+vec3(.638,.684,.541)*source*uLight;
    // Refracted caustics and the contact lines of ripples.
    vec2 st=bottom*.34-n.xz*.28;
    float f=texture2D(uNoise,st+uTime*.013).g+.65*texture2D(uNoise,st*1.86-uTime*.027).r;
    float caustic=.046*exp(-abs(f-.822)*28.)+.089*exp(-abs(f-.834)*86.);
    base+=vec3(.67,.91,.83)*caustic*uLight*(.31+.81*source)*well;
    float rimLine=1.-smoothstep(.001,.012,abs(octagon(p)-1.201));
    vec3 l=normalize(uLightDir+v);
    float wave=pow(sat(dot(l,n)),5681.)*13.+.716*pow(sat(dot(l,n)),531.);
    vec3 color=mix(base,refl,.241+.738*F);
    color+=wave*sunTone()*uLight*(.019+.981*source);
    color+=vec3(.32,.72,.81)*rimLine*.24*uLight;
    float phi=atan(p.y,p.x);
    float ring=abs(length(p)-.362);
    float spray=exp(-sq(19.*ring)-sq(8.1*sin(phi*5.)));
    float bubbles=texture2D(uNoise,p*6.27-uTime*.132).b;
    float point=smoothstep(.56,.72,bubbles);
    color+=vec3(.64,.89,1.)*spray*(.042+point*.77)*(.037+uLight);
    gl_FragColor=vec4(color,1.);
}`;
const fallVertex=shared+`
varying vec3 vPosition,vNormal;
varying float vDrop;
void main(){
    float phase=uv.y;
    float a=uv.x*tau;
    float r=position.x;
    float side=position.z;
    float t=uTime;
    float pulse=sin(phase*43.-t*17.+side*71.);
    float variation=(.96-.58*phase)*(.0081+.0021*pulse+.001*sin(113.*phase-t*31.));
    vec3 p;
    if(position.y>0.){
        float radius=.013+.124*phase;
        variation=(.019-.009*phase)*(.93+.16*pulse);
        r=radius;
        p=vec3(1.81+r*cos(side),1.155+.296*4.*phase*(1.-phase)-phase*.187,-.54+r*sin(side));
    }else{
        r+=.053*sqrt(phase);
        p=vec3(1.81+r*cos(side),1.013-.659*phase,-.54+r*sin(side));
    }
    vNormal=vec3(cos(a),.125*pulse,sin(a));
    p.xz+=vNormal.xz*variation+vec2(.0014*pulse,.0018*cos(phase*22.+t*4.));
    vPosition=p;vDrop=phase;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fallFragment=shared+`
varying vec3 vPosition,vNormal;
varying float vDrop;
void main(){
    vec3 n=normalize(vNormal);
    vec3 v=normalize(uObserver-vPosition);
    float shine=.88*pow(1.-abs(dot(v,n)),3.)+.37*pow(sat(dot(n,uLightDir)),5.);
    float spark=smoothstep(.56,.93,sin(vDrop*72.-uTime*22.+vPosition.x*54.));
    vec3 outCol=(mix(vec3(.024,.049,.078),vec3(.644,.78,.85),shine)+.89*spark*shine)*(.065+uLight);
    gl_FragColor=vec4(outCol,(.252+.518*shine)*(1.-.3*vDrop));
}`;
function spouts(uniforms){
    const group=new T.Group();
    const mat=new T.ShaderMaterial({uniforms,vertexShader:fallVertex,fragmentShader:fallFragment,
        depthWrite:false,side:T.DoubleSide,transparent:true,forceSinglePass:true});
    const uv=[],p=[],idx=[];
    for(let k=0;k<13;k++){
        for(let j=0;j<=32;j++)for(let i=0;i<=6;i++){
            const n=p.length/3,jet=k>=10;
            p.push(.313,jet?1:-1,(jet?k/3:k/10)*TAU);
            uv.push(i/6,j/32);
            if(i*j!==0)idx.push(n-8,n-7,n,n-8,n,n-1);
        }
    }
    const geo=new T.BufferGeometry();
    geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;return mesh;
}
const rainVert=shared+`
attribute vec3 params;
varying float sparkle;
void main(){
    float rnd=params.x;
    float phase=fract(params.y+uTime*params.z);
    float a=rnd*tau;
    vec3 p=position;
    float width;
    if(position.y>1.){
        float arch=phase*(1.-phase)*4.;
        float r=phase*(.085+.152*fract(23.7*rnd));
        p.y=1.139+.35*arch-.17*phase+.052*sin(rnd*38.3)*arch;
        p.xz+=r*vec2(sin(a),cos(a));
        width=.003+.002*arch;
    }else{
        float r=.311+.058*phase+.018*sin(rnd*13.);
        p.y=1.010-.673*phase*phase;
        p.xz+=r*vec2(sin(a),cos(a));
        width=.003+.0031*phase;
    }
    vec4 q=viewMatrix*vec4(p,1.);
    sparkle=.12+pow(sat(cos(rnd*641.+phase*3.31)),11.)*2.1;
    gl_PointSize=clamp(width*uPixels.y*projectionMatrix[1][1]/max(.031,-q.z),1.,28.);
    gl_Position=projectionMatrix*q;
}`;
const rainFrag=shared+`
varying float sparkle;
void main(){
    float sp=1.-smoothstep(.12,.46,length(gl_PointCoord-.5));
    vec3 col=(vec3(.08,.12,.19)+sunTone()*(sparkle+.037))*(.017+.94*uLight);
    gl_FragColor=vec4(col,.77*sp);
}`;
export class Fountain{
    constructor(world){
        this.world=world;this.scene=new T.Scene();
        const size=[304,640,1472][world.quality];
        this.camera=new T.PerspectiveCamera();
        this.mirror=target(size,size,world.lens.hdr,false);
        this.mirror.depthBuffer=true;
        this.mirror.samples=0;
        const uniforms=this.u={...world.u,...U({uMirror:new T.Matrix4(),uReflection:this.mirror.texture,uTile:world.tex.rosette,uPlaster:world.tex.stone})};
        const surface=this.surface=new T.Mesh(new T.CircleGeometry(1.31,8,PI/8),new T.ShaderMaterial({uniforms,
            vertexShader:vertex,fragmentShader:ripple,side:T.DoubleSide,defines:{SOFT:[3,7,16][world.quality]}}));
        surface.rotation.x=-PI*.5;surface.position.copy(pool);surface.position.y=waterLevel;
        this.scene.add(surface,spouts(uniforms));
        const random=seeded(715);
        const data=[],attr=[];
        for(let i=0;i<2810;i++){
            const out=i>960;
            data.push(pool.x,out?.96:1.15,pool.z);
            attr.push(out?Math.floor(random(0,10))*.1+random(-.005,.005):random(),random(),out?2.78:random(1.73,2.1));
        }
        const drops=new T.BufferGeometry();
        drops.setAttribute('position',new T.Float32BufferAttribute(data,3));
        drops.setAttribute('params',new T.Float32BufferAttribute(attr,3));
        const flow=new T.Points(drops,new T.ShaderMaterial({vertexShader:rainVert,fragmentShader:rainFrag,
            uniforms,transparent:true,depthWrite:false}));
        flow.frustumCulled=false;this.scene.add(flow);
        this.last=0;this.previous=new T.Matrix4();
        this.bounds=new T.Sphere(V(pool.x,.79,pool.z),1.52);
        this.clip=new T.Frustum();
        this.origin=V(0,1.e4,0);
    }
    reflect(sim,pose,seconds){
        const {u,gl,court,sky,quality,camera:main}=this.world;
        const d=main.position.distanceTo(pool);
        const to=pool.clone().sub(main.position);
        const dir=main.getWorldDirection(V());
        if(d>48||dir.dot(to)<-1.5||main.position.y<waterLevel-.005)return false;
        if(u.uOptic.value>.45)return false;
        const clip=new T.Matrix4().multiplyMatrices(main.projectionMatrix,main.matrixWorldInverse);
        if(!this.clip.setFromProjectionMatrix(clip).intersectsSphere(this.bounds))return false;
        // A distant puddle only occupies a small fraction of the screen.
        // On handhelds aim its virtual camera at the water itself. It can
        // then be reprojected while the observer's head rotates.
        const centred=quality===0&&d>2.61;
        if(centred&&this.centred&&Math.abs(this.last-seconds)<.37&&
            this.origin.distanceTo(main.position)<Math.min(.93,.029*d)&&
            Math.abs(this.day-sim.sky)<.079&&Math.abs(this.t-sim.t)<180)return true;
        if(this.previous.equals(main.matrixWorld)&&Math.abs(this.last-seconds)<[.25,.112,0][quality]&&
            this.t===sim.t&&this.day===sim.sky)return true;
        this.centred=centred;this.origin.copy(main.position);
        this.previous.copy(main.matrixWorld);this.last=seconds;this.t=sim.t;this.day=sim.sky;
        const c=this.camera;c.copy(main);
        c.fov=2*Math.atan(1.37*Math.tan(.5*c.fov*DEG))/DEG;c.updateProjectionMatrix();
        c.position.y=2*waterLevel-c.position.y;
        const up=V(0,1,0).applyQuaternion(main.quaternion);up.y*=-1;
        c.up.copy(up).negate();
        dir.y*=-1;
        if(centred){
            c.aspect=1;
            const centre=V(pool.x,waterLevel,pool.z);
            c.fov=2*Math.asin(Math.min(1,1.57/c.position.distanceTo(centre)))/DEG+17.8;
            c.up.set(0,0,1);c.lookAt(centre);c.updateProjectionMatrix();
        }else c.lookAt(c.position.clone().add(dir));
        c.updateMatrixWorld();
        this.u.uMirror.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
        gl.setRenderTarget(this.mirror);gl.clear();
        u.uObserver.value.copy(c.position);setSky(u,c,sim,pose);
        gl.render(sky,c);
        u.uReflected.value=1;
        gl.render(court,c);
        u.uReflected.value=0;
        u.uObserver.value.copy(main.position);
        setSky(u,main,sim,pose);
        gl.setRenderTarget(null);
        return true;
    }
}
