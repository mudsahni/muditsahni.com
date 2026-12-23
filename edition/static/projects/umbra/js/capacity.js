import * as T from './three.module.min.js';
import {target,fullscreen,U} from './common.js';

// A few WebGL drivers emulate multisampling in software. Asking the API
// whether it supports a sample count tells us nothing about its speed.
// Time a small patch of overlapping microtriangles with the same half-float
// colour and depth resolve as the courtyard, discarding the shader build.
export function drawBudget(gl){
    const tile=target(416,246,gl.extensions.has('EXT_color_buffer_float'),true);
    tile.samples=2;
    const sample=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
    const read=new Uint8Array(4);
    const camera=new T.Camera();
    const pattern=new T.BufferGeometry();
    const vertices=128*80*6*4;
    pattern.setAttribute('position',new T.BufferAttribute(new Uint8Array(vertices*3),3));
    const shader=new T.ShaderMaterial({
        vertexShader:`
            varying vec2 st;
            void main(){
                int tile=gl_VertexID/6,i=gl_VertexID%6;
                vec2 p=vec2(tile%128,(tile/128)%80);
                vec2 a=vec2(i==1||i==2||i==4,i==2||i==4||i==5);
                st=(p+a)/vec2(128.,80.);
                gl_Position=vec4(st*2.-1.,.8-.5*float(tile/(128*80)),1.);
            }`,
        fragmentShader:`
            varying vec2 st;
            void main(){
                float f=dot(st,st);
                   if(f<.11)discard;
                   vec3 p=vec3(1.);
                   for(int i=0;i<8;i++)p=sin(p*2.0)+mix(vec3(.122),vec3(.33),st.x);
                   f+=.25*p.y;
                gl_FragColor=vec4(st,sqrt(max(.001,1.-.5*f)),1.);
            }`,side:T.DoubleSide
    });
    const patternMesh=new T.Mesh(pattern,shader);
    patternMesh.frustumCulled=false;
    const resolve=fullscreen(U({source:tile.texture}),'uniform sampler2D source;void main(){gl_FragColor=texture2D(source,vec2(.5));}');
    function measure(){
        const start=performance.now();
        gl.setRenderTarget(tile);gl.clear();
        // Separate submissions matter. One large triangle set fails to
        // expose drivers with a steep resolve cost between draws.
        for(let i=0;i<9;i++)gl.render(patternMesh,camera);
        gl.setRenderTarget(sample);gl.render(resolve,camera);
        gl.readRenderTargetPixels(sample,0,0,1,1,read);
        return performance.now()-start;
    }
    try{
        measure();
        const time=measure();
        return time>22?Math.min(time,measure()):time;
    }finally{
        gl.setRenderTarget(null);
        pattern.dispose();shader.dispose();tile.dispose();sample.dispose();
        resolve.geometry.dispose();resolve.material.dispose();
    }
}
