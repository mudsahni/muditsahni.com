import * as T from './three.module.min.js';
import {shared,fullscreen,target,vec,U} from './common.js';
// Backlit haze integrates the real shadow field, with a per-pixel jittered
// step. The small radiance buffer also supplies the two diffusion scales.
const gather=shared+`
varying vec2 uv0;
uniform sampler2D uImage,uDepth,uDepthSun;
uniform mat4 uShadowMatrix;
uniform mat3 uLens;
uniform float uNear,uFar;
uniform vec2 uSmall;
void main(){
    vec2 inv=1./uPixels;
    vec3 c=vec3(0.);
    for(int i=0;i<4;i++){
        vec2 d=vec2((i%2==0?-1.:1.),i<2?-1.:1.);
        vec3 v=texture2D(uImage,uv0+d*.251/uSmall).rgb;
        c+=min(v,vec3(7.))*.25;
    }
    vec3 glow=c*smoothstep(.16,1.5,lum(c));
    float ray=0.;
    #ifdef VOLUME
    vec3 r=uLens*vec3(uv0*2.-1.,-1.);
    float d=texture2D(uDepth,uv0).x;
    float z=uNear*uFar/(uFar-d*(uFar-uNear));
    float len=min(z*length(r),22.);
    vec3 rd=normalize(r);
    vec3 start=(uShadowMatrix*vec4(uObserver,1.)).xyz*.5+.5;
    vec3 stepUV=(uShadowMatrix*vec4(rd,0.)).xyz*len*.5/float(STEPS);
    float offset=hash12(gl_FragCoord.xy);
    vec3 pos=start+stepUV*offset;
    for(int i=0;i<STEPS;i++){
        if(max(abs(pos.x-.5),abs(pos.y-.5))<.499){
            vec2 k=texture2D(uDepthSun,pos.xy).rg;
            float open=smoothstep(-.00018,.00018,k.r+k.g/255.-pos.z);
            ray+=open;
        }
        pos+=stepUV;
    }
    float angle=sat(dot(rd,uLightDir));
    ray*=len*(.0081+.037*angle*angle)/float(STEPS)*uLight;
    ray*=(1.-smoothstep(13.,28.,uObserver.y))*(1.-.52*smoothstep(7.5,14.,uObserver.y));
    #endif
    gl_FragColor=vec4(glow,ray);
}`;
const optical=shared+`
varying vec2 uv0;
uniform sampler2D uImage,uDepth,uScatter;
uniform vec2 uSmall;
uniform float uNear,uFar,uExposure,uFocus,uStop,uGrain,uOptic,uFade,uCollect;
uniform vec2 uJitter;
uniform float uPupil,uFov;
uniform vec3 uSolarView;
// The unfiltered Sun imaged through a six-bladed aperture. Angle, pupil
// visibility, resolved source width and vignetting are camera dependent.
vec3 diffraction(vec2 p){
    if(uPupil<.00002||uSolarView.z>-.22)return vec3(0.);
    vec3 v=normalize(vec3((p-.5)*uFov*vec2(uPixels.x/uPixels.y,1.),-1.));
    float rr=length(v-uSolarView);
    if(rr>.89)return vec3(0.);
    vec2 off=v.xy-uSolarView.xy;
    float phi=atan(off.y,off.x)+.321;
    float r=rr/uSunRadius;
    float gate=(1.-smoothstep(.57,.89,rr))*smoothstep(.21,.56,-uSolarView.z);
    float core=9.*exp(-max(.0,r-1.0)*.91)+.884*exp(-r*.202);
    float blades=abs(sin(phi*3.));
    float streak=exp(-blades*r*1.062);
    float b=1.26*streak*exp(-r*.086)/(1.+r*.078);
    b+=.064*exp(-abs(sin(phi*3.+pi*.5))*r*.95-r*.137);
    float edge=.334/(1.+.049*r*r);
    float striae=1.+(.11*cos(11.*phi+.76*sin(34.*phi))+.071*sin(51.*phi)+.066*sin(119.*phi))*exp(-r*.025);
    float scatter=.104/(.99+.0103*r*r)+.003/(1.+.00095*r*r);
    vec3 glow=vec3(1.,.953,.886)*core+vec3(1.,.873,.706)*(edge*striae+b);
    glow+=vec3(.93,.813,.69)*scatter*striae;
    return glow*gate*uPupil;
}

float linearZ(float x){return uNear*uFar/(uFar-x*(uFar-uNear));}
vec3 inputAt(vec2 p){return texture2D(uImage,p).rgb;}
vec3 response(vec3 x){
    // Soft shoulder and a warm paper-white point. A small amount of
    // luminance preservation keeps highly exposed colours from bleaching.
    vec3 c=vec3(1.0,.985,.956)*x;
    return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
}
void main(){
    vec2 inv=1./uPixels;
    vec2 p=uv0;
    vec3 col=inputAt(p);
    float z=linearZ(texture2D(uDepth,p).x);
    #ifdef NEAR
    float edge=0.;
    float ao=0.;
    float n=0.;
    // Screen contact darkening, two depth scales. The surface gradient
    // removes self-occlusion of tilted relief and floors.
    // Derivatives must include the sky-side helper fragments along foliage.
    vec2 slope=vec2(dFdx(z),dFdy(z));
    if(z<46.){
        slope=clamp(slope,vec2(-.022*z),vec2(.022*z));
        float rnd=hash12(floor(gl_FragCoord.xy))*.72;
        float radius=clamp(0.059*uPixels.y/(.3+z),3.,42.);
        for(int i=0;i<OCC;i++){
            float t=float(i)+rnd;
            float ang=t*2.39996+uJitter.x;
            vec2 delta=vec2(cos(ang),sin(ang))*(1.1+radius*(t/float(OCC)));
            float q=linearZ(texture2D(uDepth,p+delta*inv).x);
            float dz=z-q+dot(delta,slope);
            float weight=smoothstep(.002*z+.001,.023*z+.004,dz)*(1.-smoothstep(.08,.58,dz));
            ao+=weight;
        }
        col*=1.-.61*ao/float(OCC);
    }
    // Focus is in real scene metres. A sensor-space circle of confusion
    // drives a highlight-preserving gather, disabled in normal exploration.
    if(uStop>.0001){
        float rad=min(.024,abs(1.-uFocus/max(.03,z))*uStop);
        if(rad*uPixels.y>.74){
            vec3 sum=col;
            float amount=1.;
            for(int i=0;i<BOKEH;i++){
                float angle=(float(i)+.2)*2.39996+uJitter.y;
                vec2 delta=vec2(cos(angle),sin(angle))*sqrt((float(i)+.5)/float(BOKEH));
                vec2 uv=p+delta*rad*vec2(uPixels.y/uPixels.x,1.);
                vec3 sampleCol=inputAt(uv);
                float sd=linearZ(texture2D(uDepth,uv).x);
                float w=mix(.035,1.,smoothstep(.14,.56,sd/z));
                w*=1.+clamp(lum(sampleCol),0.,3.)*.15;
                amount+=w;sum+=sampleCol*w;
            }
            col=mix(col,sum/amount,smoothstep(.74,1.6,rad*uPixels.y));
        }
    }
    #endif
    vec4 soft=texture2D(uScatter,p)*.13;
    for(int i=0;i<12;i++){
        float t=(float(i)+.5)/12.;
        float phi=2.399963*float(i);
        vec2 direction=vec2(cos(phi),sin(phi));
        vec2 b=direction*(1.05+18.*t*t)*vec2(uPixels.y/uPixels.x,1.)*.0011;
        soft+=texture2D(uScatter,p+b)*.0725;
    }
    #ifdef NEAR
    float veil=(soft.a*.79+texture2D(uScatter,p).a*.21)*(1.-uOptic);
    col=col*exp(-veil*.75)+vec3(1.,.662,.316)*veil;
    col+=soft.rgb*vec3(.069,.052,.042);
    col=mix(col,vec3(lum(col)),.113);
    vec3 curve=mix(vec3(.868,.959,1.031),vec3(1.026,.989,.948),smoothstep(.035,.54,lum(col)));
    col*=curve;
    #else
    col+=soft.rgb*vec3(.049,.048,.048);
    #endif
    #ifdef NEAR
    // Allow the eye to find detail in the courtyard at twilight.
    col*=1.+.49*(1.-smoothstep(.006,.33,uDay))*(1.-uOptic);
    #endif
    col+=diffraction(p);
    vec3 c=response(max(vec3(0.),col*uExposure));
    c=mix(vec3(lum(c)),c,1.025);
    c=pow(max(vec3(0.),c),vec3(.454545));
    vec2 v=2.*uv0-1.;
    c*=1.-.101*dot(v,v);
    #ifdef NEAR
    float levels=lum(c);
    float a=smoothstep(.22,.84,uDay)*(1.-smoothstep(12.,35.,uObserver.y));
    c=mix(c,vec3(.013,.028,.037)+c*(.824+.257*smoothstep(.16,.57,levels)),a);
    #endif
    vec3 tone=mix(vec3(.003,.008,.015),vec3(1.,.995,.98),c);
    float grain=hash12(gl_FragCoord.xy+mod(floor(uTime*24.),993.)*13.47)-.5;
    tone+=grain*uGrain*(.18+.82*sqrt(clamp(lum(c),0.,1.)));
    tone=max(tone,vec3(0.))*uFade;
    if(uCollect>0.)tone=pow(tone,vec3(2.2))*uCollect;
    gl_FragColor=vec4(tone,1.);
}
`;
export class Lens{
    constructor(gl,u,quality){
        this.gl=gl;
        this.hdr=gl.extensions.has('EXT_color_buffer_float');
        this.frame=target(4,4,this.hdr,true);
        this.frame.samples=quality>=2?4:quality>0?2:0;
        const uniforms={...u,...U({uImage:this.frame.texture,uDepth:this.frame.depthTexture,
            uFocus:1,uStop:0,uNear:0,uFar:1,uGrain:.027,uFade:1,uCollect:0,uJitter:vec(0,0),uLens:new T.Matrix3(),uSmall:vec(1,1),uScatter:null})};
        this.u=uniforms;
        this.scatter=target(4,4,this.hdr,false);
        this.step=quality===0?5:quality===1?3:2;
        this.blur=fullscreen(uniforms,gather,{STEPS:1});
        this.fog=fullscreen(uniforms,gather,{STEPS:[8,20,42][quality],VOLUME:1});
        this.final=fullscreen(uniforms,optical,{OCC:1,BOKEH:1});
        this.ground=fullscreen(uniforms,optical,{NEAR:1,OCC:[5,10,20][quality],BOKEH:[9,20,44][quality]});
        this.camera=new T.Camera();
    }
    clearSky(x,y){
        // Only on a tap. Test a 3×3 footprint in the actual resolved depth
        // buffer, including leaf alpha cut-outs and the roof silhouettes.
        const gl=this.gl;
        if(!this.test){
            this.tap=target(1,1,false);
            this.test=fullscreen({...this.u,...U({uPoint:vec(0,0)})},`
                uniform highp sampler2D uDepth;
                uniform vec2 uPoint,uPixels;
                void main(){
                    float open=0.;
                    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)
                        open+=step(.9999993,texture2D(uDepth,uPoint+vec2(i,j)/uPixels).r);
                    gl_FragColor=vec4(open/9.,0.,0.,1.);
                }`);
            this.value=new Uint8Array(4);
        }
        this.test.material.uniforms.uPoint.value.set(x,1-y);
        const was=gl.getRenderTarget();
        gl.setRenderTarget(this.tap);
        gl.render(this.test,this.camera);
        gl.readRenderTargetPixels(this.tap,0,0,1,1,this.value);
        gl.setRenderTarget(was);
        return this.value[0]>=79;
    }
    start(w,h){
        this.frame.setSize(w,h);
        this.gl.setRenderTarget(this.frame);
        this.gl.clear();
    }
    finish(cam,pose,near){
        const u=this.u;
        u.uNear.value=cam.near;u.uFar.value=cam.far;
        u.uFocus.value=pose.focus??2;
        u.uStop.value=pose.stop??0;
        u.uExposure.value=pose.exposure??1;
        u.uGrain.value=pose.grain??.027;
        u.uFade.value=pose.fade??1;
        const w=Math.ceil(this.frame.width/this.step),h=Math.ceil(this.frame.height/this.step);
        this.scatter.setSize(w,h);u.uSmall.value.set(w,h);
        u.uLens.value.setFromMatrix4(cam.matrixWorld);
        const f=Math.tan(cam.fov*Math.PI/360);
        const m=cam.projectionMatrix.elements;
        u.uLens.value.multiply(new T.Matrix3().set(f*cam.aspect,0,-f*cam.aspect*m[8],0,f,-f*m[9],0,0,1));
        this.gl.setRenderTarget(this.scatter);
        this.gl.render(near&&u.uDepthSun&&cam.position.y<28?this.fog:this.blur,this.camera);
        u.uScatter.value=this.scatter.texture;
        this.gl.setRenderTarget(this.collector??null);
        this.gl.render(near?this.ground:this.final,this.camera);
    }
}
