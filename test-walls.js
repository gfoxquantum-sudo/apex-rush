/* 執行：jsc physics.js fly.js track.js test-walls.js [-- 賽道…] */
/* 撞牆測試：每隔幾公尺、左右兩側、幾種角度和速度、貼地或騰空，全速往外衝，看有沒有跑出護欄 */
var A=arguments, ids=A.length?A:Object.keys(TRACKS);
ids.forEach(function(id){ if(TRACKS[id].hwy)return; var T=new Track(id),o={},w={},bad=[],N=0,geo=[];
 /* 幾何：每一點往外掃，護欄外 0.3~5.5 m 一定要有牆 */
 for(var k=0;k<T.n;k++) [1,-1].forEach(function(sd){ for(var e=.4;e<5.6;e+=.4){ var d=sd*(T.wallAt(k,sd)+e),D=T.W(k,d),x=T.x[k]+T.lx[k]*D,z=T.z[k]+T.lz[k]*D; T.locate(x,z,o); if(!T.wall(o,w)){geo.push([k,sd,+e.toFixed(1),+(Math.abs(o.d)-T.wallO(o)).toFixed(1),o.i]);} } });
 var g2={}; geo.forEach(function(q){var s=q[0]+'/'+q[1]; (g2[s]=g2[s]||[]).push(q.slice(2).join(','));});
 var ks=Object.keys(g2); print('== '+id+' n'+T.n+' ds'+T.ds.toFixed(2)+' forks '+(T.forks||[]).map(function(f){return f.i0+'-'+f.i1+' L'+f.L+' R'+f.R}).join(' ; ')+' side '+T.side.map(function(q){return q.i0+'-'+q.i1+' sd'+q.sd}).join(';')); if(ks.length)print(' 幾何缺口 '+ks.length+'  '+ks.slice(0,12).map(function(s){return s+' ['+g2[s].slice(0,3).join(' | ')+']'}).join('  '));
 for(k=0;k<T.n;k+=Math.max(1,Math.round(7/T.ds))) [1,-1].forEach(function(sd){ [[.5,40,0],[1.2,28,0],[.9,55,3],[2.4,30,0]].forEach(function(q){ N++;
  var c=new Car(CARS.gt,T,'dry'); c.dmgMode='off'; var d0=sd*T.hw*.45,D=T.W(k,d0),h=T.pos(k*T.ds,d0)[3]+sd*q[0]; c.place(T.x[k]+T.lx[k]*D,T.z[k]+T.lz[k]*D,h); var f=c.toWorld([0,0,1]); c.v[0]=f[0]*q[1];c.v[1]+=q[2]*2;c.v[2]=f[2]*q[1]; c.in.throttle=1; var m=-9,at=null;
  for(var i=0;i<2.2/DT;i++){c.step(); if(i%25===0){T.locate(c.p[0],c.p[2],o); var out=Math.abs(o.d)-T.wallO(o); if(o.isl>1&&o.wd>2)out=Math.max(out,o.isl-1.2); if(out>m){m=out;at=o.i;} }}
  if(m>1)bad.push([k,sd,q.join('/'),m.toFixed(1),at]); }); });
 print(' 衝撞 '+N+' 次，跑出去 '+bad.length+' 次 '+bad.slice(0,14).map(function(b){return b.join(' ')}).join(' ; ')); });
