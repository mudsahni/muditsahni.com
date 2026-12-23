// A view through the open doors. The outside of the haveli sits just
// behind the gallery wall, so an actual extension would break the house
// footprint. Intersect a local room beyond the threshold in the door's
// own coordinates. The view slides with the eye, including in the pool.
export const innerRoom=`
varying vec2 vUv;
varying vec3 vWorld,vN,vShade;
uniform sampler2D uLattice,uWood;
float band(float t,float r){
    float w=max(fwidth(t)*.51,.001);
    return 1.-smoothstep(r-w,r+w,abs(t));
}
void main(){
    vec3 v=normalize(vWorld-uObserver);
    vec3 right=vec3(vN.z,0.,-vN.x);
    vec3 d=vec3(dot(v,right),v.y,max(.0001,-dot(v,vN)));
    vec3 p=vec3((vUv.x-.5)*1.44,vUv.y*2.43,0.);
    vec3 edge=vec3(d.x>0.?1.62:-1.62,d.y>0.?3.25:0.,4.3);
    vec3 test=(edge-p)/(d+vec3(.000001));
    float t=min(min(test.x,test.y),test.z);
    vec3 wall=p+t*d;
    bool back=t==test.z;
    bool floorOrTop=t==test.y;
    vec2 st=floorOrTop?wall.xz:vec2(back?wall.x:wall.z,wall.y);
    vec2 light=st-vec2(.39,1.58);
    vec3 reflected=vec3(.95,.52,.29);
    float grain=.64+1.15*rain(st*.76)+.22*rain(st*2.8);
    vec3 col=vec3(.036,.019,.011)*grain;
    float soft=max(0.,1.-.23*length(wall-vec3(.39,1.64,4.2)));
    col*=.41+1.64*soft*soft;
    if(floorOrTop){
        vec2 floorUV=fract(st*1.41);
        col*=.69+.31*smoothstep(.0,.018,min(floorUV.x,floorUV.y));
        vec2 sh=vec2(wall.x-.39-(.19+.11*uLight)*(wall.z-4.3),(.64+.19*uLight)*(4.3-wall.z)-1.58);
        float beam=band(sh.x,.59)*band(sh.y,.851);
        float pierce=texture2D(uLattice,sh*vec2(3.42,3.56)).a;
        float shaft=beam*(1.-.72*pierce)*(1.-.88*band(sh.x,.032))*(1.-.86*band(sh.y-.405,.027));
        col+=.22*reflected*shaft*uLight*grain;
        col*=.49+.51*smoothstep(.0,.34,abs(wall.z-2.67));
        if(wall.y>2.)col*=.41;
    }else{
        float trim=band(wall.y-.71,.021)+band(wall.y-.04,.061);
        col*=.65+.35*smoothstep(.02,.52,wall.y)-trim*.46;
        col*=.65+.35*smoothstep(0.,.33,min(4.3-wall.z+(back?1.:0.),3.25-wall.y));
        if(back){
            float sill=band(light.x,.712)*band(light.y,.963);
            float glass=band(light.x,.585)*band(light.y,.843)*(1.-band(light.x,.027));
            float screen=texture2D(uLattice,light*vec2(3.42,3.56)).a;
            float crossbar=band(light.y-.405,.026);
            vec3 bright=mix(vec3(.53,.34,.213),vec3(.76,.74,.625),.5+.53*light.y);
            float gaps=mix(1.,.07,smoothstep(.11,.71,screen));
            col=mix(col,vec3(.012,.006,.003),sill);
            col+=bright*glass*gaps*(1.-crossbar);
            col+=reflected*band(light.x,.764)*band(light.y+.865,.035)*.087;
        }
    }
    // A dark bench on the far wall, a cushion, a printed curtain much
    // nearer the door. Different planes give parallax as the visitor walks.
    if(wall.z>2.67){
        vec2 b=(p+d*(2.67/d.z)).xy;
        float plank=band(b.y-.429,.06)*band(b.x+.32,.957);
        float legs=band(abs(b.x+.32)-.838,.053)*band(b.y-.21,.215);
        float cover=.546+.009*sin(b.x*2.58)+.005*sin(b.x*24.);
        float pad=band(b.x+.32,.92)*band(b.y-cover,.074);
        vec3 weave=texture2D(uWood,b*vec2(.57,2.32)).rgb;
        col=mix(col,weave*vec3(.022,.014,.008),clamp(plank+legs,.0,1.));
        vec3 cushion=(weave+.3)*vec3(.128,.039,.014);
        cushion*=.24+smoothstep(-.01,.067,b.y-cover)+.4*band(b.y-cover,.007);
        col=mix(col,cushion,pad);
        vec2 bolster=(b-vec2(-.771,.687))/vec2(.354,.131);
        float r=length(bolster);
        col=mix(col,vec3(.189,.121,.079)*(.7+.6*bolster.y)*(.47+weave),1.-smoothstep(.9,1.07,r));
    }
    if(wall.z>.62){
        vec2 b=(p+d*(.62/d.z)).xy;
        float side=sign(vShade.r-vShade.b);
        float edgeOfCloth=b.x*side-(.28+.11*cos(1.98*b.y+.59));
        float fold=.5+.5*sin(edgeOfCloth*47.+.23*sin(b.y*4.));
        float fabric=step(0.,edgeOfCloth)*smoothstep(.07,.11,b.y);
        vec3 thread=texture2D(uWood,b*vec2(1.32,.27)).rgb;
        vec3 cloth=vShade*(.074+.1*fold)*thread;
        cloth+=band(edgeOfCloth-.026,.009)*vec3(.149,.067,.019);
        col=mix(col,cloth,fabric);
    }
    col*=.42+.58*smoothstep(.0,.34,min(vUv.x,1.-vUv.x));
    vec3 oil=vec3(.039,.01,.003)*(.62+soft)*(1.1-.65*uDay);
    gl_FragColor=vec4(col*dayTone()*uDay+oil*sqrt(max(col.r,.0)),1.);
}
`;
