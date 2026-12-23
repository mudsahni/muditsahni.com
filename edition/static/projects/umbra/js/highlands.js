import * as T from './three.module.min.js';
import {V,RM,DEG,sun,smooth} from './astronomy.js';
import {U} from './common.js';

/** The lunar disk is analytical in the distance. Nearby, the lunar reference
 * frame gets its own depth range in kilometres and a true landscape. Small
 * indexed grids are re-used for front-facing tiles. The detail at each tile
 * is limited by both the available altimetry and its apparent size.
 */
const declarations=`
uniform sampler2D uRelief,uBasin,uHighlands;
uniform vec3 uCameraMoon,uSolarMoon;
uniform float uDetail,uHighRes;
const float radius=1737.4;
const float rad=.01745329251994;
float sat(float v){return clamp(v,0.,1.);}
vec2 globalUV(vec2 ll){return ll/vec2(360.,180.)+.5;}
vec3 basin(vec2 ll){
    vec2 p=(ll+vec2(93.,19.))/32.;
    return vec3(p+.5,1.-smoothstep(.432,.498,max(abs(p.x),abs(p.y))));
}
vec3 survey(vec2 ll){
    vec2 p=(ll+vec2(94.,9.))/vec2(8.,4.);
    return vec3(p+.5,1.-smoothstep(.421,.497,max(abs(p.x),abs(p.y))));
}
float decodeHeight(vec4 v){return dot(v.rg,vec2(130.56,.51))-6.144;}
float heightAt(vec2 ll){
    float h=(textureLod(uRelief,globalUV(ll),0.).b-.5)*22.47;
    vec3 inset=basin(ll);
    if(inset.z>0.){
        h=mix(h,textureLod(uBasin,inset.xy,0.).a*14.-6.,inset.z*uDetail);
        vec3 p=survey(ll);
        if(p.z>0.)h=mix(h,decodeHeight(textureLod(uHighlands,p.xy,0.)),p.z*uHighRes);
    }
    return h;
}
vec3 radial(vec2 ll){
    vec2 a=rad*ll;
    return vec3(cos(a.y)*sin(a.x),sin(a.y),cos(a.y)*cos(a.x));
}
varying vec2 geog;
varying vec3 surface;
`;
const vertex=declarations+`
attribute vec4 tile;
uniform mat3 uMoonToView;
void main(){
    geog=tile.xy+tile.z*position.xy;
    float h=heightAt(geog)-position.z*tile.w;
    surface=(radius+h)*radial(geog);
    gl_Position=projectionMatrix*vec4(uMoonToView*(surface-uCameraMoon),1.);
}`;
const fragment=declarations+`
uniform sampler2D uMoonMap,uNoise,uReflectance;
uniform vec2 uSurveySize;
void main(){
    vec3 n=normalize(surface);
    vec3 light=uSolarMoon;
    vec3 eye=normalize(uCameraMoon-surface);
    vec2 uv=globalUV(geog);
    vec3 col=texture2D(uMoonMap,uv).rgb;
    vec3 east=normalize(cross(vec3(0.,1.,0.),n));
    vec3 north=cross(n,east);
    vec2 slope=(texture2D(uRelief,uv).rg-.5)*1.226;
    float crest=1.;
    float detail=0.;
    float incidence=dot(n,light);
    vec3 inset=basin(geog);
    if(inset.z>0.&&uDetail>0.){
        vec4 c=textureLod(uBasin,inset.xy,0.);
        float weight=inset.z*uDetail;
        slope=mix(slope,(c.rg-.5)*1.014,weight);
        float shade=c.b*.50-.04;
        vec3 local=survey(geog);
        if(local.z>0.&&uHighRes>0.){
            vec2 inv=1./uSurveySize;
            vec2 pitch=vec2(8.,4.)*inv*radius*rad;
            pitch.x*=cos(geog.y*rad);
            vec2 q=local.xy;
            float a=decodeHeight(textureLod(uHighlands,q-vec2(inv.x,0.),0.));
            float b=decodeHeight(textureLod(uHighlands,q+vec2(inv.x,0.),0.));
            float c=decodeHeight(textureLod(uHighlands,q-vec2(0.,inv.y),0.));
            float d=decodeHeight(textureLod(uHighlands,q+vec2(0.,inv.y),0.));
            detail=local.z*uHighRes;
            vec2 fine=vec2(a-b,c-d)*.5/pitch;
            // Registered 643 nm LROC/WAC plus fine contrast from Kaguya.
            float wac=texture2D(uReflectance,q).r-.5;
            vec3 grit=texture2D(uNoise,q*vec2(15.3,7.65)).rgb-.5;
            vec3 rill=texture2D(uNoise,q*vec2(6.89,3.445)).rgb-.5;
            // Blend shorter wavelengths into the Kaguya/LOLA terrain.
            // Frequencies beyond the measured grid are an approximation.
            vec2 speck=.223*grit.gb+.176*rill.rb;
            slope=mix(slope,fine+speck,detail);
            shade=mix(shade,textureLod(uHighlands,q,0.).b*.50-.05+.015*rill.g,detail);
            vec3 localTone=vec3(.646+.106*grit.r+.083*rill.b+.452*wac);
            col=mix(col,localTone,detail*.843);
        }
        // The cached horizon is a rise/run, whereas incidence is a cosine.
        // The finite solar disc sets the narrowest transition at a crest.
        float edge=shade*inversesqrt(1.+shade*shade);
        float penumbra=.00458+.032*(1.-detail)+min(.039,.52*fwidth(edge));
        float sunlight=smoothstep(edge-penumbra,edge+penumbra,incidence);
        crest=mix(1.,sunlight,weight);
    }
    vec3 normal=normalize(n+slope.x*east+slope.y*north);
    float mu=max(.0,dot(normal,light));
    float grazing=smoothstep(-.077,.083,incidence);
    float view=max(.001,dot(normal,eye));
    float phase=dot(eye,light);
    float glow=.0029+.009*max(0.,n.z);
    float value=grazing*(.73*mu/(mu+view)+.43*mu);
    float tint=.653+.14*phase+.02*pow(sat(phase),16.);
    col=clamp((col-.687)*1.21+.595,.14,1.);
    col=mix(col,vec3(dot(col,vec3(.2126,.7152,.0722))),.42+.23*detail);
    // When the pupil is set for a full Earth, the highlands under a
    // grazing Sun are appreciably darker. Keep the distant lunar phase
    // unchanged. Only the local lens approaches this exposure.
    float ground=1.-.53*uHighRes;
    vec3 result=col*col*vec3(1.01,1.,.982)*(1.91*value*tint*crest+glow)*ground;
    gl_FragColor=vec4(result,1.);
}`;

