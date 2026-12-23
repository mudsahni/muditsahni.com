/**
 * Returning to a rail from a freely chosen position can pass through a
 * staircase or a pillar. Search a bit-packed clearance grid derived from
 * the rendered meshes, pull the route taut and round the visible corners.
 * GPU and numerical astronomy have no dependency on this computation.
 */
import {V,clamp,mix} from './astronomy.js';
import {pathFor} from './common.js';
const width=144,slab=width*160,count=slab*112,N=count/8;
const cache=new WeakMap();
let cells;
const fields={},stride=72*80,offset=[0];
for(let v=0;v<27;v++)offset.push(((v/9|0)-1)*stride+((v/3|0)%3-1)*72+v%3-1);
const samplePoint=i=>V((i%72-36)/4,(i/stride|0)/4,((i/72|0)%80-40)/4);
export function setPassages(input){
    cells=new Uint8Array(input);
    let at=N*2;
    // Coarse direction fields are solved offline, compressed in runs of
    // identical steps. The fine grid tests the actual line of sight.
    for(const name of ['study','lift','terrace','sky','door']){
        const data=fields[name]=new Uint8Array(count>>3);
        let end=0;
        while(end<data.length&&at<cells.length){
            const raw=cells[at++],span=raw<224?1+(raw>>5):8+cells[at++];
            data.fill(raw&31,end,end+span);end+=span;
        }
        if(end!==data.length)throw Error('Invalid directions for '+name);
    }
    if(at!==cells.length)throw Error('Invalid clearance volume');
}
export async function loadPassages(){
    const r=await fetch(pathFor('passages.bin'));
    if(!r.ok)throw Error('Missing clearance volume');
    setPassages(await r.arrayBuffer());
}
const key=(x,y,z)=>x+width*z+slab*y;
const index=p=>key(Math.round(p.x*8)+72,Math.round(p.y*8),Math.round(p.z*8)+80);
const point=i=>V((i%width-72)/8,(i/slab|0)/8,((i/width|0)%160-80)/8);
const free=(i,clear=0)=>cells[clear+(i>>3)]&(1<<(i&7));
export const room=p=>!cells||!!free(index(p));
function visible(a,b,clear=0){
    const d=a.distanceTo(b),n=Math.ceil(d*21);
    for(let j=0;j<=n;j++){
        const t=n?j/n:0;
        const i=key(Math.round(mix(a.x,b.x,t)*8)+72,Math.round(mix(a.y,b.y,t)*8),Math.round(mix(a.z,b.z,t)*8)+80);
        if(!free(i,clear))return false;
    }
    return true;
}
function route(start,goal,id){
    if(visible(start,goal,N))return [start,goal];
    // The tree clearing is a straight, unobstructed continuation of the
    // floor study gate. Reuse that route when departing from inside a gallery.
    const field=fields[id==='leaves'?'study':id];
    const home=Math.round(start.x*4)+36+stride*Math.round(start.y*4)+72*(Math.round(start.z*4)+40);
    let i=-1,best=1.e9;
    for(let r=1;r<=6&&i<0;r++){
        for(let x=-r;x<=r;x++)for(let z=-r;z<=r;z++)for(let y=-r;y<=r;y++){
            const j=home+x+72*z+stride*y;
            if(!field[j])continue;
            const p=samplePoint(j),d=p.distanceToSquared(start);
            if(d>=best||(room(start)&&!visible(start,p)))continue;
            best=d;i=j;
        }
    }
    if(i<0)return [start,goal];
    const pts=[start];
    while(pts.length<200&&field[i]){
        pts.push(samplePoint(i));
        if(field[i]===14)break;
        i+=offset[field[i]];
    }
    pts.push(goal);
    const simple=[start];
    for(let j=0;j<pts.length-1;){
        let k=pts.length-1;
        const margin=free(index(pts[j]),N)?N:0;
        while(k>j+1&&!visible(pts[j],pts[k],margin))k--;
        simple.push(pts[k]);j=k;
    }
    return simple;
}
function rounded(points){
    const path=[points[0]];
    const add=p=>{if(path.at(-1).distanceToSquared(p)>1.e-10)path.push(p)};
    for(let i=1;i<points.length-1;i++){
        const a=points[i-1],b=points[i],c=points[i+1];
        const u=a.distanceTo(b),v=b.distanceTo(c);
        let radius=Math.min(.92,.47*u,.47*v);
        if(radius<.005){add(b);continue}
        let bends=[];
        for(let attempt=0;attempt<5;attempt++,radius*=.5){
            const p=b.clone().lerp(a,radius/u),q=b.clone().lerp(c,radius/v);
            bends=[];
            for(let j=0;j<=9;j++){
                const t=j/9;
                bends.push(p.clone().lerp(b,t).lerp(b.clone().lerp(q,t),t));
            }
            if(bends.every(room))break;
        }
        bends.forEach(add);
    }
    add(points.at(-1));
    const arc=[0];
    for(let j=1;j<path.length;j++)arc.push(arc[j-1]+path[j].distanceTo(path[j-1]));
    return t=>{
        const distance=arc.at(-1)*clamp(t);
        for(let i=1;i<arc.length;i++)if(distance<=arc[i])
            return path[i-1].clone().lerp(path[i],(distance-arc[i-1])/(arc[i]-arc[i-1]));
        return path.at(-1).clone();
    };
}
export function pickup(w,at,t,id){
    const p=V(w.x,w.y,w.z);
    if(!cells)return p.lerp(at,t);
    let item=cache.get(w);
    if(!item||item.start.distanceToSquared(p)>1.e-12){
        item={start:p,paths:{}};cache.set(w,item);
    }
    const curve=item.paths[id]??=rounded(route(p,at,id));
    return curve(t);
}
