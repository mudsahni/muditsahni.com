import * as T from './three.module.min.js';
import {shared,fullscreen,profileGLSL,urbanAir} from './common.js';
import {glare} from './valleys.js';
import {V,S,north,sun,displayMoon,RM,R,measure,local,angleFromEast,frame,cross,unit,overlap,DEG,clamp,mix,smooth} from './astronomy.js';

// Camera-space sphere intersections avoid the depth precision loss of drawing
// centimetres and astronomical units into one depth buffer. All geometry of
// the shadow is evaluated in physical km, including in the compressed view.
const fragment=shared+urbanAir+`
varying vec2 uv0;
uniform mat3 uToEci,uView,uLunarFrame;
uniform vec3 uEye,uMoon,uMoonRelative,uGaze,uRight,uHigh,uLunarDisplay;
uniform float uPupil,uMesh,uAlt,uSpin,uMag,uOptic,uScale,uFov,uCone;
uniform vec3 uConeEnd;
uniform vec4 uExtents;
uniform highp sampler3D uVolume;
uniform sampler2D uDistrict,uPlains,uCloudMap,uEarth,uField,uDelhi,uIndia,uMoonMap,uRelief,uCorona,uFire,uContinuum;
const float re=6371., rm=1737.4, rs=695700.;
const vec3 sol=vec3(0.,.3729877826,.9278362539)*151900000.;
vec2 globe(vec3 v){
    return vec2(atan(v.x,v.z)/tau,asin(clamp(v.y,-1.,1.))/pi)+.5;
}
uniform highp sampler2D uSolarPower;
float readPower(ivec2 p){
    // Explicit interpolation prevents precision loss when the low byte wraps.
    return dot(texelFetch(uSolarPower,p,0).rg,vec2(256.,1.))/257.;
}
float directPower(vec3 pt){
    vec3 toMoon=uMoon-pt,toSun=sol-pt;
    float a=asin(rs/length(toSun));
    float r=asin(rm/length(toMoon))/a;
    float d=length(normalize(toMoon)-normalize(toSun));
    if(d>2.125*a)return 1.;
    d=2.*asin(.5*d)/a;
    if(d>=1.+r)return 1.;
    if(d<=r-1.)return 0.;
    float polar=sign(r-1.)*sqrt(abs(r-1.)/.12);
    vec2 coord=clamp(vec2(sqrt(d/2.125),.5+.5*polar),0.,1.)*vec2(640.,160.);
    ivec2 p=min(ivec2(coord),ivec2(639,159));
    vec2 u=coord-vec2(p);
    return mix(mix(readPower(p),readPower(p+ivec2(1,0)),u.x),
               mix(readPower(p+ivec2(0,1)),readPower(p+ivec2(1,1)),u.x),u.y);
}
${profileGLSL}
vec4 softArc(int x){
    vec4 v=vec4(texelFetch(uLimb,ivec2(x,6),0).rg,texelFetch(uLimb,ivec2(x,7),0).rg);
    return v*v/256.;
}
vec4 glints(float a){
    float idx=fract((a+uLunarAngle)/tau)*3840.+1./12.-.5;
    int i=int(floor(idx)+3840.)%3840;
    return mix(softArc(i),softArc((i+1)%3840),fract(idx));
}
// All angles in units of the local photospheric radius. Magnetic detail is
// sampled in log radius, preserving fine threads during long telephoto pushes.
vec3 solar(vec3 d,vec3 back,vec3 disc,float skyView){
    float v=dot(d,uGaze);
    if(v<.4)return back;
    vec2 xy=vec2(dot(d,uRight),dot(d,uHigh))/(uMag*uSunRadius);
    float r=length(xy);
    float a=atan(xy.y,xy.x);
    float pixel=max(.00014,uFov/uPixels.y/(uMag*uSunRadius));
    vec2 off=xy-disc.xy;
    float l=length(off);
    float al=atan(off.y,off.x);
    float relief=limb(al);
    float sub=l-disc.z*(1.+relief);
    float gap=uClearance;
    float filterAmt=uOptic;
    float total=1.-smoothstep(.0004,.0135,gap);
    // Far from the Sun only a gentle aureole is visible.
    float seen=1.-uCover;
    float scatter=pow(sat(seen),.42);
    float local=1.-smoothstep(13.0,103.,uAlt);
    float source=1.-local;
    float rad=length(d-uGaze);
    vec3 warm=vec3(1.,.72,.39);
    float gleam=(.020/(.0105+1.6*rad)+3.*exp(-rad*33.))*(1.-smoothstep(.078,.85,rad));
    back+=warm*gleam*scatter*(1.-filterAmt)*(.88*local+.16*source*uPupil);
    if(r>8. && l>disc.z+pixel)return back;
    float mask=smoothstep(-.6*pixel,.6*pixel,sub);
    float disk=1.-smoothstep(1.-.64*pixel,1.+.64*pixel,r);
    vec2 uv=vec2((a+uStreamerAngle)/tau+.5,1.-sat(log(max(r,1.))/log(7.)));
    // Differentiate the polar chart analytically across longitude zero.
    vec2 tangent=vec2(-xy.y,xy.x)/(tau*max(.01,r*r));
    vec2 gx=vec2(dot(tangent,dFdx(xy)),dFdx(uv.y));
    vec2 gy=vec2(dot(tangent,dFdy(xy)),dFdy(uv.y));
    float rays=5.*pow(textureGrad(uCorona,uv,gx,gy).r,1.92308);
    float rr=max(r,1.);
    float glow=.123*rays/pow(rr,2.05)+.153/pow(rr,6.)+.44*exp(-max(0.,rr-1.025)*13.);
    glow*=1.-smoothstep(5.1,7.,r);
    // Wrap one 16,128-column survey into four texture bands.
    float quarter=fract((a+uSolarAngle)/tau+.5)*4.;
    float ht=(r-1.)*2000.;
    vec2 polar=vec2((32.+fract(quarter)*4032.)/4096.,
                    1.-(floor(quarter)*288.+16.+clamp(ht,0.,256.))/1152.);
    float amp=textureGrad(uFire,polar,vec2(gx.x*3.9375,-dFdx(ht)/1152.),
                          vec2(gy.x*3.9375,-dFdy(ht)/1152.)).r;
    float h=amp*amp*1.8*(1.-smoothstep(1.114,1.125,r));
    // In the very tight shot, pull exposure down to keep the points of
    // sunlight separate and make the low chromosphere legible. A wide
    // telescope remains exposed for the white-light corona.
    float shortLens=filterAmt*(1.-smoothstep(.0056,.0101,uFov));
    float snapshot=shortLens*(1.-smoothstep(.004,.013,abs(gap)));
    vec3 corona=vec3(.86,.929,1.)*glow*1.15*mix(1.,.029,snapshot);
    float ruby=1.-exp(-mix(14.28,3.4,snapshot)*h-.14*exp(-abs(r-1.0028)*453.));
    vec3 hydrogen=mix(vec3(2.13,.039,.117),vec3(2.35,.047,.32),snapshot);
    corona=mix(corona,hydrogen,ruby);
    corona+=vec3(1.37,.063,.138)*h;
    // A telescope uses a second exposure for the photosphere, then opens
    // to the K-corona. A small amount of local veil remains at contact.
    float ring=exp(-max(0.,r-1.)*4.);
    float arcGlow=exp(-max(0.,r-1.)*2.-max(0.,-sub)*3.8);
    vec3 outside=back+corona*(total+.00016);
    outside+=vec3(1.,.52,.19)*(.0037*arcGlow+.0008*ring)*filterAmt*scatter;
    // Photospheric limb darkening and solar granulation.
    float intensity=.40+.6*sqrt(max(0.,1.-r*r));
    float co=cos(uSolarAngle),si=sin(uSolarAngle);
    float gran=texture2D(uContinuum,mat2(co,si,-si,co)*xy*.5+.5).r;
    float photosphere=pow(max(.013,gran*1.371),1.85);
    vec3 sunColor=mix(mix(vec3(1.,.8,.45),vec3(1.,.504,.133),filterAmt),vec3(1.,.92,.73),total);
    float beam=mix(mix(15.,1.38,filterAmt),41.,total);
    vec3 surface=sunColor*beam*intensity*photosphere;
    surface*=mix(vec3(1.),vec3(1.,.766+.234*intensity,.56+.44*intensity),filterAmt*(1.-total));
    // Visibility of the dark silhouette increases as the glare collapses.
    vec3 black=vec3(.00037,.00056,.0008);
    if(filterAmt>.25&&l<disc.z&&total>.41){
        vec2 uvL=off/disc.z;
        vec3 N=uRight*uvL.x+uHigh*uvL.y-uGaze*sqrt(max(0.,1.-dot(uvL,uvL)));
        float shine=texture2D(uMoonMap,globe(uLunarFrame*N)).g;
        black+=vec3(.00253,.00279,.00308)*shine*shine*filterAmt*total;
    }
    vec3 lunar=mix(back*(.72-.52*filterAmt),black,max(total,filterAmt));
    // At grazing contact an unresolved arc contributes its actual width.
    // Multiplying two antialiased discs alone would leave a false bright line.
    float sunlight=mask*disk;
    float opening=length(xy/max(.00002,r)-disc.xy)-disc.z*(1.+relief);
    if(uEdge>0.){
        float b=dot(disc.xy,off/max(.00002,l));
        float w=sqrt(max(0.,1.-dot(disc.xy,disc.xy)+b*b))-b-disc.z*(1.+relief);
        opening=mix(opening,w,uEdge);
        if(gap<=0.&&disc.z>1.)sunlight=0.;
    }
    if(abs(r-1.)<pixel*1.6)sunlight=min(sunlight,sat(opening/pixel));
    vec3 color=mix(lunar,outside,mask)+sunlight*(surface-outside);
    color+=vec3(.98,.89,.70)*exp(-abs(sub)*235.)*total*.12*(1.-.9*snapshot);
    // Contact sparkle originates at the last exposed arc. Local valleys in
    // the measured limb break that arc up into Baily's beads.
    if(gap<.07&&gap>-.012&&disc.z>1.){
        vec2 axis=normalize(-disc.xy+vec2(1.e-7));
        if(uBeads>0.&&abs(r-1.)<.42){
            // Light from the measured openings, convolved with a four-scale
            // optical point-spread function. No light is added after closure.
            vec4 width=vec4(.00403,.0106,.03353,.08426);
            vec4 q=(r-1.)/width;
            vec4 support=exp(-.5*q*q)/width;
            vec4 flux=glints(al);
            float scatter=dot(support*flux,vec4(52.,19.,12.,7.));
            color+=uBeads*vec3(1.,.877,.724)*scatter*mix(1.,.63,snapshot);
        }
        float chromo=exp(-abs(r-1.002)*140.)*smoothstep(-.0028,.001,opening);
        color+=vec3(.23,.006,.039)*chromo*mask*(1.-smoothstep(.003,.0058,gap));
        vec2 d1=xy-axis;
        float dist=length(d1);
        float peak=exp(-sq((gap-.006)/.0086))*smoothstep(.0004,.0051,gap);
        float g=16.*exp(-dist*22.)+.74*exp(-dist*4.9);
        g+=exp(-abs(d1.y-.19*d1.x)*133.-abs(d1.x)*6.)*2.7;
        g+=exp(-abs(d1.x+.19*d1.y)*123.-abs(d1.y)*7.9)*1.67;
        color+=vec3(1.,.932,.84)*peak*g*(1.-.993*snapshot);
    }
    return color;
}
vec3 starsAndSun(vec3 ray,vec3 local){
    float entering=1.-exp(-pow(max(0.,uAlt)*.051,1.74));
    vec3 night=vec3(.00021,.0004,.00077);
    vec3 airRay=local;
    airRay.y+=sqrt(max(0.,2.*uAlt/re));
    vec3 back=mix(air(airRay),night,entering);
    back=mix(back,mix(vec3(.00052,.00087,.00148),airRay.y*vec3(.0036,.0072,.014),uRing),uOptic);
    return solar(ray,back,uDisc,1.-entering);
}
// Cancellation-resistant front root, taking the camera altitude separately.
float hitEarth(float height,float prod){
    float c=(uAlt-height)*(2.*re+uAlt+height);
    float d=prod*prod-c;
    if(d<=0.)return -1.;
    if(c<0.)return -prod+sqrt(d);
    if(prod>=0.)return -1.;
    return c/(-prod+sqrt(d));
}
vec2 coords(vec3 n){
    vec2 uv=globe(n);
    uv.x=fract(uv.x-uSpin/tau);
    return uv;
}
// The two columns follow a one-pixel step to the right and upward.
// Differentiate the sphere intersection, then longitude and latitude.
// Near the tangent the differential grows without bound. Limit it at
// the scale of a finite pixel crossing the silhouette.
mat2x3 differential(vec3 n,vec3 ray,float dist,mat2x3 rays){
    float mu=max(0.,-dot(ray,n));
    float pixel=dist*uFov/(uPixels.y*re);
    float denom=max(.00001,sqrt(mu*mu+.36*pixel));
    return dist*(rays+outerProduct(ray,vec2(dot(n,rays[0]),dot(n,rays[1]))/denom));
}
mat2 chartGrad(vec3 n,mat2x3 dp,float radius){
    float lat=max(.000001,length(n.xz));
    vec3 east=vec3(n.z,0.,-n.x)/lat;
    vec3 north=cross(n,east);
    return transpose(mat2x3(east/(tau*lat*radius),north/(pi*radius)))*dp;
}
mat2 rescale(mat2 g,vec2 f){return mat2(g[0]*f,g[1]*f);}
vec4 sampleMap(sampler2D map,vec2 p,mat2 g){return textureGrad(map,p,g[0],g[1]);}
float detail(vec2 p,mat2 g){
    vec3 a=sampleMap(uNoise,p,g).rgb;
    vec3 b=sampleMap(uNoise,p*5.23+.071,g*5.23).rgb;
    return (.43*a.x+.34*a.y+.23*a.z+.15*(b.x+b.y+b.z))/1.45;
}
float regionalClouds(vec2 uv,mat2 grad){
    mat2 gp=rescale(grad,vec2(.88*360.,180.));
    // One texture unit, two footprints. Global Blue Marble weather and
    // a July VIIRS insert over South Asia share a common geographic frame.
    vec2 offset=(uv-.5)*vec2(360.,180.)-vec2(77.232,28.655);
    vec2 p=offset*vec2(.88,1.);
    vec2 q=(offset+vec2(18.732,19.655))/vec2(36.,31.5);
    float dist=length(p);
    vec2 edge=min(q,1.-q);
    float coverage=smoothstep(.038,.208,min(edge.x,edge.y));
    float g=sampleMap(uCloudMap,vec2(uv.x,(7.+4.*clamp(uv.y,.012,.988))/11.),rescale(grad,vec2(1.,4./11.))).r;
    float layer=sampleMap(uCloudMap,vec2(q.x,7.*q.y/11.),rescale(grad,vec2(10.,40./11.))).r;
    // Add sub-grid cellular edges and depth to broad bands of cloud.
    vec3 macro=sampleMap(uNoise,p*.61+vec2(.37,.49),gp*.61).rgb-.5;
    vec2 st=p+macro.rg*.052;
    vec3 small=sampleMap(uNoise,st*4.251+.55,gp*4.251).rgb-.5;
    float e=.28*macro.r+.31*macro.b+.25*small.g+.32*small.r;
    float f=mix(g,layer,coverage);
    f+=e*(1.34-.68*coverage)*sqrt(max(0.,4.*f*(1.-f)));
    if(dist<4.6){
        // Keep the opening over the observer, feathering its edges into
        // the observed cells so a deck does not obscure the entire city.
        float shape=detail(p*.35+vec2(.66,.39),gp*.35);
        float clusters=detail(p*2.7+vec2(.37,.937),gp*2.7);
        float field=(shape+clusters*.73+.25*detail(p*10.,gp*10.)-.89)*3.0;
        field*=smoothstep(.011,.072,dist);
        float transition=smoothstep(.78,4.5,dist+.28*macro.x);
        f=mix(sat(field),f,transition);
    }
    return sat(f);
}
vec3 planet(vec3 ray,float dist,mat2x3 rays){
    vec3 pt=uEye+dist*ray;
    vec3 n=normalize(pt);
    mat2x3 dp=differential(n,ray,dist,rays);
    mat2 grad=chartGrad(n,dp,re);
    mat2 deg=rescale(grad,vec2(360.,180.));
    vec2 uv=coords(n);
    vec2 ll=(uv-.5)*vec2(360.,180.);
    vec2 local=ll-vec2(77.232,28.655);
    float L=length(local*vec2(.88,1.));
    vec3 toSun=normalize(sol-pt);
    float mu=dot(toSun,n);
    vec3 col=sampleMap(uEarth,uv,grad).rgb;
    vec3 fld=sampleMap(uField,uv,grad).rgb;
    float ocean=smoothstep(.14,.85,fld.b);
    float city=1.-smoothstep(.74,.99,max(abs(local.x/.175),abs(local.y/.23)));
    vec2 indiaUV=(ll-vec2(55.,10.))/vec2(45.,34.);
    float regional=1.-smoothstep(.39,.5,max(abs(indiaUV.x-.5),abs(indiaUV.y-.5)));
    col=mix(col,sampleMap(uIndia,indiaUV,rescale(deg,1./vec2(45.,34.))).rgb,regional);
    vec2 plains=local/vec2(1.75,1.34);
    float extent=max(abs(plains.x),abs(plains.y));
    mat2 gs=rescale(deg,1./vec2(1.75,1.34));
    float edgeWarp=(sampleMap(uNoise,plains*.072,gs*.072).x-.5)*.092;
    float mosaic=1.-smoothstep(.226,.484,extent+edgeWarp);
    if(L<1.33){
        vec3 fields=sampleMap(uPlains,plains+.5,gs).rgb;
        col=mix(col,fields,mosaic);
    }
    vec3 dwell=vec3(0.);
    if(L<.6){
        vec2 cityUV=vec2(.5)+local/vec2(.35,.46);
        vec3 satmap=sampleMap(uDelhi,cityUV,rescale(deg,1./vec2(.35,.46))).rgb;
        col=mix(col,satmap,city);
        vec3 closePos=uObserver+transpose(uToEci)*ray*dist*1000.;
        vec2 nearUv=closePos.xz/vec2(5000.,-5000.);
        float mask=1.-smoothstep(.108,.48,length(nearUv));
        mask*=1.-smoothstep(3.,9.,uAlt);
        mat2x3 here=transpose(uToEci)*dp;
        mat2 gn=rescale(mat2(here[0].xz,here[1].xz),vec2(.2,-.2));
        vec3 town=sampleMap(uDistrict,nearUv+.5,gn).rgb;
        // A non-repeating high-frequency residual follows the satellite
        // colours once individual roofs fall below pixel resolution.
        vec2 variation=sampleMap(uNoise,nearUv*.12,gn*.12).rg-.5;
        vec2 street=mat2(.84,.61,-.61,.84)*nearUv+variation*.019;
        mat2 gt=mat2(.84,.61,-.61,.84)*gn;
        vec3 blocks=sampleMap(uDistrict,street+.71,gt).rgb;
        vec3 high=sampleMap(uDistrict,street*2.37+.19,gt*2.37).rgb;
        float inhabited=smoothstep(-.059,.08,satmap.r-satmap.g)*smoothstep(.169,.52,satmap.r);
        float fabric=(1.-smoothstep(.133,.227,L))*(1.-smoothstep(21.,78.,uAlt));
        float residual=clamp(lum(blocks)+.75*lum(high)-.761,-.264,.343);
        col*=1.+fabric*residual*mix(.36,.81,inhabited);
        col=mix(col,town*.92,mask);
        float pattern=sampleMap(uNoise,local*2.4,deg*2.4).r;
        col*=1.+(pattern-.5)*fabric*.27;
        float dusk=1.-smoothstep(.0,.32,uDay);
        // Small windows in irregular courtyards. Their intensity falls
        // with projected area once the respective windows are subpixel.
        vec2 meter=closePos.xz;
        vec2 cells=mat2(.885,.465,-.465,.885)*meter/18.;
        vec3 star=hash32(floor(cells));
        vec2 offset=(fract(cells)-.16-.68*star.xy)*18.;
        float size2=1.21+sq(dist*uFov*485./uPixels.y);
        float r2=dot(offset,offset);
        float frac=1.-smoothstep(4.,22.,size2);
        float core=exp(-r2/size2)/size2*frac;
        float gleam=exp(-r2/(size2+6.25))*.16/(size2+6.25);
        float lamps=(core+gleam)*smoothstep(.638,.972,star.z);
        float quarter=sampleMap(uNoise,nearUv*1.94,gn*1.94).r;
        float feature=1.-.72*smoothstep(.36,.61,lum(town));
        float activity=(.45+.55*inhabited)*feature*(.47+.81*quarter);
        dwell=mix(vec3(1.,.479,.123),vec3(.641,.785,1.),smoothstep(.786,.87,star.x));
        dwell*=dusk*fabric*activity*lamps*1.07;
    }
    col*=col;
    col=mix(col,vec3(.0075,.032,.066)*(.55+.8*col.b),ocean);
    float light=smoothstep(-.13,.13,mu);
    float sunlit=pow(sat(mu),.67);
    if(uAlt>44.&&fld.r>.002&&ocean<.44){
        // GEBCO heights, centimetres are immaterial at this scale. At
        // grazing incidence the first derivatives reveal elevated ridges.
        vec2 duv=vec2(.00024414,.00048828);
        float hx=sampleMap(uField,uv+vec2(duv.x,0.),grad).r-sampleMap(uField,uv-vec2(duv.x,0.),grad).r;
        float hy=sampleMap(uField,uv+vec2(0.,duv.y),grad).r-sampleMap(uField,uv-vec2(0.,duv.y),grad).r;
        vec3 east=normalize(cross(vec3(0.,1.,0.),n));
        vec3 north=cross(n,east);
        vec3 face=normalize(n-1.39*(east*hx+north*hy));
        float hill=clamp(dot(face-n,toSun),-.40,.26);
        sunlit+=hill*light*smoothstep(44.,140.,uAlt);
    }
    float spec=pow(sat(dot(reflect(ray,n),toSun)),98.)*.32*ocean;
    // Shared extended-source visibility, with a mild exposure response.
    float power=directPower(pt);
    vec3 lights=vec3(1.18,.56,.17)*pow(fld.g,1.426);
    // In the lower atmosphere the eye is adapted to the ground. A
    // spaceborne view also includes the bright side of the penumbra.
    float orbit=smoothstep(190.,670.,uAlt);
    float stray=mix(.023,.0016,orbit);
    vec3 land=(col*(.19*light+1.12*sunlit)+vec3(spec))*mix(stray,1.,power);
    float core=1.-smoothstep(.002,.19,power);
    float localFill=core*(1.-smoothstep(18.,290.,uAlt));
    land=land*mix(vec3(1.),vec3(.664,1.19,2.13),localFill);
    land+=lights*(.00037+.99963*(1.-light)+.0029*localFill)+mix(.0021,.00035,orbit)*col+dwell;
    land+=vec3(.006,.026,.076)*col*localFill+vec3(.035,.048,.087)*col*(1.-light);
    // A distinct spherical weather shell. The projected cloud shadows fall
    // on the surface several kilometres below.
    float cloudDist=hitEarth(6.2,dot(uEye,ray));
    vec3 weatherPoint=uEye+max(0.,cloudDist)*ray;
    vec3 cloudNormal=normalize(weatherPoint);
    vec2 cloudUV=coords(cloudNormal);
    mat2 skyGrad=chartGrad(cloudNormal,differential(cloudNormal,ray,cloudDist,rays),re+6.2);
    float cov=regionalClouds(cloudUV,skyGrad);
    // Approximate the illumination of cloud faces by looking a few km
    // towards the Sun. The interval grows with the pixel footprint.
    float span=clamp(4.4+dist*uFov*.74/uPixels.y,4.4,26.);
    vec2 offsetSky=coords(normalize(weatherPoint+span*toSun));
    float slope=regionalClouds(offsetSky,skyGrad)-cov;
    float reach=max(smoothstep(14.,41.,uAlt),smoothstep(17.,38.,dist));
    float below=smoothstep(7.3,10.,uAlt)*reach;
    float ca=smoothstep(.07,.93,cov);
    float sh=regionalClouds(coords(normalize(pt+toSun*6.2/max(.22,mu))),grad);
    if(uAlt<41.&&dist<38.){
        vec2 onGround=(uObserver.xz*.001+(transpose(uToEci)*ray).xz*dist);
        vec2 at=onGround+uLightDir.xz*(4.52/max(uLightDir.y,.11));
        float nearby=smoothstep(.61,1.91,length(onGround));
        float depth=textureLod(uVolume,vec3(at/18.+vec2(.46,.50),.035),.45).g;
        sh=mix((1.-depth)*nearby,sh,reach);
    }
    land*=1.-.48*sh*light;
    float atHeight=below>0.?directPower(weatherPoint):power;
    vec3 clouds=vec3(.89,.93,1.)*(.08*light+.88*sunlit)*mix(stray,1.,atHeight);
    clouds*=max(.29,.65+.61*cov-.67*slope);
    land=mix(land,clouds+vec3(.00237,.00368,.0067)*(1.-light),ca*below);
    float edge=1.-sat(dot(-ray,n));
    float depth=1.-exp(-.023*dist);
    float haze=(.092+.66*pow(edge,3.8))*depth;
    float twilight=mix(.19,.019,orbit);
    vec3 atm=vec3(.31,.598,1.)*haze*mix(twilight,1.,power)*light;
    atm+=vec3(.016,.085,.29)*pow(edge,14.)*light;
    vec3 result=land*exp(-haze*1.21)+atm;
    result*=1.+.624*orbit*(1.-smoothstep(1380.,4870.,uAlt))*light;
    if(uAlt<52.){
        vec3 localRay=normalize(transpose(uToEci)*ray);
        vec3 streets=streetAir(result,localRay,dist*1000.,uAlt*1000.,0.,power);
        float depth=exp(-uAlt*.046)*(1.-exp(-.075*dist));
        vec3 tint=mix(air(localRay),vec3(.7,.76,.92)*(.035+power),smoothstep(.4,8.,uAlt));
        vec3 higher=mix(result,tint,.39*depth*(1.-smoothstep(33.,52.,uAlt)));
        float scale=max(smoothstep(1.1,4.7,uAlt),smoothstep(3.9,8.7,dist)*smoothstep(.58,1.88,uAlt));
        result=mix(streets,higher,scale);
    }
    return result;
}
// High apparent sizes switch to a topographic mesh. Small images use the
// same tangent basis and photometry with a global normal map here.
vec3 lunar(vec3 ray,vec3 n,vec3 nt,vec2 uv,vec2 gx,vec2 gy){
    vec3 col=textureGrad(uMoonMap,uv,gx,gy).rgb;
    vec3 data=textureGrad(uRelief,uv,gx,gy).rgb;
    vec3 dx=normalize(cross(vec3(0.,1.,0.),nt)),dy=cross(nt,dx);
    vec2 s=(data.rg-.5)*1.226;
    vec3 star=normalize(sol-uMoon);
    float incidence=dot(n,star);
    float crest=1.;
    vec3 bump=normalize(transpose(uLunarFrame)*(nt+s.x*dx+s.y*dy));
    float mu=dot(bump,star);
    float grazing=smoothstep(-.077,.083,incidence);
    float view=max(.001,dot(bump,-ray));
    float phase=dot(-ray,star);
    float glow=.002+.009*max(0.,dot(n,-normalize(uMoon)));
    // A weighted Lommel-Seeliger / diffuse lunar surface.
    float value=grazing*(.73*max(mu,0.)/(max(mu,0.)+view)+.43*max(mu,0.));
    float tint=.653+.14*phase+.02*pow(sat(phase),16.);
    col=clamp((col-.687)*1.21+.595,.14,1.);
    col=mix(col,vec3(lum(col)),.42);
    return (col*col)*vec3(1.017,1.,.963)*(1.91*value*tint*crest+glow);
}
vec3 cones(vec3 ray,vec3 back,float opaque){
    vec3 rod=uConeEnd-uLunarDisplay;
    float span=length(rod);
    vec3 axis=rod/span;
    vec3 from=uEye-uLunarDisplay;
    float cosine=dot(axis,ray),den=1.-cosine*cosine;
    if(den<.014)return back;
    float depth=(dot(axis,from)*cosine-dot(from,ray))/den;
    vec3 position=from+depth*ray;
    float h=dot(position,axis);
    float rho=length(position-h*axis);
    float z=h/span;
    float di=mix(uExtents.x,uExtents.z,z);
    float radPen=mix(uExtents.y,uExtents.w,z);
    float pixel=max(.16,depth*uFov/uPixels.y);
    float w=pixel*.86;
    float pen=1.-smoothstep(radPen-w,radPen+w,rho);
    float um=1.-smoothstep(abs(di)-w,abs(di)+w,rho);
    float visible=step(.0,depth)*step(depth,opaque+.44*pixel);
    float incoming=smoothstep(-1.38,-.18,z);
    vec3 touch=uLunarDisplay+position;
    float ax=dot(touch,axis);
    float closest=length(touch-ax*axis);
    float entry=sqrt(max(0.,re*re-closest*closest));
    float occluded=smoothstep(-2.*pixel,pixel,ax+entry)*(1.-smoothstep(re-pixel,re+pixel,closest));
    float stop=(1.-occluded)*(1.-smoothstep(1.04,1.212,z));
    float strength=uCone*visible*incoming*stop*smoothstep(.014,.11,den);
    vec3 umber=di>0.?vec3(.88,.416,.195):vec3(.31,.642,.83);
    vec3 gold=vec3(1.,.735,.418);
    vec3 fog=(.014+.008*z)*gold*pen;
    fog+=umber*.032*um;
    float outer=abs(rho-radPen)/w;
    float inner=abs(rho-abs(di))/w;
    float penLine=.34*exp(-outer*1.8)+.027*exp(-outer*.41);
    float umLine=.57*exp(-inner*1.91)+.024*exp(-inner*.34);
    float f=smoothstep(-.06,.024,z);
    vec3 rays=gold*penLine+mix(gold,umber,f)*umLine;
    // Incident rays not intercepted by the lunar limb terminate there.
    for(int i=-2;i<3;i++){
        float r=abs(float(i))*.32*rm;
        float dist=abs(rho-r)/w;
        rays+=gold*(.044*exp(-dist*2.1))*(1.-smoothstep(-1800.,-1450.,h));
    }
    return back*mix(1.,.77,strength*um*f)+strength*(rays+f*fog);
}
// Geometric traversal through a bounded cumulus field. Optical depth along
// a typical incident ray is stored beside each voxel. The high-frequency
// phase is independent of the width of the steps, to suppress banding.
vec3 traverseCloud(vec3 colour,vec3 local){
    float slope=local.y;
    if(abs(slope)<.00005)return colour;
    float floorT=(2.65-uObserver.y*.001)/slope;
    float ceilT=(7.65-uObserver.y*.001)/slope;
    float first=max(0.,min(floorT,ceilT)),last=min(40.,max(floorT,ceilT));
    if(last<=first)return colour;
    float band=smoothstep(.077,2.14,uAlt)*(1.-smoothstep(14.,41.,uAlt));
    vec3 origin=uObserver*.001;
    vec3 light=uLightDir;
    float albedo=uDay*uDay;
    float a=clamp(dot(local,light),-1.,1.);
    float rim=pow(sat(a),13.);
    vec3 top=mix(vec3(.036,.058,.097),vec3(1.38,1.32,1.15),albedo);
    vec3 base=mix(vec3(.004,.010,.019),vec3(.099,.163,.245),albedo);
    float dt=(last-first)/float(CLOUD_STEPS);
    float delay=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+.22*hash12(gl_FragCoord.xy));
    vec3 delta=dt*local;
    vec3 pt=origin+local*(first+dt*delay);
    float flux=1.;
    vec3 L=vec3(0.);
    float phase=.835+.184*a*a+.94*rim;
    float drift=mod(uTime,7200.)*.000163;
    for(int i=0;i<CLOUD_STEPS;i++){
        float h=(pt.y-2.65)*.2;
        vec2 st=pt.xz/18.+vec2(.46-drift,.50+.47*drift);
        vec2 warp=textureLod(uNoise,pt.xz*.0071,1.4).rg-.5;
        st+=warp*(.018+.045*min(1.,length(pt.xz)*.124));
        vec3 turb=textureLod(uNoise,pt.xz*.092+pt.y*vec2(.0216,-.037),1.08).rgb-.5;
        st+=turb.xy*.031;
        h+=.074*turb.z;
        float km=first+(float(i)+.5)*dt;
        float mip=clamp(log2(km*uFov/uPixels.y*7.),0.,2.);
        vec2 medium=textureLod(uVolume,vec3(st,h),mip).rg;
        if(medium.r>.001){
            vec3 p=pt*vec3(1.019,1.79,.94);
            float high=textureLod(uVolume,vec3(p.xz*.49,.27+.06*sin(p.y)),mip).x;
            float detail=textureLod(uNoise,pt.xz*.155+pt.y*vec2(.126,.047),mip).r;
            float scrim=textureLod(uNoise,st*14.-.073*pt.y,mip).b;
            float density=sat(1.36*medium.r-.38-.242*high+.67*(detail-.50)+.57*(scrim-.48));
            float reach=1.-smoothstep(17.,38.,km);
            float hole=smoothstep(.94,1.79,length(pt.xz-uLightDir.xz*pt.y/uLightDir.y));
            float D=density*reach*hole*4.57;
            float thru=exp(-D*dt);
            float sun=pow(medium.g,.76);
            vec3 radiant=base*(.565+.48*h)+top*(.052+sun*phase*(.873-.425*density)*(.886+.31*scrim));
            radiant=mix(radiant,top*vec3(.62,.70,.87),1.-exp(-km*.012));
            L+=flux*(1.-thru)*radiant;
            flux*=thru;
            if(flux<.009)break;
        }
        pt+=delta;
    }
    return mix(colour,L+flux*colour,band);
}
void main(){
    vec2 p=uv0*2.-1.;
    vec3 ray=normalize(uView*vec3(p,-1.));
    mat2x3 rays=mat2x3(dFdx(ray),dFdy(ray));
    vec3 local=transpose(uToEci)*ray;
    float prod=dot(uEye,ray);
    float e=hitEarth(0.,prod);
    vec3 to=uMoonRelative;
    float tc=dot(ray,to);
    vec3 diff=to-tc*ray;
    float path=length(diff);
    float mh=rm;
    float edge=path-rm;
    if(tc>0.&&abs(edge)<16.){
        float el=texture2DLodEXT(uRelief,globe(uLunarFrame*(-normalize(diff))),1.).b;
        mh+=(el-.5)*22.47;
    }
    float lunarDist=tc-sqrt(max(0.,mh*mh-path*path));
    bool seesMoon=lunarDist>0.&&path<mh&&(e<0.||e>lunarDist);
    // Take the derivatives in a uniform branch. Extend the lunar chart to
    // the closest point on rays that just miss the limb, so every 2×2 quad
    // has a well-defined footprint, even where it straddles empty sky.
    bool sphere=uAlt>25.&&uMesh<.5;
    vec3 normal,nt;
    vec2 uv,gx,gy;
    if(sphere){
        normal=normalize((lunarDist-tc)*ray-diff);
        nt=uLunarFrame*normal;
        uv=globe(nt);
        gx=clamp(dFdx(uv),vec2(-.006),vec2(.006));
        gy=clamp(dFdy(uv),vec2(-.006),vec2(.006));
    }
    vec3 result;
    if(seesMoon&&sphere){
        result=lunar(ray,normal,nt,uv,gx,gy);
    }else if(e>0.){
        result=planet(ray,e,rays);
    }else{
        result=starsAndSun(ray,local);
    }
    // A narrow sunlit limb can be much thinner than one sample. Preserve
    // some of its energy across neighbouring pixels in a wide shot.
    if(tc>0.&&uMesh<.5&&uAlt>300.&&(e<0.||e>tc)){
        float pixel=tc*uFov/uPixels.y;
        if(abs(edge)<pixel*1.8){
            vec3 edgeNormal=-normalize(diff);
            float extent=max(.0,dot(edgeNormal,normalize(sol-uMoon))-rm/tc);
            float spread=exp(-sq(edge/max(.01,pixel*.68)));
            float width=sq(extent)*rm*.5;
            result+=vec3(.159,.148,.131)*spread*sat(width/pixel)*smoothstep(1.6,9.,pixel);
        }
    }
    // Match the tangent radiance on both sides of the geometric horizon.
    // Two scale heights represent the dense lower atmosphere and blue limb.
    if((!seesMoon||uMesh>.5)&&uAlt>3.&&prod<0.){
        // Stable even many lunar radii away. The near-tangent branch uses
        // the (short) perpendicular vector directly.
        vec3 tangent=uEye-ray*prod;
        float h=length(tangent)-re;
        if(h<126.&&h>-32.){
            float sunward=dot(normalize(tangent),normalize(sol));
            float day=smoothstep(-.17,.109,sunward);
            float sunlit=directPower(tangent);
            float density=exp(-max(0.,h)/9.5);
            float mist=exp(-max(0.,h)/4.05);
            vec3 sea=vec3(.238,.398,.633)*mist+vec3(.049,.203,.53)*density;
            sea*=.45+.55*sunlit;
            sea+=vec3(.039,.125,.276)*(exp(-max(0.,h)/16.3)-mist);
            sea+=vec3(1.145,.258,.061)*mist*exp(-sq((sunward+.032)*14.));
            float passing=smoothstep(125.,417.,uAlt)*(1.-smoothstep(1380.,4870.,uAlt));
            sea+=passing*sunlit*(1.37*sea+.433*vec3(.84,.91,1.)*mist);
            vec3 tangentColour=sea*day;
            float amt=smoothstep(-24.,-.142,h)*smoothstep(3.,29.,uAlt);
            if(h>0.)tangentColour+=result*(1.-mist);
            result=mix(result,tangentColour,amt);
        }
    }
    if(uAlt<41.&&uAlt>.077)result=traverseCloud(result,local);
    if(uCone>0.0001){
        float opaque=seesMoon?lunarDist:(e>0.?e:1.e8);
        result=cones(ray,result,opaque);
    }
    gl_FragColor=vec4(max(result,vec3(0.)),1.);
}
`.replaceAll('texture2DLodEXT','textureLod');

