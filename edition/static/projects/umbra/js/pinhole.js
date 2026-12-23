/**
 * A pinhole is an image of the whole extended source. Quad vertices are ray /
 * paving intersections, so the image inverts and foreshortens with the Sun.
 * No texture contains a crescent. Weighted circular integrals approximate
 * Fresnel diffraction at the two measured holes. Other gaps use geometrical
 * blur. The widest gaps resolve as ordinary dappling.
 */
import * as T from './three.module.min.js';
import {pupil,rings} from './pupil.js';
import {V,TAU} from './astronomy.js';
import {shared,U,seeded,profileGLSL} from './common.js';
import {firstRay,aperture,blades,inFrame,flutter} from './sunpath.js';
export {firstRay,hero,leafGap,anchor,aperture,printAt} from './sunpath.js';

const vertex=shared+flutter+`
attribute vec4 aperture;
attribute vec3 lens;
uniform vec3 uImageRight,uImageUp;
uniform float uWind;
varying vec2 vDiscUV;
varying vec3 vP,vLens;
varying float vGain;
void main(){
    float k=lens.x;
    float t=uTime;
    vec3 gap=aperture.xyz;
    gap.xz+=k*flutter(gap,t)*uWind;
    vec2 q=position.xy*1.58;
    vec3 dir=uLightDir+uSunRadius*(q.x*uImageRight+q.y*uImageUp);
    vec3 p=gap-dir*(gap.y/dir.y);
    vP=p;
    vDiscUV=q;vLens=lens;
    if(lens.z>0.)vLens.y=lens.z*uLightDir.y/(gap.y*uSunRadius);
    vGain=aperture.w*(1.+k*uWind*(.14*sin(gap.z*12.7+t*2.3)+.20*sin(gap.x*18.+t*1.55)));
    p.y=.0013;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const fragment=shared+profileGLSL+`
