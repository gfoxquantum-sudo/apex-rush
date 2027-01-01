/* 空氣與鏡頭：帶太陽光暈的大氣霧、緩緩飄過的雲影（改寫所有內建材質共用的著色器片段），
   以及後製用的環境遮蔽、濕地反射、穿雲光束。 */
var AIR = { s: { x: 0, y: 1, z: 0, w: 0 }, c: { x: 0, y: 0, z: 0, w: 1 }, g: { x: 1, y: 1, z: 1, w: 0 } }; // s 太陽方向＋光暈強度、c 雲影強度＋位移、g 光暈顏色＋低霧濃度
(function () {
  var C = THREE.ShaderChunk, U = 'uniform vec4 airS,airC,airG;\n';
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vAir;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vAir=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\n' + U + 'uniform vec3 fogColor;varying float vFogDepth;varying vec3 vAir;\n#ifdef FOG_EXP2\nuniform float fogDensity;\n#else\nuniform float fogNear;uniform float fogFar;\n#endif\n' +
    'float airH(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float airN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(airH(i),airH(i+vec2(1,0)),f.x),mix(airH(i+vec2(0,1)),airH(i+vec2(1,1)),f.x),f.y);}\n' +
    // 雲影：地面上約 200 公尺一塊，邊緣柔和
    'float airCloud(){if(airC.x<.01)return 1.;vec2 p=(vAir.xz+cameraPosition.xz)*.0052+airC.yz;float n=airN(p)*.68+airN(p*2.7+7.)*.32;return 1.-airC.x*smoothstep(.5,.68,n);}\n#endif';
  C.fog_fragment = '#ifdef USE_FOG\n{float d=length(vAir);vec3 w=vAir/max(d,.001);\n#ifdef FOG_EXP2\nfloat f0=1.-exp(-fogDensity*fogDensity*d*d);\n#else\nfloat f0=smoothstep(fogNear,fogFar,vFogDepth);\n#endif\n' +
    // 低處的薄霧：濃度隨高度遞減，沿視線積分
    'float k=.035,h=max(cameraPosition.y+4.,0.),y=vAir.y*k,q=abs(y)<.001?1.:(1.-exp(-y))/y,low=1.-exp(-airG.w*d*exp(-min(h*k,3.))*clamp(q,0.,6.));' +
    'float m=max(dot(w,airS.xyz),0.);vec3 ext=1.-exp(-d/fogFar*airS.w*vec3(.55,.8,1.15));vec3 F=max(vec3(f0),1.-(1.-ext)*(1.-low));vec3 fc=fogColor*(1.+airS.w*airG.rgb*(pow(m,6.)*.5+pow(m,48.)*.9));gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,clamp(F,0.,1.));}\n#endif';
  C.lights_fragment_begin = C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef USE_FOG\ndirectLight.color*=airCloud();\n#endif');
  // 車頭燈的光形：近光燈在水平線以上會切掉，招牌、大樓只剩一點餘光；正對著燈的牆面、柱子收一些，才不會白成一片；
  // 斜斜掠過的路面加強：柏油顆粒會把光反射回燈的方向，實際看起來比平滑表面亮（只加在朝上的面，路邊護欄不加）。
  // 真的近光燈最強的光投在 15～60 公尺，路面看起來才會前後一樣亮；越黑的路（濕柏油）補越多。雪地夠白，不用補（射程設 171 當記號）
  C.lights_fragment_begin = C.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight );\n#ifdef USE_FOG\nif(spotLight.distance>160.&&directLight.visible){vec3 hu=viewMatrix[1].xyz;float he=dot(spotLight.direction,hu)-dot(directLight.direction,hu),kr=3.4;if(spotLight.distance<170.5){float al=dot(material.diffuseColor,vec3(.3333)),hd=distance(spotLight.position,geometryPosition);kr*=max(1.,pow(.07/max(al,.008),.6))*mix(clamp(pow(hd*.083,1.5),1.,9.),1.,smoothstep(.2,.55,al));}directLight.color*=mix(1.,.16,smoothstep(.03,.17,he))*mix(mix(1.,kr,smoothstep(.5,.9,dot(geometryNormal,hu))),.42,smoothstep(.04,.6,dot(geometryNormal,directLight.direction)));}\n#endif');
  // 從車頭前方看（回頭看、完賽鏡頭、重播）：燈在濕路面上的鏡面反光收斂成一道光痕，不會白成一大塊
  (function () { var L = C.lights_fragment_begin, i = L.indexOf('NUM_SPOT_LIGHTS > 0'), j = L.indexOf('RE_Direct(', i), k = L.indexOf(';', j) + 1; if (i > 0 && j > 0) C.lights_fragment_begin = L.slice(0, j) + '{vec3 hs=reflectedLight.directSpecular;' + L.slice(j, k) + 'if(spotLight.distance>160.){vec3 ds=max(reflectedLight.directSpecular-hs,0.)*(spotLight.distance<170.5?.03:.1);reflectedLight.directSpecular=hs+ds/(1.+ds*(spotLight.distance<170.5?2.6:1.4));}}' + L.slice(k); })();
  // 影子貼圖只蓋住車子附近一塊：靠近邊緣時慢慢變淡，不會看到一條跟著車子跑的影子邊界
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('return shadow;', 'vec2 sE=shadowCoord.xy*2.-1.;sE*=sE;return mix(shadow,1.,smoothstep(.35,.95,dot(sE,sE)));');
  // 車頭燈（全場只有它的射程超過 160 公尺）：近光燈照到車頭前幾公尺的光本來就比較弱，不然雪地和柏油會白成一塊
  C.lights_pars_begin = C.lights_pars_begin.replace('return distanceFalloff;', 'if(cutoffDistance>160.)distanceFalloff*=mix(.16,1.,smoothstep(1.,15.,lightDistance));\n\t\treturn distanceFalloff;');
  // 直接放共用物件（不是 Vector4），複製 uniform 時才會保持同一份
  for (var k in THREE.ShaderLib) { var u = THREE.ShaderLib[k].uniforms; if (u && u.fogColor) { u.airS = { value: AIR.s }; u.airC = { value: AIR.c }; u.airG = { value: AIR.g }; } }
})();
AIR.off = function () { this.s.w = this.c.x = this.g.w = 0; };

