import * as T from './three.module.min.js';
import {V,clamp,mix,smooth} from './astronomy.js';
import {early} from './arrival.js';
import {limbTexture,stride} from './valleys.js';

export function seeded(seed){
    return (a=0,b=1)=>{
        seed=seed+0x6D2B79F5|0;
        let v=Math.imul(seed^seed>>>15,1|seed);
        v=v+Math.imul(v^v>>>7,61|v)^v;
        return a+(b-a)*(((v^v>>>14)>>>0)/4294967296);
    };
}
export const vec=(x,y)=>new T.Vector2(x,y);
export const U=obj=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,{value:v}]));
export const colors=hex=>[hex>>16,(hex>>8)&255,hex&255].map(n=>Math.pow(n/255,2.2));
export const materials=['paving','stone','lime','bark','timber','indigo','ochre','paving2','paper','cloth'];
const planet=['regolith','highlands','orientale','district','plains','world','weather','terrain','delhi','india','relief','luna','solar'];
const misc=['corona','fire','noise','limb','peepal','carving','jalli','rosette','kilim','bounced','direction','weathering','interior','folio'];
export const pathFor=name=>early(name)??globalThis.UMBRA_FILES?.[name]??'./assets/'+name;
// The shaders read a scalar at these wavelengths. Keep the decoded red
// bytes at native resolution, with the same filtering and mip chain.
export const scalarMaps=new Set(['regolith','weather','solar','corona','fire']);
async function loadOne(name,low,aniso,background=false){
    if(name==='irradiance'){
        const bytes=new Uint8Array(await (await fetch(pathFor('irradiance.bin'))).arrayBuffer());
        if(bytes.length!==2*641*161)throw Error('Expected the 641 × 161 angular light table');
        const tex=new T.DataTexture(bytes,641,161,T.RGFormat,T.UnsignedByteType);
        tex.name=name;tex.needsUpdate=true;
        return tex;
    }
    if(name==='clouds'){
        const data=await (await fetch(pathFor('clouds.bin'))).arrayBuffer();
        const tex=new T.Data3DTexture(new Uint8Array(data),128,128,48);
        tex.name='Condensation and sunlight';tex.format=T.RGFormat;
        tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.wrapR=T.ClampToEdgeWrapping;
        tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
        tex.generateMipmaps=true;tex.needsUpdate=true;
        return tex;
    }
    if(name==='limb'){
        const tex=new T.DataTexture(limbTexture(),stride,8,T.RGFormat,T.UnsignedByteType);
        tex.name=name;tex.needsUpdate=true;
        return tex;
    }
    const src=(low&&lowFiles.has(name)?'lite/':'')+name+'.webp';
    let tex;
    if(background&&typeof createImageBitmap==='function'){
        const response=await fetch(pathFor(src),{priority:'low'});
        if(!response.ok)throw Error('Missing map');
        const bitmap=await createImageBitmap(await response.blob(),{imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'});
        tex=new T.Texture(bitmap);tex.flipY=false;tex.needsUpdate=true;
    }else tex=await new T.TextureLoader().loadAsync(pathFor(src));
    tex.name=name;
    if(scalarMaps.has(name)){tex.format=T.RedFormat;tex.unpackAlignment=1}
    tex.wrapS=T.RepeatWrapping;
    tex.wrapT=['corona','fire',...planet].includes(name)?T.ClampToEdgeWrapping:T.RepeatWrapping;
    if(name==='district')tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=['noise','weather','fire','corona','bounced','direction'].includes(name)?1:aniso;
    // The two packed elevation grids are only queried at LOD 0. Averaging
    // neighbouring pixels before decoding the elevation bytes is invalid.
    if(name==='bounced'||name==='direction'||name==='highlands'||name==='orientale'){
        tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
    }
    tex.colorSpace=T.NoColorSpace;
    // Immutable, single-context maps never need to be uploaded twice. Drop
    // the full decoded image after the driver has its own copy. A context
    // loss is handled by reloading these same local files.
    tex.onUpdate=()=>{const {width,height}=tex.image;tex.image.close?.();tex.image={width,height};tex.onUpdate=null};
    return tex;
}
const lowFiles=new Set([...materials.flatMap(n=>[n,n+'-n']),...planet,'noise','corona','fire','weathering','peepal','folio']);
// Unpacked fallback for older browsers. The print path and the offline
// edition always request final resolution before their first frame.
const larger=['district','delhi','plains','india','world','weather','terrain','luna','relief','highlands','regolith'];
export async function maps(low,progress,all=true,stream=false){
    const files=['clouds','irradiance',...(all?materials:['paving']).flatMap(n=>[n,n+'-n']),...planet,
        ...misc.slice(0,all?misc.length:4)];
    const dict={},count=files.length;let done=0;
    async function worker(queue){
        while(queue.length){
            const name=queue.shift();
            dict[name]=await loadOne(name,low||stream&&larger.includes(name),low?2:6);
            progress?.(++done/count);
        }
    }
    await Promise.all(Array.from({length:6},()=>worker(files)));
    return dict;
}
const frame=()=>new Promise(requestAnimationFrame);
function decoder(){
    if(typeof Worker==='undefined'||!globalThis.OffscreenCanvas||!globalThis.createImageBitmap)return;
    try{return new Worker(new URL('atlas.js',import.meta.url))}catch(e){}
}
// A few browsers round RGB through a premultiplied representation even
// with premultiplyAlpha:'none'. That corrupts the partially transparent
// lunar map, whose alpha is height and whose RGB encodes the slope and
// horizon. Test the decoder on a purpose-made lossless 2 × 2 WebP.
export async function straightAlpha(world){
    if(typeof createImageBitmap!=='function')return false;
    let bitmap,source,target;
    try{
        const data='UklGRj4AAABXRUJQVlA4TDIAAAAvAUAAEB8gECAyvJixLE8gQAyIMaHKvECAyLBuwoYuIQExwhbdWjtD6jadATdgiOh/CA==';
        const file=new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/webp'});
        bitmap=await createImageBitmap(file,{imageOrientation:'flipY',colorSpaceConversion:'none',premultiplyAlpha:'none'});
        if(world.retired)return false;
        const gl=world.gl,bytes=new Uint8Array(16);
        source=new T.Texture(bitmap);source.flipY=false;
        target=new T.WebGLRenderTarget(2,2,{depthBuffer:false});
        gl.initRenderTarget(target);
        gl.copyTextureToTexture(source,target.texture);
        gl.readRenderTargetPixels(target,0,0,2,2,bytes);
        return [12,58,173,64,252,128,34,46,129,105,11,27,81,10,115,117].every((v,i)=>bytes[i]===v);
    }catch{return false}
    finally{source?.dispose();target?.dispose();bitmap?.close()}
}
async function upload(world,key,compact,job,low,exact){
    const gl=world.gl;
    // A restored renderer can reuse the same WebGLRenderingContext. Never
    // upload pending bands from an abandoned world into that new context.
    const tick=async()=>{
        await frame();
        if(world.retired)throw Error('Retired world');
    };
    // Never send the elevation/leaf mask through a 2D canvas.
    const alpha=key==='orientale'||key==='peepal';
    if(!job||alpha){
        const useBitmap=await exact;
        let tex;
        try{tex=await loadOne(key,low,compact.anisotropy,useBitmap)}
        catch(e){
            if(!useBitmap)throw e;
            tex=await loadOne(key,low,compact.anisotropy);
        }
        if(tex.image.decode)await tex.image.decode();
        await tick();
        gl.initTexture(tex);
        return tex;
    }
    const data=await new Promise((resolve,reject)=>{
        job.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data);
        job.onerror=e=>reject(e);
        const url=new URL(pathFor((low?'lite/':'')+key+'.webp'),document.baseURI).href;
        job.postMessage({url,scalar:scalarMaps.has(key)});
    });
    const {width:w,height:h}=data;
    if(Math.max(w,h)>gl.capabilities.maxTextureSize)throw Error('Oversized map');
    const channels=scalarMaps.has(key)?1:4;
    if(data.data.byteLength!==w*h*channels)throw Error('Incorrect map stride');
    const tex=new T.DataTexture(null,w,h,compact.format);
    tex.name=key;tex.wrapS=compact.wrapS;tex.wrapT=compact.wrapT;
    tex.magFilter=compact.magFilter;tex.minFilter=compact.minFilter;
    tex.anisotropy=compact.anisotropy;
    tex.generateMipmaps=compact.generateMipmaps;tex.source.dataReady=false;tex.needsUpdate=true;
    await tick();
    gl.initTexture(tex);
    const point=vec(0,0);
    const rows=Math.max(1,Math.floor(786432/w));
    const stripe=new T.DataTexture(null,w,rows,compact.format);
    for(let y=0;y<h;y+=rows){
        await tick();
        const n=Math.min(h-y,rows);
        stripe.image.height=n;
        stripe.image.data=new Uint8Array(data.data,channels*w*y,channels*w*n);
        tex.generateMipmaps=compact.generateMipmaps&&y+n===h;
        gl.copyTextureToTexture(stripe,tex,null,point.set(0,y));
    }
    return tex;
}
// Elevation detail should never change under the lens. Keep the previous
// atlas until the camera is clear of the affected neighbourhood. This is
// usually a no-op because visitors begin on foot.
const terrainZone={district:80,delhi:140,plains:320,india:500};
const lunarMaps=new Set(['luna','relief','highlands','regolith','orientale']);
export function settle(world){
    if(!world.staged?.size||world.lens.collector)return;
    const {u,tex,staged}=world;
    const h=u.uAlt.value;
    for(const [key,next] of staged){
        if(h>.019&&h<terrainZone[key])continue;
        if(lunarMaps.has(key)&&u.uMoonRelative.value.length()<12400)continue;
        const old=tex[key];
        // The shared sky uniforms and the materials on the fountain, city and
        // house include their own references. Update both passes together.
        for(const group of [u,world.pool?.u,world.city?.uniforms,...Array.from(world.light.table.values(),m=>m.uniforms)]){
            if(group)for(const entry of Object.values(group))if(entry.value===old)entry.value=next;
        }
        tex[key]=next;
        old.dispose();
        staged.delete(key);
    }
}
export async function refine(world,requested=new Set(larger)){
    // First the textures that a visitor can see immediately from the
    // ground. Avoid occupying all network connections on a metered link.
    const order=['peepal','paving','paving-n','lime','weathering','stone',
        'stone-n','bark','bark-n','lime-n','timber','timber-n','solar','corona','fire',
        ...larger,'orientale',...lowFiles];
    const queue=[...new Set(order)].filter(key=>requested.has(key)),missing=[];
    world.staged=new Map();
    const exact=world.straightAlpha??false;
    async function worker(){
        let job=decoder();
        while(queue.length&&!world.retired){
            const key=queue.shift();
            try{
                const next=await upload(world,key,world.tex[key],job,world.quality===0,exact);
                world.staged.set(key,next);
                settle(world);
            }catch(e){
                if(world.retired)break;
                if(e?.type==='error'){job?.terminate();job=null}
                missing.push(key);console.warn('Keeping the compact map for '+key);
            }
        }
        job?.terminate();
    }
    await Promise.all([worker(),worker()]);
    return missing;
}
const planeVertex=far=>`
varying vec2 uv0;
void main(){
    uv0=uv;
    gl_Position=vec4(position.xy,${far?'1.':'0.'},1.);
}`;
export function fullscreen(uniforms,frag,defines={},far=false){
    const mat=new T.ShaderMaterial({uniforms,vertexShader:planeVertex(far),fragmentShader:frag,
        depthTest:false,depthWrite:false,defines});
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat);mesh.frustumCulled=false;
    return mesh;
}
export const shared=`
uniform float uTime, uSeconds, uFlight, uDay, uLight, uFlux, uCover, uRing, uSunRadius;
uniform vec2 uPixels;
uniform vec3 uLightDir, uObserver, uDisc;
uniform sampler2D uNoise;
const float pi=3.14159265359;
const float tau=6.28318530718;
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float pow4(float x){float q=x*x;return q*q;}
float hash12(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
}
vec3 hash32(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yxz+33.33);
    return fract((v.xxy+v.yzz)*v.zyx);
}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float rain(vec2 p){return texture2D(uNoise,p).g;}
vec3 dayTone(){return mix(vec3(.09,.205,.405),vec3(1.,.89,.715),pow(uDay,.85));}
vec3 ambientTone(){return mix(vec3(.094,.207,.512),vec3(.59,.715,.97),uDay);}
vec3 sunTone(){return mix(vec3(1.,.735,.45),vec3(1.,.85,.64),uDay);}
vec3 air(vec3 d){
    float y=sat(d.y);
    float mu=dot(d,uLightDir);
    float h=pow(1.-y,4.5);
    vec3 low=vec3(1.2,.87,.54);
    vec3 hi=vec3(.13,.37,.69);
    vec3 day=mix(hi,low,h*.86)+vec3(.47,.33,.22)*pow(sat(mu),4.);
    day+=vec3(.59,.43,.21)*exp(-6.5*y);
    day+=vec3(.76,.82,.83)*pow(sat(mu),18.);
    vec3 night=mix(vec3(.0022,.006,.016),vec3(.012,.037,.077),pow(1.-y,2.));
    night+=vec3(.44,.155,.062)*exp(-18.*abs(d.y-.017));
    return mix(night,day,uDay*uDay);
}
`;
// Lower-atmosphere optical depth along the line segment from the visible
// point to the lens. A layer of dust close to the ground and a much
// taller layer contribute to both the roofs and the spherical terrain.
export const urbanAir=`
float density(float lo,float dz,float depth){
    float k=max(.0004,dz/depth);
    return exp(-lo/depth)*(1.-exp(-k))/k;
}
vec3 streetAir(vec3 c,vec3 ray,float dist,float h,float y,float light){
    float lo=max(0.,min(y,h)),dz=abs(h-y);
    float grazing=1.-smoothstep(.063,.667,abs(ray.y));
    float dust=density(lo,dz,174.)*(.000153+.00206*grazing*grazing);
    float vapour=density(lo,dz,1480.)*.000019;
    float tau=(dust+vapour)*dist;
    float path=1.-exp(-tau);
    vec3 shade=mix(vec3(.041,.053,.116),vec3(1.18,.937,.711),sq(uDay));
    vec3 skyline=mix(shade,air(ray),smoothstep(69.,335.,dist));
    vec3 down=mix(vec3(.025,.051,.12),vec3(.704,.774,.899),sq(uDay));
    vec3 tint=mix(down,skyline,grazing);
    tint=mix(tint,vec3(.7,.76,.92)*(.035+light),smoothstep(400.,8000.,h));
    return mix(c,tint,path*.95);
}
`;
// A shared angular survey for the telescope and the light on the floor.
export const profileGLSL=`
uniform highp sampler2D uLimb;
uniform float uLunarAngle,uBeads,uEdge,uClearance,uSolarAngle,uStreamerAngle;
float altitudeAt(int i){
    vec2 t=texelFetch(uLimb,ivec2(i%3840,i/3840),0).rg;
    return (dot(t,vec2(256.,1.))*255.-32768.)*(.0005/1737.4);
}
float limb(float a){
    float k=fract((a+uLunarAngle)/tau)*23040.;
    int i=int(k)%23040;
    return mix(altitudeAt(i),altitudeAt((i+1)%23040),fract(k));
}
`;
export function target(width,height,hdr=true,depth=false){
    const t=new T.WebGLRenderTarget(width,height,{type:hdr?T.HalfFloatType:T.UnsignedByteType,
        minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:depth});
    if(depth)t.depthTexture=new T.DepthTexture(width,height,T.UnsignedIntType);
    return t;
}
export function uniformSet(tex){
    return U({
        uPixels:vec(1,1),uLightDir:V(),uTime:0,uSeconds:0,uDay:1,uLight:1,uFlux:1,uRing:0,uSunRadius:0,
        uFlight:0,uCover:0,uObserver:V(),uDisc:V(),uNoise:tex.noise,
        uSkin:tex.weathering,uToEci:new T.Matrix3(),uView:new T.Matrix3(),uEye:V(),uMoon:V(),uGaze:V(),uRight:V(),uHigh:V(),
        uMag:1,uAlt:0,uPupil:0,uSolarView:V(),uSpin:0,uCone:0,uConeEnd:V(),uExtents:new T.Vector4(),uLunarFrame:new T.Matrix3(),uOptic:0,
        uSolarPower:tex.irradiance,uCloudMap:tex.weather,uVolume:tex.clouds,uDistrict:tex.district,uPlains:tex.plains,uEarth:tex.world,uField:tex.terrain,uMoonMap:tex.luna,uReflectance:tex.regolith,uHighlands:tex.highlands,uBasin:tex.orientale,uMoonRelative:V(),uMesh:0,
        uRelief:tex.relief,uDelhi:tex.delhi,uIndia:tex.india,uCorona:tex.corona,uFire:tex.fire,uContinuum:tex.solar,
        uLimb:tex.limb,uLunarAngle:0,uSolarAngle:0,uStreamerAngle:0,uBeads:0,uClearance:0,uEdge:0,uScale:1,uLunarDisplay:V(),uFov:1,uExposure:1
    });
}
