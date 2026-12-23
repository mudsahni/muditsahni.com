// Unpack opaque, full-size geographic layers off the render thread. Keep
// all height bytes intact and perform the vertical flip exactly once.
self.onmessage=async ({data:{url,scalar}})=>{
    try{
        const response=await fetch(url,{priority:'low'});
        if(!response.ok)throw Error('Missing layer');
        const image=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none'});
        const {width,height}=image;
        const canvas=new OffscreenCanvas(width,height);
        const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
        ctx.setTransform(1,0,0,-1,0,height);
        ctx.drawImage(image,0,0);image.close();
        const pixels=ctx.getImageData(0,0,width,height).data;
        let data=pixels.buffer;
        canvas.width=canvas.height=1;
        if(scalar){
            const red=new Uint8Array(width*height);
            for(let i=0;i<red.length;i++)red[i]=pixels[4*i];
            data=red.buffer;
        }
        self.postMessage({width,height,data},[data]);
    }catch(e){self.postMessage({error:String(e)})}
};
