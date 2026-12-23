import * as T from './three.module.min.js';
import {seeded,shared,pathFor,U,urbanAir} from './common.js';
import {veranda,cables,alley,roadside,roofs as rooftopDetails} from './verandas.js';
import {Batch} from './mason.js';
import {measureRoofs,terraces,shrubs,streets,skyline,patang} from './chhat.js';
import {V,clamp,mix,smooth,TAU,PI} from './astronomy.js';

const {sin,cos}=Math;
const vert=shared+`
attribute vec4 block;
attribute vec4 toneAttr;
attribute vec4 structureData;
varying vec3 p,n,shade;
varying vec2 st,span,face;
varying vec4 params;
varying float neighbour;
uniform sampler2D uSurvey;
void main(){
    // Remote rooms share the radius of their supporting roof. If the two
    // LOD weights disagree a cistern can float by half a metre on the rise.
    float radial=structureData.w>0.?structureData.w:length(block.xy);
    float k=1.-smoothstep(158.,430.,radial);
    float lod=k;
    #ifndef TOWN_SHADOW
        lod*=1.-smoothstep(184.,611.,uObserver.y);
    #endif
    float dim=structureData.z;
    float a=structureData.x;
    vec3 v=position;
    p=(v+.5*vec3(0.,1.,0.))*vec3(block.z,structureData.y,block.w);
    p.y=(p.y+toneAttr.a)*lod-.052;
    float seed=hash12(block.xy);
    span=block.zw;
    face=uv;
    vec3 N=normal;
    // Sheets held by two pegs. The top remains on the line. Vary the
    // shape and phase of the flutes and animate only the hanging end.
    if(dim==6.){
        float id=seed*tau;
        vec2 ab=v.xy+.5;
        float edge=sin(pi*ab.x);
        float w=1.-ab.y;
        float bell=sin(ab.x*5.+.31*w+id+uTime*1.72);
        float pinch=sin(ab.x*19.+id*2.+.84*w);
        float flutter=(.31+.69*uDay)*sin(uTime*1.71+.29*p.y+id);
        p.z+=w*(flutter*.114+.064*bell)+(.014+.024*w)*pinch;
        p.x+=.034*bell*w;
        p.y+=.018*w*pinch-.046*edge+.018*bell*w;
        face=ab;
        N.x-=N.z*(.23*w*cos(ab.x*5.+id+uTime*1.72)+(.31+.27*w)*cos(ab.x*19.+id*2.+.84*w));
        N=normalize(N);
    }
    mat2 rot=mat2(cos(a),-sin(a),sin(a),cos(a));
    p.xz=rot*p.xz+block.xy;
    st=(position.xz+.5)*block.zw;
    n=N;n.xz=rot*n.xz;
    if(normal.y<.5){
        span=vec2(abs(normal.x)>.77?block.w:block.z,structureData.y);
        st=vec2(abs(normal.x)>.77?st.y:st.x,structureData.y*(v.y+.5));
    }
    // Three heights just outside this wall distinguish party walls from
    // street-facing ones. Each vertex on a face uses the same three points.
    neighbour=0.;
    #ifndef TOWN_SHADOW
    if(dim<1.5&&abs(n.y)<.4&&dot(block.xy,block.xy)<174.*174.){
        float thick=abs(normal.x)>.77?block.z:block.w;
        vec2 centre=block.xy+n.xz*(.5*thick+1.19);
        vec2 u=centre/vec2(384.,-384.)+.5;
        vec2 d=vec2(n.z,n.x)*(.296*span.x/384.);
        float a=textureLod(uSurvey,u-d,0.).g;
        float b=textureLod(uSurvey,u,0.).g;
        float c=textureLod(uSurvey,u+d,0.).g;
        neighbour=32.*max(max(min(a,b),min(b,c)),min(c,a));
    }
    #endif
    shade=toneAttr.rgb;
    params=vec4(structureData.y,dim,lod,seed);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const frag=shared+urbanAir+`
