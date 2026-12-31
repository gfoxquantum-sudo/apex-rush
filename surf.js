/* 材質表面：每種材質有自己的紋理、粗糙度和反光方式，全部在著色器裡算，不用貼圖，所以貼近看也不會糊。
   用車身座標（公尺）決定紋路大小；紋路小於一個像素時自動淡掉，遠看不會閃爍。
   Surf.apply(材質, 種類) 給一般材質用；車體另外有變形著色器，由 car3d.js 呼叫 Surf.inject。 */
var Surf = (function () {
  var HEAD = 'varying vec3 vS,vSn,vSx,vSz;uniform vec3 uSf;vec3 sN;float sR,sE;\n' +
    'float sh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n' +
    'float sn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(sh(i),sh(i+vec3(1,0,0)),f.x),mix(sh(i+vec3(0,1,0)),sh(i+vec3(1,1,0)),f.x),f.y),mix(mix(sh(i+vec3(0,0,1)),sh(i+vec3(1,0,1)),f.x),mix(sh(i+vec3(0,1,1)),sh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' +
    'vec3 s3(vec3 p){return vec3(sn(p),sn(p+17.3),sn(p+41.7))-.5;}\n' +
    'vec2 suv(out vec3 T,out vec3 B){vec3 a=abs(vSn),Y=normalize(cross(vSz,vSx));if(a.x>a.y&&a.x>a.z){T=normalize(vSz);B=Y;return vS.zy;}if(a.y>a.z){T=normalize(vSx);B=normalize(vSz);return vS.xz;}T=normalize(vSx);B=Y;return vS.xy;}\n' +
    'float sfd(vec3 q){vec3 w=fwidth(q);return 1.-smoothstep(.22,.75,max(w.x,max(w.y,w.z)));}\nfloat sf2(vec2 q){vec2 w=fwidth(q);return 1.-smoothstep(.22,.75,max(w.x,w.y));}\n';
  var K = {
    // 車漆：金屬粉或珠光片是一片片朝向略有不同的小鏡子。uSf = 強度、每公尺幾片
    pa: 'vec3 q=vS*uSf.y;float k=sfd(q)*step(.001,uSf.x);vec3 c=floor(q);sN=(vec3(sh(c),sh(c+3.1),sh(c+7.7))-.5)*uSf.x*k;sR=(1.-k)*uSf.x*.12;',
    // 碳纖維 2×2 斜紋：經紗與緯紗的亮暗隨觀看角度互換
    cf: 'vec3 T,B;vec2 q=suv(T,B)*uSf.y,c=floor(q),f=fract(q)-.5;float k=sf2(q),o=step(2.,mod(c.x+c.y,4.));vec3 V=normalize(vViewPosition);float a=pow(1.-abs(dot(V,B)),1.5),b=pow(1.-abs(dot(V,T)),1.5);sN=(o>.5?T*f.x:B*f.y)*.55*k;float th=.8+.4*sin((o>.5?f.x:f.y)*44.)*k;diffuseColor.rgb*=mix(1.15,(o>.5?.45+2.4*a:.45+2.4*b)*th,k);sR=-.06*k*o;',
    // 咬花塑膠
    pl: 'vec3 q=vS*430.;float k=sfd(q);vec3 n=s3(q);sN=n*.5*k;sR=.1*n.x*k;diffuseColor.rgb*=1.+.25*n.y*k;',
    // 皮革：不規則的小格子，格縫較深
    le: 'vec3 T,B;vec2 q=suv(T,B)*230.,i=floor(q),f=fract(q);float k=sf2(q),d1=9.,d2=9.;vec2 m;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),h=vec2(sh(vec3(i+g,1.)),sh(vec3(i+g,5.)))*.8+.1;vec2 r=g+h-f;float d=dot(r,r);if(d<d1){d2=d1;d1=d;m=r;}else if(d<d2)d2=d;}float e=smoothstep(.0,.22,sqrt(d2)-sqrt(d1));sN=-(T*m.x+B*m.y)*.55*k*(1.-e*.5);diffuseColor.rgb*=mix(1.,.5+.55*e,k);sR=.14*(1.-e)*k-.06;',
    // 麂皮：沒有反光，邊緣有絨毛光，順逆毛深淺不同
    al: 'vec3 q=vS*600.;float k=sfd(q),r=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.);diffuseColor.rgb*=(.92+.18*sn(vS*vec3(31.,17.,31.)+sn(vS*9.)*3.))*(1.+(sn(q)-.5)*.8*k)*(1.+2.2*r);sR=.3;',
    // 賽車服、手套：細織的防火布，邊緣有一點絨光
    su: 'vec3 q=vS*620.;float k=sfd(q),r=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);diffuseColor.rgb*=1.+.8*r;if(k>.02){vec3 n=s3(q);sN=n*.34*k;diffuseColor.rgb*=1.+n.x*.4*k;}sR=.2;',
    // 格紋布
    cl: 'vec3 T,B;vec2 p=suv(T,B),q=p*340.,f=fract(q)-.5;float k=sf2(q),o=step(1.,mod(floor(q.x)+floor(q.y),2.));vec2 g=abs(fract(p*8.5)-.5),l=abs(fract(p*8.5+.23)-.5);float w=step(.36,g.x)*.5+step(.36,g.y)*.5,z=step(.478,l.x)+step(.478,l.y);diffuseColor.rgb=mix(diffuseColor.rgb*.45,vec3(.32,.3,.27),w*.55)+uSf*min(z,1.)*.6;diffuseColor.rgb*=1.+(o-.5)*.55*k;sN=(o>.5?T*f.x:B*f.y)*.5*k;sR=.35;',
    // 地毯
    mt: 'vec3 q=vS*300.;float k=sfd(q);float n=sn(q);diffuseColor.rgb*=.6+.9*mix(.5,n,k);sN=s3(q)*1.1*k;sR=.2;',
    // 髮絲金屬：刷痕沿著長度方向
    me: 'vec3 T,B;vec2 p=suv(T,B),q=vec2(p.x*24.,p.y*900.);float k=1.-smoothstep(.3,1.2,fwidth(q.y)),n=sn(vec3(q,1.))-.5;sN=B*n*.32*k;sR=.12+n*.18*k;diffuseColor.rgb*=1.+n*.22*k;',
    // 噴砂、鍛造金屬
    ca: 'vec3 q=vS*760.;float k=sfd(q);vec3 n=s3(q);sN=n*.42*k;sR=.05+n.x*.1*k;',
    // 煞車碟：同心圓車削紋
    di: 'float r=length(vS.yz),q=r*1500.;float k=1.-smoothstep(.3,1.2,fwidth(q)),n=sn(vec3(q,atan(vS.y,vS.z)*2.,1.))-.5;sR=n*.25*k;diffuseColor.rgb*=1.+n*.4*k;diffuseColor.rgb*=mix(1.,.55+.9*sn(vS*170.),uSf.x);',
    // 橡膠：微粒加上往外緣變淡的灰塵
    ru: 'vec3 q=vS*300.;float k=sfd(q);vec3 n=s3(q);sN=n*.35*k;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.055,.048),(.1+.08*sn(vS*60.))*uSf.x);sR=.06*n.x;',
    // 排氣管：靠近管口的燒色，由金黃、紫到藍
    ex: 'vec3 T,B;vec2 p=suv(T,B);float n=sn(vS*30.)*.03,t=clamp((vS.z+2.12+n)/.3,0.,1.);vec3 h=mix(vec3(.2,.32,.75),vec3(.5,.25,.62),smoothstep(.0,.35,t));h=mix(h,vec3(.85,.6,.25),smoothstep(.3,.62,t));h=mix(h,vec3(.72,.7,.68),smoothstep(.6,1.,t));if(uSf.x>.5&&vS.z<-1.6&&vS.y<.7)diffuseColor.rgb=h*.8;if(uSf.x<-.5&&vS.z<-1.6&&vS.y<.7)diffuseColor.rgb=vec3(.035);float w=sn(vec3(vS.z*30.,atan(vS.y,vS.x)*60.,2.))-.5;sR=w*.1;',
    // 頭燈的稜鏡紋、尾燈的點狀 LED
    hl: 'vec3 T,B;vec2 q=suv(T,B)*vec2(120.,60.);float k=sf2(q);sE=mix(1.,.45+1.1*pow(abs(sin(q.x*3.1416)),2.),k);',
    bl: 'vec3 T,B;vec2 q=suv(T,B)*uSf.y,f=fract(q)-.5;float k=sf2(q);sE=mix(1.,.35+2.2*smoothstep(.42,.1,length(f)),k);',
    // 水箱罩：立體的蜂巢網，洞裡看得到後面的散熱片（隨視角位移）。uSf.y = 每公尺幾格，uSf.x = 1 時改成橫條
    gr: 'vec3 T,B;vec2 p=suv(T,B);vec3 V=normalize(vViewPosition),M=normalize(vNormal);vec2 o=vec2(dot(V,T),dot(V,B))/max(.3,abs(dot(V,M))),q=p*uSf.y;float k=sf2(q*.8);vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(q,r)-h,b=mod(q-h,r)-h,g=dot(a,a)<dot(b,b)?a:b,e=abs(g),z=normalize(r);float s=dot(e,z),d=.5-max(s,e.x),w=.1,rb=1.-smoothstep(w,w+.045,d);vec2 n=s>e.x?z*sign(g):vec2(sign(g.x),0.);' +
      'float y=(p.y-o.y*.035)*62.,fi=smoothstep(.3,.42,abs(fract(y)-.5)),sh0=smoothstep(w,w+.16,d);vec3 ho=vec3(.0035)+vec3(.02,.021,.023)*fi*sh0;sN=-(T*n.x+B*n.y)*smoothstep(.0,w,d)*.9*rb*k;diffuseColor.rgb=mix(mix(ho,diffuseColor.rgb,.42),mix(ho,diffuseColor.rgb*(1.15-.5*smoothstep(.0,w,d)),rb),k);sR=mix(.2,.5*(1.-rb),k);',
    // 水泥地、烤漆鐵件（車庫與維修站）
    co: 'vec3 T,B;vec2 p=suv(T,B);float a=sn(vec3(p*1.3,1.)),b=sn(vec3(p*7.,2.)),q0=sn(vec3(p*60.,3.));vec3 q=vec3(p*420.,4.);float k=sfd(q),g=sn(q);diffuseColor.rgb*=.9+.12*a+.08*b;diffuseColor.rgb*=1.-.35*smoothstep(.72,.8,q0)*(1.-smoothstep(.3,1.,fwidth(p.x)*60.));diffuseColor.rgb*=1.+(g-.5)*.35*k;sR=(b-.5)*.08+(a-.5)*.07+(1.-smoothstep(.0,.3,a*b))*.1;sN=s3(q)*.22*k;',
    pm: 'vec3 q=vS*130.;float k=sfd(q);sN=s3(q)*.07*k;float s=smoothstep(.68,.74,sn(vS*vec3(9.,60.,9.))*.6+sn(vS*70.)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2),s*.35*smoothstep(.03,.1,dot(diffuseColor.rgb,vec3(.33))));sR=s*.25;'
  };
  function inject(s, kind, u) {
    s.uniforms.uSf = u; var V = s.vertexShader, F = s.fragmentShader;
    s.vertexShader = V.replace('#include <common>', '#include <common>\nvarying vec3 vS,vSn,vSx,vSz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=position;vSn=normal;vSx=normalMatrix*vec3(1.,0.,0.);vSz=normalMatrix*vec3(0.,0.,1.);');
    F = F.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\nsN=vec3(0.);sR=0.;sE=1.;{' + K[kind] + '}').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+sR,.02,1.);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal+sN*(gl_FrontFacing?1.:-1.));');
    if (kind === 'hl' || kind === 'bl') F = F.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=sE;');
    // 亮光漆表面有極輕微的橘皮，倒影才不會像鏡子一樣死板
    if (kind === 'pa') F = F.replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n#ifdef USE_CLEARCOAT\n{vec3 q=vS*75.;clearcoatNormal=normalize(clearcoatNormal+s3(q)*.006*sfd(q));}\n#endif');
    s.fragmentShader = F;
  }
  function uni(a) { a = a || []; return { value: new THREE.Vector3(a[0] || 0, a[1] || 0, a[2] || 0) }; }
  return { inject: inject, uni: uni, apply: function (m, kind, a) { var u = uni(a); m.onBeforeCompile = function (s) { inject(s, kind, u); }; m.customProgramCacheKey = function () { return 'surf' + kind; }; m.userData.surf = u; return m; } };
})();
/* 每台車的用料：烤漆、輪圈、煞車碟、排氣管、座椅 */
var PAINTF = {
  solid: { n: 'Solid gloss', m: .2, r: .5, cc: 1, cr: .02, f: 0, z: .35 }, metal: { n: 'Metallic', m: .62, r: .33, cc: 1, cr: .025, f: .34, z: 1 }, pearl: { n: 'Pearl', m: .28, r: .36, cc: 1, cr: .02, f: .16, z: 1.9 },
  candy: { n: 'Candy', m: .88, r: .24, cc: 1, cr: .015, f: .2, z: 1.2 }, satin: { n: 'Satin', m: .5, r: .46, cc: .3, cr: .42, f: .1, z: .7 }, matte: { n: 'Matte', m: .42, r: .6, cc: 0, cr: 1, f: 0, z: .25 }
};
var RIMF = { polish: { n: 'Polished alloy', r: .2, m: .72 }, brushed: { n: 'Brushed alloy', r: .34, m: .8, k: 'me' }, satin: { n: 'Satin forged', r: .44, m: .75, k: 'ca' }, gloss: { n: 'Gloss painted', r: .16, m: .1 }, magnesium: { n: 'Cast magnesium', r: .55, m: .6, k: 'ca' }, chrome: { n: 'Chrome', r: .1, m: .8 }, carbon: { n: 'Carbon fibre', r: .28, m: .3, k: 'cf' } };
var DISCF = { iron: { n: 'Cast iron', c: 0x6b6d70, r: .45, m: .85, x: 0 }, drilled: { n: 'Drilled steel', c: 0x8a8d90, r: .32, m: .95, x: 0 }, ceramic: { n: 'Carbon ceramic', c: 0x3a3b3e, r: .7, m: .2, x: 1 } };
var TIPF = { steel: { n: 'Stainless steel', x: 0 }, titan: { n: 'Heat-blued titanium', x: 1 }, black: { n: 'Black ceramic', x: -1 }, none: { n: 'None', x: 0 } };
var SEATF = { le: { n: 'Leather', r: .5 }, al: { n: 'Suede', r: .95 }, cl: { n: 'Tartan cloth', r: .9 } };
var FIN = {
  fr: ['solid', 'polish', 'drilled', 'steel', 'le'], ff: ['metal', 'brushed', 'iron', 'black', 'cl'], awd: ['pearl', 'satin', 'ceramic', 'titan', 'al'], muscle: ['metal', 'satin', 'iron', 'steel', 'le'], rally: ['solid', 'gloss', 'iron', 'titan', 'al'],
  gt: ['satin', 'magnesium', 'drilled', 'titan', 'al'], suv: ['metal', 'polish', 'ceramic', 'black', 'le'], proto: ['candy', 'carbon', 'ceramic', 'titan', 'al'], lite: ['candy', 'satin', 'drilled', 'steel', 'cl'], t86: ['solid', 'magnesium', 'iron', 'steel', 'cl'],
  r9: ['pearl', 'gloss', 'ceramic', 'titan', 'al'], f2: ['candy', 'polish', 'ceramic', 'titan', 'le'], v12: ['matte', 'carbon', 'ceramic', 'black', 'al'], ev: ['pearl', 'brushed', 'drilled', 'none', 'le'], sky: ['pearl', 'carbon', 'ceramic', 'none', 'al'], vapor: ['candy', 'magnesium', 'ceramic', 'none', 'al'], kei: ['solid', 'gloss', 'iron', 'steel', 'cl'],
  drift: ['pearl', 'magnesium', 'drilled', 'titan', 'cl'], hyper: ['metal', 'polish', 'ceramic', 'steel', 'le'], wasp: ['solid', 'carbon', 'drilled', 'steel', 'al'], truck: ['matte', 'satin', 'iron', 'black', 'cl'], retro: ['metal', 'chrome', 'iron', 'steel', 'le']
};
