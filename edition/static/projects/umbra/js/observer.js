/** A second terrestrial observer. Pick with the actual perspective ray,
 * then store latitude and longitude so the site turns with the Earth.
 * A reading in orbit never changes the clock or the observer in Delhi.
 */
import {V,R,PI,DEG,clamp,measure,local,cross,latitude,longitude} from './astronomy.js';
export const delhi={lat:latitude,lon:longitude};
const wrap=x=>x-360*Math.floor((x+180)/360);
const eye=(s,p)=>p.pos.clone().applyQuaternion(s.earth.Q).multiplyScalar(.001).add(s.earth.origin);
export function geographic(s,point){
    return {lat:Math.asin(clamp(point.y/point.length(),-1,1))/DEG,lon:wrap((Math.atan2(point.x,point.z)-s.rotation)/DEG)};
}
export function position(s,site){
    const lat=site.lat*DEG,hour=s.rotation+site.lon*DEG;
    return V(Math.cos(lat)*Math.sin(hour),Math.sin(lat),Math.cos(lat)*Math.cos(hour)).multiplyScalar(R);
}
export function hit(s,p,aspect,u,v){
    const o=eye(s,p);
    const d=Math.tan(p.fov*.5*DEG);
    const ray=V(d*aspect*(2*u-1),d*(1-2*v),-1).normalize().applyQuaternion(p.q).applyQuaternion(s.earth.Q);
    const h=o.dot(ray);
    if(h>=0)return null;
    const gap=R*R-o.clone().cross(ray).lengthSq();
    if(gap<=0)return null;
    return geographic(s,o.addScaledVector(ray,-h-Math.sqrt(gap)));
}
export function project(s,p,aspect,site){
    const pt=position(s,site),view=eye(s,p).sub(pt);
    if(view.dot(pt)<=0)return null;
    view.applyQuaternion(s.earth.inverse).applyQuaternion(p.q.clone().invert());
    if(view.z<=0)return null;
    const k=2*view.z*Math.tan(p.fov*.5*DEG);
    return {u:.5-view.x/(k*aspect),v:.5+view.y/k};
}
export function skyAt(s,site){
    const pt=position(s,site);
    const o=local(measure(pt,s.M),s.M);
    const a=o.a,up=pt.clone().normalize();
    const elevation=Math.asin(clamp(a.dot(up),-1,1))/DEG;
    const right=cross(a,Math.abs(a.dot(up))>.99999999?V(0,1,0):up);
    const zenith=cross(right,a);
    const sep=o.b.clone().addScaledVector(a,-o.b.dot(a)).normalize().multiplyScalar(o.d);
    return {...o,x:sep.dot(right),y:sep.dot(zenith),elevation};
}
export function address(site){
    const coordinate=(a,positive,negative)=>Math.abs(a).toFixed(2)+'°'+(a<0?negative:positive);
    return coordinate(site.lat,'N','S')+'  '+coordinate(site.lon,'E','W');
}