// Edge skirts conceal subpixel height differences at adjacent resolutions.
function patch(N,material,maxCount){
    const geo=new T.InstancedBufferGeometry();
    const side=N+3,verts=new Float32Array(side*side*3);
    const indices=new Uint16Array((side-1)*(side-1)*6);
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
        const i=y*side+x;
        verts[3*i]=Math.min(1,Math.max(0,(x-1)/N));
        verts[3*i+1]=Math.min(1,Math.max(0,(y-1)/N));
        verts[3*i+2]=x*y===0||x>=side-1||y>=side-1?1:0;
        if(x<side-1&&y<side-1){
            const j=6*(y*(side-1)+x);
            indices[j]=i;indices[j+1]=i+1;indices[j+2]=i+side;
            indices[j+3]=i+1;indices[j+4]=i+side+1;indices[j+5]=i+side;
        }
    }
    geo.setAttribute('position',new T.BufferAttribute(verts,3));
    geo.setIndex(new T.BufferAttribute(indices,1));
    const tile=new T.InstancedBufferAttribute(new Float32Array(maxCount*4),4);
    tile.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('tile',tile);
    geo.instanceCount=0;
    const mesh=new T.Mesh(geo,material);
    mesh.frustumCulled=false;
    return {geo,mesh,tile};
}
function tiles(){
    const out=[];
    function add(x,y,l){
        const a=(x+l*.5)*DEG,b=(y+l*.5)*DEG;
        const inset=x>=-112&&x<-76&&y>=-38&&y<2;
        const survey=x>=-101&&x<-89&&y>=-13&&y<-6;
        const p=V(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
        const r=Math.hypot(.712*l*DEG*RM,13.);
        out.push({x,y,l,p,r,inset,survey});
    }
    for(let y=-90;y<90;y+=4)for(let x=-180;x<180;x+=4){
        if(x>=-112&&x<-76&&y>=-38&&y<2){
            for(let j=y;j<y+4;j++)for(let i=x;i<x+4;i++)add(i,j,1);
        }else add(x,y,4);
    }
    return out;
}
export class Highlands{
    constructor(u,quality){
        this.list=tiles();
        this.quality=quality;
        this.u={...u,...U({
            uCameraMoon:V(),uSolarMoon:V(),uMoonToView:new T.Matrix3(),
            uSurveySize:new T.Vector2(quality?4096:1280,quality?3328:896),
            uDetail:0,uHighRes:0
        })};
        const material=new T.ShaderMaterial({
            uniforms:this.u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide
        });
        this.scene=new T.Scene();
        this.subdivisions=[8,16,32,48,64,96,128,184,248];
        this.patches=this.subdivisions.map(n=>{
            const p=patch(n,material,n>=96?168:this.list.length);
            this.scene.add(p.mesh);return p;
        });
        this.camera=new T.PerspectiveCamera();
    }
    update(cam){
        const u=this.u;
        const p=u.uCameraMoon.value.copy(u.uMoonRelative.value).negate().applyMatrix3(u.uLunarFrame.value);
        const r=p.length();
        u.uMesh.value=+(r<12400);
        if(!u.uMesh.value)return false;
        const map=u.uHighlands.value.image;
        u.uSurveySize.value.set(map.width,map.height);
        this.camera.aspect=cam.aspect;this.camera.fov=cam.fov;
        this.camera.near=1.5;this.camera.far=16000;this.camera.updateProjectionMatrix();
        u.uSolarMoon.value.copy(sun).sub(u.uMoon.value).normalize().applyMatrix3(u.uLunarFrame.value);
        const q=new T.Matrix3().setFromMatrix4(cam.matrixWorld);
        const rot=u.uMoonToView.value.copy(u.uLunarFrame.value).multiply(u.uToEci.value).multiply(q).transpose();
        u.uDetail.value=1-smooth(2490,8450,r);
        u.uHighRes.value=1-smooth(2040,3400,r);
        for(const a of this.patches)a.geo.instanceCount=0;
        const ty=u.uFov.value*.5,tx=ty*cam.aspect;
        const bx=Math.hypot(1,tx),by=Math.hypot(1,ty);
        const size=u.uPixels.value.y/(2*ty);
        const v=V(),eye=p.clone().normalize();
        const limit=(RM-12)/r;
        const angle=Math.acos(Math.min(1,limit))+.078;
        const quality=this.quality;
        const factor=[.28,.55,.99][quality];
        for(const t of this.list){
            if(eye.dot(t.p)<Math.cos(angle-t.l*-.013))continue;
            v.copy(t.p).multiplyScalar(RM).sub(p).applyMatrix3(rot);
            if(v.z>t.r||Math.abs(v.x)+tx*v.z>t.r*bx||Math.abs(v.y)+ty*v.z>t.r*by)continue;
            let k=t.survey&&u.uHighRes.value>.005?[64,128,248][quality]:
                t.inset&&u.uDetail.value>.005?64:48;
            const pixels=factor*size*(t.l*DEG*RM)/Math.max(4,-v.z-t.r);
            const choose=Math.min(k,pixels);
            let j=0;
            while(this.subdivisions[j]<choose)j++;
            const a=this.patches[j],idx=a.geo.instanceCount++;
            a.tile.setXYZW(idx,t.x,t.y,t.l,Math.min(3.,Math.max(.032,1.67*t.l/this.subdivisions[j]*11.)));
        }
        for(const a of this.patches){
            a.mesh.visible=a.geo.instanceCount>0;
            if(a.mesh.visible)a.tile.needsUpdate=true;
        }
        return true;
    }
}
