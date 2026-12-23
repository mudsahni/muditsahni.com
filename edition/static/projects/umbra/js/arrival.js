// An opening mip level, the full light caches and the complete 3D house.
// Files in these preloaded packs are keyed by basename. The pack/index is
// produced by tools/entry.py. No request for this data from the title page.
const names=['court','world','sun'];
const opening=new Map();
export const early=name=>opening.get(name.replace(/^lite\//,''))?.url;
async function unpack(name){
    const source=await fetch('./entry/'+name+'.bin');
    if(!source.ok)throw Error('No '+name+' pack');
    const raw=source.body.pipeThrough(new DecompressionStream('gzip'));
    const bytes=new Uint8Array(await new Response(raw).arrayBuffer());
    const i=bytes.indexOf(10);
    const rows=JSON.parse(new TextDecoder().decode(bytes.subarray(0,i)));
    let start=i+1;
    const records=rows.map(([key,length,lod])=>{
        const type=key.endsWith('webp')?'image/webp':key.endsWith('png')?'image/png':'application/octet-stream';
        const data=new Blob([bytes.subarray(start,start+length)],{type});
        start+=length;
        return {data,lod,key};
    });
    if(start!==bytes.length)throw Error('Incomplete index');
    return records;
}
let bundle;
export function prefetch(){
    if(!globalThis.DecompressionStream||globalThis.UMBRA_FILES)return;
    // Start once while heavier imports are still travelling. Some browser
    // preload caches do not reuse a cross-origin fetch hint on same-origin
    // binaries, so the module itself owns the three request promises.
    bundle??=names.map(name=>unpack(name).catch(()=>null));
}
export function releaseOpening(){
    bundle=null;
    for(const {url} of opening.values())URL.revokeObjectURL(url);
    opening.clear();
}
export async function openingMaps(low,progress){
    if(globalThis.UMBRA_FILES||!globalThis.DecompressionStream)return;
    let done=0;
    try{
        prefetch();
        const packs=await Promise.all(bundle.map(async response=>{
            const rows=await response;
            if(!rows)throw Error('No opening pack');
            progress(++done/names.length);
            return rows;
        }));
        const queue=new Set();
        for(const {key,data,lod} of packs.flat()){
            opening.set(key,{url:URL.createObjectURL(data)});
            if(lod>(low?1:0))queue.add(key.split('.')[0]);
        }
        return queue;
    }catch(e){
        // Indexed assets remain available to older browsers, native file
        // builds, and visitors who encountered an incomplete response.
        releaseOpening();
    }
}
