/** A transmission map at the scale of a fraction of a millimetre. The
 * network between the larger, drawn veins is evaluated only on these two
 * leaves and only when it would be resolved. Distances in mm. */
export const tissue=`
#ifdef APERTURE
// F2 - F1 of a perturbed mosaic. The three outputs are the distance
// to a boundary, relative cell density, and distance to the centre.
vec3 meshwork(vec2 x){
    vec2 grid=floor(x),f=x-grid;
    float nearest=10.,next=10.,density=.0;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 n=vec2(float(i),float(j));
        vec3 spot=hash32(n+grid);
        vec2 d=n-f+.077+.846*spot.xy;
        float r=dot(d,d);
        next=min(next,max(r,nearest));
        density=r<nearest?spot.z:density;
        nearest=min(nearest,r);
    }
    float centre=sqrt(nearest);
    return vec3(sqrt(next)-centre,density,centre);
}
vec3 cuticle(vec3 ink,vec2 uv,vec3 aperture){
    vec2 x=(uv-vec2(.375,.55))*vec2(202.,278.);
    float pixel=max(length(dFdx(x)),length(dFdy(x)));
    float footprint=1.-smoothstep(.13,.44,pixel);
    float shape=length(aperture);
    if(shape<.79)discard;
    if(footprint<=.0)return ink;
    // Three octaves of corrugation. Vein endings and one small tear
    // interrupt the contour of the opening. Keep the clear radius within
    // a few hundredths of a millimetre of the nominal pupil radius.
    vec3 warp=texture2D(uNoise,x*.105+.577).rgb-.5;
    vec3 pulp=texture2D(uNoise,x*.773-.51).rgb-.5;
    vec3 wax=texture2D(uSkin,x*.452+.37).rgb-.5;
    vec2 p=x+.093*warp.rg+.027*pulp.gr+.009*wax.rb;
    vec3 net=meshwork(mat2(1.47,-.51,.39,2.413)*p+31.);
    float vein=exp(-net.x*21.)*(1.-smoothstep(.024,.19,pixel));
    vec3 cell=meshwork(mat2(16.3,5.7,-2.1,22.6)*p+1.23);
    float fine=1.-smoothstep(.005,.034,pixel);
    float star=(exp(-cell.x*8.)-.16)*.34+.27*(cell.y-.5)+.09*(cell.z-.42);
    float chip=.041*sin(8.1*x.x+x.y*1.43+.7)+.016*cos(12.*x.y-x.x*31.7)
        +.107*warp.g+.112*pulp.r+.042*wax.g+.023*vein+.022*star*fine;
    float r=shape-1.+chip;
    if(r<0.)discard;
    float pith=clamp(.92+.12*(net.y-.5)+.85*warp.g+.59*pulp.r+.24*wax.g+.085*net.z+star*fine,.45,1.44);
    vec3 result=ink*vec3(.625,.741,.513)*pith;
    result+=vec3(.123,.125,.018)*vein;
    // The dry margin transmits more amber and less green. A narrow
    // vitreous edge catches sunlight from the opposite face.
    float inner=r+.32*warp.r+.234*pulp.g-.086*vein+.137*wax.r;
    vec3 heal=vec3(.53,.388,.076)*pith;
    vec3 torn=vec3(.284,.129,.026)*(.87+.63*star*fine+1.4*wax.r+1.23*pulp.g);
    result=mix(mix(torn,heal,smoothstep(.041,.187,inner)),result,smoothstep(.121,.407,inner));
    result+=vec3(.36,.255,.104)*exp(-r*51.)*(.62+.54*star+.35*vein);
    return mix(ink,result,footprint);
}
#endif
`;