export function cosmos(uniforms,quality){
    const sky=fullscreen(uniforms,fragment,{CLOUD_STEPS:[14,28,55][quality]},quality<2);
    sky.renderOrder=-999;return sky;
}
const referenceRight=cross(S,frame().Y);
const referenceUp=cross(referenceRight,S);
export function setSky(u,cam,sim,pose){
    const {earth:e,M}=sim;
    const loc=new T.Matrix4().makeRotationFromQuaternion(e.Q);
    u.uToEci.value.setFromMatrix4(loc);
    const f=2*Math.tan(cam.fov*DEG*.5);
    u.uFov.value=f;
    const mat=new T.Matrix4().makeRotationFromQuaternion(cam.quaternion);
    mat.scale(V(f*.5*cam.aspect,f*.5,1));
    const p=cam.projectionMatrix.elements;
    if(p[8]||p[9]){
        const m=mat.elements;
        for(let k=0;k<3;k++)m[8+k]-=m[k]*p[8]+m[4+k]*p[9];
    }
    u.uView.value.setFromMatrix4(loc.multiply(mat));
    const eye=cam.position.clone().multiplyScalar(.001).applyQuaternion(e.Q).add(e.origin);
    u.uEye.value.copy(eye);
    u.uAlt.value=Math.max(0,eye.length()-R);
    u.uSpin.value=sim.rotation;
    u.uScale.value=pose.scale??1;
    u.uLunarDisplay.value.copy(displayMoon(M,u.uScale.value));
    u.uMoon.value.copy(M);
    u.uMoonRelative.value.copy(u.uLunarDisplay.value).sub(eye);
    u.uCone.value=pose.rays??0;
    u.uConeEnd.value.copy(sim.cone.centre);
    u.uExtents.value.set(RM/Math.cos(sim.cone.ci),RM/Math.cos(sim.cone.co),sim.cone.innerRadius,sim.cone.outerRadius);
    const front=M.clone().normalize().negate();
    const ex=cross(V(0,1,0),front),ey=cross(front,ex);
    u.uLunarFrame.value.setFromMatrix4(new T.Matrix4().makeBasis(ex,ey,front)).transpose();
    const sight=measure(eye,u.uLunarDisplay.value);
    const dir=sight.a;
    const right=cross(dir,e.Y), up=cross(right,dir);
    u.uRight.value.copy(right);
    u.uHigh.value.copy(up);
    u.uGaze.value.copy(dir);
    const delta=sight.b.clone().addScaledVector(sight.a,-sight.a.dot(sight.b)).normalize().multiplyScalar(sight.d);
    if(u.uAlt.value<.025){
        u.uDisc.value.set(sim.x,sim.y,sim.r);
        u.uRing.value=sim.event;u.uCover.value=sim.obscured;
    }else{
        u.uDisc.value.set(delta.dot(right),delta.dot(up),sight.r);
        u.uCover.value=sight.obscured;u.uRing.value=1-smooth(.00008,.014,sight.d+1-sight.r);
    }
    const event=u.uAlt.value<.025?sim:local(sight,u.uLunarDisplay.value);
    u.uCover.value=event.obscured;
    u.uLunarAngle.value=event===sim?sim.angle:angleFromEast(u.uLunarDisplay.value,dir,right);
    // Both observatory images have the same roll. Treat solar north as
    // celestial north, ignoring the pole angle of the actual image date.
    u.uSolarAngle.value=Math.atan2(right.dot(north),-right.x);
    u.uStreamerAngle.value=Math.atan2(right.dot(referenceUp),right.dot(referenceRight));
    u.uClearance.value=event.gap;
    u.uEdge.value=event.profile?.amount??0;
    u.uBeads.value=0;
    if(event.profile&&event.r>1&&event.gap>0&&event.gap<.0058&&u.uAlt.value<25){
        u.uBeads.value=1-smooth(.002,.0058,event.gap);
        const tex=u.uLimb.value;
        const p=event.profile,last=tex.userData.exposure;
        if(!last||last.X!==p.X||last.Y!==p.Y||last.r!==p.r){
            glare(p,tex.image.data);tex.needsUpdate=true;
            tex.userData.exposure=p;
        }
    }
    u.uSunRadius.value=sight.rs;
    u.uMag.value=pose.mag??(1+4.3*smooth(.8,50,cam.fov)*(1-smooth(.2,165,u.uAlt.value)));
    u.uOptic.value=pose.optic??0;
    // A finite entrance pupil sees no solar glare in either body's shadow.
    const eyeDirection=eye.clone().normalize().negate();
    const er=Math.asin(Math.min(1,R/eye.length()));
    const solar=eyeDirection.angleTo(dir);
    const pastEarth=1-overlap(solar/sight.rs,er/sight.rs);
    u.uPupil.value=smooth(13.,103.,u.uAlt.value)*Math.pow(pastEarth*(1-sight.obscured),.66);
    u.uSolarView.value.copy(dir).applyQuaternion(e.inverse).applyQuaternion(cam.quaternion.clone().invert());
}
