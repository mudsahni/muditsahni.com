/** Clip large batches with a second, smaller index or instance stream. Keep
 * original order for coplanar edges. Shadow and mirror cameras always see
 * the entire mesh. Each visible material still costs a single draw call.
 */
import * as T from './three.module.min.js';

function chunks(g,city){
    const ids=g.index.array,xyz=g.attributes.position.array;
    const n=city?g.instanceCount:ids.length/3;
    const result=[],box=new T.Box3(),q=new T.Vector3();
    const {block,structureData,toneAttr,flex}=g.attributes;
    const coarse=city?24:6,min=city?1:17,max=city?24:192;
    // Spatially coherent faces are emitted together during construction.
    // Subdivide long ranges of indices until the associated boxes are tight.
    function add(a,b){
        if(b-a<=max){
            box.makeEmpty();
            let margin=.012;
            if(city){
                for(let i=a;i<b;i++){
                    const x=block.getX(i),z=block.getY(i);
                    const r=.5*Math.hypot(block.getZ(i),block.getW(i))+.36;
                    const y=toneAttr.getW(i),h=structureData.getY(i);
                    box.expandByPoint(q.set(x-r,Math.min(-.2,y-.2),z-r));
                    box.expandByPoint(q.set(x+r,y+h+.28,z+r));
                }
            }else{
                for(let k=a*3;k<b*3;k++){
                    const j=ids[k];
                    box.expandByPoint(q.fromArray(xyz,j*3));
                    if(flex)margin=Math.max(margin,.05+.3*Math.abs(flex.getX(j)));
                }
            }
            box.expandByScalar(margin);
            const {x,y,z}=box.getSize(q);
            if(b-a<=min||Math.max(x,z,city?0:y)<coarse){
                result.push({a,b,box:box.clone(),on:false});return;
            }
        }
        const mid=(a+b)>>1;
        add(a,mid);add(mid,b);
    }
    add(0,n);
    return result;
}
function record(mesh){
    const g=mesh.geometry,city=g.isInstancedBufferGeometry;
    if(!g?.index||!g.attributes.position||city&&!g.attributes.block)return null;
    if(g.index.count*(city?g.instanceCount:1)<9300)return null;
    const ranges=chunks(g,city),streams=[];
    const reduced=city?new T.InstancedBufferGeometry():new T.BufferGeometry();
    function bind(src,set,step){
        const dst=city?new T.InstancedBufferAttribute(new Float32Array(src.array.length),src.itemSize)
            :new T.BufferAttribute(new src.array.constructor(src.array.length),src.itemSize);
        dst.setUsage(T.DynamicDrawUsage);
        streams.push({src:src.array,dst,step});set(dst);
    }
    for(const [name,a] of Object.entries(g.attributes)){
        if(a.isInstancedBufferAttribute)bind(a,d=>reduced.setAttribute(name,d),a.itemSize);
        else reduced.setAttribute(name,a);
    }
    if(city)reduced.setIndex(g.index);
    else bind(g.index,d=>reduced.setIndex(d),3);
    if(!g.boundingSphere)g.computeBoundingSphere();
    reduced.boundingSphere=g.boundingSphere;
    let active=g;
    return {
        bytes:streams.reduce((total,s)=>total+s.src.byteLength,0),
        update(clip){
            let size=0,dirty=false;
            for(const range of ranges){
                const on=clip.intersectsBox(range.box);
                if(on!==range.on){range.on=on;dirty=true}
                if(on)size+=range.b-range.a;
            }
            if(!dirty&&size)return;
            if(size>.92*(city?g.instanceCount:g.index.count/3)){active=g;return}
            if(city)reduced.instanceCount=size;
            else reduced.setDrawRange(0,size*3);
            active=reduced;
            if(!size)return;
            for(const {src,dst,step} of streams){
                let last=-1,end=0,j=0;
                for(const {on,a,b} of ranges){
                    if(!on)continue;
                    if(last!==-1&&end!==a){
                        dst.array.set(src.subarray(step*last,step*end),step*j);
                        j+=end-last;last=a;
                    }
                    if(last===-1)last=a;
                    end=b;
                }
                dst.array.set(src.subarray(step*last,step*end),step*j);
                dst.clearUpdateRanges();dst.addUpdateRange(0,size*step);dst.needsUpdate=true;
            }
        },
        use(){mesh.geometry=active},
        reset(){mesh.geometry=g}
    };
}
export class Partition{
    constructor(groups){
        this.records=[];this.prev=new T.Matrix4();this.matrix=new T.Matrix4();
        this.clip=new T.Frustum();
        for(const group of groups)group.traverse(m=>{
            if(!m.isMesh)return;
            const r=record(m);
            if(r)this.records.push(r);
        });
    }
    get bytes(){return this.records.reduce((n,r)=>n+r.bytes,0)}
    use(cam){
        this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
        if(!this.prev.equals(this.matrix)){
            this.prev.copy(this.matrix);
            this.clip.setFromProjectionMatrix(this.matrix);
            for(const record of this.records)record.update(this.clip);
        }
        for(const record of this.records)record.use();
    }
    reset(){for(const record of this.records)record.reset()}
}

