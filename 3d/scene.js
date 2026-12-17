// Vue 3D du train suivi : chargée seulement quand on appuie sur « 3D »
{const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ss=t=>t*t*(3-2*t);
const dec=d=>{const r=[];let x=0,y=0;for(let i=0;i<d.length;i+=2){x+=d[i];y+=d[i+1];r.push(x/100,y/100)}return r};
const LV=626/6720*200/352.85,MT=18.63,YC=Math.PI-.62;
const ICI=new URL('.',document.currentScript.src).href;
// gares (longitude, latitude) vers le plan de la carte SNCF Réseau, en Lambert 93
const plan=(lon,lat)=>{const n=.725607765,e=.0818191910428158,a=lat*Math.PI/180,l=Math.log(Math.tan(Math.PI/4+a/2)*((1-e*Math.sin(a))/(1+e*Math.sin(a)))**(e/2)),r=11754255.426*Math.exp(-n*l),g=n*(lon-3)*Math.PI/180;return[2834.095833154667*(7e5+r*Math.sin(g))/1e6+308.6156254984671-2000,20190.450749559335-2834.095833154667*(12655612.05-r*Math.cos(g))/1e6-1400]};
const cree=async(racine,horloge,surBouge)=>{
 racine.innerHTML='<div class="w3n"><div class="w3m"><svg viewBox="0 0 28 28"><g><path d="M14 5l6.5 16-6.5-4-6.5 4z" fill="#fff"/></g></svg></div></div>';
 const noms3=racine.firstChild,mob=noms3.firstChild,capG=mob.querySelector('g'),json=f=>fetch(ICI+f).then(r=>{if(!r.ok)throw r.status;return r.json()}),img=async u=>{const i=new Image;i.src=ICI+u;await i.decode();return i},IM={},IL={},IN3={};
 const D=await json('carte.json'),LA=()=>racine.clientWidth||1,HA=()=>racine.clientHeight||1;let Z=null;
 const R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));racine.prepend(R.domElement);
 const sc=new THREE.Scene,cam=new THREE.PerspectiveCamera(36,1,.05,9000);
 // ---- couleurs selon le thème
 const sombre=()=>document.documentElement.classList.contains('nuit');
 const PAL=()=>sombre()?{mer:'#0c151d',terre:'#1b1813',riv:'#1b3a4b',front:'#6f675c',lig:'#8d82c9',lgv:'#3fb4ee',hor:'#141b27',rail:'#8d877d',bal:'#2b2721',trav:'#453e35',arbre:'#2b4030'}:{mer:'#c6e2f1',terre:'#fbf5e9',riv:'#b5dcef',front:'#a49a8d',lig:'#8378b8',lgv:'#149ad6',hor:'#eef4f2',rail:'#5d5953',bal:'#e0d5c3',trav:'#a8957c',arbre:'#7fa86f'};
 const U={fog:{value:new THREE.Color},fa:{value:100},fb:{value:1000}},mats={};
 const FOG='vec4 c=vec4(mix(uC,fog,smoothstep(fa,fb,vD)),uA);gl_FragColor=c;';
 const ruban=(n,o={})=>mats[n]=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,side:2,uniforms:{...U,uC:{value:new THREE.Color},uA:{value:o.a??1},uW:{value:1},uO:{value:0},uP:{value:0},uY:{value:0},uB:{value:new THREE.Color}},
  vertexShader:'attribute vec4 n;uniform float uW,uO,uY;varying float vD,vS;void main(){vec2 p=position.xz+n.xy*(uO+n.z*uW)+vec2(n.y,-n.x)*0.;vec4 m=modelViewMatrix*vec4(p.x,uY,p.y,1.);vD=-m.z;vS=n.w;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform vec3 uC,uB,fog;uniform float uA,fa,fb,uP;varying float vD,vS;void main(){vec3 K=uC;if(uP>0.){float x=vS/uP,w=fwidth(x),t=abs(fract(x)-.5)*2.;K=mix(uB,uC,mix(smoothstep(.48+w,.48-w,t),.48,clamp(w*1.6-.4,0.,1.)));}'+FOG.replace('uC','K')+'}',extensions:{derivatives:true}});
 const aplat=n=>mats[n]=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,side:2,uniforms:{...U,uC:{value:new THREE.Color},uA:{value:1}},vertexShader:'varying float vD;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 uC,fog;uniform float uA,fa,fb;varying float vD;void main(){'+FOG+'}'});
 const geoR=L=>{const P=[],N=[],I=[];let k=0;for(const q of L){let s=0;const n=q.length/2,nx=[],nz=[];
   for(let i=0;i<n;i++){const a=Math.max(0,i-1),b=Math.min(n-1,i+1),dx=q[2*b]-q[2*a],dz=q[2*b+1]-q[2*a+1],l=Math.hypot(dx,dz)||1;nx.push(-dz/l);nz.push(dx/l)}
   for(let i=0;i<n;i++){if(i)s+=Math.hypot(q[2*i]-q[2*i-2],q[2*i+1]-q[2*i-1]);for(const e of[-1,1]){P.push(q[2*i],0,q[2*i+1]);N.push(nx[i],nz[i],e,s)}if(i){I.push(k-2,k-1,k,k-1,k+1,k)}k+=2}}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('n',new THREE.Float32BufferAttribute(N,4));g.setIndex(I);return g};
 const pose=(g,m,o)=>{const x=new THREE.Mesh(g,m);x.renderOrder=o;x.frustumCulled=false;sc.add(x);return x};
 const mer=new THREE.PlaneGeometry(16000,16000);mer.rotateX(-Math.PI/2);pose(mer,aplat('mer'),0);
 const G=D.terre.map(d=>{const q=dec(d),s=new THREE.Shape;for(let i=0;i<q.length;i+=2)i?s.lineTo(q[i],q[i+1]):s.moveTo(q[0],q[1]);return new THREE.ShapeGeometry(s)});
 const mt=aplat('terre');for(const g of G){g.rotateX(Math.PI/2);pose(g,mt,1)}
 pose(geoR(D.riv.map(dec)),ruban('riv'),2);pose(geoR(D.front.map(dec)),ruban('front'),3);
 const lig=[0,1].map(t=>geoR(D.lignes.filter(l=>l[0]==t).map(l=>dec(l.slice(1)))));
 pose(lig[0],ruban('lig'),4);pose(lig[1],ruban('lgv'),5);const coeur=pose(lig[1],ruban('lgvc'),6);
 const VOIE=['casse','route','bal','trav','railG','railD','fil'].map((n,i)=>pose(new THREE.BufferGeometry,ruban(n),7+i));
 mats.fil.depthTest=true;VOIE[6].renderOrder=21;
 const ombre=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.2,depthWrite:false}));
 // ---- arbres : images plates toujours face à la caméra
 const ca=document.createElement('canvas');ca.width=ca.height=64;const txA=new THREE.CanvasTexture(ca),NA=170;
 const dessA=c=>{const x=ca.getContext('2d');x.clearRect(0,0,64,64);x.fillStyle=sombre()?'#4b3c2e':'#8a6b4e';x.fillRect(29,42,6,21);x.fillStyle=c;for(const[a,b,r]of[[32,19,17],[20,32,14],[44,32,14],[32,36,15]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}txA.needsUpdate=true};
 const ga=new THREE.PlaneGeometry(1,1);ga.translate(0,.5,0);const arbres=new THREE.InstancedMesh(ga,new THREE.MeshBasicMaterial({map:txA,alphaTest:.5}),NA);arbres.frustumCulled=false;arbres.renderOrder=19;sc.add(arbres);
 // ---- rames en volume : flancs d'après les dessins de profil, toits et nez d'après les photos
 const jour=new THREE.HemisphereLight(0xffffff,0xdcd4c9,.98),UN={value:0},vitres=[],lueurs=[];sc.add(jour);const sol=new THREE.DirectionalLight(0xfff6e8,.3);sol.position.set(-3,7,4);sc.add(sol);
 const PX=626,MOD={
  reseau:{h:145,w:.0775,b:[0,736,1452,2080,2707,3335,3963,4590,5217,5933,6670],ep:28,cr:[8,5],toit:'#7b8087',nerv:'#666b72',voit:'#a0a5ac',nv:'#8a9098',cab:'#24282e',bout:'#e4e6e7',bandeau:'#33363b',vit:[88,150],filet:1,gr:[222,548],panto:630},
  inoui:{h:150,w:.0775,b:[0,782,1502,2127,2752,3376,4001,4625,5250,5971,6752],ep:13,cr:[4,0],toit:'#7d858e',nerv:'#69717a',voit:'#929ba5',nv:'#7c858f',cab:'#363a41',bout:'#eef0f1',bandeau:'#363a41',vit:[70,152],filet:1,gr:[236,520],panto:664},
  ouigo:{h:150,w:.0775,b:[0,782,1503,2131,2764,3388,4013,4640,5280,6008,6789],ep:13,cr:[4,0],toit:'#43444b',nerv:'#33343a',voit:'#43444b',nv:'#33343a',cab:'#3c3d44',bout:'#08a3c0',bandeau:'#3a3b42',vit:[70,152],filet:0,gr:[236,520],panto:664}};
 const toile=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
 // toit vu de dessus : en long, la distance au nez ; en travers, d'un bord à l'autre
 const peintToit=(o,LM)=>{const[c,x]=toile(1024,512),A=(n,u0,v0,u1,v1,col)=>{x.fillStyle=col;x.fillRect(u0/LM*1024,n*128+v0*128,(u1-u0)/LM*1024,(v1-v0)*128)};
  const poly=(n,q,col)=>{x.fillStyle=col;x.beginPath();q.forEach(([u,v],i)=>x[i?'lineTo':'moveTo'](u/LM*1024,(n+v)*128));x.fill()};
  // motrice
  const R0=o===MOD.reseau,IN=o===MOD.inoui;A(0,0,0,LM,1,o.toit);A(0,0,0,206,1,o.cab);A(0,0,0,24,1,o.bout);
  const sym=(q,col)=>{poly(0,q,col);poly(0,q.map(([u,v])=>[u,1-v]),col)};
  A(0,0,0,206,1,o.bout);const P2=(q,col)=>poly(0,[...q,...q.map(([u,v])=>[u,1-v]).reverse()],col);
  // bandeau : arrondi en U en bas, il s'élargit jusqu'à devenir le toit
  const U1=[[10.5,.5],[10.8,.4],[12,.3],[14.5,.215],[19,.155],[26,.118],[44,.1],[70,.085],[104,.06],[140,.035],[172,.008],[180,0],[212,0]];
  const deg=(x0,x1,cs)=>{const G=x.createLinearGradient(x0/LM*1024,0,x1/LM*1024,0);cs.forEach(([p,c])=>G.addColorStop(p,c));return G};
  if(IN)sym([[20,.13],[27,.07],[44,.035],[70,.018],[104,.004],[140,0],[176,0],[190,0],[172,.02],[140,.05],[104,.085],[70,.11],[44,.125],[27,.15],[20,.18]],deg(26,190,[[0,'#a03aa8'],[.22,'#8d2f9b'],[.34,'#c01648'],[.75,'#d81e2c'],[.92,'#8d3aa0'],[1,'#7d4596']]));
  if(R0){A(0,0,0,212,1,o.bandeau);sym([[3,0],[108,0],[116,.03],[102,.15],[72,.135],[40,.1],[10,.07],[3,.06]],'#c8174f')}else P2(U1,o.bandeau);
  x.strokeStyle='#1b1d21';x.lineWidth=1.6;x.beginPath();(R0?[[46,.0],[51,.2],[53,.5],[51,.8],[46,1]]:[[19,.17],[20.5,.3],[21,.5],[20.5,.7],[19,.83]]).forEach(([u,v],i)=>x[i?'lineTo':'moveTo'](u/LM*1024,v*128));x.stroke();
  // optiques et grille
  const ov=(u,v,a,b,col,t=0)=>{x.fillStyle=col;x.beginPath();x.ellipse(u/LM*1024,v*128,a/LM*1024,b*128,t,0,7);x.fill()};
  if(R0){for(const[u,w]of[[17,1.2]])A(0,u,.075,u+w,.925,'#15171a');for(const g of[1,-1]){const q=(a,c)=>poly(0,a.map(([u,d])=>[u,.5+g*d*.87]),c);
    q([[20,.1],[21,.4],[26,.485],[41,.49],[42,.44],[39,.1]],'#202327');q([[21.5,.115],[22.5,.39],[27,.47],[39.5,.475],[40.5,.43],[37.5,.115]],'#6e777d');q([[23,.13],[24,.26],[36,.28],[36,.13]],'#4d555b');q([[34,.15],[35,.42],[39,.43],[37,.15]],'#98a2a8');
    ov(30,.5+g*.325,4.6,.05,'#5d646a');ov(30,.5+g*.325,3.5,.038,'#ffe6a8');ov(30,.5+g*.325,2,.021,'#fffbf0')}}
  else for(const g of[1,-1]){const q=(a,c)=>poly(0,a.map(([u,d])=>[u,.5+g*d]),c);
    q([[22,.16],[23,.3],[27,.368],[33,.372],[39,.33],[40,.15],[35,.135],[26,.14]],'#59616a');q([[23.2,.165],[24.2,.295],[27.5,.356],[32.5,.36],[37.8,.32],[38.8,.155],[34.5,.145],[26.5,.148]],'#23282e');
    q([[25,.17],[26,.25],[36,.25],[37,.165]],'#7d8890');q([[33,.18],[34,.3],[37,.3],[37.5,.17]],'#b6c0c6');
    ov(30,.5+g*.295,4.6,.046,'#4a5158');ov(30,.5+g*.295,3.6,.036,'#ffdf9c');ov(30,.5+g*.295,2,.02,'#fffaf0')}
  if(!R0)A(0,0,.4955,21,.5045,'#2a2d32');
  if(R0){A(0,22,.425,38,.575,'#0e1013');for(let j=0;j<7;j++)A(0,23,.434+j*.02,37,.443+j*.02,'#6a7076')}else{A(0,24,.375,38,.625,'#0b0d10');for(let j=0;j<11;j++)A(0,25,.385+j*.0215,37,.394+j*.0215,'#6a7177')}
  const[g0,g1]=o.vit;
  if(R0){A(0,g0-17,0,212,1,'#1b1d20');A(0,g0-17,.03,g0-14.5,.97,'#5b6167');for(const w of[0,1]){const q=(a,c)=>poly(0,a.map(([u,v])=>[u,w?1-v:v]),c);q([[g0-11,.075],[g1-12,.1],[g1-7,.455],[g0-11,.468]],'#3a4046');q([[g0-9,.09],[g1-14,.115],[g1-10,.443],[g0-9,.455]],'#1c2730');q([[g0-7,.12],[g1-20,.14],[g1-30,.3],[g0-7,.36]],'#46596a')}
   x.strokeStyle='#08090b';x.lineWidth=2;for(const w of[.2,.62]){x.beginPath();x.moveTo((g0-12)/LM*1024,(w+.18)*128);x.lineTo((g0+20)/LM*1024,(w+.02)*128);x.stroke()}A(0,g1+14,.38,g1+30,.62,'#8d9296')}
  else{P2([[g0-1,.5],[g0,.2],[g0+3,.185],[g1-4,.165],[g1,.185],[g1+1,.5]],'#101317');P2([[g0+3,.5],[g0+4,.215],[g1-6,.195],[g1-3,.5]],'#22303c');poly(0,[[g0+6,.24],[g1-9,.22],[g1-22,.47],[g0+6,.42]],'#4d6475');
   x.strokeStyle='#0a0c0e';x.lineWidth=2.5;x.beginPath();x.moveTo((g0+2)/LM*1024,.62*128);x.lineTo((g0+14)/LM*1024,.5*128);x.lineTo((g0+40)/LM*1024,.43*128);x.stroke();
   for(let j=0;j<5;j++)A(0,g0-12,.205+j*.12,g0-3,.31+j*.12,'#0a0c0f');A(0,g1+14,.4,g1+26,.6,'#1a1d21');ov(g1+20,.5,3.4,.034,'#a89480')}
  const[a,b]=o.gr,noir=o===MOD.ouigo,som=noir?'#2c2d33':'#4a5058',clr=noir?'#4d4e56':o===MOD.reseau?'#878c93':'#8b939c',LG=LM;
  // dégradé doux entre la cabine et le toit
  for(let i=0;i<24;i++){x.globalAlpha=1-i/24;A(0,204+i*1.4,0,206+i*1.4,1,o.cab)}x.globalAlpha=1;
  // capot central en relief, joints fins, ouïes latérales étroites
  A(0,a-6,.24,b+6,.76,clr);A(0,a-6,.232,b+6,.246,som);A(0,a-6,.754,b+6,.768,som);
  for(let u=a;u<=b;u+=(b-a)/6)A(0,u,.24,u+1.2,.76,o.nerv);
  for(const v of[.07,.82]){A(0,a,v,b,v+.11,som);for(let u=a+2;u<b;u+=5)A(0,u,v+.012,u+1.6,v+.098,noir?'#1d1e22':'#3d444c')}
  for(let j=1;j<6;j+=2){const u=a+(b-a)/6*j;x.strokeStyle=o.nerv;x.lineWidth=2;for(const w of[20,13]){x.beginPath();x.ellipse((u+(b-a)/12)/LM*1024,64,w*1.1,w,0,0,7);x.stroke()}}
  // logement du pantographe
  A(0,o.panto-64,.14,o.panto+70,.86,som);A(0,o.panto-60,.17,o.panto+66,.83,noir?'#33343a':'#757d87');A(0,o.panto+76,.485,LG,.515,'#33363b');A(0,b+14,.485,o.panto-66,.515,'#33363b');
  // voitures
  A(1,0,0,LM,1,o.voit);for(let u=0;u<LM;u+=o===MOD.reseau?15:31)A(1,u,.03,u+1.5,.97,o.nv);for(const v of[.03,.3,.5,.7,.96])A(1,0,v-.006,LM,v+.008,o.nv);
  A(1,60,.4,150,.6,o.nv);A(1,LM-160,.4,LM-70,.6,o.nv);A(1,0,0,7,1,'#2b2d31');A(1,LM-7,0,LM,1,'#2b2d31');
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t};
 // ---- motrice Duplex : modèle 3D fourni, cotes en mètres, repeint par projection latérale
 const oct=(b,A)=>new A(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer),GM=[],BOG=[],monte=(O,R)=>{const[lg,lp,ez,el,pb,hp]=R?[22.33,774,1.053,.838,3.67,.766]:[20.88,729,1.043,1.066,3.25,.955],p=oct(O.p,Int16Array),n=oct(O.n,Int8Array),k=oct(O.k,Uint8Array),c=oct(O.c,Uint8Array),N=k.length,i=new THREE.BufferAttribute(oct(O.i,Uint32Array),1),C=new Float32Array(3*N),Z=new Float32Array(3*N);for(let j=0;j<3*N;j++){C[j]=c[j]/255;Z[j]=n[j]/120}
  return[.2,hp].map(f=>{const P=new Float32Array(3*N);for(let j=0;j<N;j++){let y=p[3*j+1]/1000;if(k[j]==4)y=pb+(y-pb)*f;P[3*j]=p[3*j]/1000/lg*lp/PX;P[3*j+1]=y*ez/MT;P[3*j+2]=p[3*j+2]/1000*el/MT}
   const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Z,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('genre',new THREE.BufferAttribute(new Float32Array(k),1));g.setIndex(i);return g})};
 // bogie repris de la motrice, recentré, pour toutes les voitures
 const bogie=(g,R)=>{const s=g[1],ix=s.index.array,k=s.attributes.genre.array,I=[];for(const i of ix)if(k[i]==8)I.push(i);const q=new THREE.BufferGeometry;for(const a of['position','normal','color'])q.setAttribute(a,s.attributes[a]);q.setIndex(I);return{q,x:(R?191:624.6)/PX}},mBo=new THREE.MeshPhongMaterial({vertexColors:true,side:2,shininess:25,specular:'#222'});mBo.color.setScalar(1.55);
 const peinture=(k,feu)=>{const RZ=k=='reseau',HT=RZ?'145.':'150.',LT=RZ?'736.':'782.';const t=new THREE.Texture(IL[k]);t.anisotropy=8;t.needsUpdate=true;const m=new THREE.MeshPhongMaterial({vertexColors:true,side:2,shininess:38,specular:'#2b2b2b'});
  m.customProgramCacheKey=()=>RZ?'r':'d';m.onBeforeCompile=s=>{s.uniforms.uL={value:t};s.uniforms.uN=UN;s.uniforms.uF={value:new THREE.Color(feu)};s.uniforms.uT={value:new THREE.Color(MOD[k].toit)};s.vertexShader='attribute float genre;varying float vG;varying vec3 vO,vM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=genre;vO=position;vM=normal;');
   s.fragmentShader='uniform sampler2D uL;uniform vec3 uT,uF;uniform float uN;varying float vG;varying vec3 vO,vM;\n'+s.fragmentShader.replace('#include <color_fragment>',`float px=vO.x*626.,py=${HT}-vO.y*626.;vec3 q=texture2D(uL,vec2(clamp(px/${LT},.001,.999),1.-(clamp(py,1.,${HT}-1.)/${HT}+(vO.z<0.?1.:0.))*.5)).rgb,f=vColor;float la=abs(vO.z)*18.63;
${RZ?`
    if(vG>.5&&vG<1.5){f=q;if(px<100.&&py>50.&&py<97.&&q.g<.6){float bo=mix(1.2,.84,clamp((px-22.)/68.,0.,1.));f=mix(vec3(.15,.165,.19),vec3(.79,.085,.3),smoothstep(bo-.012,bo+.012,la));}if(px<45.&&py>93.&&py<104.)f=vec3(.95,.955,.96);if(py<28.&&px>218.)f=abs(vM.y)>.8?uT:vec3(.33,.345,.36);if(px>222.&&px<437.&&py>10.&&py<28.&&abs(vM.y)<.8)f=vec3(.17,.185,.2);f*=.97;}
    else if(vG>1.5&&vG<2.5)f=vec3(.12,.17,.21)+vec3(.16,.22,.27)*smoothstep(.2,.95,abs(vM.y));
    else if(vG>2.5&&vG<3.5){f=vec3(.3,.33,.36);if(px<60.){float b=min(length(vec2((py-85.)/3.6,(la-.98)/.12)),length(vec2((py-85.)/3.6,(la-.66)/.12)));f=mix(uF,f,smoothstep(.75,1.,b));}}
    else if(vG>4.5&&vG<5.5)f=vec3(.2,.205,.22);
    else if(vG>5.5&&vG<7.5)f=px<60.?(py<104.?vec3(.93,.935,.94):vec3(.27,.275,.29)):q*.8;`:`
    if(vG>.5&&vG<1.5){float h=smoothstep(.72,.9,abs(vM.y))*smoothstep(168.,178.,px)*step(py,40.);f=mix(q,uT,h);if(px>62.&&px<172.&&la<.74)f=vec3(.12,.125,.14);if(px>235.5&&px<519.&&py>17.&&py<33.5&&abs(vM.y)<.85)f=vec3(.2,.205,.215);f*=.91;}
    else if(vG>1.5&&vG<2.5)f=vec3(.1,.14,.18)+vec3(.2,.27,.33)*smoothstep(.2,.95,abs(vM.y));if(vG>1.5&&vG<3.5&&px<50.){float b=length(vec2((px-30.)/5.2,(la-.74)/.15));f=mix(uF,vec3(.3,.33,.36),smoothstep(.75,1.,b));}
    else if(vG>2.5&&vG<3.5&&px>50.)f=vec3(.2,.29,.36);
    else if(vG>4.5&&vG<5.5)f=px<200.?vec3(.13,.135,.15):vColor;
    else if(vG>5.5&&vG<7.5)f=q*.72;else if(vG<.5&&px<64.&&la<.05&&py<128.)f=mix(q,vec3(.1),.35);`}
    if((vG<.5||vG>7.5)&&py>105.)f*=1.5;
    diffuseColor.rgb=f;
    if(vG>1.5&&vG<3.5){if(px<62.)totalEmissiveRadiance+=uF*uN*(1.-smoothstep(.0,.25,length(f-uF)))*1.1;else totalEmissiveRadiance+=vec3(.09,.08,.05)*uN;}`)};return m};
 // ---- nuit : phares, halos, lumière des vitres au sol
 const degrade=(w,h,f)=>{const[c,x]=toile(w,h),im=x.createImageData(w,h);for(let y=0;y<h;y++)for(let i=0;i<w;i++){const a=cl(f((i+.5)/w,(y+.5)/h),0,1)*255,j=4*(y*w+i);im.data[j]=im.data[j+1]=im.data[j+2]=255;im.data[j+3]=a}x.putImageData(im,0,0);return new THREE.CanvasTexture(c)},
  tFa=degrade(128,64,(u,v)=>{const l=.22+.78*u,z=Math.abs(v-.5)*2/l;return Math.pow(1-u,1.6)*Math.min(1,u*9)*Math.pow(Math.max(0,1-z*z),1.3)}),tHa=degrade(64,64,(u,v)=>Math.pow(Math.max(0,1-Math.hypot(u-.5,v-.5)*2),2.4)),tBo=degrade(64,64,(u,v)=>Math.pow(Math.sin(Math.PI*v),2)*Math.min(1,u*8,(1-u)*8)),
  lueur=(t,c,o,dt=true)=>{const m=new THREE.MeshBasicMaterial({map:t,color:c,transparent:true,opacity:0,depthWrite:false,depthTest:dt,blending:THREE.AdditiveBlending,side:2});lueurs.push([m,o]);return m},
  mFa=lueur(tFa,'#ffe7b0',.62,false),mFv=lueur(tFa,'#fff0cc',.16),mBl=lueur(tHa,'#fff3d0',.95),mRo=lueur(tHa,'#ff2a30',.8),mSo=lueur(tBo,'#ffcf86',.2,false),
  feux=(g,X,inv)=>{const add=(q,o)=>{q.renderOrder=o;q.frustumCulled=false;g.add(q)};
   for(const z of[-.043,.043]){const t=inv?.05:.085,q=new THREE.Mesh(new THREE.PlaneGeometry(t,t),inv?mRo:mBl);q.position.set(X(22),.1,z);q.userData.face=1;add(q,23)}
   if(!inv){const q=new THREE.Mesh(new THREE.PlaneGeometry(4.2,1.15).rotateX(-Math.PI/2).rotateY(Math.PI),mFa);q.position.set(X(0)-2.02,.004,0);add(q,18);
    for(const a of[-.5,.5]){const v=new THREE.Mesh(new THREE.PlaneGeometry(1.9,.34).rotateX(a).rotateY(Math.PI),mFv);v.position.set(X(0)-.9,.1,0);add(v,22)}}};
 const rame=k=>{const o=MOD[k],im=IM[k],[c,x]=toile(4096,512),B=o.b,fin=B[10],mi=B[5],H=o.h,y2=p=>(H-p)/PX,LM=800;
  const bout=P=>{x.fillStyle=o.bout;for(const q of[0,1]){const u=p=>(q?(fin-p-mi)/(fin-mi):p/mi)*4096,y=p=>q*256+p/H*256;x.beginPath();P.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](u(a),y(b)));x.fill()}};
  bout(k=='reseau'?[[0,90],[40,78],[40,136],[0,136]]:[[0,96],[40,78],[40,136],[0,136]]);
  x.drawImage(im,0,0,mi,H,0,0,4096,256);x.drawImage(im,mi,0,fin-mi,H,0,256,4096,256);bout(k=='reseau'?[[0,90],[27,80],[34,96],[34,114],[0,114]]:[[0,96],[14,90],[17,127],[0,136]]);
  if(k=='reseau'){const bl=o.bout;o.bout='#f1f2f3';bout([[30,82],[60,66],[81,55],[81,68],[60,84],[30,100]]);o.bout='#3d4146';bout([[0,113.5],[40,113.5],[104,111],[104,135],[0,135]]);o.bout=bl}
  if(k!='reseau'){x.fillStyle=k=='ouigo'?'#05a0bd':'#c8c8c8';for(const u of[636,fin-694])x.fillRect(u<mi?u/mi*4096:(u-mi)/(fin-mi)*4096,(u<mi?0:256)+3/H*256,58/mi*4096,20/H*256)}
  {const ht=k=='reseau'?109:116;for(const[p,w]of[[B[1]+(k=='reseau'?101:99),72],[B[9]-100,72],...B.slice(2,9).map(b=>[b,64])])for(const q of[0,1]){const u=v=>(q?(v-mi)/(fin-mi):v/mi)*4096;x.save();x.beginPath();x.rect(0,q*256,4096,256);x.clip();x.globalCompositeOperation='destination-out';x.beginPath();[[p-w-6,H],[p-w,H-9],[p-w+9,ht],[p+w-9,ht],[p+w,H-9],[p+w+6,H]].forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](u(a),q*256+b/H*256));x.fill();x.restore()}}
  const tx=new THREE.CanvasTexture(c);tx.anisotropy=8;
  const[cn,xn]=toile(4096,512);xn.fillRect(0,0,4096,512);xn.drawImage(IN3[k],0,0,mi,H,0,0,4096,256);xn.drawImage(IN3[k],mi,0,fin-mi,H,0,256,4096,256);const tn=new THREE.CanvasTexture(cn);tn.anisotropy=8;
  const[ca2,cx]=toile(im.width,H);cx.drawImage(im,0,0);const da=cx.getImageData(0,0,im.width,H).data,haut0=px=>{px=cl(px|0,0,im.width-1);for(let y=0;y<H;y++)if(da[4*(y*im.width+px)+3]>128)return y;return H};
  const uv=(px,y,q)=>[cl(q?(px-mi)/(fin-mi):px/mi,.0003,.9997),1-((q*256+1.5+y/H*253)/512)];
  const mS=new THREE.MeshLambertMaterial({map:tx,alphaTest:.45,side:2,emissiveMap:tn,emissive:0xffffff,emissiveIntensity:0}),mR=new THREE.MeshLambertMaterial({map:peintToit(o,LM),side:2}),mN=new THREE.MeshLambertMaterial({color:'#26272b',side:2}),mF=new THREE.MeshLambertMaterial({color:o.nv,side:2}),mB=new THREE.MeshLambertMaterial({color:o.bout,side:2}),mM=[peinture(k,'#fff6d8'),peinture(k,'#e0202a')];
  vitres.push(mS);
  return B.slice(0,-1).map((a,n)=>{const b=B[n+1],len=b-a,L=len/PX,loc=n==0||n==9,g=new THREE.Group,inv=n==9,X=s=>inv?L/2-s/PX:s/PX-L/2;
   if(loc&&mM){const q=new THREE.Mesh(GM[+(k!='reseau')][1],mM[+inv]);q.rotation.y=inv?Math.PI:0;q.position.x=X(0);g.add(q);const s0=X(len-12),s1=X(len+4),so=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(s1-s0),.15,o.w*1.7),mN);so.position.set((s0+s1)/2,.135,0);g.add(so);const om=ombre.clone();om.scale.set(L*1.01,1,o.w*2.2);g.add(om);g.traverse(z=>z.renderOrder=z==om?18:20);feux(g,X,inv);g.visible=false;sc.add(g);return{g,L}}
   const RZ=k=='reseau',tn=s=>RZ?(s<10?mix(99,haut0(10),s/10):haut0(s)):s<8?mix(118,haut0(8),Math.sqrt(s/8)):haut0(s),S=loc?[.2,1.2,3,6,10,15,21,28,36,46,58,72,88,106,126,148,170,190,215,260,len*.5,len-3]:n==1||n==8?[3,16,32,48,64,120,180,240,290,330,400,len-3]:[3,len/2,len-3];
   const prof=S.map(s=>{const bosse=k=='reseau'&&(n==1||n==8),pd=loc?s:n==8?len-s:s,px=loc?s:a+s;
    let t=loc?(s>=190?o.cr[0]:Math.max(tn(s),o.cr[0])):k!='reseau'&&(n==1||n==8)?mix(13,o.cr[1],ss(cl(pd/64,0,1))):bosse?cl((pd-170)/150,0,1)*17+1:k=='reseau'?16:o.cr[1];
    const nz=loc?cl(s/200,0,1):1,wf=!loc?1:RZ?(.74+.26*Math.pow(1-Math.pow(1-cl(s/185,0,1),2),.85))*Math.pow(cl((s+1)/11,0,1),.17):Math.pow(1-Math.pow(1-cl(s/165,0,1),3.9),.42),ep=loc?Math.max(t+(RZ?mix(2.5,11,ss(cl(s/70,0,1))):9+(1-nz)*9),nz<1?0:o.ep):bosse?Math.max(o.ep-9,t+10):Math.max(o.ep,t+9);
    return{s,x:X(s),t,e:Math.min(ep,H-22),w:o.w*wf}});
   // dessous du nez : ligne régulière, puis la caisse redescend vers les bogies
   const li=p=>(H-mix(RZ?133:130,H,ss(cl((p.s-24)/66,0,1))))/(H-p.e);
   // flancs
   const FB=k=='reseau'?.2:.225,F=[[0,.84],[.07,.88],[FB,.975],[FB+.03,1],[.45,1],[.8,1],[1,k=='reseau'?.95:.94]],NF=F.length,FT=F[NF-1][1],lat=(p,f,l)=>loc&&f<FB+.01?mix(.95,l,ss(cl((p.s-92)/14,0,1))):l;
   for(const cote of[1,-1]){const P=[],T=[],I=[];
    prof.forEach((p,i)=>{const px=loc?((cote>0)!=inv?p.s:fin-p.s):cote>0?a+p.s:fin-a-p.s,q=loc?(px<mi?0:1):((cote>0?a+len/2:fin-a-len/2)<mi?0:1);
     F.forEach(([f,l])=>{P.push(p.x,y2(p.e)*(loc?Math.max(f,li(p)):f),cote*p.w*lat(p,f,l)*(loc&&p.s<60&&f<.3?.95:1));T.push(...uv(px,H-(H-p.e)*(loc?Math.max(f,li(p)):f),q))});
     if(i)for(let j=0;j<NF-1;j++){const u=i*NF+j,v=u-NF;I.push(v,u,v+1,u,u+1,v+1)}});
    const q=new THREE.BufferGeometry;q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));q.setIndex((cote>0)==inv?I.reverse():I);q.computeVertexNormals();g.add(new THREE.Mesh(q,mS))}
   // toit bombé
   {const P=[],T=[],I=[],N=10;prof.forEach((p,i)=>{const le=FT;for(let j=0;j<=N;j++){const th=Math.PI*j/N,co=Math.cos(th),z=-Math.sign(co)*Math.pow(Math.abs(co),.75)*p.w*le;P.push(p.x,y2(p.e)+(y2(p.t)-y2(p.e))*Math.pow(Math.sin(th),.8),z);const su=loc?p.s:p.s/len*LM;T.push(su/LM,1-((loc?0:128)+2+(z/(p.w*le)*.5+.5)*124)/512)}
     if(i)for(let j=0;j<N;j++){const u=i*(N+1)+j,v=u-N-1;I.push(v,v+1,u,u,v+1,u+1)}});
    const q=new THREE.BufferGeometry;q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));q.setIndex(inv?I.reverse():I);q.computeVertexNormals();g.add(new THREE.Mesh(q,mR))}
   // faces des bouts
   if(loc&&RZ){const p=prof[0],av=inv?1:-1,P=[],C=[],I=[],cb=[.88,.9,.905],cd=[.2,.215,.235],LI=[[133,.93,cd,0],[128,.985,cd,.6],[113.6,1,cd,1],[113.5,1,cb,1],[106,1,cb,1],[p.e,.995,cb,.7],[p.t+.3,.97,cb,0]],N=12;
    for(const[y,l,c,bo]of LI)for(let j=0;j<=N;j++){const z=j/N*2-1;P.push(p.x+av*(.0075*bo*(1-z*z)),y2(y),z*p.w*l);C.push(...c)}
    for(let a=1;a<LI.length;a++)for(let j=0;j<N;j++){const u=a*(N+1)+j,v=u-N-1;I.push(v,v+1,u,u,v+1,u+1)}
    const q=new THREE.BufferGeometry;q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('color',new THREE.Float32BufferAttribute(C,3));q.setIndex(I);q.computeVertexNormals();g.add(new THREE.Mesh(q,new THREE.MeshLambertMaterial({vertexColors:true,side:2})))}
   for(const i of loc&&RZ?[prof.length-1]:[0,prof.length-1]){const p=prof[i],P=[p.x,y2((p.e+H)/2),0],I=[],v=[];for(const[f,l]of F)if(loc||f>=FB)v.push([y2(p.e)*Math.max(f,loc&&!i?li(p):0),p.w*lat(p,f,l)]);for(let j=1;j<8;j++){const th=Math.PI*j/8,co=Math.cos(th);v.push([y2(p.e)+(y2(p.t)-y2(p.e))*Math.pow(Math.sin(th),.8),Math.sign(co)*Math.pow(Math.abs(co),.75)*p.w*FT])}for(const[f,l]of[...F].reverse())if(loc||f>=FB)v.push([y2(p.e)*Math.max(f,loc&&!i?li(p):0),-p.w*lat(p,f,l)]);
    if(loc&&!i){const yc=v.reduce((q,w)=>q+w[0],0)/v.length,n=v.length,av=inv?1:-1;P[0]=p.x+av*.0042;P[1]=yc;
      [[1,0],[.93,.0018],[.7,.0034]].forEach(([k,d])=>v.forEach(([y,z])=>P.push(p.x+av*d,yc+(y-yc)*k,z*k)));
      for(let c=0;c<2;c++)for(let j=0;j<n;j++){const A=1+c*n+j,B2=1+c*n+(j+1)%n;I.push(A,B2,A+n,B2,B2+n,A+n)}for(let j=0;j<n;j++)I.push(0,1+2*n+j,1+2*n+(j+1)%n)}
     else{v.forEach(([y,z])=>P.push(p.x,y,z));for(let j=1;j<=v.length;j++)I.push(0,j,j%v.length+1);}const q=new THREE.BufferGeometry;q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);q.computeVertexNormals();g.add(new THREE.Mesh(q,loc&&!i?mB:mN))}
   const boite=(x0,x1,y0,y1,w,m=mN)=>{const q=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,2*w),m);q.position.set((x0+x1)/2,(y0+y1)/2,0);g.add(q);return q};
   {const bo=BOG[+(k!='reseau')],ce=k=='reseau'?101:99,pose=p=>{const q=new THREE.Mesh(bo.q,mBo);q.position.x=X(p)-bo.x;g.add(q)},ca=n==1?[[3,ce-74],[ce+74,len-66]]:n==8?[[66,len-174],[len-26,len-3]]:[[66,len-66]];
    if(n>1)pose(0);if(n==1)pose(ce);if(n==8)pose(len-100);
    for(const[u,v]of ca)boite(X(u),X(v),.0185,.056,o.w*.84);boite(X(3),X(len-3),.0545,.062,o.w*.93)}if(n<9)boite(L/2-.012,L/2+.03,.05,y2(k=='reseau'&&(n==0||n==8)?20:k=='reseau'?26:14),o.w*.86);
   if(loc){const pc=new THREE.Mesh(new THREE.CylinderGeometry(.95,1,.044,28),new THREE.MeshLambertMaterial({color:k=='reseau'?'#2c2f33':'#3a3d42'}));pc.scale.set((k=='reseau'?44:52)/PX,k=='reseau'?.62:1,o.w*(k=='reseau'?.74:.93));pc.position.set(X(66),k=='reseau'?.022:.034,0);g.add(pc);if(k=='reseau'){const j=new THREE.Mesh(new THREE.BoxGeometry(.0112,.03,.0012),mN);j.position.set(X(-2.4),y2(112),0);g.add(j)}}
   if(loc){const mG=new THREE.MeshLambertMaterial({color:'#4a4e54'}),barre=(a,b,e,m=mG)=>{const A=new THREE.Vector3(...a),Z=new THREE.Vector3(...b),q=new THREE.Mesh(new THREE.BoxGeometry(e,e,A.distanceTo(Z)),m);q.position.copy(A).add(Z).multiplyScalar(.5);q.lookAt(Z);g.add(q)},
     x0=X(o.panto),y0=y2(o.cr[0])-.002,d=inv?-1:1,h1=inv?.29-y0-.002:.02,bx=.045,pied=[x0+bx*d,y0+.011,0],coude=[x0-(inv?.04:.06)*d,y0+(inv?h1*.5:.016),0],tete=[x0+(inv?.02:.035)*d,y0+h1,0];
    for(const u of[-bx,bx])for(const z of[-.024,.024])barre([x0+u,y0-.002,z],[x0+u,y0+.009,z],.006,mN);
    for(const z of[-.024,.024])barre([x0-bx,y0+.01,z],[x0+bx,y0+.01,z],.0035);for(const u of[-bx,bx])barre([x0+u,y0+.01,-.024],[x0+u,y0+.01,.024],.0035);
    barre(pied,coude,.0055);for(const z of[-.011,.011])barre([coude[0],coude[1],z*.4],[tete[0],tete[1]-.003,z],.003);
    for(const u of[-.006,.006])barre([tete[0]+u,tete[1],-.042],[tete[0]+u,tete[1],.042],.003,mN)}
   const om=ombre.clone();om.scale.set(L*1.01,1,o.w*2.2);om.renderOrder=18;g.add(om);g.traverse(q=>{if(q!=om)q.renderOrder=20});{const q=new THREE.Mesh(new THREE.PlaneGeometry(L,.62).rotateX(-Math.PI/2),mSo);q.position.y=.003;q.renderOrder=18;g.add(q)}g.visible=false;sc.add(g);return{g,L}})};
 const RAME={},pret={};
 const prepare=k=>!k?null:pret[k]??=(async()=>{const R=+(k!='reseau'),[a,b]=await Promise.all([img('../rames/'+{reseau:'inoui-reseau',inoui:'inoui-duplex',ouigo:'ouigo-duplex'}[k]+'.png'),img(k+'_m.png'),GM[R]?0:json(['reseau','duplex'][R]+'_3d.json').then(O=>{if(!GM[R]){GM[R]=monte(O,R);BOG[R]=bogie(GM[R],R)}})]);IM[k]=a;IL[k]=b;IN3[k]=await img(k+'_n.png');RAME[k]=rame(k)})().catch(e=>{delete pret[k];throw e});
 // ---- poteaux de caténaire
 const NP=44,gp=(()=>{const P=[],I=[];let k=0;for(const[cx,cy,cz,sx,sy,sz]of[[0,.19,0,.012,.38,.012],[0,.35,-.085,.007,.007,.17],[0,.302,-.085,.004,.004,.17]]){for(const X of[-1,1])for(const Y of[-1,1])for(const Z of[-1,1])P.push(cx+X*sx/2,cy+Y*sy/2,cz+Z*sz/2);for(const f of[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])I.push(k+f[0],k+f[1],k+f[2],k+f[0],k+f[2],k+f[3]);k+=8}const q=new THREE.BufferGeometry;q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);return q})();
 const mP=new THREE.MeshBasicMaterial({color:'#7c858c',side:2}),poteaux=new THREE.InstancedMesh(gp,mP,NP);poteaux.frustumCulled=false;poteaux.renderOrder=19;sc.add(poteaux);
 // ---- trajets
 // un trajet est fait de morceaux : le train change de sens entre deux, quand il repart d'une gare par où il est venu
 const morceau=(q0,PAS=.1)=>{const s0=[0];for(let i=2;i<q0.length;i+=2)s0.push(s0[s0.length-1]+Math.hypot(q0[i]-q0[i-2],q0[i+1]-q0[i-1]));const L=s0[s0.length-1]||1e-6;
  const N=Math.max(2,Math.ceil(L/PAS)),q1=new Float64Array(2*N+2);for(let i=0,j=0;i<=N;i++){const x=i/N*L;while(j<s0.length-2&&s0[j+1]<x)j++;const f=cl((x-s0[j])/(s0[j+1]-s0[j]||1),0,1);q1[2*i]=mix(q0[2*j],q0[2*j+2],f);q1[2*i+1]=mix(q0[2*j+1],q0[2*j+3],f)}
  let q=q1;for(let k=0;k<4;k++){const z=new Float64Array(q.length),W=9;for(let i=0;i<=N;i++){const w=Math.min(W,i,N-i);let a=0,b=0;for(let j=i-w;j<=i+w;j++){a+=q[2*j];b+=q[2*j+1]}z[2*i]=a/(2*w+1);z[2*i+1]=b/(2*w+1)}q=z}
  return{q,r:s0.map(x=>Math.round(x/L*N))}};
 const voie3=t=>{const Q=t.p,n=Q.length/2,vers=(i,d)=>{let j=i,l=0;while(j+d>=0&&j+d<n&&l<1.5){l+=Math.hypot(Q[2*j+2*d]-Q[2*j],Q[2*j+2*d+1]-Q[2*j+1]);j+=d}const x=Q[2*j]-Q[2*i],y=Q[2*j+1]-Q[2*i+1],h=Math.hypot(x,y)||1;return[x/h,y/h]},
   bouts=[0,...t.i.slice(1,-1).filter(i=>i>0&&i<n-1&&(([a,b],[c,d])=>a*c+b*d>.5)(vers(i,-1),vers(i,1))),n-1],q=[],s=[],c=[],L=[],sg=[];let tot=0;
  for(let k=0;k+1<bouts.length;k++){const a=bouts[k],b=bouts[k+1],{q:m,r}=morceau(Q.slice(2*a,2*b+2)),d=s.length;c.push(d);for(let i=0;i<m.length;i+=2){if(i)tot+=Math.hypot(m[i]-m[i-2],m[i+1]-m[i-1]);q.push(m[i],m[i+1]);s.push(tot)}L.push(m);t.i.forEach((i,u)=>{if(i>=a&&i<=b)sg[u]=s[d+r[i-a]]})}
  c.push(s.length);return{...t,q,s,c,tot,sg,geo:geoR(L)}};
 // morceau où se trouve le train ; avant et après, la voie continue tout droit
 const part=(T,x)=>{let k=0;while(k<T.c.length-2&&x>=T.s[T.c[k+1]])k++;return[T.c[k],T.c[k+1]-1]};
 const at=(T,x,ref=x)=>{const{q,s}=T,[lo,hi]=part(T,ref);let a=lo,b=hi;if(x<=s[lo])b=lo+1;else if(x>=s[hi])a=hi-1;else while(b-a>1){const m=a+b>>1;s[m]<=x?a=m:b=m}const f=(x-s[a])/(s[b]-s[a]||1);return[mix(q[2*a],q[2*b],f),mix(q[2*a+1],q[2*b+1],f)]};
 const etat=(T,m)=>{const h=T.h,n=h.length;for(let i=0;i<n;i++){const d=h[i][1]??1e9,a=h[i][0]??-1e9;if(m<=a||i==0&&m<d&&m<T.h[0][1]){if(!i)return{i:0,q:0,x:0};const b=h[i-1][1],t=cl((m-b)/(a-b),0,1),r=.09;const p=t<r?t*t/(2*r):t>1-r?1-r-(1-t)*(1-t)/(2*r):t-r/2;return{i,q:-1,x:mix(T.sg[i-1],T.sg[i],p/(1-r))}}if(m<d)return{i,q:i,x:T.sg[i]}}return{i:n-1,q:n-1,x:T.tot}};
 // ---- état
 let ORI=null,T=null,m,xv=null,P=null,tourne=false,boucleId=0,suivi=false,sv=0;const VIT={x:0,z:0,y:0},PV=()=>suivi?.98:.3,LA3=()=>suivi?0:YC;const vue='3d',sans=()=>!!T&&!T.type,DV=()=>suivi?10:sans()?34:cam.aspect<.85?.36:.42;const C={x:0,z:0,d:1500,p:1.55,y:0},B={d:DV(),p:.3,y:YC,dc:900,cx:0,cz:0,cy:0};
 const lab=new Map,el=(k,t,c)=>{let e=lab.get(k);if(!e){e=document.createElement('div');e.textContent=t;e.className=c||'';noms3.append(e);lab.set(k,e);e._w=e.offsetWidth;e._h=e.offsetHeight}return e};
 const teinte=()=>{const p=PAL(),nu=+sombre();UN.value=nu;jour.intensity=nu?.52:.98;jour.color.set(nu?'#a9b9dc':'#ffffff');jour.groundColor.set(nu?'#5a5448':'#dcd4c9');sol.intensity=nu?.2:.3;sol.color.set(nu?'#9fb4e6':'#fff6e8');for(const v of vitres)v.emissiveIntensity=nu;for(const[q,a]of lueurs){q.opacity=a*nu;q.visible=!!nu}for(const n in p)if(mats[n])mats[n].uniforms.uC.value.set(p[n]);mats.lgvc.uniforms.uC.value.set(p.terre);mats.casse.uniforms.uC.value.set(sombre()?'#000':'#fff');mats.route.uniforms.uC.value.set(getComputedStyle(racine).getPropertyValue('--l').trim()||'#e0103f');mats.trav.uniforms.uB.value.set(p.bal);mats.fil.uniforms.uC.value.set(sombre()?'#9aa2a8':'#4c5257');mP.color.set(sombre()?'#8b949a':'#767f86');mats.railG.uniforms.uC.value.set(p.rail);mats.railD.uniforms.uC.value.set(p.rail);U.fog.value.set(p.hor);dessA(p.arbre)};
 // ---- gestes
 const pts=new Map,dom=R.domElement;let ec=0;
 const zoom=f=>{B.d=cl(B.d*f,suivi?2:sans()?3:.05,1500)};
 dom.onpointerdown=e=>{dom.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);ec=0};
 dom.onpointerup=dom.onpointercancel=e=>{pts.delete(e.pointerId);ec=0};
 dom.onpointermove=e=>{const o=pts.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size>1){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(ec)zoom(ec/d);ec=d;return}
  B.y-=dx*.006;B.p=cl(B.p+dy*.005,.06,1.5)};
 dom.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012))},{passive:false});
 const taille=()=>{R.setSize(LA(),HA(),false);cam.aspect=LA()/HA();cam.updateProjectionMatrix()};addEventListener('resize',()=>{if(tourne)taille()});
 new MutationObserver(()=>{if(T)teinte()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const haut=()=>cam.aspect<.85,v3=new THREE.Vector3,M4=new THREE.Matrix4,Q=new THREE.Quaternion,E=new THREE.Euler,SC=new THREE.Vector3,alea=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
 const proj=(x,y,z)=>{v3.set(x,y,z).project(cam);return v3.z<1?[(v3.x+1)/2*LA(),(1-v3.y)/2*HA()]:null};
 const image=dt=>{
  m=horloge();
  const e=etat(T,m);xv=xv===null||Math.abs(e.x-xv)>60?e.x:mix(xv,e.x,1-Math.exp(-dt*1.2));e.x=xv;const p0=at(T,e.x),der=T.g.length-1;
  // on cadre l'avant de la rame
  const p=vue=='3d'?at(T,e.x+(sans()||suivi?0:10.7)*LV*mix(.46,haut()?.42:.34,cl((C.d-.12)/.25,0,1))*cl((7-C.d)/4,0,1),e.x):p0;
  // caméra : même scène pour les deux vues, seule l'inclinaison change
  const lg=suivi?.7:.25,a=at(T,e.x-lg,e.x),b=at(T,e.x+lg,e.x),cap=Math.atan2(b[0]-a[0],b[1]-a[1]),k=P?1-Math.exp(-dt*3.2):1;
  const tr=vue=='3d',cy=tr?cap+Math.PI+B.y:B.cy,cd=tr?B.d:B.dc,cp=tr?B.p:1.5699;
  sv=mix(sv,+suivi,k);C.d=Math.exp(mix(Math.log(C.d),Math.log(cd),k));C.p=mix(C.p,cp,k);let dy=(cy-C.y)%(2*Math.PI);if(dy>Math.PI)dy-=2*Math.PI;if(dy<-Math.PI)dy+=2*Math.PI;
  if(suivi&&P&&Math.hypot(p[0]-C.x,p[1]-C.z)<C.d*3){ // la caméra suit avec une demi-seconde de retard, comme au bout d'un ressort amorti
   const w=4,n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;for(let i=0;i<n;i++){VIT.x+=(w*w*(p[0]-C.x)-2*w*VIT.x)*h;VIT.z+=(w*w*(p[1]-C.z)-2*w*VIT.z)*h;VIT.y+=(w*w*dy-2*w*VIT.y)*h;C.x+=VIT.x*h;C.z+=VIT.z*h;C.y+=VIT.y*h;dy-=VIT.y*h}}
  else{VIT.x=VIT.z=VIT.y=0;if(P&&tr&&!suivi){C.x+=p[0]-P[0];C.z+=p[1]-P[1]}C.x=mix(C.x,p[0],k);C.z=mix(C.z,p[1],k);C.y+=dy*k}P=p;
  const s=Math.sin(C.y),c=Math.cos(C.y),cp2=Math.cos(C.p),sp=Math.sin(C.p),bas=tr?C.d*.07:0;
  cam.position.set(C.x+s*cp2*C.d,sp*C.d,C.z+c*cp2*C.d);cam.up.set(-s*sp,cp2,-c*sp);cam.lookAt(C.x,0,C.z);cam.near=C.d*.05;cam.far=C.d*60+3000;{const W=LA(),H=HA(),z=Z||[0,W,0,H];cam.setViewOffset(W,H,W/2-(z[0]+z[1])/2,H/2-(z[2]+z[3])/2,W,H)};cam.updateMatrixWorld();
  U.fa.value=C.d*5+10;U.fb.value=C.d*26+60;if(C.p>1.2){U.fa.value=1e5;U.fb.value=2e5}
  const L=LV,W=mats,pr=C.d;
  const w=(n,x)=>W[n].uniforms.uW.value=x;const pres=cl((7-C.d)/4,0,1);
  const[lo,hi]=part(T,e.x),bo=T.s[lo]-3,fi=T.s[hi]+3;
  if(pres>0&&(!ORI||ORI.lo!=lo||Math.abs(ORI.s-e.x)>4)){const per=.6*L/MT,x0=Math.max(bo,e.x-16),x1=Math.min(fi,e.x+17),q=[];ORI={s:e.x,lo,x:p0[0],z:p0[1]};for(let x=x0;x<=x1;x+=.1){const u=at(T,x,e.x);q.push(u[0]-p0[0],u[1]-p0[1])}const g=geoR([q]),n=g.attributes.n,dec0=((x0%per)+per)%per;for(let i=0;i<n.count;i++)n.setW(i,n.getW(i)+dec0);VOIE.slice(2).forEach((v,j)=>{if(!j&&v.geometry!=T.geo)v.geometry.dispose();v.geometry=g;v.position.set(p0[0],0,p0[1]);v.updateMatrixWorld()})}
  w('riv',Math.max(.07,pr*.0009));w('front',pr*.0012);const ef=cl((C.d-1)/3,0,1);w('lig',pr*mix(.0014,.0024,pres)*ef);w('lgv',pr*mix(.0021,.0034,pres)*ef);w('lgvc',pr*mix(.0008,.0015,pres)*ef);w('casse',pr*.0052*(1-pres));w('route',pr*.0034*(1-pres));
  const me=L/MT,rl=Math.max(.06*me,pr*.0007)*pres,vo=.7535*me;w('bal',2.05*me*pres);w('trav',1.3*me*pres);W.trav.uniforms.uP.value=.6*me;w('railG',rl);w('railD',rl);W.railG.uniforms.uO.value=vo;W.railD.uniforms.uO.value=-vo;W.fil.uniforms.uY.value=L*.29;w('fil',Math.max(L*.0018,pr*.0007)*pres);VOIE.forEach((v,i)=>v.visible=i<2?pres<1:pres>0&&(i<6||tr));
  // rame : chaque wagon posé sur deux points de la voie, ses deux bogies
  const tous=RAME[T.type]||[],GX=mix(1,Math.max(1,C.d*1.75),sv),cars=suivi?tous.filter((q,i)=>i<2||i==9):tous,LG=L*GX,tl=cars.reduce((z,q)=>z+q.L,0)*LG,vis=tr&&(C.d<7||suivi);if(suivi)tous.forEach((q,i)=>{if(i>1&&i<9)q.g.visible=false});let x=e.x+tl/2;
  for(const q of cars){const l=q.L*LG,f=at(T,x-l*.14,e.x),g=at(T,x-l*.86,e.x);q.g.visible=vis;q.g.position.set((f[0]+g[0])/2,L*.004,(f[1]+g[1])/2);q.g.rotation.y=Math.atan2(f[1]-g[1],-(f[0]-g[0]));q.g.scale.setScalar(LG);x-=l}
  arbres.visible=pres>.3;if(arbres.visible){const pas=L*1.1,n0=Math.floor(e.x/pas)-NA/2|0;E.set(0,C.y,0);Q.setFromEuler(E);for(let i=0;i<NA;i++){const n=n0+i,z=n*pas,u=at(T,z,e.x),r=at(T,z+.4,e.x),dx=r[0]-u[0],dz=r[1]-u[1],h=Math.hypot(dx,dz)||1,o=(alea(n)<.5?-1:1)*L*(.75+alea(n+.3)*alea(n+.7)*9),t0=z<bo||z>fi?0:L*(.28+alea(n+.5)*.3),nd=(-dz*s+dx*c)/h*Math.sign(o),t=nd>.25?t0*cl((Math.abs(o)*Math.tan(C.p)/nd-t0*.8)/(t0*.25+1e-9),0,1):t0;M4.compose(v3.set(u[0]-dz/h*o,0,u[1]+dx/h*o),Q,SC.set(t,t,t));arbres.setMatrixAt(i,M4)}arbres.instanceMatrix.needsUpdate=true}
  poteaux.visible=tr&&pres>.3;if(poteaux.visible){const pas=L*2.4,n0=Math.round(e.x/pas)-NP/2;for(let i=0;i<NP;i++){const z=(n0+i)*pas,u=at(T,z-.05*L,e.x),r=at(T,z+.05*L,e.x),an=Math.atan2(r[0]-u[0],r[1]-u[1]),t=z<bo||z>fi?0:L;E.set(0,an-Math.PI/2,0);Q.setFromEuler(E);M4.compose(v3.set((u[0]+r[0])/2-Math.cos(an)*L*.17,0,(u[1]+r[1])/2+Math.sin(an)*L*.17),Q,SC.set(t,t,t));poteaux.setMatrixAt(i,M4)}poteaux.instanceMatrix.needsUpdate=true}
  if(UN.value&&vis)for(const q of cars)for(const z of q.g.children)if(z.userData.face)z.quaternion.copy(q.g.quaternion).invert().multiply(cam.quaternion);
  R.render(sc,cam);
  // étiquettes 2D posées dans la scène
  const pris=[],mk=proj(p0[0],0,p0[1]),gros=sans()||C.d>7&&!suivi;mob.style.display=gros&&mk?'block':'none';if(gros&&mk){mob.style.transform=`translate(${mk[0]}px,${mk[1]}px)`;const h=proj(b[0],0,b[1]);if(h)capG.setAttribute('transform',`rotate(${Math.atan2(h[0]-mk[0],mk[1]-h[1])*180/Math.PI} 14 14)`);pris.push([mk[0]-20,mk[1]-20,mk[0]+20,mk[1]+20])}
  const j0=c=>c?6:-1e4;const met=(key,txt,cls,x,z,ok,lev)=>{const u=ok&&proj(x,0,z),e=lab.get(key)||u&&el(key,txt,cls);if(!e)return;let on=false;if(u){const X=cl(u[0]-e._w/2,j0(cls),Math.max(6,LA()-e._w-6)),Y=u[1]-e._h-lev,r=[X-4,Y-2,X+e._w+4,Y+e._h+2];on=r[2]>0&&r[0]<LA()&&r[1]>(Z?Z[2]:60)&&r[1]<HA()&&!pris.some(q=>q[0]<r[2]&&q[2]>r[0]&&q[1]<r[3]&&q[3]>r[1]);if(on){pris.push(r);e.style.transform=`translate(${X}px,${Y}px)`;e.style.setProperty('--m',lev+'px')}}e.style.visibility=on?'visible':'hidden'};
  const loin=(x,z)=>Math.hypot(x-cam.position.x,z-cam.position.z)<U.fb.value*.75;
  const ordre=T.g.map((g,j)=>j).sort((i,j)=>(i==e.i?-1:j==e.i?1:(i==0||i==der?0:1)-(j==0||j==der?0:1)));
  for(const j of ordre){const [gx,gz]=at(T,T.sg[j]);met('a'+j,T.g[j].replace('Aéroport Charles de Gaulle 2 TGV','Charles de Gaulle TGV'),'arr',gx,gz,loin(gx,gz),tr?34:12);const z=lab.get('a'+j);if(z)z.classList.toggle('fait',T.sg[j]<e.x-.01)}
  D.villes.forEach(([n,x,z],j)=>met('v'+j,n,'',x/100,z/100,!T.g.some(g=>g.startsWith(n))&&loin(x/100,z/100)&&(C.d>700?j<21:1),4));
  surBouge(Math.abs(B.y-LA3())>.3||Math.abs(B.p-PV())>.2||B.d>DV()*3||B.d<DV()/3)};

 let t0=0;const boucle=t=>{if(!tourne)return;image(Math.min(.1,(t-t0)/1000));t0=t;boucleId=requestAnimationFrame(boucle)};
 let cle='';
 return{zoom,
  recentre(){B.d=DV();B.p=PV();B.y=LA3()},
  suivre(on){if(on==suivi)return;suivi=on;this.recentre()},
  zone(z){Z=z},
  marche(on){if(on==tourne)return;tourne=on;cancelAnimationFrame(boucleId);if(on){taille();t0=performance.now();boucleId=requestAnimationFrame(boucle)}},
  // type de rame, arrêts {n,a,d} en minutes, tracé [longitude, latitude] et rang de chaque arrêt dans le tracé
  async train(k,nom,arrets,trace,rangs){await prepare(k);const c=k+nom+trace.length+rangs.join();
   if(c!=cle){cle=c;const neuf=!T||T.nom!=nom,x={nom,type:k,g:arrets.map(a=>a.n),i:rangs,p:trace.flatMap(p=>plan(p[0],p[1]))};if(T)T.geo.dispose();T=voie3(x);VOIE.forEach(v=>{v.geometry=T.geo;v.position.set(0,0,0);v.updateMatrixWorld()});ORI=null;for(const j in RAME)RAME[j].forEach(q=>q.g.visible=j==k);for(const[j,e]of lab)if(j[0]=='a'){e.remove();lab.delete(j)}P=null;xv=null;if(neuf){B.d=DV();B.p=PV();B.y=LA3();C.d=B.d*6}taille();teinte()}
   T.h=arrets.map((a,i)=>[i?a.a:null,i<arrets.length-1?a.d:null])}}
};
window.Wagon3D=cree}