uniform sampler2D uPaving,uSkin,uDepthSun;
uniform mat4 uShadowMatrix;
uniform float uShadowTexel;
uniform vec3 uImageRight,uImageUp;
varying vec2 vDiscUV;
varying vec3 vP,vLens;
varying float vGain;
// Follow each direction in the finite disc to the two main levels of
// the house and the nearby obstacles on the paving. The shelter channel
// keeps a twig from hiding the parapet behind it. Filter after comparison
// so a sliver of rooftop shades only the corresponding part of an image.
float block(vec2 uv,float minH,float maxH){
    vec2 xy=uv/uShadowTexel-.5;
    vec2 f=fract(xy);
    vec2 st=(floor(xy)+.5)*uShadowTexel;
    vec2 k=vec2(.0,uShadowTexel);
    vec4 a=vec4(texture2D(uDepthSun,st).a,texture2D(uDepthSun,st+k.yx).a,
                texture2D(uDepthSun,st+k.xy).a,texture2D(uDepthSun,st+k.yy).a);
    vec4 h=12.*(1.-a);
    vec4 b=step(vec4(minH),h)*step(h,vec4(maxH));
    return mix(mix(b.x,b.y,f.x),mix(b.z,b.w,f.x),f.y);
}
float shelter(vec2 q){
    vec2 uv=(uShadowMatrix*vec4(vP,1.)).xy*.5+.5;
    vec3 delta=uSunRadius*(q.x*uImageRight+q.y*uImageUp);
    vec2 shift=(uShadowMatrix*vec4(delta,0.)).xy*(.5/(uLightDir.y+delta.y));
    float a=block(uv+shift*8.15,5.44,13.);
    float b=block(uv+shift*3.76,1.75,5.44);
    float c=block(uv+shift*.68,.032,1.75);
    return 1.-max(a,max(b,c));
}
// Two-point Gauss quadrature on each unocculted segment. Splitting at
// both lunar edges keeps an annulus from inheriting the centre's radiance.
float segmentPower(float a,float b,float s2){
    float x=(a+b)*.5,t=(b-a)*.2886751346;
    float u=sqrt(max(0.,s2-sq(x-t)))+sqrt(max(0.,s2-sq(x+t)));
    return (b-a)*(.4+.30*u);
}
uniform vec4 uKernel[2*RINGS];
uniform float uWaves;
float samplePupil(float width,float d,vec2 radial,vec2 tangent,float mx,float my){
    if(d>1.+width||length(vec2(d-mx,my))<uDisc.z-width-.004*uEdge)return 0.;
    float light=0.,area=0.;
    for(int i=0;i<CHORDS;i++){
        float y=width*((float(i)+.5)*(2./float(CHORDS))-1.);
        float radius=sqrt(max(0.,width*width-y*y));
        float sun=sqrt(max(0.,1.-y*y));
        float moon=sqrt(max(0.,uDisc.z*uDisc.z-(y-my)*(y-my)));
        if(uEdge>0.){
            // At an internal contact only the outer end of this positive
            // radial chord can be exposed. Locate that mountainous limb.
            float h=y-my;
            vec2 normal=radial*moon+tangent*h;
            float outer=uDisc.z*(1.+uEdge*limb(atan(normal.y,normal.x)));
            moon=sqrt(max(0.,outer*outer-h*h));
        }
        float x0=max(d-radius,-sun),x1=min(d+radius,sun);
        if(x1>x0){
            float m0=clamp(mx-moon,x0,x1),m1=clamp(mx+moon,x0,x1);
            light+=segmentPower(x0,m0,1.-y*y)+segmentPower(m1,x1,1.-y*y);
        }
        area+=radius*2.;
    }
    return light/area;
}
vec3 solarImage(vec2 q,vec3 lens,float pixel){
    if(uFlux<=.00000001)return vec3(0.);
    // Integrate over the real *intersection* of the opening with the
    // exposed solar crescent. Offset every chord perpendicular to the
    // radial direction. A wide hole can no longer turn a narrow crescent
    // into an illuminated ring on the far side of the Moon.
    float d=length(q);
    vec2 radial=d>.00001?q/d:vec2(1.,0.);
    vec2 tangent=vec2(-radial.y,radial.x);
    float mx=dot(radial,uDisc.xy),my=dot(tangent,uDisc.xy);
    float width=clamp(lens.y+pixel,.018,.724);
    float wave=lens.z>0.?uWaves*(1.-smoothstep(.013,.046,pixel)):0.;
    float support=wave>0.?.41+pixel:width;
    if(d>1.+support||length(q-uDisc.xy)<uDisc.z-support-.004*uEdge)return vec3(0.);
    vec3 radiance=vec3(0.);
    if(wave<1.)
        radiance+=vec3(1.-wave)*samplePupil(width,d,radial,tangent,mx,my);
    if(wave>0.){
        // The polychromatic point-spread function is fitted as a stack
        // of weighted, concentric uniform discs. Convolve each with the
        // luminous part of the Sun, never with a pre-rendered screen.
        int baseRing=lens.z>.001?RINGS:0;
        for(int j=0;j<RINGS;j++){
            vec4 band=uKernel[baseRing+j];
            float r=sqrt(sq(band.x)+sq(pixel));
            radiance+=band.yzw*wave*samplePupil(r,d,radial,tangent,mx,my);
        }
    }
    return radiance;
}
void main(){
    if(abs(vP.x)>5.22||abs(vP.z)>5.95||uFlux<=.00000001)discard;
    vec2 q=vDiscUV;
    float pixel=length(fwidth(q))*.326;
    if(length(q)>1.+max(vLens.z>0.?.41:0.,vLens.y)+pixel)discard;
    vec3 radiance=solarImage(q,vLens,pixel);
    if(dot(radiance,vec3(1.))==0.)discard;
    float sky=shelter(q);
    if(sky<=0.)discard;
    vec2 uv=(vP.xz*vec2(1.,-1.)+vec2(6.425,7.15))/2.31;
    vec3 base=texture2D(uPaving,uv).rgb;
    vec3 grit=texture2D(uNoise,vP.xz*1.306).rgb;
    float micro=dot(grit,vec3(.26,.24,.50));
    float score=texture2D(uNoise,vP.xz*3.74).b;
    base*=clamp(.524+.72*micro+.234*score,.46,1.47);
    float macro=1.-smoothstep(.29,1.56,length(uObserver-vP));
    if(macro>.0){
        vec2 coord=vP.xz*vec2(4.56,-4.56);
        vec3 grit=texture2D(uSkin,coord).rgb-.5;
        vec3 flecks=texture2D(uSkin,mat2(.45,-2.5,2.5,.45)*coord).rgb-.5;
        float mineral=clamp(1.+1.25*grit.r+.64*flecks.r,.36,1.65);
        vec2 cut=vec2(grit.g+.46*flecks.b,-grit.b+.46*flecks.g);
        float angle=clamp(.93+dot(cut,uLightDir.xz)*.76,.42,1.3);
        base*=mix(1.,mineral*angle,macro);
    }
    vec3 amount=sky*radiance*vGain;
    float shadow=smoothstep(1.44,1.85,length(vP.xz-vec2(1.81,-.54)));
    shadow*=smoothstep(.94,1.38,length(vP.xz-vec2(-2.32,-.70)));
    shadow*=smoothstep(.000001,.00039,uFlux);
    // Ground exposure adapts to the ambient level. Local image area accounts
    // for partial light, so flux must not be multiplied in a second time.
    vec3 c=pow(max(vec3(.01),base),vec3(1.64))*vec3(3.94,3.78,2.82);
    c*=amount*shadow*min(1.3,1.33-uLight*.24);
    gl_FragColor=vec4(c,0.);
}`;
export function pinholes(world){
    const {u,tex}=world;
    const b=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry(2,2);
    b.setIndex(plane.index);b.setAttribute('position',plane.attributes.position);
    const gaps=[],lens=[];
    const rng=seeded(531041);
    function place(g,scale,blur,wind,radius=0){
        rng(); // keep the seed stream independent of optical reservations
        if(!radius&&inFrame(g))return;
        gaps.push(g.x,g.y,g.z,scale);lens.push(wind,blur,radius);
    }
    blades.forEach(({p,wind,blur,radius},i)=>place(p,i?.88:.97,blur,wind,radius));
    for(let j=0;j<122;j++){
        const a=rng(0,TAU),r=3.83*Math.sqrt(rng());
        const x=-.12+r*Math.sin(a);
        const z=1.11+r*Math.cos(a);
        const n=rng(3,13),large=rng();
        const h=rng(4.3,9.05);
        for(let i=0;i<n;i++){
            const k=rng(.12,.63);
            const pt=V(x+k*rng(-1,1),0,z+k*rng(-1,1));
            if((pt.x+.39)**2+(pt.z-2.37)**2<.0196||pt.x< -2.8||pt.z< -3.25)continue;
            const height=h*rng(.89,1.11);
            const g=aperture(pt,height,firstRay);
            if(g.x< -5.79||g.x>2.13||g.z< -5.27||g.z>4.42)continue;
            const blur=rng(.039,.14)+(large<.3?.13:.0);
            place(g,rng(.32,1.)*(blur>.16?.73:1),blur,rng(.32,1.05));
        }
    }
    b.instanceCount=gaps.length/4;
    b.setAttribute('aperture',new T.InstancedBufferAttribute(new Float32Array(gaps),4));
    b.setAttribute('lens',new T.InstancedBufferAttribute(new Float32Array(lens),3));
    Object.assign(u,U({uKernel:new Float32Array(8*rings),uWaves:1,uPaving:tex.paving,uImageRight:V(),uImageUp:V()}));
    const mat=new T.ShaderMaterial({defines:{RINGS:rings,CHORDS:[4,7,12][world.quality]},uniforms:u,vertexShader:vertex,fragmentShader:fragment,
        depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,premultipliedAlpha:true,blending:T.AdditiveBlending});
    const obj=new T.Mesh(b,mat);obj.frustumCulled=false;obj.renderOrder=2;
    return {object:obj,update(s){
        pupil(u.uKernel.value,s.dir.y);
        u.uImageRight.value.copy(s.right);u.uImageUp.value.copy(s.up);obj.visible=s.irradiance>0;
    }};
}
