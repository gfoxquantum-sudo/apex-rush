/* 冬天與夜晚的畫面：壓實的雪路、會被風拉長的雪花、擋風玻璃積雪、夜晚車內的儀表光。
   只改畫面，不碰物理；摩擦係數仍由 physics.js 決定。 */
var Winter = (function () {
  var NO = 'float wh(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}\n';
  // 名字要在換掉函式之前先算好；晚一步讀到的會是外層函式，不同材質就會共用同一個著色器（遠方的樹曾因此側面朝人、細得像針）
  function wrap(m, key, fn) { var f = m.onBeforeCompile, k = m.customProgramCacheKey.call(m); m.onBeforeCompile = function (s, r) { f.call(m, s, r); fn(s); }; m.customProgramCacheKey = function () { return k + key; }; return m; }
  function after(s, chunk, code) { s.fragmentShader = s.fragmentShader.replace('#include <' + chunk + '>', '#include <' + chunk + '>\n' + code); }
  return {
    bump: { value: 1 }, // 平板和低畫質不算雪面凹凸
    cold: { value: 0 }, // 1＝這張地圖現在有積雪
    /* 石頭、石拱門、隧道頂、屋頂：朝上的面積雪，側面和底下還是原來的顏色 */
    top: function (m) { var u = this.cold; return wrap(m, 'wtop', function (s) {
      s.uniforms.uSnT = u; s.vertexShader = 'varying vec3 vSw;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nvSw=(modelMatrix*q).xyz;}');
      s.fragmentShader = 'uniform float uSnT;varying vec3 vSw;\n' + NO + s.fragmentShader; after(s, 'normal_fragment_maps', 'if(uSnT>.01){float k=smoothstep(.4,.62,inverseTransformDirection(normal,viewMatrix).y+(wn(vSw.xz*1.1+vSw.y*.7)-.5)*.5+(wn(vSw.xz*4.7)-.5)*.2)*.95;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.75,.81),k);roughnessFactor=mix(roughnessFactor,.9,k);metalnessFactor*=1.-k;}'); }); },
    /* 雪路：每條車道兩道輪跡磨得較薄、露出一點柏油，靠路邊堆得最厚。W 是路寬、L 是貼圖一輪的長度（公尺） */
    road: function (m, u, W, L) {
      W = W.toFixed(2); L = (L || 24).toFixed(1); return wrap(m, 'wroad' + W + '_' + L, function (s) {
        s.uniforms.uSnR = u; s.uniforms.uSnB = Winter.bump; s.fragmentShader = 'uniform float uSnR,uSnB;float wW=0.,wH=0.;\n' + NO + s.fragmentShader;
        after(s, 'color_fragment', 'if(uSnR>.01){vec2 P=vec2(vMapUv.x*' + W + ',vMapUv.y*' + L + ');float a=wn(P*.31),b=wn(P*vec2(1.9,.7)+9.),fw=fwidth(P.x)*8.,c=mix(wn(P*8.),.5,smoothstep(.4,1.4,fw));' +
          'float wob=(wn(vec2(P.y*.045,3.))-.5)*1.5+(wn(vec2(P.y*.17,8.))-.5)*.3,x=abs(abs(P.x-' + W + '*.5+wob)-' + W + '*.23),rut=smoothstep(.36,.1,abs(x-.78)),pile=smoothstep(' + W + '*.5-1.1,' + W + '*.5-.1,abs(P.x-' + W + '*.5)+(b-.5)*.9);' +
          'wW=clamp(rut*(.35+1.1*a)+smoothstep(.6,.82,a)*.4*b,0.,1.)*(1.-pile);wH=b*.05+c*.012-rut*.045*(1.-pile)+pile*.05;' +
          'vec3 sn=mix(vec3(.5,.55,.62),vec3(.76,.81,.87),pile*.8+.2*(1.-wW))*(.84+.22*b+.12*c);diffuseColor.rgb=mix(diffuseColor.rgb*.7,sn,uSnR*(1.-wW*.72));}');
        after(s, 'roughnessmap_fragment', 'if(uSnR>.01)roughnessFactor=mix(roughnessFactor,.48,wW*.7*uSnR);');
        after(s, 'normal_fragment_maps', '#ifdef USE_BUMPMAP\nif(uSnR>.01&&uSnB>.5)normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(wH),dFdy(wH))*uSnR,faceDirection);\n#endif'); /* 沒有凹凸貼圖的材質（木板、小路）沒有這個函式 */
      });
    },
    /* 路緣石薄薄一層雪，紅白色還看得到，才認得出路的邊界 */
    kerb: function (m, u) { return wrap(m, 'wkerb', function (s) { s.uniforms.uSnR = u; s.fragmentShader = 'uniform float uSnR;\n' + NO + s.fragmentShader; after(s, 'color_fragment', // 雪先卡在橫向溝紋和兩側，中間被輪胎輾薄；邊緣有大有小、碎碎的，太遠就只留大塊的
        'if(uSnR>.01){vec2 k=vMapUv*vec2(1.25,3.);float f=length(fwidth(k)),a=wn(k*1.3+7.),b=mix(wn(k*4.7),.5,smoothstep(.1,.3,f)),c=mix(wn(k*19.),.5,smoothstep(.02,.07,f)),n=a*.5+b*.31+c*.19+.13*(1.-smoothstep(0.,.3,fract(vMapUv.y*16.)))*(1.-smoothstep(.04,.12,f))+.1*smoothstep(.3,.5,abs(vMapUv.x-.5));diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.2*uSnR),vec3(.72,.77,.83)*(.9+.2*c),uSnR*.94*smoothstep(.5,.62,n));}'); }); },
    /* 道具賽的土堤：和旁邊的地面一樣積雪 */
    bank: function (m, u) { return wrap(m, 'wbank', function (s) { s.uniforms.uSnR = u; s.fragmentShader = 'uniform float uSnR;\n' + s.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\ndiffuseColor.rgb*=mix(texture2D(map,vMapUv).rgb,texture2D(map,mat2(.76,-.65,.65,.76)*vMapUv*.43+.37).rgb,.55);\n#endif'); /* 兩個角度、兩種大小混在一起，才看不出每 4 公尺重複一次的花紋 */ after(s, 'color_fragment', 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.75,.81),step(.01,uSnR)*.88);'); }); },
    /* 樹：受光的葉尖積雪 */
    leaf: function (m, u) { return wrap(m, 'wleaf', function (s) { s.uniforms.uSnR = u; s.fragmentShader = 'uniform float uSnR;\n' + s.fragmentShader; after(s, 'color_fragment', '{float l=dot(diffuseColor.rgb,vec3(.3,.6,.1));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.75,.81),uSnR*smoothstep(.02,.11,l)*.8);}'); }); },
    /* 雪花：依車速拉成細線，照到自己的頭燈會亮起來 */
    flake: function (U) {
      return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, uniforms: Object.assign({ vel: { value: new THREE.Vector3() }, c: { value: new THREE.Color(1, 1, 1) }, lp: { value: new THREE.Vector3() }, ld: { value: new THREE.Vector3(0, 0, 1) }, lk: { value: 0 }, huM: Hull.M, huH: Hull.H, huC: Hull.ck }, U),
        vertexShader: 'uniform float tm,h,lk,huC;uniform mat4 huM;uniform vec2 rs;uniform vec3 cam,vel,lp,ld,huH;varying float vA,vB,vL,vS,vR;varying vec2 vD;void main(){vec3 b=vec3(38.,17.,38.);float s=fract(position.x*91.7+position.y*37.1);vec3 p=position*b+vec3(tm*1.6+sin(tm*(1.+s)+position.y*40.)*.7,-tm*(1.3+s*1.1),tm*.9+cos(tm*(1.2+s)+position.z*30.)*.7);p=mod(p-cam+b*.5,b)-b*.5+cam;vec4 m=modelViewMatrix*vec4(p,1.);float d=max(-m.z,.1);vA=smoothstep(19.,9.,length(p-cam))*smoothstep(.5,1.6,-m.z)*mix(.45,1.,smoothstep(1.5,6.,d));if(huC>.5&&all(lessThan(abs((huM*vec4(p,1.)).xyz),huH*vec3(1.,1.2,.5))))vA=0.;' + /* 雪花不飄進車內 */
          'vec4 n=modelViewMatrix*vec4(p+vel*.014,1.);if(n.z>-.4)n=mix(m,n,clamp((-.4-m.z)/max(n.z-m.z,.001),0.,1.));vec4 A=projectionMatrix*m,B=projectionMatrix*n;vec2 e=(B.xy/B.w-A.xy/A.w)*.5*rs;float l=length(e),L=min(l,80.);vD=l>.01?e/l:vec2(0.,1.);vR=clamp((.03+s*.04)*h/d*mix(1.7,1.,smoothstep(1.5,6.,d)),1.5,26.);vR*=mix(1.,.55,smoothstep(4.,30.,L));vL=L;vS=vR+L;' +
          'vec3 q=p-lp;float r=length(q);vB=1.+lk*smoothstep(.8,.98,dot(q/max(r,.01),ld))*smoothstep(38.,4.,r);vA/=1.+L/vR*.22;gl_Position=A;if(-m.z>.4)gl_Position.xy+=vD*L/rs*A.w;gl_PointSize=vS;}',
        fragmentShader: 'uniform vec3 c;varying float vA,vB,vL,vS,vR;varying vec2 vD;void main(){vec2 q=(gl_PointCoord-.5)*vS;q.y=-q.y;float t=clamp(dot(q,vD),-vL*.5,vL*.5),r=length(q-vD*t)/(vR*.5);gl_FragColor=vec4(c*vB,vA*smoothstep(1.,.3,r));if(gl_FragColor.a<.004)discard;}'
      });
    },
    /* 擋風玻璃：沒被雨刷掃到的地方慢慢積厚，掃過的扇形先留下薄薄水痕，再落上新的雪點 */
    glass: 'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float ar(vec2 q,float x){vec2 d=q-vec2(x,.03);float r=length(d),a=atan(d.y,d.x);return smoothstep(.06,.12,r)*smoothstep(.7,.645,r)*smoothstep(.05,.13,a)*smoothstep(2.55,2.46,a);}' +
      'vec4 snowG(vec2 q,float w){float s=max(ar(q,P.x),ar(q,P.y)),r=min(length(q-vec2(P.x,.03)),length(q-vec2(P.y,.03))),far=mix(1.,.42,smoothstep(.7,.86,r)),n=.5*vn(q*13.)+.3*vn(q*34.+5.)+.2*vn(q*95.),m=(1.-s)*bu*1.15*far+s*(1.-s)*bu*1.3,al=smoothstep(1.-m-.22,1.-m+.14,n)*.94,salt=floor((pt-w)*2.+.5);' +
      'for(int L=0;L<2;L++){float z=30.+float(L)*27.;vec2 g=q*z+float(L)*3.7,id=floor(g),f=fract(g)-.5;float r0=h(id+salt*1.7);f-=(vec2(h(id+salt+3.1),h(id+salt+7.7))-.5)*.55;f+=(vn(q*170.)-.5)*.16;al=max(al,.8*step(r0,w*.42)*smoothstep(.3,.14,length(f)*(1.+1.4*h(id+9.))));}' +
      'al=max(al,s*.16*smoothstep(.5,.85,vn(vec2(r*85.,salt)))*exp(-w*7.));al*=smoothstep(P.w,P.w-.07,q.y);return vec4(c*(.72+.5*n),al);}',
    /* 夜晚車內：儀表的光照在方向盤、手和儀表台上（照到柱子和車頂就很弱了，淺色內裝才不會整片發亮），外面雪地的反光從前擋風玻璃進來 */
    cabin: function (M) {
      var U = { ckP: { value: new THREE.Vector3(0, -.2, -.5) }, ckD: { value: new THREE.Vector3(0, .5, -.8) }, ckC: { value: new THREE.Color(0, 0, 0) }, ckF: { value: new THREE.Color(0, 0, 0) } };
      for (var k in M) if (M[k].isMeshStandardMaterial) wrap(M[k], 'wcab', function (s) { Object.assign(s.uniforms, U); s.fragmentShader = 'uniform vec3 ckP,ckD,ckC,ckF;\n' + s.fragmentShader; after(s, 'lights_fragment_end', '{vec3 a=min(diffuseColor.rgb,vec3(.35))+.02,L=ckP+vViewPosition;float d=length(L),k=max(dot(normal,L/d)*.62+.38,0.),f=max(dot(normal,ckD)*.65+.35,0.);reflectedLight.directDiffuse+=a/(1.+a*2.5)*ckC*k*k/(.05+d*d*5.)*mix(1.,.35,smoothstep(.35,.75,d))+a*ckF*f*f;}'); });
      return U;
    }
  };
})();
