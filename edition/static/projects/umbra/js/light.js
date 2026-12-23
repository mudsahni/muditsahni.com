import * as T from './three.module.min.js';
import {shared, U, colors,urbanAir} from './common.js';
import {tissue} from './cuticle.js';
import {innerRoom} from './rooms.js';
import {blades,flutter} from './sunpath.js';
const gapVector=({p,radius})=>'vec4('+[...p.toArray(),radius].map(x=>x.toFixed(10)).join(',')+')';
import {V,clamp,smooth,cross,discSamples} from './astronomy.js';

export const move=`
#ifdef APERTURE
${flutter}
varying vec3 vBite;
#endif
attribute vec3 shade;
attribute float flex;
varying vec2 vUv;
varying vec3 vWorld,vN,vShade;
#ifdef PLUME
varying vec4 vPlume;
uniform mat4 uPose[4];
#endif
uniform mat4 uShadowMatrix;
varying vec3 vShadow;
uniform float uWind;
vec3 sway(vec3 p,float w){
    vec3 a=p;
    float t=uTime;
    #ifdef APERTURE
        vec4 g=w<.06?${gapVector(blades[0])}:${gapVector(blades[1])};
        a.xz+=w*flutter(g.xyz,t)*uWind;
        vBite=(p-g.xyz)/g.w;
    #endif
    #ifdef PETAL
        float phase=.74*t+w*8.51;
        a.x+=.018*cos(phase*.771)+.006*sin(t*1.44+w);
        a.z+=.018*sin(phase*.74)+.0037*sin(t*3.11);
        a.y+=.0017*sin(t*10.94+w*.716)+.0009*cos(t*16.1-w*1.205);
    #endif
    #ifdef BOTANY
        float f=sin(t*1.41+p.x*.94+p.z)*.031+sin(t*.63-p.z)*.035;
        a.x+=uWind*w*(f+.012*sin(4.2*t+p.y*3.8));
        a.z+=uWind*w*.032*cos(1.28*t+p.x+p.y*.6);
        a.y+=uWind*w*(.027*sin(t*1.53-p.z*2.)+.017*sin(t*4.9+p.x*3.5));
    #endif
    #ifdef PATANG
        // A slow pull on the line and a smaller rolling motion at the spar.
        float phase=2.392*w;
        float gust=sin(.68*t+phase)+.31*cos(1.81*t+.49*phase);
        float tilt=gust*.317+.122*sin(t*1.88+w);
        vec2 turn=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*uv;
        float drag=1.-smoothstep(-1.57,-.68,uv.y);
        a.xy+=uWind*(vec2(1.463*gust,.971*sin(t*.83+phase*2.11))+turn-uv);
        a.z+=uWind*(.744*cos(t*.57+w)+.43*uv.x*gust);
        a.x+=drag*uWind*.416*cos(3.4*t+uv.y*5.46);
    #endif
    #ifdef CLOTH
        float k=sin(t*1.38+p.x*1.7+p.y*.4);
        a.z+=uWind*w*(.125*k+.049*sin(p.x*5.3-t*2.6));
        a.x+=uWind*w*(.055*cos(t*1.6+p.y*.77+p.z));
        a.y+=uWind*w*.034*sin(3.34*t+p.x*3.);
    #endif
    return a;
}
void main(){
    vUv=uv;vShade=shade;
    vec3 vert=position,n=normal;
    #ifdef PLUME
        float tag=flex;
        if(flex>=8.){
            // Skin the throat and the raised neck feathers together.
            int i=int((flex-8.)*.25);
            mat4 bend=uPose[i];
            float w=smoothstep(.137,.203,position.y);
            vert=mix(position,(bend*vec4(position,1.)).xyz,w);
            n=normalize(mix(normal,mat3(bend)*normal,w));
            tag=mod(flex,4.);
        }
        vPlume=vec4(position,tag);
    #endif
    vec3 world=sway((modelMatrix*vec4(vert,1.)).xyz,flex);
    vWorld=world;
    vN=mat3(modelMatrix)*n;
    vShadow=(uShadowMatrix*vec4(world,1.)).xyz*.5+.5;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
`;
const vertex=shared+move;
export const shadeCode=`
varying vec2 vUv;
varying vec3 vWorld,vN,vShade,vShadow;
uniform sampler2D uColorMap,uNormalMap,uDepthSun,uSkin;
uniform vec2 uSamples[PCF];
uniform float uShadowTexel;
float sampleSun(vec2 uv){
    vec2 z=texture2D(uDepthSun,uv).rg;
    return z.x+z.y/255.;
}
// Bilinear interpolation after the comparison, never across two depths.
float compare4(vec2 uv,float z){
    vec2 texel=uv/uShadowTexel-.5;
    vec2 offset=fract(texel);
    vec2 st=(floor(texel)+.5)*uShadowTexel;
    vec2 k=vec2(.0,uShadowTexel);
    vec4 d=vec4(sampleSun(st),sampleSun(st+k.yx),sampleSun(st+k.xy),sampleSun(st+k.yy));
    vec4 vis=smoothstep(z-.00013,z+.000045,d);
    return mix(mix(vis.x,vis.y,offset.x),mix(vis.z,vis.w,offset.x),offset.y);
}
// A blocker search estimates angular spread. PCF offsets come from the
// visible, limb-darkened source, so narrow gaps produce anisotropic edges.
float direct(vec3 sc,float cosine){
    if(any(greaterThan(abs(sc.xy-.5),vec2(.497))))return 1.;
    float bias=.000105+uShadowTexel*(.27+.81*(1.-cosine));
    float d=sc.z-bias;
    #ifdef FLOOR
        if(uObserver.y<1.28){
            float amount=0.;
            for(int i=0;i<PCF;i++){
                // Mean elevation of the canopy, fixed on the macro lens to
                // avoid single-texel blocker noise larger than a footprint.
                amount+=compare4(sc.xy+uSamples[i]*(.271*uSunRadius),d);
            }
            return amount/float(PCF);
        }
    #endif
    float c=sampleSun(sc.xy);
    float sep=max(0.,d-c);
    vec2 pad=vec2(uShadowTexel*1.37,0.);
    float p=min(min(sampleSun(sc.xy+pad),sampleSun(sc.xy-pad)),min(sampleSun(sc.xy+pad.yx),sampleSun(sc.xy-pad.yx)));
    float block=max(0.,d-min(c,p));
    float rad=clamp(2.02*block*uSunRadius,.94*uShadowTexel,.0043);
    float value=0.;
    for(int i=0;i<PCF;i++){
        vec2 uv=sc.xy+uSamples[i]*rad;
        value+=smoothstep(-uShadowTexel*.52,uShadowTexel*.12,sampleSun(uv)-d);
    }
    return value/float(PCF);
}
vec3 surfaceNormal(vec3 n,vec2 uv,vec2 normalTexel){
    vec3 dp1=dFdx(vWorld),dp2=dFdy(vWorld);
    vec2 st1=dFdx(uv),st2=dFdy(uv);
    vec3 T=cross(dp2,n),B=cross(n,dp1);
    vec3 tx=T*st1.x+B*st2.x;
    vec3 tz=T*st1.y+B*st2.y;
    float inv=inversesqrt(max(1.e-20,max(dot(tx,tx),dot(tz,tz))));
    return normalize(tx*normalTexel.x*inv+tz*normalTexel.y*inv+n*sqrt(max(.02,1.-dot(normalTexel,normalTexel))));
}
vec3 haze(vec3 c,vec3 p){
    float dist=length(p-uObserver);
    vec3 dir=normalize(p-uObserver);
    vec3 ac=mix(vec3(.007,.018,.047),vec3(1.,.70,.38),uDay*uDay);
    float fog=(1.-exp(-dist*(.0029+.001*uDay)))*exp(-.004*uObserver.y);
    float farFog=(1.-exp(-max(0.,dist-22.)*.0035))*exp(-.007*uObserver.y);
    vec3 interior=mix(c,ac,fog*.32);
    return mix(mix(interior,air(dir),farFog*.91),streetAir(c,dir,dist,uObserver.y,p.y,uFlux),smoothstep(10.,58.,uObserver.y));
}
`;
const shadowFrag=`
varying vec2 vUv;
varying vec3 vWorld;
uniform sampler2D uColorMap;
void main(){
    #ifdef CUT
        if(texture2D(uColorMap,vUv).a<.47)discard;
    #endif
    float d=gl_FragCoord.z;
    // R and G retain 16-bit depth for ordinary PCF. Alpha remembers
    // the height of the nearest *solid* obstruction, even under a canopy.
    gl_FragColor=vec4(floor(d*255.)/255.,fract(d*255.),0.,1.-clamp((vWorld.y-.022)/12.,0.,1.));
}
`;
const mainFrag=shared+urbanAir+shadeCode+tissue+`
#ifdef APERTURE
uniform float uOptic;
varying vec3 vBite;
#endif
uniform sampler2D uCrack,uInterior;
uniform float uReflected;
uniform vec3 uCanopy;
uniform vec3 uPerch[2];
#ifdef WASH
float chord(vec2 p,vec2 a,vec2 b){
    vec2 axis=b-a;
    return length(p-a-axis*sat(dot(p-a,axis)/dot(axis,axis)));
}
float footprints(vec3 v){
    // Tiny digits are narrower than a shadow texel. Preserve the
    // occlusion of each pad and project the ankle onto the coping.
    float cs=cos(1.09),sn=sin(1.09);
    mat2 r=mat2(cs,-sn,sn,cs);
    vec2 p=r*v.xz*(1000./1.04);
    vec2 tilt=r*uLightDir.xz/uLightDir.y;
    float shade=0.;
    for(int j=0;j<2;j++){
        float k=float(j*2-1),lead=j==1?-10.:14.;
        vec2 toe=vec2(23.*k,9.+lead);
        vec2 joint=vec2(22.*k,-16.+lead*.72);
        float ankle=chord(p,toe-3.*tilt,joint-31.*tilt);
        float ao=length(p-toe);
        float cover=1.-smoothstep(1.,6.,ankle);
        for(int i=0;i<4;i++){
            float index=float(i-1);
            vec2 t=i==3?vec2(-4.*k,-26.):vec2(index*17.+3.*k,34.-13.*abs(index));
            ao=min(ao,chord(p,toe,toe+t));
            cover=max(cover,1.-smoothstep(1.,3.8,chord(p+2.7*tilt,toe,toe+t)));
        }
        shade=max(shade,.43*exp(-ao*.21)+.36*cover);
    }
    return shade;
}
#endif
#ifdef PLUME
varying vec4 vPlume;
#endif
uniform sampler2D uVolumeTex,uGradient;
vec2 atlasUV(float level,vec2 local){
    vec2 sheet=vec2(mod(level,12.),floor(level/12.));
    return (sheet+vec2(.0,local.y)+vec2(local.x,.0))/vec2(12.,8.)*vec2(1.,-1.)+vec2(0.,1.);
}
void probes(vec3 p,vec3 N,out float openness,out float daylight,out float bounce,out vec3 bent){
    vec3 c=p+N*.148;
    float level=clamp(c.y/.11-.5,.0,94.994);
    vec2 local=clamp(c.xz/vec2(17.60,19.36)+.5,.004,.996);
    vec2 a=atlasUV(floor(level),local);
    vec2 b=atlasUV(1.+floor(level),local);
    vec3 irr=mix(texture2D(uVolumeTex,a).rgb,texture2D(uVolumeTex,b).rgb,fract(level));
    bent=(mix(texture2D(uGradient,a).rgb,texture2D(uGradient,b).rgb,fract(level))-.5)*.628;
    openness=irr.r;
    daylight=irr.g*irr.g*.5;
    bounce=irr.b*irr.b/6.;
}
#ifdef LIME
    // Staggered patches on a triangular lattice, in material space.
    // Value and gradient use exactly the same donor texels. Supplying
    // derivatives of the undisturbed surface keeps mip levels continuous.
    void wash(vec2 uv,out vec4 albedo,out vec3 material){
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        vec2 grid=1.82*mat2(1.,0.,-.57735027,1.15470054)*uv;
        vec2 anchor=floor(grid),f=fract(grid);
        float top=step(1.,f.x+f.y);
        vec2 a=uv+hash32(anchor+top).xy;
        vec2 b=uv+hash32(anchor+vec2(1.,0.)).xy;
        vec2 c=uv+hash32(anchor+vec2(0.,1.)).xy;
        vec2 w=mix(f,1.-f.yx,top);
        vec3 v=max(vec3(1.-w.x-w.y,w),0.);
        vec3 w0=v*v*v;
        vec3 pigmentA=textureGrad(uColorMap,a,dx,dy).rgb;
        vec3 pigmentB=textureGrad(uColorMap,b,dx,dy).rgb;
        vec3 pigmentC=textureGrad(uColorMap,c,dx,dy).rgb;
        // The lime is paler at an intact edge. This makes small breaks
        // through the wash less likely to look like two overlaid scars.
        w0*=.5+vec3(pigmentA.g,pigmentB.g,pigmentC.g);
        w0/=dot(w0,vec3(1.));
        vec3 surface=mat3(pigmentA,pigmentB,pigmentC)*w0;
        float cover=smoothstep(.5,.77,.56*rain(uv*.244)+.44*rain(uv*.526+.42));
        albedo=vec4(mix(surface,.47*surface+vec3(.455,.375,.294),cover),1.);
        material=mat3(textureGrad(uNormalMap,a,dx,dy).rgb,
                      textureGrad(uNormalMap,b,dx,dy).rgb,
                      textureGrad(uNormalMap,c,dx,dy).rgb)*w0;
        material.rg=mix(material.rg,vec2(.5),.47*cover);
    }
#endif
uniform float uWind;
void main(){
    vec2 uv=vUv;vec3 p=vWorld;
    if(uReflected>0.&&p.y<.35)discard;
    float highStep=length(p.xz)>37.?smoothstep(65.,302.,uObserver.y):smoothstep(119.,485.,uObserver.y);
    // Bases beyond the detailed district disappear into the layer of
    // suspended dust at the horizon. Above it the ground chart takes over.
    #ifdef HORIZON
        float visible=smoothstep(.9,23.,p.y)*(1.-smoothstep(13.,42.,uObserver.y));
        highStep=1.-.712*visible;
    #endif
    if(highStep>=1.)discard;
    vec3 N=normalize(vN);
    vec3 view=normalize(uObserver-p);
    if(dot(view,N)<0.)N=-N;
    vec3 L=uLightDir;
    float d=length(uObserver-p);
    vec3 tint=vShade;
    float specular=.036;
    float rough=.81;
    float cavity=1.;
    float g=rain(p.xz*.061+p.y*.042);
    vec3 n=N;
    #ifdef MAP
        #ifdef LIME
            vec4 base;vec3 mf;
            wash(uv,base,mf);
        #else
            vec4 base=texture2D(uColorMap,uv);
        #endif
        #ifdef CUT
            if(base.a<.486)discard;
            #ifdef APERTURE
                base.rgb=cuticle(base.rgb,uv,vBite);
            #endif
        #endif
        #if defined(PAPER) || defined(LINEN)
            tint*=pow(max(vec3(.005),base.rgb/.868),vec3(1.66));
        #else
            tint*=pow(max(vec3(.005),base.rgb),vec3(2.2));
        #endif
        #ifdef NORMALS
            #ifndef LIME
                vec3 mf=texture2D(uNormalMap,uv).rgb;
            #endif
            rough=mf.b;
            n=surfaceNormal(N,uv,clamp(mf.rg*2.-1.,vec2(-.87),vec2(.87)));
        #endif
    #endif
    #ifdef PLUME
        vec3 v=vPlume.xyz;
        vec2 field=vec2(v.z+.57*v.x,v.y-.27*abs(v.x));
        // The rest position keeps the pattern attached to the neck
        vec3 textureAt=texture2D(uSkin,field*vec2(6.,18.)).rgb-.5;
        float edge=1.-sat(dot(n,view));
        float fluff=texture2D(uNoise,field*vec2(16.,8.)).b-.5;
        float fade=1.-smoothstep(.54,2.17,d);
        float layer=vPlume.w;
        float fiber=(field.y*.84-field.x*.39+textureAt.g*.00048)*16885.;
        float barb=cos(fiber)*(1.-smoothstep(.51,4.,fwidth(fiber)));
        tint*=1.034+(.78*textureAt.r+.52*fluff+.085*barb)*fade;
        if((layer>.5&&layer<1.5)||layer>2.5){
            float w=vUv.x,t=vUv.y;
            float lengthwise=t-.12*abs(w)-.075*w*w+.006*fluff;
            float frequency=layer>3.5?340.:(layer<1.5?190.:881.);
            float barb=cos(lengthwise*frequency);
            float shaft=(1.-smoothstep(.009,.052,abs(w)))*(1.-.77*t);
            float fadeBarb=1.-smoothstep(.85,4.1,fwidth(lengthwise)*frequency);
            float rim=smoothstep(.84,.995,abs(w))+.98*smoothstep(.937,.986,t);
            tint*=.932+.252*shaft+.136*barb*fadeBarb+.116*rim;
            tint+=vec3(.006,.007,.008)*rim;
        }
        float collar=0.;
        if(layer<1.5){
            float height=v.y+.009*fluff+.004*textureAt.r;
            collar=smoothstep(.114,.164,height)*(1.-smoothstep(.18,.207,height));
            float tilt=clamp(dot(n,normalize(view+L)),0.,1.);
            vec3 sheen=mix(vec3(1.39,.71,1.52),vec3(.42,1.76,1.33),
                smoothstep(.123,.67,edge*.63+(height-.163)*15.+tilt*.46+.7*fluff));
            tint*=mix(vec3(1.),sheen,collar);
            tint*=.88+.14*smoothstep(.067,.148,height);
        }
        n=normalize(n+vec3(textureAt.g,textureAt.b,fluff)*(.142+.21*collar)*fade);
        specular=.022;rough=.813-.17*collar;
    #endif
    #ifdef PETAL
        tint*=1.+.19*sin(uv.y*82.+sin(uv.x*11.));
        tint*=mix(vec3(1.,.74,.54),vec3(1.4,1.31,1.54),uv.x);
        specular=.046;rough=.28;
    #endif
    #ifdef BARK
        // Secondary pores and lichens read on close approach. A different
        // scale along each fibre keeps the old bark continuous up the roots.
        vec2 run=uv*vec2(3.,3.41)+vec2(.356,.768);
        vec3 layer=texture2D(uColorMap,run).rgb;
        vec2 pores=texture2D(uNormalMap,run).rg-.5;
        float micro=texture2D(uNoise,run*2.46).r;
        float relief=clamp(1.+1.34*(layer.r-.423)+.51*(micro-.5),.44,1.72);
        float strength=1.-smoothstep(.82,4.33,d);
        float pale=smoothstep(.6,.84,.78*rain(p.xz*.46+p.y*.118)+.29*layer.g);
        tint*=mix(vec3(1.23,1.18,1.14),vec3(1.16,1.35,1.11),pale);
        tint*=mix(1.,relief,strength*.86);
        n=normalize(n+.485*strength*(surfaceNormal(N,run,pores*1.41)-N));
    #endif
    #ifdef METAL
        vec3 tooling=texture2D(uSkin,vUv*vec2(1.27,5.4)).rgb-.5;
        float stain=rain(vec2(p.x+p.z,p.y)*1.41);
        float cut=sin(p.y*4155.+1.2*rain(p.xz*.43));
        float tarnish=smoothstep(.58,.85,stain+tooling.r*.39);
        n=normalize(n+.022*vec3(tooling.b,tooling.g+cut*.6,tooling.r)+.104*(texture2D(uSkin,vUv*.84).gbr-.5));
        tint*=mix(vec3(1.18,1.14,1.13),vec3(.49,.65,.59),tarnish)*(1.+.41*tooling.r+.022*cut);
        specular=.84;rough=.257+.179*stain;
    #endif
    #ifdef CLAY
        vec3 cr=texture2D(uSkin,vUv*1.48).rgb-.5;
        vec3 fine=texture2D(uSkin,vUv*.62).rgb-.5;
        float rings=sin(p.y*800.+6.*rain(p.xz*.083));
        n=normalize(n+.38*cr.gbr+.21*fine.gbr+vec3(0.,.051*rings,0.));
        float salt=smoothstep(.52,.72,.67*rain(vUv*.81)+.33*rain(vUv*.46)-.25*cr.r);
        tint=mix(tint,vec3(.67,.45,.31),.655*salt);
        tint*=(.96+.079*rings+.87*cr.r+.68*fine.r+.23*(rain(vUv*2.)-.5))*(.395+.605*smoothstep(.015,.153,p.y));
        specular=.022;rough=.84;
    #endif
    #ifdef WASH
        vec2 st=vec2(p.x*.37+p.z*.18,p.y*.32);
        float stain=.55*rain(st*.24)+.45*rain(st*.104+vec2(.23,.023));
        float cracks=texture2D(uCrack,uv*2.6).r;
        float paint=smoothstep(.34,.56,stain-.05*cracks);
        tint*=mix(vec3(.68,.57,.42),vec3(1.06,1.02,.94),paint);
    #endif
    #ifdef LINEN
        if(uv.y<0.){
            // A selvedge, the folded hem and a narrower, contrasting warp.
            vec2 f=vec2(.5*uv.x,2.*fract(.25*uv.y));
            float k=ceil(-uv.y*.25)-1.;
            vec2 e=min(f,1.-f);
            vec2 AA=max(fwidth(f),vec2(.0006));
            float fold=min(e.x,e.y);
            float aa=max(AA.x,AA.y);
            float stitch=1.-smoothstep(.0015,.0025+aa,abs(fold-.011));
            tint*=.68+.32*smoothstep(.004,.022,fold);
            tint*=1.-.33*stitch*(1.-smoothstep(.001,.014,aa));
            if(k>3.5){
                float border=min(.78*e.y,1.14*e.x);
                float light=1.-smoothstep(.002,.004+aa,abs(border-.064));
                float dark=1.-smoothstep(.004,.012+aa,abs(border-.049));
                float band=1.-smoothstep(.007,.012+aa,abs(f.y-.874));
                float warp=sin(48.*pi*f.x)*sin(22.*pi*f.y);
                float detail=1.-smoothstep(.007,.034,aa);
                float dotted=smoothstep(.62,.91,warp)*detail;
                vec3 strand=k>4.5?vec3(.348,.068,.018):vec3(.923,.649,.267);
                float stripes=k>4.5?.361*(.5+.5*cos(22.*pi*f.x))*(1.-smoothstep(.03,.084,aa)):0.;
                tint=mix(tint,strand,sat(.77*light+.66*band+.271*dotted+stripes));
                tint*=1.-.53*dark;
            }
        }
    #endif
    #ifdef FLOOR
        // Worn tile grain at three incommensurate scales.
        float detail=texture2D(uCrack,p.xz*2.43).r;
        float micro=texture2D(uNoise,p.xz*1.83).b;
        vec2 grit=texture2D(uNoise,p.xz*1.206).rg-.5;
        n=normalize(n+vec3(grit.x,0.,grit.y)*.47);
        tint*=.511+.49*detail+.14*g+.29*micro;
        rough*=.93;
        float macro=1.-smoothstep(.29,1.56,d);
        if(macro>0.){
            vec2 coord=p.xz*vec2(4.56,-4.56);
            vec3 pits=texture2D(uSkin,coord).rgb-.5;
            vec3 flecks=texture2D(uSkin,mat2(.45,-2.5,2.5,.45)*coord).rgb-.5;
            float mineral=clamp(1.+2.34*pits.r+1.14*flecks.r,.22,1.85);
            tint*=mix(1.,mineral,macro);
            n=normalize(n+vec3(pits.g+.46*flecks.b,0.,-pits.b+.46*flecks.g)*(.85*macro));
            rough=mix(rough,clamp(.76+.32*pits.r,.31,.92),macro);
        }
    #endif
    #ifdef LEAF
        rough=.51;
    #endif
    float nl=sat(dot(n,L));
    float normalSun=dot(N,L);
    float illumination=direct(vShadow,abs(normalSun));
    float h=abs(p.y);
    float wing=max(abs(p.x)-5.19,abs(p.z)-5.93);
    float gallery=smoothstep(-.52,2.56,wing);
    float high=smoothstep(7.29,8.1,p.y);
    float occlusion=mix(1.-gallery*.73,1.,high);
    float ambientH=sat(.53+.41*N.y);
    float top=mix(.61,1.,smoothstep(.04,.68,h));
    float sky=occlusion*(.62+.38*top);
    float distTrunk=length((p.xz-vec2(-2.32,-.70))*vec2(.93,1.));
    float distPool=length(p.xz-vec2(1.81,-.54));
    vec2 proj=p.xz-uCanopy.xz;
    float leafArea=1.-smoothstep(1.65,4.56,length(proj*vec2(1.,1.12))+.55*(g-.55));
    #ifdef FLOOR
        occlusion*=mix(.33,1.,smoothstep(1.071,1.54,distTrunk));
        occlusion*=mix(.29,1.,smoothstep(1.368,2.07,distPool));
        occlusion*=.69+.31*smoothstep(.48,.99,-wing+.5);
        sky*=1.-.17*leafArea;
        illumination*=1.-.71*leafArea;
    #endif
    float shade=.72+.28*g;
    vec3 fill=ambientTone()*sky*(.45+.48*ambientH);
    vec3 bounced=vec3(1.,.61,.42)*(.116+.18*uLight)*(.36+.64*occlusion)*(1.-.78*sat(N.y))*uDay;
    float lit=illumination*uLight;
    vec3 sunlight=3.24*sunTone()*nl*lit;
    vec3 indirect=(fill*(.72+.20*uDay)+bounced)*shade*sqrt(occlusion);
    float op,dayAccess,bounceEnergy;
    vec3 gradient;
    probes(p,N,op,dayAccess,bounceEnergy,gradient);
    float exposed=smoothstep(.04,.83,op);
    float hemiLight=clamp(dayAccess*.74+dot(gradient,n)*1.6,.0,.62);
    float ao=clamp(.17+.95*exposed,.21,1.05);
    float response=(.032+.085*op+1.017*sqrt(hemiLight));
    vec3 skyFill=ambientTone()*response;
    vec3 bounceFill=(.029+.052*op+10.68*bounceEnergy)*vec3(1.,.643,.434)*(.52*uLight+.48*uDay);
    indirect=mix(indirect*.46,(skyFill+bounceFill)*ao*shade,.77);
    indirect*=(.47+.51*occlusion)*(1.+.26*(1.-smoothstep(.04,.446,uDay)));
    indirect*=mix(1.,1.41,smoothstep(.25,1.4,p.y)*(1.-smoothstep(3.6,7.,p.y)));
    // Recover reflected light from the warm floor in the shaded gallery.
    // The increase is strongest close to the white threshold stones.
    float galleryFill=smoothstep(.98,2.36,wing)*(1.-high);
    float plasterFill=smoothstep(.12,.84,fract(max(0.,p.y-.06)/4.)*4.);
    indirect*=1.+.73*galleryFill*plasterFill*(.44+.56*uDay);
    #ifdef FLOOR
        indirect*=.74+.47*occlusion;
    #endif
    #ifdef FLOOR
        indirect*=mix(1.,clamp(1.+.44*dot(n-N,normalize(vec3(-.7,.43,-.32))),.54,1.7),macro);
    #endif
    #ifdef WASH
        float soften=smoothstep(.17,.62,p.y);
        tint*=mix(.78,1.31,soften);
    #endif
    #ifdef LEAF
        tint*=vec3(1.05,.87,.64);
    #endif
    // A reflected fold of moving caustic light, restricted to surfaces close
    // to the pool. The light source stays on the water, not on the camera.
    float water=exp(-1.23*abs(distPool-1.42)-h*.36);
    vec2 moving=p.xz+vec2(p.y*.64,-p.y*.72);
    float ripple=rain(moving*.25+vec2(.009*uTime,0.))+.6*rain(moving*.127-.007*uTime);
    float caustic=exp(-abs(ripple-.8)*23.)*water;
    indirect+=vec3(.34,.42,.40)*caustic*uLight*(1.-sat(N.y));
    #ifdef LEAF
        float trans=pow(sat(dot(-view,L)),2.42)*sat(-normalSun*.76+.24);
        float on=illumination*.77+.23;
        sunlight=(vec3(1.25,1.12,.63)*nl+vec3(4.74,3.04,.75)*trans+vec3(.42,.62,.25))*on*uLight;
        indirect*=.84;
    #endif
    // Trowbridge-Reitz microfacet lobe with Schlick visibility.
    vec3 halfDir=normalize(view+L);
    float vh=sat(dot(view,halfDir)),nv=sat(dot(n,view));
    float ndh=sat(dot(n,halfDir));
    float a2=pow4(clamp(rough,.25,.96));
    float D=a2/(pi*sq(1.+(a2-1.)*ndh*ndh));
    float k=sq(rough+1.)*.125;
    float Vis=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
    float fresnel=specular+(1.-specular)*pow(1.-vh,5.);
    vec3 reflected=vec3(1.,.79,.53)*lit*nl*fresnel*D*Vis*.93;
    #ifdef METAL
        vec3 R=reflect(-view,n);
        float row=length(p-vec3(-4.088,.74,-4.82))<.46?0.:max(abs(p.x),abs(p.z))>7.97?1.:2.;
        vec2 st=vec2(atan(R.x,R.z)/tau+.5,asin(clamp(R.y,-1.,1.))/pi+.5);
        vec2 lookup=vec2(st.x,1.-(row+clamp(1.-st.y,.015,.985))/3.);
        vec3 m=texture2D(uInterior,lookup).rgb;
        vec3 dome=5.*m*m*m;
        vec3 brdf=mix(tint*1.91,vec3(.99,.87,.66),.83*pow4(1.-nv));
        float burnish=row<.5?1.52:1.11;
        reflected*=2.1*tint;
        reflected+=brdf*(dome*burnish*(1.56+.23*tarnish)+.005)*(.035+.94*uLight+.44*uDay);
        reflected+=brdf*vec3(.79,.37,.081)*pow(sat(dot(R,normalize(vec3(.5,1.,.29)))),89.)*.21;
        reflected+=tint*(.034+.091*pow4(1.-nv))*uDay;
        tint*=.18+.39*tarnish;
    #endif
    vec3 result=tint*(indirect+sunlight)+reflected;
    #ifdef FOLIO
        vec3 R=reflect(-view,n);
        vec2 address=vec2(atan(R.x,R.z)/tau+.5,1.-(1.5+asin(clamp(R.y,-1.,1.))/pi)/3.);
        vec3 courtyard=texture2D(uInterior,address).rgb;
        float reflection=.016+.44*pow4(1.-nv);
        vec2 borders=min(uv,1.-uv)*vec2(1.,1.375);
        float contact=smoothstep(.002,.028,min(borders.x,borders.y));
        result*=.63+.37*contact;
        result+=courtyard*courtyard*courtyard*reflection*2.95*(.015+.985*uDay);
        float leaf=smoothstep(.09,.46,base.r-base.b)*smoothstep(.5,.94,base.g);
        result+=leaf*vec3(1.,.72,.29)*(.04+.22*pow4(sat(dot(R,normalize(vec3(-.85,.21,.06))))))*uLight;
    #endif
    #ifdef WASH
        if(abs(uPerch[0].y-.485)<.0001&&abs(p.y-.486)<.0026&&length(p-uPerch[0])<.12)
            result*=1.-footprints(p-uPerch[0]);
        for(int j=0;j<2;j++){
            vec3 test=(p-uPerch[j])*vec3(11.,39.,11.);
            result*=1.-.52*exp(-dot(test,test));
        }
    #endif
    #ifdef WOOD
        if(abs(p.y-.589)<.016){
            vec2 jar=p.xz-vec2(-4.097,-4.844),cup=p.xz-vec2(-4.317,-4.755);
            result*=.23+.77*smoothstep(.051,.164,length(jar));
            result*=.16+.84*smoothstep(.034,.071,length(cup));
        }
    #endif
    vec2 measures=abs(p.xz);
    vec2 sidevec=measures-vec2(6.862,7.613);
    vec2 nearest=vec2(measures.x-4.72*step(2.36,measures.x),measures.y-5.32*step(2.66,measures.y));
    float shortLamp=length(vec3(nearest.x,sidevec.y,p.y-mix(2.994,2.753,step(2.36,measures.x))));
    if(p.z>0.&&measures.x<2.36)shortLamp+=8.;
    float flankLamp=length(vec3(nearest.y,sidevec.x,p.y-mix(2.994,2.753,step(2.66,measures.y))));
    if(p.x>0.&&measures.y<2.66)flankLamp+=8.;
    float bulbDist=min(shortLamp,flankLamp);
    result+=vec3(.99,.397,.10)*tint*(.054+.48*sq(1.-uDay))/(.064+bulbDist*bulbDist*1.84);
    #ifdef FLOOR
        // Late, low-contrast atmospheric shadow bands close to second contact.
        float strips=sin(p.x*31.+p.z*84.+uTime*10.+g*13.);
        result*=1.+.082*strips*(1.-smoothstep(.0002,.019,uFlux))*smoothstep(0.,.00008,uFlux);
    #endif
    #ifdef LINEN
        if(vUv.y<0.){
            float through=max(0.,-normalSun);
            // Thin, dyed cotton in transmission.
            result+=tint*sunTone()*(.109+.672*through)*lit;
        }
    #endif
    #ifdef PAPER
        float grain=texture2D(uNoise,vUv*5.15).b;
        float transmit=.167+.042*grain+.282*dot(n-N,L);
        result+=tint*vec3(1.,.578,.317)*max(.035,transmit)*uDay;
        result+=tint*vec3(.44,.10,.05)*uLight*sat(-normalSun);
        result*=.88+.31*grain;
    #endif
    #ifdef LAMP
        result+=tint*(.42+1.63*max(.08,1.-uDay))*(.92+.08*sin(uTime*8.+p.x*12.));
    #endif
    #ifdef EMIT
        result+=tint*(.42+.5*uDay);
    #endif
    #ifdef APERTURE
        // Meter on the photosphere as the virtual filter comes in. The
        // petiole and margin retain some warm transmitted light.
        float reading=smoothstep(.02,.31,uDay)*uOptic;
        vec3 stain=vec3(.475,.361,.294)*mix(1.,.371,smoothstep(1.17,3.47,length(vBite)));
        result*=mix(vec3(1.),stain,reading);
    #endif
    // Above the verandas the eye meters on the roofs, then on the
    // neighbourhood. Remove the indoor bounce exposure before the wider
    // grade. Keep a soft luminous edge against the adjacent houses.
    float exposure=smoothstep(9.2,38.,uObserver.y);
    float city=smoothstep(55.,269.,uObserver.y);
    vec3 sunRoof=mix(vec3(1.),vec3(.394,.479,.565),exposure*smoothstep(.045,.68,uDay));
    result*=mix(sunRoof,vec3(.332,.372,.457),city);
    gl_FragColor=vec4(haze(result,p),1.-highStep);
}
`;
function defs(type){
    const t=({leaf:'peepal',aperture:'peepal',fallen:'peepal',fabric:'kilim',twig:'bark',flag:'ochre',rope:'timber'})[type]??type;
    const flags={};
    if(['paving','paving2','timber','indigo','lime','bark','stone','ochre','paper','cloth'].includes(t))flags.NORMALS=1;
    if(['jalli','peepal'].includes(t))flags.CUT=1;
    if(type==='leaf'||type==='aperture')flags.LEAF=1;
    if(type==='aperture')flags.APERTURE=1;
    if(['leaf','twig'].includes(type))flags.BOTANY=1;
    if(['cloth','fabric','flag','paper'].includes(type))flags.CLOTH=1;
    if(type==='metal')flags.METAL=1;
    if(type==='timber')flags.WOOD=1;
    if(type==='bark')flags.BARK=1;
    if(type==='clay')flags.CLAY=1;
    if(type==='lime')flags.LIME=1;
    if(type==='patang')flags.PATANG=1;
    if(type==='horizon')flags.HORIZON=1;
    if(type==='emit')flags.EMIT=1;
    if(type==='lamp')flags.LAMP=1;
    if(type==='paper')flags.PAPER=1;
    if(type==='folio')flags.FOLIO=1;
    if(type==='cloth')flags.LINEN=1;
    if(type==='plume')flags.PLUME=1;
    if(type==='petal')flags.PETAL=1;
    if(type==='paving')flags.FLOOR=1;
    if(['lime','stone','ochre'].includes(type))flags.WASH=1;
    return {t,flags};
}
export class Light{
    constructor(world){
        this.world=world;
        const {quality,tex,u}=world;
        const size=this.size=[1280,3072,4096][quality];
        this.count=[6,13,24][quality];
        this.shadow=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
        const cam=this.cam=new T.OrthographicCamera(-11.8,11.8,11.8,-11.8,.1,48);
        this.sunTarget=V(0,3.,0);
        this.last=V(0,-1,0);this.seconds=-10;
        this.table=new Map();
        Object.assign(u,U({uShadowMatrix:new T.Matrix4(),uShadowTexel:1/size,uDepthSun:this.shadow.texture,
            uReflected:0,uWind:1,uInterior:tex.interior,uVolumeTex:tex.bounced,uGradient:tex.direction,uSamples:new Float32Array(2*this.count),uCrack:tex.stone,uPerch:[V(),V()],uPose:Array.from({length:4},()=>new T.Matrix4()),uCanopy:V()}));
        this.material=this.material.bind(this);
    }
    material(type){
        if(this.table.has(type))return this.table.get(type);
        const {t,flags}=defs(type);
        const {tex,u}=this.world;
        if(tex[t])flags.MAP=1;
        const uniforms={...u,...U({uColorMap:tex[t]||tex.stone,uNormalMap:tex[t+'-n']||tex['stone-n']})};
        if(type==='room')Object.assign(uniforms,U({uLattice:tex.jalli,uWood:tex.timber}));
        const defines={PCF:this.count,...flags};
        const shader=new T.ShaderMaterial({defines,uniforms,vertexShader:vertex,
            fragmentShader:type==='room'?shared+innerRoom:mainFrag,side:T.DoubleSide});
        const caster={};
        for(const f of ['CUT','CLOTH','BOTANY','APERTURE','PETAL','PLUME'])if(flags[f])caster[f]=1;
        shader.userData.depth=new T.ShaderMaterial({defines:caster,uniforms,
            vertexShader:vertex,fragmentShader:shadowFrag,side:T.DoubleSide});
        // Draw foliage last, preserving the underlying shelter channel.
        // Depth testing and writing still select the nearest leaf in R/G.
        if(flags.BOTANY||flags.APERTURE)Object.assign(shader.userData.depth,{
            transparent:true,forceSinglePass:true,blending:T.CustomBlending,
            blendSrc:T.OneFactor,blendDst:T.ZeroFactor,
            blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});
        this.table.set(type,shader);return shader;
    }
    draw(scene,s,seconds){
        const {gl,u,quality}=this.world;
        const cam=this.cam;
        u.uWind.value=.32+.73*s.sky;
        discSamples(s,u.uSamples.value);
        u.uCanopy.value.set(-1.89,6.25,-.86).addScaledVector(s.dir,-6.25/s.dir.y);
        const delta=s.dir.distanceTo(this.last);
        const elapsed=Math.abs(seconds-this.seconds);
        if(quality===0&&delta<.0025&&elapsed<.36&&s.light>.09)return;
        if(delta<.000065&&elapsed<[.25,.103,.0001][quality])return;
        if(!s.light&&this.last.y>0)return;
        this.last.copy(s.dir);this.seconds=seconds;
        cam.position.copy(this.sunTarget).addScaledVector(s.dir,24);
        cam.up.copy(s.up);
        cam.lookAt(this.sunTarget);
        cam.updateMatrixWorld();
        u.uShadowMatrix.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
        const objects=[];
        scene.traverseVisible(obj=>{
            if(obj.isMesh){
                objects.push([obj,obj.material]);
                if(obj.material.userData.depth&&obj.castShadow)obj.material=obj.material.userData.depth;
                else obj.visible=false;
            }
        });
        gl.setRenderTarget(this.shadow);gl.setClearColor(0xffffff,1);gl.clear();gl.render(scene,cam);
        if(this.world.city?.neighbours)gl.render(this.world.city.neighbours,cam);
        for(const [o,m] of objects){o.material=m;o.visible=true}
        gl.setClearColor(0x000000,1);gl.setRenderTarget(null);
    }
}