varying vec3 p,n,shade;
varying vec2 st,span,face;
varying vec4 params;
varying float neighbour;
uniform sampler2D uSurvey;
uniform sampler2D uStucco,uTop,uLinen,uSkin;
uniform mat4 uTownMatrix;
uniform sampler2D uTownShade;
uniform float uTownStep,uLocalStep;
uniform sampler2D uLocalShade;
float depthTown(sampler2D map,vec2 uv){
    vec2 t=texture2D(map,uv).rg;
    return t.r+t.g/255.;
}
// At grazing incidence two points on the same wall, less than a texel
// apart, can be several metres apart along the ray. Compare the receiver
// PLANE at each tap of the map. A constant offset leaves a sawtooth.
float compareTown(sampler2D map,vec3 s,vec2 slope,float pitch);
float sunlit(vec3 pos,vec3 normal){
    vec3 s=(uTownMatrix*vec4(pos,1.)).xyz*.5+.5;
    if(max(abs(s.x-.5),abs(s.y-.5))>.493)return 1.;
    vec3 toSun=vec3(-140.*uTownMatrix[1][0],1.,140.*uTownMatrix[1][1]);
    vec2 slope=(280./80.)*vec2(normal.x,-normal.z)/max(.011,dot(normal,toSun));
    // The second cascade covers just the neighbouring roofs. The plane
    // test alone is insufficient on the thin ledges above their windows.
    const float zoom=5.;
    float distance=max(abs(s.x-.5),abs(s.y-.5))*zoom;
    float local=1.-smoothstep(.417,.489,distance);
    float closeLight=0.,farLight=0.;
    if(local>0.)closeLight=compareTown(uLocalShade,vec3((s.xy-.5)*zoom+.5,s.z),slope/zoom,uLocalStep);
    if(local<1.)farLight=compareTown(uTownShade,s,slope,uTownStep);
    return mix(farLight,closeLight,local);
}
float compareTown(sampler2D map,vec3 s,vec2 slope,float pitch){
    vec2 uv=s.xy/pitch-.5;
    vec2 base=(floor(uv)+.5)*pitch;
    vec2 f=fract(uv), k=vec2(0.,pitch);
    vec4 d=vec4(depthTown(map,base),depthTown(map,base+k.yx),depthTown(map,base+k.xy),depthTown(map,base+k.yy));
    vec2 dz=slope*pitch;
    float z=s.z-dot(f,dz);
    vec4 v=smoothstep(-.000063,-.000012,d-(z+vec4(0.,dz.x,dz.y,dz.x+dz.y)));
    return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y);
}
void main(){
    float dist=length(uObserver-p);
    vec3 dir=normalize(p-uObserver);
    float low=params.y;
    float L=sat(dot(normalize(n),uLightDir));
    vec2 m=st;
    float near=1.-smoothstep(21.,77.,dist);
    vec2 seeds=vec2(params.w,.77-params.w);
    vec3 plaster=texture2D(uStucco,st*.158+seeds).rgb;
    vec3 weather=texture2D(uNoise,st*.061+seeds).rgb;
    float patina=.42+.59*plaster.g+.32*weather.g;
    vec3 albedo=shade*shade;
    float edgeDist=min(min(st.x,span.x-st.x),min(st.y,span.y-st.y));
    float radius=length(p.xz);
    float faceId=fract(params.w*23.28+floor(n.x*1.296)*.271+floor(n.z*1.801)*.191);
    float inner=1.-smoothstep(137.,184.,radius);
    float attached=step(2.2,neighbour)*inner;
    float party=attached*(1.-smoothstep(neighbour-.1,neighbour+3.8,st.y));
    vec2 townUV=p.xz/vec2(384.,-384.)+.5;
    float openSky=texture2D(uSurvey,townUV).r;
    if(low<1.5){
        // A little blue limewash and faded ochre among the warmer roofs.
        vec3 wash=mix(vec3(1.22,1.11,.88),vec3(.47,.946,1.356),smoothstep(.72,.96,params.w));
        // Brick left exposed between adjoining buildings. Facades facing
        // open space retain paint, with a different colour from the roof.
        float render=fract(10.71*params.w+.38);
        if(render<.172)wash=vec3(1.48,1.568,1.684);
        else if(render<.251)wash=vec3(.49,.976,1.25);
        else if(render<.314)wash=vec3(1.15,.55,.52);
        else if(render<.438)wash=vec3(.796,1.24,1.23);
        albedo*=mix(vec3(1.),wash,n.y>.5?.31:.82);
        albedo*=mix(1.,.486+.84*weather.r,smoothstep(.61,.79,plaster.g));
    }
    vec3 emitter=vec3(0.);
    float light=mix(sunlit(p,normalize(n)),1.,smoothstep(146.,302.,uObserver.y));
    vec3 incoming=ambientTone()*(.176+.238*n.y)+sunTone()*L*light*uLight*1.61;
    incoming=mix(vec3(.145,.216,.434)*(.27+.29*n.y),incoming,smoothstep(.0,.35,uDay));
    if(low<1.5&&n.y<.5){
        // Module divisions use the same whole-number bays as the carpentry.
        // No split windows at corners, even on a narrow stair enclosure.
        vec2 bays=max(vec2(1.),floor(span/vec2(2.62,3.05)+.5));
        vec2 q=st/span*bays;
        vec2 v=fract(q);
        vec2 g=abs(v-vec2(.50,.477));
        float h=hash12(floor(q)+vec2(params.w,faceId)*19.162);
        float lamp=fract(faceId*9.84+params.w*14.43);
        float pattern=fract(5.06*faceId+params.w*11.01);
        float vault=step(.774,pattern)*smoothstep(7.87,17.61,radius);
        float width=mix(.192,.167,vault);
        float springing=smoothstep(.0,.199,v.y-.479)*vault;
        // Cusp the upper corners on a few older runs of windows.
        g.y+=springing*.117*pow(sat(g.x/.20),2.3);
        g.x*=.187/width;
        float shutter=step(.51,h);
        float activePane=mix(step(.154,h),1.,1.-step(.5,low)*.75)*step(1.65,span.x);
        float street=1.-attached*max(1.-step(neighbour+1.13,(floor(q.y)+.47)*span.y/bays.y),step(.28,faceId));
        activePane*=street;
        vec2 d=max(.0025*vec2(1.),min(vec2(.053),fwidth(q)*.72));
        float win=(1.-smoothstep(.187-d.x,.187+d.x,g.x))*(1.-smoothstep(.204-d.y,.204+d.y,g.y))*activePane;
        float border=(1.-smoothstep(.22-d.x,.22+d.x,g.x))*(1.-smoothstep(.234-d.y,.234+d.y,g.y))*activePane;
        float grille=1.-.81*step(.806,fract(v.x*18.))*near;
        float seam=1.-smoothstep(.008,.013,g.x);
        float slat=mix(.64,1.1,smoothstep(.0,.30,fract(v.y*27.)));
        float drip=texture2D(uNoise,st*vec2(.237,.019)+seeds*.263).g;
        float stains=smoothstep(.02,.19,v.y)+.685*smoothstep(.7,1.,v.y);
        float damp=smoothstep(.49,.92,weather.r*.64+.49*drip+.093*plaster.g);
        albedo*=1.-damp*(.271+.282*stains);
        albedo*=.69+.41*plaster;
        // Flaking lime over old brick and runoff from a projecting chajja.
        if(near>.0){
            vec2 wallUV=st*vec2(.773,.676)+seeds;
            vec3 grain=texture2D(uSkin,wallUV).rgb-.5;
            float chips=smoothstep(.59,.745,.65*plaster.r+.58*drip-.31*weather.g+.38*grain.r);
            vec2 courses=st/vec2(.245,.091)+grain.rg*.08;
            courses.x+=floor(courses.y)*.5;
            vec2 joints=abs(fract(courses)-.5);
            vec3 earthen=mix(vec3(.27,.114,.062),vec3(.39,.204,.133),hash12(floor(courses)));
            earthen*=.72+.33*step(max(joints.x,joints.y*.99),.45);
            albedo=mix(albedo,earthen,chips*near*.75);
            albedo*=1.+near*(1.21*grain.r+.35*grain.g);
            float recess=(1.-smoothstep(.187,.254,g.x))*(1.-smoothstep(.22,.266,g.y));
            albedo*=1.-.46*recess*(1.-border);
            albedo*=1.-near*.35*exp(-abs(v.y-.768)*31.)*(1.-smoothstep(.236,.32,g.x));
        }
        float strip=max(party,attached*step(.28,faceId));
        if(strip>0.){
            vec2 grid=st/vec2(.251,.082);
            grid.x+=floor(grid.y)*.5;
            float mortar=step(.449,max(abs(fract(grid.x)-.5),abs(fract(grid.y)-.5)));
            float eye=1.-smoothstep(15.,34.,dist);
            float kiln=hash12(floor(grid));
            float fired=smoothstep(.13,.71,fract(17.6*faceId));
            vec3 brick=mix(vec3(.124,.106,.092),vec3(.301,.096,.046),fired);
            brick*=1.+(.51*kiln+.34*mortar-.28)*eye+.662*(weather.r-.4);
            float pointing=smoothstep(.3,.71,.35*plaster.g+.67*drip+.32*weather.b-.24*fired);
            albedo=mix(albedo,mix(brick,albedo*.75,pointing),strip);
        }
        float band=smoothstep(.929,.935,v.y)-smoothstep(.963,.971,v.y);
        float crown=1.-smoothstep(.014,.061,abs(v.y-.915));
        float corner=1.-smoothstep(.07,.12,min(st.x,span.x-st.x));
        albedo*=.87+street*(.21*band-.16*crown+.082*corner);
        albedo=mix(albedo,(albedo+.128)*(.77+.34*step(v.y,.677)),border);
        vec3 wood=mix(vec3(.164,.068,.037),vec3(.026,.116,.111),step(.72,h));
        vec3 pane=mix(vec3(.011,.014,.016)*grille,wood*(.84+.43*(drip-.5)) * mix(1.,slat,near),shutter);
        float lintel=1.-smoothstep(.594,.669,v.y);
        pane*=(1.-.76*seam)*(.42+.58*lintel)*(.56+.42*smoothstep(.012,.058,.187-g.x));
        pane+=vec3(.031,.026,.017)*smoothstep(.68,.72,h)*(1.-step(.118,g.y))*step(.087,g.y)*near;
        albedo=mix(albedo,pane,win);
        // Different households switch on at different levels of daylight.
        // Vary lamps by room, with a cooler tube light here and there.
        float on=step(.173+.149*lamp,h)*(1.-shutter);
        float bulb=fract(h*42.49+pattern);
        float heat=smoothstep(.67,.974,fract(h*31.447+lamp));
        vec3 tint=mix(vec3(1.,.385,.116),vec3(.769,.791,.739),heat);
        float lux=on*(.32+.841*bulb)*(.47+.83*lamp);
        lux*=.029+1.-smoothstep(.02+.108*bulb,.62+.14*lamp,uDay);
        float halo=(1.-smoothstep(.018,.208,length(max(g-vec2(.178,.193),vec2(0.)))));
        float spill=.062*border+.044*halo*activePane*near;
        float reveal=grille*(1.-.83*seam)*(.812-.465*step(.573,v.y));
        emitter=tint*lux*(reveal*win+spill);
        incoming+=vec3(.128,.076,.043)*(1.-L)*uDay;
    }
    if(low>5.5&&low<6.5){
        vec3 weave=texture2D(uLinen,face*vec2(1.,1.4)).rgb;
        float edge=min(min(face.x,1.-face.x),min(face.y,1.-face.y));
        float hem=(1.-smoothstep(.004,.011,abs(edge-.042)))*step(.32,params.w);
        float band=(1.-smoothstep(.034,.057,abs(face.y-.105)))*step(.70,params.w);
        float ikat=step(.92,params.w)*.29*smoothstep(.6,.89,cos(face.x*37.7)*cos(face.y*69.11));
        albedo*=weave*1.12*(1.-.36*hem-.51*band-ikat);
        float through=max(0.,dot(-normalize(n),uLightDir));
        incoming+=vec3(1.27,1.,.67)*through*uLight*.733+ambientTone()*.18;
    }
    if(n.y>.52&&low<1.5){
        vec3 slab=texture2D(uTop,m*.24).rgb;
        albedo*=mix(.39+.795*slab,vec3(.778,.838,.939),.281*weather.r);
        albedo*=.72+.51*texture2D(uNoise,st*.201).r;
        albedo*=mix(.81,1.26,params.w);
        float divide=step(.977,fract(st.x*.84))+.45*step(.978,fract(st.y*.95));
        albedo*=1.-divide*.21;
        // A short dark contact under the surrounding parapet.
        albedo*=mix(1.,.47+.53*smoothstep(.12,.91,edgeDist),1.-smoothstep(78.,166.,length(p.xz)));
        float patchwork=hash12(floor(st*.58));
        albedo*=.861+.28*patchwork;
        // Irregular old lime, a waterproofed patch and the damp edge below
        // the parapet. Most of the variation is on a scale of metres.
        vec3 stain=texture2D(uNoise,st*.102+seeds).rgb;
        float runoff=.288*slab.r+.418*weather.g+.268*stain.b+.217*plaster.g;
        float fade=smoothstep(.49,.84,runoff+.186*(openSky-.61));
        float leak=(1.-smoothstep(.18,1.67,edgeDist+stain.b-.36))*(1.-fade);
        vec3 pale=mix(albedo,vec3(.527,.496,.465),.61);
        float repair=step(.42,fract(params.w*2.13))*smoothstep(.18,.41,stain.g*.91+weather.b*.341-stain.r*.59);
        albedo=mix(albedo,pale,repair*(.15+.64*fade));
        albedo*=(.704+.492*fade)*(1.-.388*leak);
    }
    if(low>1.5&&low<2.5){
        vec3 crown=texture2D(uNoise,p.xz*.195+p.y*.061).rgb;
        float shade=.38*crown.r+.65*crown.g+.45*crown.b;
        albedo*=smoothstep(.36,1.36,shade)*1.21+.49;
        albedo+=vec3(.046,.061,.003)*smoothstep(.73,1.44,shade)*L;
    }
    if(low>8.5&&low<10.5&&n.y>.5){
        float waves=st.x*61.;
        float decay=1.-smoothstep(.51,3.3,fwidth(waves));
        if(low<9.5){
            float crest=cos(waves);
            albedo*=.904+.174*crest*decay+.23*weather.g;
            float rust=smoothstep(.443,.874,.62*weather.g+.57*plaster.g-.243*exp(-edgeDist*11.));
            albedo=mix(albedo,vec3(.246,.084,.052),rust*.56);
            albedo+=vec3(.179,.158,.142)*decay*pow(clamp(sin(waves),0.,1.),8.)*L;
        }else{
            vec2 uv=st/span;
            vec3 weave=texture2D(uLinen,uv).rgb;
            float border=step(.078,min(edgeDist,1.));
            float hand=step(.29,fract(uv.x*16.+.08*sin(uv.y*9.)));
            albedo*=weave*(1.21-.37*border-.28*decay*hand);
        }
    }
    if(low>3.5&&low<4.5&&n.y<.5){
        float ring=fract(st.y*6.4);
        albedo*=.8+.29*smoothstep(.24,.45,ring);
        albedo+=.069*pow(sat(dot(normalize(uLightDir-dir),n)),27.)*uLight;
    }
    // Occlusion depends on physical height above the street. The display
    // projection compresses that height to meet the aerial plate.
    float original=(p.y+.052)/max(.0005,params.z)-.052;
    float ao=mix(.22,1.,smoothstep(-.5,9.,original));
    if(low>6.5){
        ao=mix(.73,.95,step(7.5,low));
        if(low>11.5){
            float lip=smoothstep(.13,.295,edgeDist)*step(.48,n.y);
            if(low>12.5&&low<13.5){
                // A foreshortened recess and a sunlit lime parapet.
                float side=1.-smoothstep(.13,.335,min(st.x,st.y));
                albedo=mix(vec3(.316,.272,.229)+side*.235,albedo,lip);
                albedo*=1.-.365*smoothstep(.24,.998,min(span.x-st.x,span.y-st.y))*lip;
            }else if(low>14.5){
                albedo*=.73+.411*weather.r+.043*step(.29,fract(st.x*1.16));
                albedo*=1.-.237*step(.933,fract(st.x/span.x*2.));
            }else albedo*=.83+.48*weather.r-.21*step(.24,edgeDist);
            ao=mix(.65,.964,step(.48,n.y));
        }else if(low>10.5){
            float wear=texture2D(uNoise,p.xz*.0627).b;
            float verge=1.-smoothstep(.08,.519,min(st.y,span.y-st.y));
            float broken=smoothstep(32.,51.,radius)*(1.-smoothstep(96.,144.,radius));
            float soot=texture2D(uNoise,p.xz*.438).g;
            albedo*=vec3(.696,.773,.803)*(.392+.366*plaster.g+.439*wear+.281*verge+.219*soot);
            albedo+=vec3(.014,.012,.009)*(.38+.47*wear)*broken;
            ao=.752+.064*broken;
        }
        if(low<7.5){
            vec2 lane=p.xz;
            if(abs(lane.x)<abs(lane.y))lane=lane.yx;
            vec3 slab=texture2D(uTop,lane*.3).rgb;
            float wear=.94+.53*rain(lane*.046)+.23*rain(lane*.347);
            albedo*=slab*vec3(1.01,1.08,1.18)*wear;
            float crown=smoothstep(9.,10.42,abs(lane.x))*(1.-smoothstep(11.42,13.33,abs(lane.x)));
            float inset=mix(.7+.30*crown,.971,smoothstep(16.,28.,length(p.xz)));
            albedo*=inset*(.82+.21*rain(lane*.108));
        }
    }
    // A crevice loses diffuse skylight first. Preserve direct light and a
    // small amount of ochre interreflection from the adjoining masonry.
    float vertical=smoothstep(.03,.97,n.y);
    float access=mix(.547,1.,vertical)*inner*max(.0,1.-openSky);
    incoming*=1.-access*(.74-.44*light*L*uLight);
    incoming+=vec3(.038,.019,.007)*access*uDay;
    vec3 color=albedo*patina*incoming*ao+.691*emitter;
    float height=uObserver.y;
    // Preserve parallax at roof height. As relief shrinks, light and colour
    // converge toward the ground material beneath this parcel. Coverage is
    // resolved once per pixel against Earth after all the depth tests.
    float high=smoothstep(36.,342.,height);
    float lane=smoothstep(65.,354.,radius);
    float grade=1.-(1.-high)*(1.-lane);
    float cover=smoothstep(.001,.55,params.z);
    if(low>6.5&&low<7.5&&max(span.x,span.y)>128.){
        // Meet the orthophoto inside the outer boundary of the shadow map.
        cover*=1.-smoothstep(81.,136.,radius);
        cover*=1.-smoothstep(196.,426.,height);
    }
    if(cover<.00001)discard;
    vec3 ground=texture2D(uDistrict,p.xz/vec2(5000.,-5000.)+.5).rgb*.92;
    float power=uFlux;
    float core=1.-smoothstep(.002,.19,power);
    float l=.19+1.12*pow(sat(uLightDir.y),.67);
    vec3 solar=l*(.023+.977*power)*mix(vec3(1.),vec3(.664,1.19,2.13),core);
    solar+=.0021+vec3(.006,.026,.076)*core;
    // At roughly one pixel per metre, keep enough of the roof paint
    // to hide figure-ground reversal when the 3D relief closes.
    float terrace=smoothstep(83.,145.,radius)*step(.5,n.y);
    vec3 surface=shade*.796;
    if(low>11.5)surface=sqrt(max(albedo,vec3(0.)))*.837;
    if(low<1.5&&n.y>.5){
        float rim=1.-smoothstep(.065,.379,edgeDist);
        float damp=1.-smoothstep(.232,.72,edgeDist);
        surface*=1.+terrace*(-.39*damp+.54*rim);
    }
    vec3 roof=mix(ground,surface,.71-.239*terrace*step(low,1.5));
    vec3 plate=solar*mix(roof*roof,albedo*patina,.36)*ao;
    plate*=vec3(1.206,1.291,1.303)*(.542+.458*max(0.,n.y))*(1.-.35*access);
    plate*=1.-terrace*.145*(1.-light);
    plate+=.646*emitter;
    color=mix(color,plate,grade);
    color=streetAir(color,dir,dist,height,p.y,power);
    gl_FragColor=vec4(color,cover);
}`.replace('uniform sampler2D uStucco','uniform sampler2D uDistrict,uStucco');

export async function neighbourhood(world){
    const [a,lanes,extensions]=await Promise.all(['roofs.bin','streets.bin','terraces.bin'].map(async file=>{
        const response=await fetch(pathFor(file));
        if(!response.ok)throw new Error('Could not load '+file);
        return new Float32Array(await response.arrayBuffer());
    }));
    const rng=seeded(5001),{tex,u}=world;
    const scene=new T.Scene();
    const size=[768,1536,2048][world.quality];
    const closeSize=[1024,2560,4096][world.quality];
    const localMap=new T.WebGLRenderTarget(closeSize,closeSize,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    const shadeMap=new T.WebGLRenderTarget(size,size,{minFilter:T.NearestFilter,magFilter:T.NearestFilter});
    const uniforms={...u,...U({uSurvey:null,uStucco:tex.lime,uTop:tex.paving2,uLinen:tex.cloth,uTownStep:1/size,uTownShade:shadeMap.texture,uLocalStep:1/closeSize,uLocalShade:localMap.texture,uTownMatrix:new T.Matrix4()})};
    const mat=new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag});
    const depth=new T.ShaderMaterial({uniforms,defines:{TOWN_SHADOW:1},vertexShader:vert,fragmentShader:
        'void main(){ float z=gl_FragCoord.z; gl_FragColor=vec4(floor(z*255.)/255.,fract(z*255.),0.,1.); }'});
    const shadowCam=new T.OrthographicCamera(-140,140,140,-140,1,81);
    // Project along sunlight onto a plane parallel to the horizontal
    // streets. Both maps now keep the masonry aligned with their texels at
    // every time of day. No rotating stair-step pattern on roof edges.
    function streetMatrix(light,extent){
        const i=1/extent,m=shadowCam.projectionMatrix;
        m.set(i,-i*light.x/light.y,0,0, 0,i*light.z/light.y,-i,0, 0,-1/40,0,0, 0,0,0,1);
        shadowCam.projectionMatrixInverse.copy(m).invert();
    }
    let prior=99999,lastWind=-1000;
    const blocks=[],trees=[],parts=[],tanks=[],dishes=[],linen=[];
    // Small subset of the very same frontage geometry for the house's
    // finer penumbra map. At the lowest Sun no roof farther than 1.52
    // times its height plus the court radius can occlude the courtyard.
    const across=new Map([[blocks,[]],[parts,[]],[tanks,[]],[dishes,[]],[linen,[]]]);
    const neighbours=new T.Scene();
    const silhouette=new T.ShaderMaterial({uniforms,defines:{TOWN_SHADOW:1},vertexShader:vert,fragmentShader:`
        varying vec3 p;
        void main(){
            float d=gl_FragCoord.z;
            gl_FragColor=vec4(floor(d*255.)/255.,fract(d*255.),0.,1.-clamp((p.y-.022)/12.,0.,1.));
        }`});
    const detail=seeded(213875);
    const town=new Batch(!world.quality);
    const add=(x,z,w,d,angle,h,r,g,b,k,y=0,parentRadius=0)=>{
        const a=k>6?parts:k===2?trees:(k===3?parts:k===4?tanks:k===5?dishes:k===6?linen:blocks);
        const rect=[x,z,w,d],colour=[r/255,g/255,b/255,y],shape=[angle,h,k,parentRadius];
        a.push(rect,colour,shape);
        const nearby=across.get(a);
        if(nearby&&y+h>5.9&&Math.hypot(x,z)<12.+1.52*(h+y)+Math.hypot(w,d)/2&&x-w/2<9.4&&z-d/2<10.5)
            nearby.push(rect,colour,shape);
    };
    for(let i=0;i<a.length;i+=10){
        const [x,z,w,d,angle,h,r,g,b,k]=a.subarray(i,i+10);
        const l=Math.hypot(x,z);
        if(k===2){
            add(x,z,w,d,angle,h,r,g,b,k);
            if(l<110){
                for(let n=0;n<6;n++){
                    add(x+w*rng(-.46,.42),z+d*rng(-.44,.42),w*.77,d*.71,n,h*rng(.49,.84),r,g+rng(-9,14),b,k,h*.22);
                }
            }
            continue;
        }
        add(x,z,w,d,angle,h,r,g,b,k);
        if(l>190)continue;
        veranda(add,town,x,z,w,d,angle,h,[r,g,b],k);
        const c=Math.cos(angle),s=Math.sin(angle);
        function sub(px,pz,width,depth,ht,y,r,g,b){add(x+px*c+pz*s,z-px*s+pz*c,width,depth,angle,ht,r,g,b,3,y)}
        if(l<111&&k<2){
            const drum=(px,pz,dia,height,colour)=>{
                const pos=[x+px*c+pz*s,z-px*s+pz*c];
                sub(px,pz,dia+.13,dia+.13,.103,h,103,89,75);
                add(...pos,dia,dia,angle,height,colour*.88,colour,colour*1.03,4,h+.11);
                add(...pos,dia*.735,dia*.735,angle,.12,colour*.79,colour*.96,colour,4,h+height+.11);
            };
            const u=detail();
            if(u<.66&&Math.min(w,d)>2.5){
                const dia=detail(.79,1.36),a=detail(.96,1.89),b=detail()<.66?detail(23,51):detail(95,174);
                drum(w*.281,-d*.307,dia,a,b);
                if(u<.22)drum(w*.281-dia-.24,-d*.307,dia,a*.81,b);
            }
            if(detail()<.56){
                const px=-w*.38,pz=d*.35;
                sub(px,pz,.079,.079,1.19,h,96,84,68);
                add(x+px*c+pz*s,z-px*s+pz*c,.97,.77,angle+detail(-.58,.61),.58,181,172,156,5,h+1.02);
            }
            if(detail()<.489&&k===0){
                const px=detail(-.153,-.103)*w,pz=detail(-.36,.02)*d;
                sub(px,pz,.65*w,.112,.324,h,117,97,78);
                for(let j=0;j<3;j++){
                    const u=detail(-.27,.27),H=detail(.53,.95);
                    add(x+(px+u*w)*c+pz*s,z-(px+u*w)*s+pz*c,.35,.35,angle,.46,140,54,26,4,h+.32);
                    const full=l<54?.79:1;
                    add(x+(px+u*w)*c+pz*s,z-(px+u*w)*s+pz*c,.5*full,.59*full,angle,H*full,45,66,31,2,h+.65);
                }
            }
            if(l<67&&k===0){
                // Drying sheets, woven shades and a screen at the roof stair.
                if(detail()<.72){
                    const z0=d*.227,a=detail(1.73,2.35);
                    for(const s of [-1,1])sub(.345*w*s,z0,.043,.043,a,h,89,66,61);
                    sub(0,z0,w*.69,.015,.015,h+a-.045,62,64,51);
                    for(let j=0;j<6;j++){
                        const W=detail(.062,.107),H=detail(.72,1.49),x0=(j-2.52)*w*.107;
                        const tone=[[207,192,137],[126,152,159],[191,75,36],[246,238,202],[83,66,83],[123,159,133]][Math.floor(detail(0,6))];
                        add(x+x0*c+z0*s,z-x0*s+z0*c,w*W,.009,angle,H,...tone,6,h+a-.034-H);
                    }
                }
                if(detail()<.36){
                    const px=w*.243,pz=d*.412;
                    const shade=detail()<.52?[72,119,127]:[192,144,87];
                    sub(px,pz,w*.405,d*.164,.063,h+2.09,...shade);
                    for(const k of [-1,1])sub(px+k*w*.182,pz,.062,.062,2.1,h,88,67,56);
                }
            }
        }
        if(l<87){
            const wall=k===0?.683:.221;
            for(const side of [-1,1]){
                sub(side*(w*.5-.079),0,.157,d,wall,h,r*.91,g*.91,b*.91);
                sub(0,side*(d*.5-.081),w,.161,wall,h,r,g,b);
                if(l<51&&l>24&&k===0){
                    for(let j=2.48;j<h-.26;j+=3.1){
                        sub(0,side*d*.50,w+.16,.355,.12,j,r*.73,g*.75,b*.81);
                    }
                }
            }
        }
        if(l<79&&k===0){
            // Keep some of the longer facades shaded above the road.
            if(rng()<.53&&l>29){
                // Small balconies facing onto the narrow lane.
                for(let y=3.0;y<h-.94;y+=3.14){
                    sub(0,d*.5,w*.55,1.37,.119,y,r,g,b);
                    sub(0,d*.5+.63,w*.55,.13,.75,y,r*.86,g*.81,b*.74);
                }
            }
        }
        if(l<98&&rng()<.32&&k===1){
            // Brick supports and a cooler on the roof of the stair room.
            sub(0,0,1.17,.95,.092,h,133,98,83);
            sub(0,0,1.,.89,.84,h+.1,172,165,146);
            sub(0,0,1.08,.943,.09,h+.92,152,133,114);
            for(const side of [-1,1]){
                sub(0,side*.45,.849,.03,.646,h+.181,47,49,36);
                if(l<45)for(let m=0;m<6;m++)sub(0,side*.477,.849,.04,.038,h+.201+m*.104,127,120,105);
            }
        }
        if(l<88&&rng()>.52){
            sub(w*.33,-d*.38,.066,.066,2.65,h,63,53,51);
            sub(w*.33,-d*.38,1.56,.035,.054,h+2.29,58,51,47);
        }
    }
    function group(data,primitive,parent=scene,material=mat){
        const nearby=across.get(data);
        if(nearby?.length)group(nearby,primitive,neighbours,silhouette);
        const g=new T.InstancedBufferGeometry().copy(primitive);
        const size=data.length/3;
        for(const [j,name] of ['block','toneAttr','structureData'].entries()){
            const n=4;
            const list=new Float32Array(n*size);
            for(let i=0;i<size;i++)list.set(data[i*3+j],n*i);
            g.setAttribute(name,new T.InstancedBufferAttribute(list,n));
        }
        g.instanceCount=size;
        const mesh=new T.Mesh(g,material);mesh.frustumCulled=false;
        parent.add(mesh);
        return mesh;
    }
    alley(add);
    roadside(add,a,!world.quality);
    rooftopDetails(add,a,!world.quality);
    terraces(add,blocks,[blocks,parts,trees,tanks,dishes,linen],!world.quality);
    shrubs(town,trees);
    streets(add,lanes,blocks,[parts,trees],!world.quality);
    // The next band shares its setback rooms, tanks and light wells
    // with the overhead map. Layout is specified in tools/terraces.py.
    const skin=new Uint8Array(extensions.buffer);
    const slots=new Int16Array(extensions.buffer);
    for(let i=0;i<slots.length;i+=8){
        const u=i*2+12,j=10*slots[i];
        add(a[j]+slots[i+1]/2048,a[j+1]+slots[i+2]/2048,
            slots[i+3]/2048,slots[i+4]/2048,a[j+4],slots[i+5]/2048,
            skin[u],skin[u+1],skin[u+2],skin[u+3],a[j+5],Math.hypot(a[j],a[j+1]));
    }
    const box=new T.BoxGeometry(1,1,1),roofs=group(blocks,box);
    // Only a shadow catcher proxy is needed beyond the exterior walls.
    const shell=group([[0,0,17.55,19.02],[.42,.34,.22,0],[0,8.49,3]],box);
    shell.visible=false;
    const plant=group(trees,new T.SphereGeometry(.5,6,5));
    const bits=group(parts,box);
    const sheets=group(linen,new T.BoxGeometry(1,1,1,world.quality?12:6,world.quality?5:3,1));
    const tanksMesh=group(tanks,new T.CylinderGeometry(.48,.5,1.,13));
    const dishForm=new T.SphereGeometry(.5,13,7,0,TAU,0,PI*.42);
    dishForm.scale(1,.31,1);dishForm.rotateX(-.737);
    const reflectors=group(dishes,dishForm);
    cables(town);
    skyline(town,blocks);
    function minaret(x,z,h,r){
        const p=[[r*1.21,0],[r*1.1,3],[r*.842,h*.637],[r*1.36,h*.661],[r*1.36,h*.679],[r*.818,h*.679],
            [r*.779,h*.762],[r*1.24,h*.776],[r*1.22,h*.79],[r*.75,h*.792]];
        town.lathe('stone',x,0,z,p,14,[.99,.86,.82]);
        for(let i=0;i<8;i++){
            const a=TAU*i/8;
            town.cylinder('lime',x+cos(a)*r*.816,h*.788,z+sin(a)*r*.816,.091*r,h*.084,[.756,.664,.593],5);
        }
        town.lathe('lime',x,h*.867,z,[[1.31*r,0],[r*1.274,.231],[r*.862,.428],[r*.951,.985],
            [r*.841,1.65],[r*.56,2.08],[r*.12,2.39],[.062,2.99],[.011,3.59]],16,[.639,.612,.584]);
        for(let i=1;i<=4;i++){
            const y=h*i*.159;
            town.lathe('lime',x,y,z,[[r*1.19,0],[r*1.192,.38]],12,[1.16,1.13,1.21]);
        }
    }
    function mosque(x,z,s){
        const ivory=[1.3,1.47,1.63];
        town.box('stone',x,6*s,z,46*s,12*s,24*s,[.81,.76,.72]);
        for(let i=-1;i<=1;i++){
            const r=(i===0?7.:5.)*s;
            town.lathe('lime',x+i*13*s,12*s,z,
                [[r,.0],[r,1.7*s],[r*.874,2*s],[r*1.03,4*s],[r,6*s],[r*.846,8*s],[r*.33,10.91*s],[.11,12.6*s],[.08,15*s]],22,ivory);
        }
        for(const sign of [-1,1])minaret(x+sign*21*s,z+10*s,32*s,1.56*s);
    }
    mosque(126,-194,1.15);mosque(-192,65,.93);
    for(const sign of [-1,1]){
        minaret(sign*67,sign*118,sign<0?29.6:22,1.36);
        for(let i=0;i<6;i++)rng();
    }
    // A few distant paper kites against the Delhi haze.
    for(let i=0;i<14;i++){
        const x=rng(-90,90),y=rng(15,42),z=rng(-180,161);
        const col=[0xb5371c,0x352934,0xda8330][i%3];
        patang(town,x,Math.max(25.,y),z,i,col);
    }
    const distant=town.build(world.light.material);
    scene.add(distant);
    // Only one top-down survey is needed per GL context. The moving
    // direct shadows are still calculated independently at the dial time.
    shell.visible=true;distant.visible=false;
    streetMatrix({x:0,y:1,z:0},192);
    const survey=measureRoofs(world,scene,vert,shadowCam,uniforms);
    shell.visible=false;distant.visible=true;
    const screen=new T.Mesh(roofs.geometry,new T.ShaderMaterial({
        uniforms,vertexShader:vert,colorWrite:false,
        fragmentShader:'varying vec4 params;void main(){if(smoothstep(.001,.55,params.z)<.00001)discard;gl_FragColor=vec4(0.);}'
    }));
    screen.frustumCulled=false;
    return {scene,neighbours,uniforms,survey,screen(camera){
        screen.geometry=roofs.geometry;
        world.gl.render(screen,camera);
    },shadow(s,h){
        if(h>580)return;
        // Do not carry a shadow from one film exposure into the next.
        // Bound the real-time cost of updating two cascades. The sheets
        // move even when the eclipse clock has been paused.
        const tick=u.uTime.value,quality=world.quality;
        const sunShift=Math.abs(s.t-prior),flutter=Math.abs(tick-lastWind);
        if(!s.light&&Math.abs(prior)<9999)return;
        if(quality===2?!sunShift&&!flutter:(sunShift<12.&&flutter<(quality?.224:.55)))return;
        prior=s.t;lastWind=tick;
        const {gl}=world;
        streetMatrix(s.dir,140);
        uniforms.uTownMatrix.value.copy(shadowCam.projectionMatrix);
        gl.setRenderTarget(shadeMap);gl.setClearColor(0xffffff,1);gl.clear();
        distant.visible=false;
        shell.visible=sheets.visible=tanksMesh.visible=reflectors.visible=roofs.visible=bits.visible=plant.visible=true;
        scene.overrideMaterial=depth;gl.render(scene,shadowCam);
        gl.setRenderTarget(localMap);gl.clear();
        streetMatrix(s.dir,28);
        gl.render(scene,shadowCam);
        scene.overrideMaterial=null;shell.visible=false;
        gl.setClearColor(0x000000,1);gl.setRenderTarget(null);
    },update(h){
        sheets.visible=tanksMesh.visible=reflectors.visible=h<850;bits.visible=h<1240;
        plant.visible=h<1500;
        distant.visible=h<805;
        roofs.visible=h<1730;
    }};
}