var LENS = {
  // 深度圖是全解析度、這裡只算一半：取樣點先對齊到像素中心，不然剛好落在兩格交界，會有一整列抓錯邊（平地上出現橫帶）
  head: 'uniform sampler2D dp;uniform mat4 pm;uniform vec2 px;vec3 P(vec2 q){q=(floor(q/px*2.)+.5)*px*.5;float z=pm[3][2]/(texture2D(dp,q).r*2.-1.+pm[2][2]);return vec3((q*2.-1.+pm[2].xy)/vec2(pm[0][0],pm[1][1])*z,-z);}vec3 N(vec2 q,vec3 p){vec3 a=P(q+vec2(px.x,0.))-p,b=p-P(q-vec2(px.x,0.)),c=P(q+vec2(0.,px.y))-p,d=p-P(q-vec2(0.,px.y));return normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}',
  // 環境遮蔽：車底、輪拱、牆角、樹叢下方變暗。G 存線性深度，給煙霧柔邊用
  ao: 'uniform float asp;void main(){float z=texture2D(dp,u).r;if(z>.99999){gl_FragColor=vec4(1.,4200.,0.,1.);return;}vec3 p=P(u);float D=-p.z;if(D>130.){gl_FragColor=vec4(1.,D,0.,1.);return;}vec3 n=N(u,p);float R=mix(.55,1.5,smoothstep(4.,40.,D)),r=min(R*pm[1][1]*.5/D,.16),s=0.,a0=ign(gl_FragCoord.xy)*6.2831853;for(int i=0;i<11;i++){float l=(float(i)+.5)/11.,a=a0+float(i)*2.39996;vec3 v=P(u+vec2(cos(a)/asp,sin(a))*r*l)-p;float vv=dot(v,v),vn=dot(v,n)-.006*D*.35-.008;s+=pow(max(R*R-vv,0.)/(R*R),2.)*max(vn/(vv+.02*R),0.);}float o=max(0.,1.-s*R*.24);gl_FragColor=vec4(mix(o,1.,smoothstep(60.,130.,D)),D,0.,1.);}',
  aob: 'uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,u).rg;float s=0.,w=0.;for(int i=0;i<16;i++){vec2 q=texture2D(t,u+(vec2(float(i%4),float(i/4))-1.5)*px).rg;float k=max(0.,1.-abs(q.g-c.g)/(.12+c.g*.04))+.001;s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}',
  // 螢幕空間反射：只有標記成濕的像素（主畫面 alpha 小於 1）才算
  ssr: 'uniform sampler2D t,ld;uniform mat4 cw;uniform float tm,rg;float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float V(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}void main(){gl_FragColor=vec4(0.);float w=1.-texture2D(t,u).a;if(w<.03)return;vec3 p=P(u);if(-p.z>260.)return;vec3 wp=(cw*vec4(p,1.)).xyz,n=N(u,p);vec2 q=wp.xz*3.2;vec3 pt=vec3(V(q+tm*.9)-.5,0.,V(q+31.-tm*.8)-.5)*rg/(1.+-p.z*.05);n=normalize(n+(vec4(pt,0.)*cw).xyz);vec3 v=normalize(p),r=reflect(v,n);if(r.z>.35)return;float j=ign(gl_FragCoord.xy),s=.12+.004*-p.z,d=s*j;for(int i=0;i<19;i++){d+=s;vec3 x=p+r*d;vec4 c=pm*vec4(x,1.);if(c.w<=0.)return;vec2 y=c.xy/c.w*.5+.5;if(y.x<0.||y.x>1.||y.y<0.||y.y>1.)return;float df=-x.z-texture2D(ld,y).g;if(df>0.&&df<s*1.6+.25&&d>.15){float lo=d-s,hi=d;for(int k=0;k<6;k++){float md=(lo+hi)*.5;vec3 xm=p+r*md;vec4 cm=pm*vec4(xm,1.);vec2 ym=cm.xy/cm.w*.5+.5;if(-xm.z-texture2D(ld,ym).g>0.){hi=md;y=ym;}else lo=md;}float e=smoothstep(0.,.08,y.x)*smoothstep(1.,.92,y.x)*smoothstep(1.,.86,y.y);float F=.04+.96*pow(1.-max(dot(-v,n),0.),4.);float a=e*F*w*smoothstep(260.,120.,-p.z);gl_FragColor=vec4(min(texture2D(t,y).rgb,vec3(5.))*a,a);return;}s*=1.37;}}',
  box: 'uniform sampler2D t;uniform vec2 px;void main(){vec4 s=vec4(0.);for(int i=0;i<16;i++)s+=texture2D(t,u+(vec2(float(i%4),float(i/4))-1.5)*px*vec2(1.,1.6));gl_FragColor=s/16.;}',
  // 光束：從太陽位置往外掃，被樹、建築、山擋住的地方就暗
  ray: 'uniform sampler2D t,dp;uniform vec3 sp;uniform float asp;void main(){vec2 d=(sp.xy-u)/30.;float s=0.,k=1.;vec2 q=u;vec3 c=vec3(0.);for(int i=0;i<30;i++){q+=d*.94;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&texture2D(dp,q).r>.99999){vec2 o=(q-sp.xy)*vec2(asp,1.);c+=min(texture2D(t,q).rgb,vec3(5.))*k*exp(-dot(o,o)*9.);}k*=.965;}gl_FragColor=vec4(c/30.*sp.z,1.);}'
};
