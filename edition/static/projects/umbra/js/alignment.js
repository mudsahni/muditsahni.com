// The public link can carry a clock and a lunar orbit. Five round-trip
// decimal numbers in a fragment, with the same bounds as the controls.
// It contains no location, picture, user identifier or browser state.
export function alignment(model,t){
    return '#sky='+[model.distance,model.dy,model.dx,model.tilt,t].join(',');
}
export function readSky(hash){
    if(!hash?.startsWith('#sky=')||hash.length>138)return null;
    const raw=hash.slice(5).split(',');
    if(raw.length!==5||raw.some(v=>!/^[-]?[0-9]+(?:\.[0-9]+)?(?:e-?[0-9]{1,3})?$/.test(v)))return null;
    const [distance,dy,dx,tilt,t]=raw.map(Number);
    if(distance<352000||distance>412000||Math.abs(dx)>5400||Math.abs(dy)>5400||
        Math.abs(tilt)>6||Math.abs(t)>6300)return null;
    return {model:{distance,dx,dy,tilt},t};
}

