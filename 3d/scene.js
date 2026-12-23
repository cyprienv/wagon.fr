// Vue 3D du train suivi : chargée seulement quand on appuie sur « 3D »
{const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ss=t=>t*t*(3-2*t);
const dec=d=>{const r=[];let x=0,y=0;for(let i=0;i<d.length;i+=2){x+=d[i];y+=d[i+1];r.push(x/100,y/100)}return r};
const LV=626/6720*200/352.85,MT=18.63,YC=Math.PI-.62;
const ICI=new URL('.',document.currentScript.src).href;
// gares (longitude, latitude) vers le plan de la carte SNCF Réseau, en Lambert 93
const CAL=[2834.095833154667, 308.6156254984671, 20190.450749559335],plan=(lon,lat)=>{const n=.725607765,e=.0818191910428158,a=lat*Math.PI/180,l=Math.log(Math.tan(Math.PI/4+a/2)*((1-e*Math.sin(a))/(1+e*Math.sin(a)))**(e/2)),r=11754255.426*Math.exp(-n*l),g=n*(lon-3)*Math.PI/180;return[2834.095833154667*(7e5+r*Math.sin(g))/1e6+308.6156254984671-2000,20190.450749559335-2834.095833154667*(12655612.05-r*Math.cos(g))/1e6-1400]};
const cree=async(racine,horloge,surBouge,eco=()=>false)=>{
 racine.innerHTML='<div class="w3n"><div class="w3m"><svg viewBox="0 0 28 28"><g><path d="M14 5l6.5 16-6.5-4-6.5 4z" fill="#fff"/></g></svg></div></div>';
 const noms3=racine.firstChild,mob=noms3.firstChild,capG=mob.querySelector('g'),json=f=>fetch(ICI+f).then(r=>{if(!r.ok)throw r.status;return r.json()}),img=async u=>{const i=new Image;i.src=ICI+u;await i.decode();return i},IM={},IL={},IN3={};
 const D=await json('carte.json'),LA=()=>racine.clientWidth||1,HA=()=>racine.clientHeight||1;let Z=null;
 const R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio,2));racine.prepend(R.domElement);
 const sc=new THREE.Scene,cam=new THREE.PerspectiveCamera(14,1,.05,20000);
  const mSocle=new THREE.MeshBasicMaterial({color:'#6b4a32'}),mSocle2=new THREE.MeshBasicMaterial({color:'#4f3524'}),mSocleH=new THREE.MeshBasicMaterial({visible:false}),SOCLE=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),[mSocle,mSocle,mSocleH,mSocleH,mSocle2,mSocle2]),FONDM=new THREE.Color('#e3d2b4'),SC2=new THREE.Scene;SOCLE.frustumCulled=false;SC2.add(SOCLE);
 // ---- couleurs selon le thème
 const sombre=()=>document.documentElement.classList.contains('nuit');
 const PAL=()=>sombre()?{mer:'#0c151d',terre:'#1c2418',riv:'#1b3a4b',ruis:'#1a3646',front:'#6f675c',lig:'#8d82c9',lgv:'#3fb4ee',hor:'#141b27',rail:'#8d877d',bal:'#2b2721',trav:'#453e35',arbre:'#2b4030',bois:'#1e2218',parc:'#20261b',eau:'#15303f',rue:'#2c2822',sol:'#3a362f',parG:'#777166',parD:'#777166',voies:'#262219',railsG:'#6d675d',railsD:'#6d675d'}:{mer:'#c6e2f1',terre:'#d6e4b8',riv:'#b5dcef',ruis:'#a9d4ec',front:'#a49a8d',lig:'#8378b8',lgv:'#149ad6',hor:'#eef4f2',rail:'#5d5953',bal:'#e0d5c3',trav:'#a8957c',arbre:'#7fa86f',bois:'#e4ebd0',parc:'#dfe9cb',eau:'#b5dcef',rue:'#efe5d3',sol:'#d8d2c6',parG:'#a49d91',parD:'#a49d91',voies:'#ece2d1',railsG:'#8f877b',railsD:'#8f877b'};
 const CE={uCe:{value:new THREE.Vector2},uRa:{value:new THREE.Vector2(1e8,2e8)},uTe:{value:new THREE.Color}},DEC=/^(bois|parc|eau|rue|ruis|voies|rails[GD])$/,cerV='varying vec2 vW;',cerF='uniform vec2 uCe,uRa;uniform vec3 uTe;varying vec2 vW;';
 let PONT=null,MAQ=false,CY=null,DERN=null,TERM=null,TER=null;
 /* relief réel (grille d'altitudes de la France, branche outil-reseau) : la même lecture bilinéaire côté JS (objets) et côté GPU (voie, terrain) */
 const EXAG=2,REL={uRel:{value:null},uRelB:{value:new THREE.Vector4(0,0,2,2)},uRelC:{value:new THREE.Vector2(1,0)},uRelK:{value:0}};let RH=null;
 const HY=(x,z)=>{if(!RH)return 0;const gx=Math.max(0,Math.min(RH.l-1.001,(x-RH.x0)/RH.c)),gz=Math.max(0,Math.min(RH.h-1.001,(z-RH.z0)/RH.c)),i=gx|0,j=gz|0,fx=gx-i,fz=gz-j,d=RH.d,l=RH.l,o=j*l+i;
  return Math.max(0,(d[o]*(1-fx)+d[o+1]*fx)*(1-fz)+(d[o+l]*(1-fx)+d[o+l+1]*fx)*fz)*ECH*EXAG};
 const GLR='uniform sampler2D uRel;uniform vec4 uRelB;uniform vec2 uRelC;uniform float uRelK;float relT(float i,float j){return texture2D(uRel,vec2((i+.5)/uRelB.z,(j+.5)/uRelB.w)).r;}float relM(vec2 p){if(uRelK==0.)return 0.;vec2 g=clamp((p-uRelB.xy)/uRelC.x,vec2(0.),uRelB.zw-1.001),i=floor(g),f=g-i;return mix(mix(relT(i.x,i.y),relT(i.x+1.,i.y),f.x),mix(relT(i.x,i.y+1.),relT(i.x+1.,i.y+1.),f.x),f.y);}float relH(vec2 p){return max(0.,relM(p))*uRelK;}';const PL=[0,1,2,3].map(()=>new THREE.Plane());
 /* terre arrondie façon globe : chaque point s'abaisse avec le carré de sa distance au centre de la vue (là où la caméra regarde le sol) ; le rayon suit la distance de la caméra, donc l'effet reste le même à tous les zooms */
 const GLC='vec4 courbeW(vec4 w){return viewMatrix*w;}',COURBE=v=>v.includes('courbeW')?v:v.replace('void main()',GLR+'vec4 courbeW(vec4 w){w.y+=relH(w.xz);return viewMatrix*w;}void main()').replace(/modelViewMatrix\*vec4\(([^()]*)\)/g,'courbeW(modelMatrix*vec4($1))');
 if(!THREE.ShaderChunk.__courbe){THREE.ShaderChunk.__courbe=1;THREE.ShaderChunk.common+='\n#ifndef COURBE_W\n#define COURBE_W\n'+GLC+'\n#endif\n';THREE.ShaderChunk.project_vertex=THREE.ShaderChunk.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;','mvPosition = courbeW( modelMatrix * mvPosition );')}
const U={fog:{value:new THREE.Color},fa:{value:100},fb:{value:1000}},mats={};
 const FOG='vec4 c=vec4(mix(uC,fog,smoothstep(fa,fb,vD)),uA);gl_FragColor=c;';
 const decor=(n,p)=>{if(p.vertexShader.includes("modelViewMatrix")){p.vertexShader=COURBE(p.vertexShader);Object.assign(p.uniforms,REL)}
  /* maquette : les couches de carte se découpent aussi au carré */p.clipping=true;p.vertexShader='#include <clipping_planes_pars_vertex>\n'+p.vertexShader.replace('gl_Position=','\n#if NUM_CLIPPING_PLANES > 0\nvClipPosition=-m.xyz;\n#endif\ngl_Position=');p.fragmentShader='#include <clipping_planes_pars_fragment>\n'+p.fragmentShader.replace('void main(){','void main(){\n#include <clipping_planes_fragment>\n');if(DEC.test(n)){Object.assign(p.uniforms,CE);p.vertexShader=cerV+p.vertexShader.replace('gl_Position=',(n[0]=='r'||n[0]=='v'?'vW=(modelMatrix*vec4(p.x,0.,p.y,1.)).xz;':'vW=(modelMatrix*vec4(position,1.)).xz;')+'gl_Position=');p.fragmentShader=cerF+p.fragmentShader.replace('gl_FragColor=c;','float kz=smoothstep(uRa.x,uRa.y,distance(vW,uCe));if(kz>.995)discard;c.rgb=mix(c.rgb,uTe,kz);gl_FragColor=c;')}return new THREE.ShaderMaterial(p)};
 const ruban=(n,o={})=>mats[n]=decor(n,{depthTest:false,depthWrite:false,side:2,uniforms:{...U,uC:{value:new THREE.Color},uA:{value:o.a??1},uW:{value:1},uO:{value:0},uP:{value:0},uY:{value:0},uB:{value:new THREE.Color}},
  vertexShader:'attribute vec4 n;uniform float uW,uO,uY;varying float vD,vS;void main(){vec2 p=position.xz+n.xy*(uO+n.z*uW)+vec2(n.y,-n.x)*0.;vec4 m=modelViewMatrix*vec4(p.x,uY,p.y,1.);vD=-m.z;vS=n.w;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform vec3 uC,uB,fog;uniform float uA,fa,fb,uP;varying float vD,vS;void main(){vec3 K=uC;if(uP>0.){float x=vS/uP,w=fwidth(x),t=abs(fract(x)-.5)*2.;K=mix(uB,uC,mix(smoothstep(.48+w,.48-w,t),.48,clamp(w*1.6-.4,0.,1.)));}'+FOG.replace('uC','K')+'}',extensions:{derivatives:true}});
 const aplat=n=>mats[n]=decor(n,{depthTest:false,depthWrite:false,side:2,uniforms:{...U,uC:{value:new THREE.Color},uA:{value:1}},vertexShader:'varying float vD;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}',fragmentShader:'uniform vec3 uC,fog;uniform float uA,fa,fb;varying float vD;void main(){'+FOG+'}'});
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
 const VOIE=['casse','route','bal','trav','railG','railD','fil','sol','parG','parD'].map((n,i)=>pose(new THREE.BufferGeometry,ruban(n),n=='sol'?6.9:n[0]=='p'?6.95:7+i));
  /* pont : le tablier et ses parapets ne se dessinent que là où il y a de l'eau dessous (pochoir : la mer, les rivières et les plans d'eau marquent 1, la terre remet 0) */
  {const st=(m,ref,lit)=>{if(!m)return;m.stencilWrite=true;m.stencilRef=ref;if(lit){m.stencilFunc=THREE.EqualStencilFunc;m.stencilWriteMask=0;m.stencilZPass=THREE.KeepStencilOp}else{m.stencilFunc=THREE.AlwaysStencilFunc;m.stencilZPass=THREE.ReplaceStencilOp}};
   st(mats.mer,1);st(mats.terre,0);st(mats.riv,1);st(mats.sol,1,1);st(mats.parG,1,1);st(mats.parD,1,1);PONT=st}/* sol : bande de terrain sous la voie, le train ne passe plus sur l'eau */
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
 // ---- faux quais et fausses villes : autour de chaque gare, un quai le long de la voie et des immeubles simples de part et d'autre
 let FAUX=null,POT=[];const cotePo=z=>POT.some(([a,b])=>z>=a&&z<=b)?-1:1;const mQuai=new THREE.MeshLambertMaterial({color:'#c9c4bb'}),mBord=new THREE.MeshLambertMaterial({color:'#f2f0ea'}),mJaune=new THREE.MeshLambertMaterial({color:'#f2c230'}),mPoteau=new THREE.MeshLambertMaterial({color:'#9aa0a6'}),mToit=new THREE.MeshLambertMaterial({color:'#e8e6e1'}),mBanc=new THREE.MeshLambertMaterial({color:'#8a5a33'}),mHorloge=new THREE.MeshLambertMaterial({color:'#1d1f22',emissive:'#ff9d2e',emissiveIntensity:.25}),bx=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
 /* diorama : maisons à toit en pente et petits immeubles aux fenêtres (allumées la nuit) */
 const tex=(R,jour)=>{const c=document.createElement('canvas');c.width=64;c.height=R*16+8;const x=c.getContext('2d');x.fillStyle=jour?'#fff':'#000';x.fillRect(0,0,64,c.height);for(let j=0;j<R;j++)for(let i=0;i<4;i++){if(!jour&&(i*7+j*3+R)%5<2)continue;x.fillStyle=jour?'#9a9ea6':((i+j)%3?'#ffc773':'#ffe2a8');x.fillRect(7+i*14,8+j*16,8,9)}return new THREE.CanvasTexture(c)},
  fenB=tex(3,1),lumB=tex(3,0),fen=tex(10,1),lum=tex(10,0),
  mFace=(f,l)=>new THREE.MeshLambertMaterial({color:'#fff',map:f,emissiveMap:l,emissive:'#fff',emissiveIntensity:0}),mToitV=new THREE.MeshLambertMaterial({color:'#fff'}),
  mBasF=mFace(fenB,lumB),mNat=new THREE.MeshLambertMaterial({color:'#fff',flatShading:true}),mVox=new THREE.MeshLambertMaterial({color:'#fff'}),mCol=new THREE.MeshLambertMaterial({color:'#fff',flatShading:true,emissive:'#000'}),mHautF=mFace(fen,lum),mLampe=new THREE.MeshBasicMaterial({color:'#ffd68a',transparent:true,opacity:0}),
  mImmF=mHautF,mMur=new THREE.MeshLambertMaterial({color:'#fff'}),mTuile=new THREE.MeshLambertMaterial({color:'#fff'}),mPlat=new THREE.MeshLambertMaterial({color:'#fff'}),
  toitG=(()=>{const v=[-.5,0,-.5,.5,0,-.5,.5,1,0,-.5,0,-.5,.5,1,0,-.5,1,0,.5,0,.5,-.5,0,.5,-.5,1,0,.5,0,.5,-.5,1,0,.5,1,0,-.5,0,-.5,-.5,1,0,-.5,0,.5,.5,0,-.5,.5,0,.5,.5,1,0],g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();return g})(),
  MURS=['#e9dcc4','#f1e6d6','#e5c9a8','#d9d4c7','#eed9c0','#cfd6d6'],TUILES=['#b5563b','#a8492f','#8c4a3a','#6b6f78'],IMM=['#d8d3c8','#c9ccd0','#e2d6c2','#bfc4c9'];
 /* en gare, la voie est droite sur toute la longueur du quai : les points autour de chaque arrêt sont remis sur la droite qui relie les deux bouts */
 const droitGares=(p,ri)=>{if(!p?.length||!ri)return p;p=p.slice();const n=p.length/2,D=260*ECH,dist=(i,j)=>Math.hypot(p[2*i]-p[2*j],p[2*i+1]-p[2*j+1]);
  for(const r of ri){if(r==null||r<0||r>=n)continue;let a=r,da=0,b=r,db=0;while(a>0&&da<D){da+=dist(a,a-1);a--}while(b<n-1&&db<D){db+=dist(b,b+1);b++}if(b-a<2)continue;
   const ax=p[2*a],ay=p[2*a+1],bx=p[2*b],by=p[2*b+1];let L=0;const cum=[0];for(let i=a+1;i<=b;i++){L+=dist(i,i-1);cum.push(L)}{/* seulement si la voie est presque droite (pas de rebroussement ni de virage serré dans la gare) */const cx=bx-ax,cy=by-ay,ch=Math.hypot(cx,cy)||1e-9;let dev=0;for(let i=a+1;i<b;i++)dev=Math.max(dev,Math.abs((p[2*i]-ax)*cy-(p[2*i+1]-ay)*cx)/ch);if(L/ch>1.02||dev>60*ECH)continue}for(let i=a+1;i<b;i++){const t=cum[i-a]/L;p[2*i]=ax+(bx-ax)*t;p[2*i+1]=ay+(by-ay)*t}}return p};
 const faux3=(T,arrets)=>{POT=[];if(FAUX){sc.remove(FAUX);FAUX.traverse(q=>{if(q.isInstancedMesh)q.dispose()})}FAUX=new THREE.Group;FAUX.renderOrder=19;const M=ECH,A=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};const imm=[[]],mais=[],socle=[],parc=[],arbre=[],cap=[],lampe=[],ACC=(()=>{try{const v=getComputedStyle(document.querySelector('#pt')||document.documentElement).getPropertyValue('--t').trim();return/^#|rgb/.test(v)?v:'#e8642c'}catch(e){return'#e8642c'}})();
  (T.sg||[]).forEach((sg,u)=>{if(sg==null)return;const p=at(T,sg,sg),a=at(T,sg-60*M,sg),b=at(T,sg+60*M,sg),dx=b[0]-a[0],dz=b[1]-a[1],h=Math.hypot(dx,dz)||1,ux=dx/h,uz=dz/h,an=Math.atan2(-uz,ux);
   /* quai du côté où l'on descend (G : à gauche dans le sens de la marche, D : à droite, 2 : des deux côtés) : dalle grise, bord blanc, ligne jaune, abri avec bancs et horloge */
   const cq=arrets[u]?.c,cotes=cq=='2'?[-1,1]:cq=='G'?[-1]:[1],
    /* chaque élément est posé sur la voie à sa propre position, avec la direction de la voie à cet endroit : le quai suit les courbes */
    ici=av=>{const c=at(T,sg+av*M,sg),a2=at(T,sg+(av-8)*M,sg),b2=at(T,sg+(av+8)*M,sg),ex=b2[0]-a2[0],ez=b2[1]-a2[1],h=Math.hypot(ex,ez)||1;return[c,ex/h,ez/h,Math.atan2(-ez/h,ex/h)]},
    boite=(m,d,y,lg,ht,la,av=0)=>{if(lg>40){const n=Math.ceil(lg/12),pas=lg/n;for(let i=0;i<n;i++)boite(m,d,y,pas*1.04,ht,la,av-lg/2+pas*(i+.5));return}const[c,vx,vz,a3]=ici(av),q=new THREE.Mesh(bx,m);q.position.set(c[0]-vz*d*M,y*M+HY(c[0]-vz*d*M,c[1]+vx*d*M),c[1]+vx*d*M);q.rotation.y=a3;q.scale.set(lg*M,ht*M,la*M);q.renderOrder=19;FAUX.add(q);return q};
   for(const cote of cotes){const d=x=>cote*x;boite(mQuai,d(4.75),0,380,1.05,6.2);boite(mBord,d(1.9),1.05,380,.06,.5);boite(mJaune,d(2.6),1.05,380,.07,.28);boite(mJaune,d(7.5),1.05,380,.07,.18);
    for(const av of[-60,60]){boite(mPoteau,d(6.1),1.05,.22,3.1,.22,av-4.5);boite(mPoteau,d(6.1),1.05,.22,3.1,.22,av+4.5);boite(mToit,d(5.7),4.1,11,.22,3.6,av);boite(mBanc,d(6.6),1.05,2.2,.5,.6,av-2.2);boite(mBanc,d(6.6),1.05,2.2,.5,.6,av+1.4);boite(mBanc,d(6.88),1.55,2.2,.45,.08,av-2.2);boite(mBanc,d(6.88),1.55,2.2,.45,.08,av+1.4);boite(mHorloge,d(4.4),3.3,1.4,.6,.3,av+5.6)}}
   if(cotes.includes(1)&&!cotes.includes(-1))POT.push([sg-230*M,sg+230*M]);
   /* micro-ville derrière le quai : un socle, des pâtés de maisons serrés séparés par de petites rues, des tours au centre, quelques squares */
   const cv=cotes[cotes.length-1],ville=/Paris|Lyon|Marseille|Lille|Nantes|Bordeaux|Strasbourg|Rennes|Toulouse|Montpellier|Nice|Angers|Tours|Le Mans|Dijon|Metz|Nancy|Reims|Rouen|Grenoble/i.test(arrets[u]?.n||''),NX=ville?6:3,NY=ville?3:2,BX=40,BY=34,O0=46;
   {const[c,vx,vz,a0]=ici(0),lx=NX*BX+8,ly=NY*BY+8,oc=cv*(O0+ly/2-4);socle.push([c[0]-vz*oc*M,c[1]+vx*oc*M,a0,lx*M,.35*M,ly*M,'#cfccc5'])}
   let k=0;const BL=['#f6f5f2','#efeeea','#e6e5e1','#dcdbd7','#cfcecb'];for(let bi=0;bi<NX;bi++)for(let bj=0;bj<NY;bj++){const av0=(bi-(NX-1)/2)*BX,o0=O0+bj*BY+BY/2,centre=1-Math.abs(bi-(NX-1)/2)/(NX/2+.5);
    {const[c,vx,vz,an]=ici(av0),o=cv*o0;socle.push([c[0]-vz*o*M,c[1]+vx*o*M,an,(BX-7)*M,.6*M,(BY-7)*M,'#f3f2ee'])}
    /* lampadaires le long des rues */
    for(const t of[-.5,0,.5]){const[c,vx,vz,an]=ici(av0+t*BX),o=cv*(o0-BY/2);lampe.push([c[0]-vz*o*M,c[1]+vx*o*M,an,.9*M,.9*M,.9*M,'#ffd68a'])}
    for(let li=0;li<2;li++)for(let lj=0;lj<2;lj++){k++;const av=av0+(li-.5)*14,o=cv*(o0+(lj-.5)*12),[c,vx,vz,an]=ici(av),x=c[0]-vz*o*M,z=c[1]+vx*o*M,r=A(u*17+k*3);
     if(A(u*61+k)<.14){for(let t=0;t<3;t++){const[c2,wx,wz]=ici(av+(t-1)*4),o2=o+cv*(A(k*9+t)-.5)*6;arbre.push([c2[0]-wz*o2*M,c2[1]+wx*o2*M,0,2.6*M,2.6*M,2.6*M,'#f1f0ec'])}continue}
     const tour=ville&&bi==Math.floor(NX/2)&&bj==NY-1&&li==0&&lj==1,H=tour?62:ville?(18+r*r*14+centre*centre*r*30*(bj==NY-1?1:.55)):(16+r*10),L2=tour?13:10+A(u+k*5)*3,W2=tour?13:8.5+A(u*3+k)*2.5,col=tour?ACC:BL[Math.floor(A(u*5+k*11)*BL.length)];
     imm[0].push([x,z,an,L2*M,H*M,W2*M,col]);if(!tour&&A(u*13+k)<.22)cap.push([x,z,an,L2*1.01*M,H*M,W2*1.01*M,'#5c5f64']);
     if(A(u*29+k)<.35){const[c2,wx,wz]=ici(av+L2/2+2),o2=o+cv*7;arbre.push([c2[0]-wz*o2*M,c2[1]+wx*o2*M,0,2.2*M,2.2*M,2.2*M,'#f1f0ec'])}}}});
  const Q=new THREE.Quaternion,E=new THREE.Euler,v=new THREE.Vector3,S=new THREE.Vector3,m4=new THREE.Matrix4;
  const coul=new THREE.Color,pose=(g,mat,l,f)=>{if(!l.length)return;const im=new THREE.InstancedMesh(g,mat,l.length);l.forEach((q,j)=>{const[x,z,a,L2,H,W2]=q,[y,h,c]=f(q);E.set(0,a,0);Q.setFromEuler(E);m4.compose(v.set(x,y+HY(x,z),z),Q,S.set(L2,h,W2));im.setMatrixAt(j,m4);im.setColorAt(j,coul.set(c))});im.frustumCulled=false;im.renderOrder=19;FAUX.add(im)};
  const faces=m=>[m,m,mToitV,mToitV,m,m],Y0=.6*ECH;
  pose(bx,mPlat,socle,q=>[0,q[4],q[6]]);
  pose(bx,faces(mHautF),imm[0],q=>[Y0,q[4],q[6]]);pose(bx,faces(mBasF),mais,q=>[Y0,q[4],q[6]]);
  pose(bx,mToitV,cap,q=>[Y0+q[4],.35*ECH,q[6]]);
  {const gs=new THREE.SphereGeometry(1,10,8).translate(0,1.6,0);pose(gs,mToitV,arbre,q=>[Y0,q[4],q[6]]);pose(bx,mToitV,arbre.map(q=>[q[0],q[1],0,q[3]*.12,q[4],q[5]*.12,'#d8d6d0']),q=>[Y0,q[4]*1.2,q[6]])}
  pose(bx,mLampe,lampe,q=>[Y0+.2*ECH,q[4],q[6]]);
  /* nature : bosquets et forêts de sapins et d'arbres ronds, petites collines, le long de tout le trajet (pas dans les gares) */
  {const fin=T.s[T.s.length-1],GS=(T.sg||[]).filter(v=>v!=null),loin=x=>GS.every(g=>Math.abs(g-x)>420*M),sap=[],ron=[],col=[],VS=['#5f8f45','#4d7d3b','#6f9d4f','#3f6e35','#7aa356'];let k=0;
   const ou=(x,o)=>{const c=at(T,x,x),a2=at(T,x-8*M,x),b2=at(T,x+8*M,x),ex=b2[0]-a2[0],ez=b2[1]-a2[1],h=Math.hypot(ex,ez)||1;return[c[0]-ez/h*o*M,c[1]+ex/h*o*M]};
   for(let x=0;x<fin;x+=140*M){k++;if(!loin(x))continue;
    if(A(k*3.1)<.38){const cot=A(k*5.7)<.5?-1:1,o0=cot*(45+A(k*7.3)*320),n=4+Math.floor(A(k*9.1)*(A(k*2.3)<.25?26:10)),R0=18+n*3.2,pin=A(k*4.4)<.5;
     for(let j=0;j<n;j++){const r=Math.sqrt(A(k*13+j))*R0,t=A(k*17+j*3)*6.283,o=o0+Math.sin(t)*r;if(Math.abs(o)<32)continue;const[px,pz]=ou(x+Math.cos(t)*r*M,o),hs=7+A(k*19+j)*9;(pin||A(j*7+k)<.3?sap:ron).push([px,pz,A(j+k)*6,hs*.55*M,hs*M,hs*.55*M,VS[(k+j)%VS.length]])}}
    for(const z of[0,1])if(!RH&&A(k*6.9+z*31)<(z?.5:.32)){const cot=A(k*8.3+z)<.5?-1:1,R=z?40+A(k*4.1)*70:110+A(k*3.7)*260,o=cot*(R*1.25+45+A(k*2.9)*(z?60:400)),[px,pz]=ou(x,o);/* jamais sur la voie : on vérifie la distance à la voie tout autour */let ok=true;for(let j=-Math.ceil(R*1.6/60);j<=Math.ceil(R*1.6/60)&&ok;j++){const c=at(T,x+j*60*M,x);if(Math.hypot(c[0]-px,c[1]-pz)<(R*1.2+35)*M)ok=false}if(ok)col.push([px,pz,A(k+z)*6,R*M,(z?5+A(k*1.7)*10:18+A(k*1.3)*55)*M,R*(.6+A(k*5.1)*.6)*M,['#b9cf95','#a9c486','#c4d8a0','#9fbd7c'][(k+z)%4]])}}
   const gS=new THREE.ConeGeometry(1,1,6).translate(0,.62,0),gR=new THREE.IcosahedronGeometry(.62,0).translate(0,.75,0),gT=new THREE.CylinderGeometry(.08,.1,.35,5).translate(0,.17,0),gC=new THREE.SphereGeometry(1,8,3,0,6.2832,0,1.5708);
   mNat.flatShading=true;mCol.flatShading=true;
   pose(gS,mNat,sap,q=>[0,q[4],q[6]]);pose(gR,mNat,ron,q=>[0,q[4],q[6]]);pose(gT,mNat,sap.concat(ron).map(q=>[q[0],q[1],0,q[3],q[4],q[5],'#6b4f36']),q=>[0,q[4],q[6]]);pose(gC,mCol,col,q=>[0,q[4],q[6]])}
  /* vue maquette : arbres en cubes et lampadaires le long de la voie, comme sur l'accueil */
  {const fin=T.s[T.s.length-1],GS=(T.sg||[]).filter(v=>v!=null),pres=x=>GS.some(g=>Math.abs(g-x)<230*M),tr=[],f1=[],f2=[],la=[],br=[],VC=['#6fbf5f','#5fae52','#7fcc6a','#4f9a48'];let k=0;
   const ou=(x,o)=>{const c=at(T,x,x),a2=at(T,x-8*M,x),b2=at(T,x+8*M,x),ex=b2[0]-a2[0],ez=b2[1]-a2[1],h=Math.hypot(ex,ez)||1;return[c[0]-ez/h*o*M,c[1]+ex/h*o*M,Math.atan2(-ez/h,ex/h)]};
   for(let x=0;x<fin;x+=34*M){k++;const ici=pres(x);
    if(!ici&&A(k*2.7)<.45){const o=(A(k*3.3)<.5?-1:1)*(16+A(k*5.9)*70),[px,pz,an]=ou(x,o),h=.8+A(k*7.1)*.6,c=VC[k%VC.length];tr.push([px,pz,an,.55*M,3.2*h*M,.55*M,'#6b4a2e']);f1.push([px,pz,an,3.4*h*M,3*h*M,3.4*h*M,c]);f2.push([px,pz,an,2.3*h*M,2.2*h*M,2.3*h*M,c])}
    if(k%3==0){const o=(k%6?1:-1)*7.5,[px,pz,an]=ou(x,o);la.push([px,pz,an,.35*M,6.5*M,.35*M,'#4b525c']);br.push([px,pz,an,1.6*M,.3*M,.3*M,'#4b525c'])}}
   const n0=FAUX.children.length;
   pose(bx,mVox,tr,q=>[0,q[4],q[6]]);pose(bx,mVox,f1,q=>[2.6*q[4]/3,q[4],q[6]]);pose(bx,mVox,f2,q=>[2.6*q[4]/2.2+3*q[4]/2.2*.82,q[4],q[6]]);pose(bx,mVox,la,q=>[0,q[4],q[6]]);pose(bx,mVox,br,q=>[6.3*M,q[4],q[6]]);
   for(const c of FAUX.children.slice(n0))c.userData.vox=1}
  sc.add(FAUX)};
 const RAME={},pret={},RAME2={};const voitures=t=>{const[a,b]=String(t||'').split('+');let l=RAME[a]||[];if(b&&RAME[b]){let d=RAME[b];if(b==a){d=RAME2[b]??=RAME[b].map(q=>{const g=q.g.clone();g.visible=false;sc.add(g);return{g,L:q.L}})}l=[...l,...d]}return l};
 const prepare1=k=>!k?null:pret[k]??=(async()=>{const R=+(k!='reseau'),[a,b]=await Promise.all([img('../rames/'+{reseau:'inoui-reseau',inoui:'inoui-duplex',ouigo:'ouigo-duplex'}[k]+'.png'),img(k+'_m.png'),GM[R]?0:json(['reseau','duplex'][R]+'_3d.json').then(O=>{if(!GM[R]){GM[R]=monte(O,R);BOG[R]=bogie(GM[R],R)}})]);IM[k]=a;IL[k]=b;IN3[k]=await img(k+'_n.png');RAME[k]=rame(k)})().catch(e=>{delete pret[k];throw e});const prepare=t=>Promise.all(String(t||'').split('+').map(prepare1));
 // ---- poteaux de caténaire
 const NP=44,gp=(()=>{const P=[],I=[];let k=0;for(const[cx,cy,cz,sx,sy,sz]of[[0,.19,0,.012,.38,.012],[0,.35,-.085,.007,.007,.17],[0,.302,-.085,.004,.004,.17]]){for(const X of[-1,1])for(const Y of[-1,1])for(const Z of[-1,1])P.push(cx+X*sx/2,cy+Y*sy/2,cz+Z*sz/2);for(const f of[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])I.push(k+f[0],k+f[1],k+f[2],k+f[0],k+f[2],k+f[3]);k+=8}const q=new THREE.BufferGeometry;q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setIndex(I);return q})();
 const mP=new THREE.MeshBasicMaterial({color:'#7c858c',side:2}),poteaux=new THREE.InstancedMesh(gp,mP,NP);poteaux.frustumCulled=false;poteaux.renderOrder=19;sc.add(poteaux);
 // ---- trajets
 // itinéraire par les voies de la carte, en unités de la scène
 const itineraire=lignes=>{const X=[],A=[],K=new Map,nd=(x,y)=>{const k=x*4e6+y;let i=K.get(k);if(i===undefined){K.set(k,i=X.length);X.push([x/100,y/100]);A.push([])}return i};
  for(const l of lignes){let x=l[1],y=l[2],u=nd(x,y);for(let i=3;i<l.length;i+=2){x+=l[i];y+=l[i+1];const v=nd(x,y);if(u!=v){const d=Math.hypot(X[u][0]-X[v][0],X[u][1]-X[v][1]);A[u].push([v,d,l[0]]);A[v].push([u,d,l[0]])}u=v}}
  const n=X.length;
  return(a,b,tgv)=>{const D=new Float64Array(n).fill(1e9),V=new Int32Array(n).fill(-1),H=[],push=(d,i)=>{let k=H.push([d,i])-1;while(k){const p=k-1>>1;if(H[p][0]<=d)break;H[k]=H[p];k=p}H[k]=[d,i]},pop=()=>{const t=H[0],l=H.pop();if(H.length){let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=l[0])break;H[i]=H[c];i=c}H[i]=l}return t};
   const pres=p=>{let r=[];for(let i=0;i<n;i++){const d=Math.hypot(X[i][0]-p[0],X[i][1]-p[1]);if(d<6)r.push([d,i])}return r.sort((u,v)=>u[0]-v[0]).slice(0,24)},fa=[1,tgv?.82:3,1.6],fin=new Map(pres(b).map(([d,i])=>[i,d*4]));
   for(const[d,i]of pres(a)){D[i]=d*4;push(d*4,i)}let best=1e9,e=-1;
   while(H.length){const[d,u]=pop();if(d>=best)break;if(d>D[u])continue;if(fin.has(u)&&d+fin.get(u)<best){best=d+fin.get(u);e=u}for(const[v,l,t]of A[u]){const q=d+l*fa[t];if(q<D[v]){D[v]=q;V[v]=u;push(q,v)}}}
   if(e<0)return null;const r=[];for(let u=e;u>=0;u=V[u])r.push(X[u]);r.reverse();const L=r.reduce((s,p,i)=>i?s+Math.hypot(p[0]-r[i-1][0],p[1]-r[i-1][1]):0,0);return L>Math.hypot(a[0]-b[0],a[1]-b[1])*2.6+40?null:r}};
 let routeur=null;
 // termine une étape en suivant la voie annoncée jusqu'au milieu du quai
 const auQuai=(q,c)=>{if(!c)return q;const l=c.l,[,ox,oz,f,k]=pLigne(l,...c.m),C=[c.m[0]+ox,c.m[1]+oz],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),L=l.length-1;let i=q.length-1;const R=Math.max(d(l[0],C),d(l[L],C))+.25;while(i>0&&d(q[i],C)<R)i--;
  if(i==0&&d(q[0],C)<R)return q;const av=d(l[0],q[i])<d(l[L],q[i]),suite=av?l.slice(0,k):l.slice(k).reverse();return[...q.slice(0,i+1),...suite,C]};
 // relie les gares par les voies ; en gare, la fin d'une étape et le début de la suivante partagent le même point
 const detaille=(vieux,rangs,gares,tgv,cib)=>{routeur??=itineraire(D.lignes);const G=gares.map(g=>plan(g[0],g[1])),l=[],R=[0];
  for(let k=0;k+1<G.length;k++){let q=routeur(G[k],G[k+1],tgv);if(!q||q.length<2){q=[];for(let i=rangs[k];i<=rangs[k+1];i++)q.push([vieux[2*i],vieux[2*i+1]])}
   q=auQuai(auQuai(q.slice().reverse(),cib[k]).reverse(),cib[k+1]);
   if(l.length){let b=null;const d0=Math.max(1,l.length-60);for(let a=d0;a<l.length;a++)for(let c=0;c<Math.min(60,q.length-1);c++)if(l[a][0]==q[c][0]&&l[a][1]==q[c][1]&&(!b||l.length-a+c>b[0]))b=[l.length-a+c,a,c];
    const lo=a=>a.reduce((s,p,i)=>i?s+Math.hypot(p[0]-a[i-1][0],p[1]-a[i-1][1]):0,0);
    if(cib[k]&&l[l.length-1][0]==q[0][0]&&l[l.length-1][1]==q[0][1]){q=q.slice(1);R[k]=l.length-1;l.push(...q);continue}
    if(b&&lo(l.slice(b[1]))+lo(q.slice(0,b[2]+1))<5){l.length=b[1];q=q.slice(b[2])}else if(Math.hypot(l[l.length-1][0]-q[0][0],l[l.length-1][1]-q[0][1])<3){/* deux quais voisins : on reste sur la première voie */q=q.slice(1)}
    R[k]=l.length}
   l.push(...q)}
  R.push(l.length-1);return R.every((v,i)=>!i||v>R[i-1])?{p:l.flat(),i:R}:null};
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
 let RAY=1.5,vilA=0,ORI=null,T=null,m,xv=null,P=null,tourne=false,boucleId=0,suivi=false,sv=0;const VIT={x:0,z:0,y:0},PV=()=>suivi?.98:.62,LA3=()=>suivi?0:YC;const vue='3d',sans=()=>!!T&&!T.type,DV=()=>(suivi?2.3:sans()?4:cam.aspect<.85?.36:.42)*2.6;/* vue presque isométrique : objectif serré, caméra plus loin */const C={x:0,z:0,d:1500,p:1.55,y:0},B={d:DV(),p:.3,y:YC,dc:900,cx:0,cz:0,cy:0};
 const lab=new Map,el=(k,t,c)=>{let e=lab.get(k);if(!e){e=document.createElement('div');e.textContent=t;e.className=c||'';noms3.append(e);lab.set(k,e);e._w=e.offsetWidth;e._h=e.offsetHeight}return e};
 // ---- villes : bâtiments, eau, parcs, rues et rails du plan IGN (Géoplateforme, tuiles de 1,6 km), chargés autour du train
 const ECH=1/352.85,terreVers=(X,Z)=>{const n=.725607765,e=.0818191910428158,E=(X+2000-CAL[1])/CAL[0]*1e6-7e5,S=12655612.05-(CAL[2]-(Z+1400))/CAL[0]*1e6,r=Math.hypot(E,S),g=Math.atan2(E,S),L=-Math.log(r/11754255.426)/n;let f=2*Math.atan(Math.exp(L))-Math.PI/2;for(let i=0;i<6;i++){const s=e*Math.sin(f);f=2*Math.atan(((1+s)/(1-s))**(e/2)*Math.exp(L))-Math.PI/2}return[g/n*180/Math.PI+3,f*180/Math.PI]},
  ZT=14,NT=2**ZT,tuileDe=(lo,la)=>[(lo+180)/360*NT,(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2*NT],coin=(x,y)=>plan(x/NT*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/NT)))*180/Math.PI);
 const COUCHES=/^(bati_surf|hydro_surf|ocs_vegetation_surf|bati_zai|routier_route|routier_route_sup|ferre|ferre_sup|ferre_sou)$/;
 const litTuile=buf=>{const b=new Uint8Array(buf),td=new TextDecoder,vue=new DataView(buf);let p=0;const vi=()=>{let r=0,m=1,x;do{x=b[p++];r+=(x&127)*m;m*=128}while(x>127);return r},out={};
  while(p<b.length){const t=vi(),e=vi()+p;if(t>>3!=3){p=e;continue}const L={n:'',f:[],k:[],v:[],ext:4096};
   while(p<e){const k=vi(),f=k>>3;if((k&7)==0){const q=vi();if(f==5)L.ext=q;continue}const e2=vi()+p;
    if(f==1){L.n=td.decode(b.subarray(p,e2));if(!COUCHES.test(L.n)){p=e;break}}else if(f==3)L.k.push(td.decode(b.subarray(p,e2)));
    else if(f==4){const c=vi(),cf=c>>3;let v;if(cf==1){const n=vi();v=td.decode(b.subarray(p,p+n))}else if(cf==2)v=vue.getFloat32(p,true);else if(cf==3)v=vue.getFloat64(p,true);else v=vi();L.v.push(v)}
    else if(f==2)L.f.push([p,e2]);p=e2}
   if(COUCHES.test(L.n))out[L.n]=L;p=e}
  // une forme : ses propriétés utiles et ses lignes, en pixels de tuile
  out.formes=(L,fait)=>{for(const[a,z]of L.f){p=a;const o={},R=[];while(p<z){const c=vi(),cf=c>>3;if((c&7)==0){vi();continue}const e3=vi()+p;
     if(cf==2)while(p<e3){const k=L.k[vi()],v=L.v[vi()];o[k]=v}
     else if(cf==4){let x=0,y=0,l=null;while(p<e3){const q=vi(),id=q&7;let n=q>>3;if(id==7)continue;while(n--){const u=vi(),w=vi();x+=u%2?-(u+1)/2:u/2;y+=w%2?-(w+1)/2:w/2;if(id==1)R.push(l=[]);l.push(x,y)}}}p=e3}fait(o,R)}};
  return out};
 const aire=r=>{let s=0;for(let i=0,n=r.length;i<n;i+=2){const j=(i+2)%n;s+=r[i]*r[j+1]-r[j]*r[i+1]}return s/2};
 const UV={uN:UN,...CE,uCa:{value:new THREE.Vector2},uNo:{value:new THREE.Vector2},uK:{value:0}},mBat=new THREE.ShaderMaterial({uniforms:{...UV,uH:{value:1}},side:2,
  vertexShader:`attribute vec2 cen;attribute vec3 teinte,nor;uniform vec2 uCa,uNo,uCe,uRa;uniform float uK,uH;varying vec3 vC;varying float vB,vY,vF;
   void main(){vec3 p=position;vec4 c=modelMatrix*vec4(cen.x,0.,cen.y,1.);float l=dot(c.xz-uCa,uNo),m=l>0.?max(.006,l*uK):9.,d=distance(c.xz,uCe);
    float lv=1.-smoothstep(uRa.x*.75,uRa.x*1.15,d);vF=smoothstep(uRa.x*1.1,uRa.y,d);p.y=min(p.y,m)*uH*lv*lv;vY=p.y*352.85;vC=teinte;
    vB=nor.y>.5?1.:.81+.13*dot(nor,normalize(vec3(-.5,0.,.7)));vB=mix(vB,1.,1.-lv);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float uN;uniform vec3 uTe;varying vec3 vC;varying float vB,vY,vF;
   void main(){if(vF>.99)discard;vec3 c=vC*vB;if(vB<.995)c*=.92+.08*smoothstep(0.,9.,vY);c=mix(c,c*vec3(.2,.205,.235)+vec3(.06,.04,.015)*(1.-smoothstep(0.,14.,vY)),uN);gl_FragColor=vec4(mix(c,uTe,vF),1.);}`});
 const mVert=aplat('bois'),mParc=aplat('parc'),mEau=aplat('eau');PONT?.(mEau,1);const mRuis=ruban('ruis');PONT?.(mRuis,1);const mRue=ruban('rue'),mRail=ruban('voies'),mRG=ruban('railsG'),mRD=ruban('railsD');
 const TU=new Map,SANTE={mal:0,ko:0,lent:0,pause:0,ips:0,t:0,n:0};let villeA=0,villesOn=!navigator.connection?.saveData,centre=false;
 const ENTRE=1.95*ECH,cote2=(l,d)=>{const n=l.length/2,o=new Float32Array(l.length);for(let i=0;i<n;i++){const a=Math.max(0,i-1),b=Math.min(n-1,i+1),x=l[2*b]-l[2*a],z=l[2*b+1]-l[2*a+1],h=Math.hypot(x,z)||1;o[2*i]=l[2*i]+z/h*d;o[2*i+1]=l[2*i+1]-x/h*d}return o};
 const souffle=()=>new Promise(r=>setTimeout(r,0));
 // recale le trajet sur les vrais rails : à chaque point on choisit le rail proche et parallèle, en évitant de sauter d'une ligne à l'autre
 const recale=T=>{const TR2=[...TU.values()].filter(t=>t.rails);const{q,s}=T,n=s.length;T.ox??=new Float32Array(n);T.oz??=new Float32Array(n);T.ok??=new Uint8Array(n);T.q0??=Float64Array.from(q);const FZ=new Uint8Array(n);T.ok.fill(0);(T.tn??=new Uint8Array(n)).fill(0);const b=T.q0,tu=new Array(n);for(let i=0;i<n;i++){const x=b[2*i],z=b[2*i+1];for(const t of TR2)if(x>=t.x0&&x<=t.x1&&z>=t.z0&&z<=t.z1){tu[i]=t;break}}
  for(let i0=0;i0<n;i0++){const dans=i=>i<n&&!!tu[i];if(!dans(i0))continue;let i1=i0;while(dans(i1+1))i1++;
   const et=[];for(let i=i0;i<=i1;i++){const x=b[2*i],z=b[2*i+1],a=Math.max(0,i-2),c=Math.min(n-1,i+2);let dx=b[2*c]-b[2*a],dz=b[2*c+1]-b[2*a+1];const h=Math.hypot(dx,dz)||1;dx/=h;dz/=h;const C=[];
     for(const l of tu[i].rails)for(let k=2;k<l.length;k+=2){const ax=l[k-2],az=l[k-1],ux=l[k]-ax,uz=l[k+1]-az,m=Math.hypot(ux,uz);if(m<1e-6||Math.abs(ux*dx+uz*dz)/m<.9)continue;const f=((x-ax)*ux+(z-az)*uz)/m/m;if(f<-.02||f>1.02)continue;const gl=l.deux?ENTRE*(ux*dx+uz*dz>0?1:-1)/m:0,ox=ax+ux*f+uz*gl-x,oz=az+uz*f-ux*gl-z,d=ox*ox+oz*oz;if(d<1.7)C.push([ox,oz,d,l.sou])}
     T.cib?.forEach((c,u)=>{if(!c||Math.abs(s[i]-(T.sg0||T.sg)[u])>3)return;const[d,ox,oz,f,k]=pLigne(c.l,x,z);if(d>4||k==1&&f<=0||k==c.l.length-1&&f>=1)return;const pr=Math.hypot(x+ox-c.m[0],z+oz-c.m[1])<.42;if(pr){C.length=0;FZ[i]=1}C.push([ox,oz,pr?0:d*.6,0])});
     C.sort((u,v)=>u[2]-v[2]);et.push(C.slice(0,9))}
   // chemin le moins coûteux
   let av=null,tr=0;const H=[];
   for(let i=0;i<et.length;i++){let C=et[i];if(!C.length){H.push(null);continue}const N=C.map(([x,z,d,su])=>{let m=1e9,o=null;if(av){const tt=Math.max(1,i-tr);for(const a of av){const g=a[2]+((a[0]-x)**2+(a[1]-z)**2)*60/tt;if(g<m){m=g;o=a}}}else m=0;return[x,z,m+d*.25,o,i,su]});H.push(N);av=N;tr=i}
   if(av&&av[0].length>4){let m=av.reduce((a,c)=>c[2]<a[2]?c:a);const P=[];while(m&&m.length>4){P.unshift(m);m=m[3]}
    for(let k=0;k<P.length;k++){const[x,z,,,i,su]=P[k],j=P[k+1];T.tn[i0+i]=su?1:0;T.ox[i0+i]=x;T.oz[i0+i]=z;T.ok[i0+i]=1;if(j)for(let u=i+1;u<j[4];u++){const f=(u-i)/(j[4]-i);T.ox[i0+u]=mix(x,j[0],f);T.oz[i0+u]=mix(z,j[1],f);T.ok[i0+u]=1}}}
   i0=i1}
  // entre les zones connues, le décalage s'estompe ; puis léger lissage
  const X=Float32Array.from(T.ox),Z=Float32Array.from(T.oz);let d=-1;const FO=90;for(let i=0;i<n;i++){if(T.ok[i])d=i;else{X[i]=Z[i]=0;if(d>=0&&i-d<FO){const f=1-ss((i-d)/FO);X[i]=T.ox[d]*f;Z[i]=T.oz[d]*f}}}d=-1;
  for(let i=n-1;i>=0;i--){if(T.ok[i])d=i;else if(d>=0&&d-i<FO){const f=1-ss((d-i)/FO);X[i]+=T.ox[d]*f;Z[i]+=T.oz[d]*f}}
  T.bx??=new Float32Array(n);T.bz??=new Float32Array(n);let U=X,V=Z;for(let p=0;p<3;p++){const A=new Float32Array(n),B=new Float32Array(n);for(let i=0;i<n;i++){let a=0,c=0,k=0;for(let j=Math.max(0,i-5);j<=Math.min(n-1,i+5);j++){a+=U[j];c+=V[j];k++}A[i]=a/k;B[i]=c/k}U=A;V=B}{const J=new Uint8Array(n),px=i=>b[2*i]+X[i],pz=i=>b[2*i+1]+Z[i];for(let i=1;i<n-1;i++){const ax=px(i)-px(i-1),az=pz(i)-pz(i-1),cx=px(i+1)-px(i),cz=pz(i+1)-pz(i),h=Math.hypot(ax,az)*Math.hypot(cx,cz);if(!T.ok[i]||h<1e-9||(ax*cx+az*cz)/h<.9988)J[i]=1}
   const d=new Float32Array(n);let v=99;for(let i=0;i<n;i++){v=J[i]?0:v+1;d[i]=v}v=99;for(let i=n-1;i>=0;i--){v=J[i]?0:v+1;d[i]=Math.min(d[i],v)}for(let i=0;i<n;i++){const k=ss(cl((d[i]-4)/9,0,1));T.bx[i]=mix(U[i],X[i],k);T.bz[i]=mix(V[i],Z[i],k)}
   const q2=new Float32Array(n).fill(99);v=99;for(let i=0;i<n;i++){v=FZ[i]?0:v+1;q2[i]=v}v=99;for(let i=n-1;i>=0;i--){v=FZ[i]?0:v+1;q2[i]=Math.min(q2[i],v)}for(let i=0;i<n;i++)if(q2[i]<9){const k=ss(1-q2[i]/9);T.bx[i]=mix(T.bx[i],X[i],k);T.bz[i]=mix(T.bz[i],Z[i],k)}}posGares(T);T.vers=1};
 const glisse=(T,dt)=>{if(!T.vers)return;const f=T.vers>=1.0?1-Math.exp(-dt*2.5):1;let m=0;T.cx??=new Float32Array(T.s.length);T.cz??=new Float32Array(T.s.length);for(let i=0;i<T.s.length;i++){const a=T.bx[i]-T.cx[i],b=T.bz[i]-T.cz[i];T.cx[i]+=a*f;T.cz[i]+=b*f;m=Math.max(m,Math.abs(a),Math.abs(b));T.q[2*i]=T.q0[2*i]+T.cx[i];T.q[2*i+1]=T.q0[2*i+1]+T.cz[i]}
  ORI=null;T.tic=(T.tic||0)+1;if(m<.0006)T.vers=0;if(!T.vers||T.tic%5==0){const L=[];for(let k=0;k+1<T.c.length;k++)L.push(T.q.slice(2*T.c[k],2*T.c[k+1]));T.geo.dispose();T.geo=geoR(L);VOIE.forEach((v,i)=>{if(i<2)v.geometry=T.geo})}};
 // ---- gares : voies numérotées et quais (OpenStreetMap), en mètres autour de la gare
 let GARE3=null;const lg=v=>{const o=[];let x=0,y=0;for(let i=0;i<v.length;i+=2){x+=v[i];y+=v[i+1];o.push([x/10,y/10])}return o};
 const chargeGares=async()=>{if(GARE3)return;const J=await json('quais.json'),G={};for(const u in J){const[la,lo]=J[u].o,kx=111320*Math.cos(la*Math.PI/180)*1.0018,c=plan(lo,la),f=v=>lg(v).map(([x,y])=>plan(lo+x/kx,la-y/111200));G[u]={c,v:J[u].v.map(([r,v])=>[r,f(v)]),q:J[u].q.map(([r,v])=>[r,f(v)])}}GARE3=G};
 const pLigne=(l,x,z)=>{let b=[1e9];for(let k=1;k<l.length;k++){const[ax,az]=l[k-1],ux=l[k][0]-ax,uz=l[k][1]-az,f=cl(((x-ax)*ux+(z-az)*uz)/(ux*ux+uz*uz||1),0,1),ox=ax+ux*f-x,oz=az+uz*f-z,d=ox*ox+oz*oz;if(d<b[0])b=[d,ox,oz,f,k]}return b};
 const milieu=l=>{let x=0,z=0;for(const p of l){x+=p[0];z+=p[1]}return[x/l.length,z/l.length]};
 // la voie où s'arrêter, pour chaque arrêt dont on connaît le quai
 const listeCibles=ar=>ar.map(a=>{const g=GARE3?.[a.u];if(!g||!a.v)return null;const v=g.v.filter(x=>x[0]==a.v).map(x=>x[1]);if(!v.length)return null;const q=g.q.find(x=>x[0].split('/').includes(String(a.v))),m=q?milieu(q[1]):g.c;v.sort((x,y)=>pLigne(x,...m)[0]-pLigne(y,...m)[0]);{const l=v[0],[d,ox,oz,f,k]=pLigne(l,...m);if(d>(14*ECH)**2||k==1&&f<=0||k==l.length-1&&f>=1){let L=0;for(let i=1;i<l.length;i++)L+=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]);let w=L/2,i=1,h=0;for(;i<l.length-1&&(h=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1]))<w;i++)w-=h;h=Math.hypot(l[i][0]-l[i-1][0],l[i][1]-l[i-1][1])||1;return{l,m:[mix(l[i-1][0],l[i][0],w/h),mix(l[i-1][1],l[i][1],w/h)],u:a.u,r:String(a.v)}}return{l,m,u:a.u,r:String(a.v)}}});
 const posGares=T=>{if(!T.cib)return;T.sg0??=T.sg.slice();T.cib.forEach((c,u)=>{T.sg[u]=T.sg0[u];if(!c)return;const[lo,hi]=part(T,T.sg0[u]);let b=1e9,k=-1;for(let i=Math.max(lo,0);i<=hi;i++){if(Math.abs(T.s[i]-T.sg0[u])>4)continue;const d=Math.hypot(T.q0[2*i]+T.bx[i]-c.m[0],T.q0[2*i+1]+T.bz[i]-c.m[1]);if(d<b){b=d;k=i}}if(k>=0&&b<1)T.sg[u]=T.s[k]})};
 const Q3=new Map,quais=T=>{if(!GARE3)return;const c=CE.uCe.value;for(const u in GARE3){const g=GARE3[u],pres=Math.hypot(g.c[0]-c.x,g.c[1]-c.y)<7;let m=Q3.get(u);if(pres&&!m){const pos=[],cen=[],te=[],nor=[],I=[],[OX,OZ]=g.c;for(const[,l]of g.q){const A=l.map(p=>new THREE.Vector2(p[0]-OX,p[1]-OZ));if(A[0].distanceTo(A[A.length-1])<1e-4)A.pop();const[mx,mz]=milieu(l),h=.92*ECH,bo=[mx-OX,mz-OZ],pt=(x,y,z,n,t)=>{pos.push(x,y,z);cen.push(...bo);te.push(...t);nor.push(...n)};
     for(let i=0;i<A.length;i++){const a=A[i],b=A[(i+1)%A.length],d=a.distanceTo(b)||1,n=[(b.y-a.y)/d,0,-(b.x-a.x)/d],k=pos.length/3;pt(a.x,0,a.y,n,[196,188,200]);pt(b.x,0,b.y,n,[196,188,200]);pt(b.x,h,b.y,n,[196,188,200]);pt(a.x,h,a.y,n,[196,188,200]);I.push(k,k+1,k+2,k,k+2,k+3)}
     const k=pos.length/3;for(const a of A)pt(a.x,h,a.y,[0,1,0],[221,213,229]);for(const f of THREE.ShapeUtils.triangulateShape(A,[]))I.push(k+f[0],k+f[1],k+f[2])}
    const G=new THREE.BufferGeometry;G.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));G.setAttribute('cen',new THREE.Float32BufferAttribute(cen,2));G.setAttribute('teinte',new THREE.BufferAttribute(new Uint8Array(te),3,true));G.setAttribute('nor',new THREE.BufferAttribute(new Int8Array(nor.map(x=>x*127)),3,true));G.setIndex(I);
    const M=mBat.clone();Object.assign(M.uniforms,UV);M.uniforms.uH={value:1};m=new THREE.Mesh(G,M);m.position.set(OX,0,OZ);m.renderOrder=18.5;m.frustumCulled=false;sc.add(m);Q3.set(u,m)}if(m)m.visible=pres&&C.d<25}};
 const presVoie=(x,z)=>{if(GARE3)for(const u in GARE3){const g=GARE3[u];if(Math.hypot(g.c[0]-x,g.c[1]-z)>2)continue;for(const[,l]of g.v)if(pLigne(l,x,z)[0]<(4.2*ECH)**2)return true}return false};
 const monteTuile=async(t,buf,T)=>{const D=litTuile(buf),[ax,az]=coin(t.x,t.y),[bx,bz]=coin(t.x+1,t.y),[cx,cz]=coin(t.x,t.y+1),[dx,dz]=coin(t.x+1,t.y+1);
  const OX=ax,OZ=az,P=(u,v)=>{u/=4096;v/=4096;const a=1-u,b=1-v;return[(ax*a+bx*u)*b+(cx*a+dx*u)*v-OX,(az*a+bz*u)*b+(cz*a+dz*u)*v-OZ]},mo=r=>{const o=new Float32Array(r.length);for(let i=0;i<r.length;i+=2){const[q,w]=P(r[i],r[i+1]);o[i]=q;o[i+1]=w}return o};
  Object.assign(t,{x0:Math.min(ax,cx),x1:Math.max(bx,dx),z0:Math.min(az,bz),z1:Math.max(cz,dz),g:new THREE.Group,occ:new Uint8Array(128*128),OX,OZ});t.g.position.set(OX,0,OZ);
  const voies=[];for(const n of['ferre','ferre_sup','ferre_sou'])if(D[n])D.formes(D[n],(o,R)=>{if(!/URBAIN|FUNI|TELE/.test(o.symbo||''))for(const r of R)voies.push([o.symbo||'',mo(r),n=='ferre_sou'])});
  const rails=voies.filter(v=>!/SERVICE/.test(v[0])).map(([sy,l,su])=>{const o=Array.from(l);o.sou=su;o.deux=/_2/.test(sy);for(let i=0;i<o.length;i+=2){o[i]+=OX;o[i+1]+=OZ}return o});t.rails=[];voies.length=0;recale(T);/* carte simplifiée : pas les voies du plan, seulement celle du train suivi (et le train reste sur la sienne) */await souffle();
  const pose1=(g,m,o)=>{const x=new THREE.Mesh(g,m);x.renderOrder=o;x.frustumCulled=false;t.g.add(x)};
  // aplats : bois, parcs, eau
  const plat=(noms,ok,mat,o,marque)=>{const V=[],I=[];for(const n of noms)if(D[n])D.formes(D[n],(p,R)=>{if(!ok(p))return;const G=[];for(const r of R){if(r.length<6)continue;const a=aire(r);if(a>0)G.push([r,[]]);else if(G.length)G[G.length-1][1].push(r)}
    for(const[r,tr]of G){const v=q=>{const o=[];for(let i=0;i<q.length;i+=2)o.push(new THREE.Vector2(q[i],q[i+1]));return o},A=v(r),H=tr.map(v),F=THREE.ShapeUtils.triangulateShape(A,H),k=V.length/3;for(const q of[A,...H])for(const w of q){const[x,z]=P(w.x,w.y);V.push(x,0,z)}for(const f of F)I.push(k+f[0],k+f[1],k+f[2]);if(marque)couvre(A,marque)}});
   if(I.length){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(V,3));g.setIndex(I);pose1(g,mat,o)}};
  const couvre=(A,val)=>{let a=128,b=-1,y0=1e9,y1=-1e9;for(const w of A){y0=Math.min(y0,w.y);y1=Math.max(y1,w.y)}for(let y=Math.max(0,y0/32|0);y<=Math.min(127,y1/32|0);y++){const yy=y*32+16,X=[];for(let i=0,j=A.length-1;i<A.length;j=i++)if(A[i].y>yy!=A[j].y>yy)X.push((A[j].x-A[i].x)*(yy-A[i].y)/(A[j].y-A[i].y)+A[i].x);X.sort((p,q)=>p-q);for(let k=0;k+1<X.length;k+=2)for(let x=Math.max(0,X[k]/32|0);x<=Math.min(127,X[k+1]/32|0);x++)t.occ[y*128+x]=val}};
  plat(['ocs_vegetation_surf'],()=>1,mVert,1.2);plat(['bati_zai'],p=>/Vert|Sport|Parc|Cimeti/i.test(p.nature||''),mParc,1.3);plat(['hydro_surf'],p=>!/ESTRAN/.test(p.symbo||''),mEau,1.6,1);{const hl=[];for(const n of['hydro_ligne','hydro_lin','troncon_hydrographique'])if(D[n])D.formes(D[n],(o,R)=>{if(!/SOUT|CANALIS|ENTERR|INTERM.*X/.test(o.symbo||''))for(const r of R)hl.push(mo(r))});if(hl.length)pose1(geoR(hl),mRuis,1.65)}await souffle();
  const ru=[],gr=[];for(const n of['routier_route','routier_route_sup'])if(D[n])D.formes(D[n],(o,R)=>{for(const r of R)(/REGIO|PRINC|AUTO|NATIO/.test(o.symbo||'')?gr:ru).push(mo(r))});const lr=[];/* carte simplifiée : plus de routes */if(lr.length)pose1(geoR(lr),mRue,1.8);if(voies.length){const V=[];for(const[y,l]of voies)if(/_2/.test(y))V.push(cote2(l,ENTRE),cote2(l,-ENTRE));else V.push(l);for(const u in GARE3||{}){const g=GARE3[u];if(g.c[0]<t.x0||g.c[0]>t.x1||g.c[1]<t.z0||g.c[1]>t.z1)continue;const W=[];for(const l of V){let c=[];const n=l.length/2,fin=()=>{if(c.length>3)W.push(Float32Array.from(c));c=[]};for(let i=1;i<n;i++){const ax=l[2*i-2],az=l[2*i-1],bx=l[2*i],bz=l[2*i+1],k=Math.hypot(ax+OX-g.c[0],az+OZ-g.c[1])>3&&Math.hypot(bx+OX-g.c[0],bz+OZ-g.c[1])>3?1:Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/(8*ECH)));for(let j=i==1?0:1;j<=k;j++){const x=mix(ax,bx,j/k),z=mix(az,bz,j/k);if(k>1&&presVoie(x+OX,z+OZ))fin();else c.push(x,z)}}fin()}for(const[,l]of g.v)W.push(Float32Array.from(l.flatMap(p=>[p[0]-OX,p[1]-OZ])));V.length=0;V.push(...W)}
   const g=geoR(V);pose1(g,mRail,3.5);pose1(g,mRG,3.6);pose1(g,mRD,3.6)}
  // bâtiments
  const L=null;t.nb=0;/* carte simplifiée : pas les vrais bâtiments, des faux autour des gares (faux3) */if(L){const B=[];D.formes(L,(o,R)=>{if(R.length)B.push([o,R])});
   const ch=[],cs=[];{const{q,s}=T;for(let i=1;i<s.length;i++){const x=q[2*i],z=q[2*i+1];if(x<t.x0-3||x>t.x1+3||z<t.z0-3||z>t.z1+3)continue;const X=T.bx?T.q0[2*i]+T.bx[i]:x,Z=T.bz?T.q0[2*i+1]+T.bz[i]:z,X0=T.bx?T.q0[2*i-2]+T.bx[i-1]:q[2*i-2],Z0=T.bz?T.q0[2*i-1]+T.bz[i-1]:q[2*i-1];if(Math.hypot(X-X0,Z-Z0)<.4)for(let k=0;k<6;k++){ch.push(mix(X0,X,k/6)-OX,mix(Z0,Z,k/6)-OZ);cs.push(T.tn?.[i])}}}
   for(const u in GARE3||{}){const g=GARE3[u];if(g.c[0]>t.x0-2&&g.c[0]<t.x1+2&&g.c[1]>t.z0-2&&g.c[1]<t.z1+2)for(const[,l]of g.v)for(let k=1;k<l.length;k++){const n=Math.max(1,Math.ceil(Math.hypot(l[k][0]-l[k-1][0],l[k][1]-l[k-1][1])/(12*ECH)));for(let j=0;j<n;j++){const x=mix(l[k-1][0],l[k][0],j/n),z=mix(l[k-1][1],l[k][1],j/n);if(Math.hypot(x-g.c[0],z-g.c[1])<.9){ch.push(x-OX,z-OZ);cs.push(0)}}}}
   const pos=[],cen=[],te=[],nor=[],I=[];let tps=performance.now(),vu=0;
   for(const[o,R]of B){if(++vu%40==0&&performance.now()-tps>7){await souffle();tps=performance.now()}
    const A=mo(R[0]);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<A.length;i+=2){x0=Math.min(x0,A[i]);x1=Math.max(x1,A[i]);z0=Math.min(z0,A[i+1]);z1=Math.max(z1,A[i+1])}
    const mx=(x0+x1)/2,mz=(z0+z1)/2;if(mx<-.01||mz<-.01||mx>t.x1-t.x0+.01||mz>t.z1-t.z0+.01)continue;
    let pr=1e9,gene=false,sous=false;const mg=.009;for(let i=0;i<ch.length;i+=2){const d=Math.max(Math.abs(ch[i]-mx),Math.abs(ch[i+1]-mz));if(d<pr)pr=d;if(ch[i]>x0-mg&&ch[i]<x1+mg&&ch[i+1]>z0-mg&&ch[i+1]<z1+mg){let s=false;for(let k=0,j=A.length-2;k<A.length;j=k,k+=2){const ax=A[j],az=A[j+1],bx=A[k],bz=A[k+1];if(az>ch[i+1]!=bz>ch[i+1]&&ch[i]<(bx-ax)*(ch[i+1]-az)/(bz-az)+ax)s=!s;const ux=bx-ax,uz=bz-az,f=cl(((ch[i]-ax)*ux+(ch[i+1]-az)*uz)/(ux*ux+uz*uz||1),0,1);if(Math.hypot(ax+ux*f-ch[i],az+uz*f-ch[i+1])<mg){gene=true;break}}if(s)gene=true;if(gene&&cs[i/2])sous=true;if(gene)break}}
    if(gene&&!sous||pr>4.2)continue;const m2=(x1-x0)*(z1-z0)/ECH/ECH;if(m2<45&&pr>.9||m2<130&&pr>2.4)continue;
    const h=(sous?.3:Math.max(2.6,+o.hauteur||4))*ECH,ty=o.symbo||'',gd=alea(vu*.37+t.x),c=/HANGAR/.test(ty)?[214,216,216]:/EGLISE|CHAPELLE|PUBLIC|MAIRIE/.test(ty)?[238,214,186]:gd<.3?[243,233,217]:gd<.6?[236,224,207]:gd<.85?[247,240,229]:[232,212,196],sg=alea(vu*.91),sv=/HANGAR|EGLISE|SPORT/.test(ty)?255:0;
    const pt=(x,y,z,u,n)=>{pos.push(x,y,z);cen.push(mx,mz);te.push(c[0],c[1],c[2]);nor.push(...n)};
    const F=[];for(const r of R){if(r.length<6)continue;F.push(r);const q=mo(r);let u=0;for(let i=0;i<q.length;i+=2){const j=(i+2)%q.length,ex=q[j]-q[i],ez=q[j+1]-q[i+1],l=Math.hypot(ex,ez);if(l<1e-5)continue;const k=pos.length/3,n=[ez/l,0,-ex/l],u2=u+l/ECH;pt(q[i],0,q[i+1],u,n);pt(q[j],0,q[j+1],u2,n);pt(q[j],h,q[j+1],u2,n);pt(q[i],h,q[i+1],u,n);I.push(k,k+1,k+2,k,k+2,k+3);u=u2}}
    const v=q=>{const o=[];for(let i=0;i<q.length;i+=2)o.push(new THREE.Vector2(q[i],q[i+1]));return o},V0=F.map(v);if(!V0.length)continue;const k=pos.length/3,T3=THREE.ShapeUtils.triangulateShape(V0[0],V0.slice(1));for(const w of V0.flat()){const[x,z]=P(w.x,w.y);pt(x,h,z,0,[0,1,0])}for(const f of T3)I.push(k+f[0],k+f[1],k+f[2]);couvre(V0[0],1)}
   if(I.length){const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('cen',new THREE.Float32BufferAttribute(cen,2));g.setAttribute('teinte',new THREE.BufferAttribute(new Uint8Array(te),3,true));g.setAttribute('nor',new THREE.BufferAttribute(new Int8Array(nor.map(x=>x*127)),3,true));g.setIndex(I);
    const m=mBat.clone();Object.assign(m.uniforms,UV);m.uniforms.uH={value:0};t.m=m;const x=new THREE.Mesh(g,m);x.renderOrder=19;x.frustumCulled=false;t.g.add(x)}}
  t.n0=performance.now();sc.add(t.g);t.pret=true};
 const occupe=(x,z)=>{if(GARE3)for(const u in GARE3)if(Math.hypot(GARE3[u].c[0]-x,GARE3[u].c[1]-z)<1)return true;for(const t of TU.values())if(t.pret&&x>t.x0&&x<t.x1&&z>t.z0&&z<t.z1){const u=(x-t.OX)/(t.x1-t.x0)*128|0,v=(z-t.OZ)/(t.z1-t.z0)*128|0;if(u>=0&&u<128&&v>=0&&v<128&&t.occ[v*128+u])return true}return false};
 const oublie=(k,t)=>{if(t.g){sc.remove(t.g);t.g.traverse(o=>o.geometry?.dispose());t.m?.dispose()}TU.delete(k)};
 // si l'image saccade plusieurs secondes de suite : moins de finesse, puis plus de bâtiments
 const mesure=dt=>{if(document.hidden||window.wagonTest)return;SANTE.t+=dt;SANTE.n++;if(SANTE.t<4)return;const i=SANTE.n/SANTE.t;SANTE.t=SANTE.n=0;SANTE.ips=i;if(i>=20){SANTE.mal=0;return}if(++SANTE.mal<2)return;SANTE.mal=0;if(R.getPixelRatio()>1.3){R.setPixelRatio(1.25);taille()}else if(villesOn){villesOn=false;for(const[k,t]of TU)oublie(k,t)}};
 const villes=(T,e,dt,t0)=>{mesure(dt);if(!villesOn)return 0;const pres2=cl((40-C.d)/15,0,1);glisse(T,dt);let on=0;
  for(const t of TU.values())if(t.pret){t.g.visible=pres2>0;on=1;if(t.m)t.m.uniforms.uH.value=ss(cl((performance.now()-t.n0)/900,0,1))*(.05+.95*pres2)}
  if(performance.now()-villeA>700&&C.d<30&&!document.hidden&&performance.now()>SANTE.pause&&!eco()){villeA=performance.now();const V=new Map,ici=TU.get(cleT(at(T,e.x))),r=RAY*.8;
   for(const x of[0,RAY*.7,RAY*1.5,-RAY*.7]){const p=at(T,e.x+x,e.x);for(const[a,b]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const k=cleT([p[0]+a,p[1]+b]);if(!V.has(k))V.set(k,1)}}
   let vol=0;for(const t of TU.values())if(!t.pret&&!t.ko)vol++;
   for(const k of V.keys())if(!TU.has(k)&&vol<3){vol++;const[x,y]=k.split('/').map(Number),t={x,y};TU.set(k,t);const t1=performance.now();fetch(`https://data.geopf.fr/tms/1.0.0/PLAN.IGN/14/${x}/${y}.pbf`,{signal:AbortSignal.timeout?.(20000)}).then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}).then(b=>{SANTE.ko=0;if(performance.now()-t1>5000){if(++SANTE.lent>3)SANTE.pause=performance.now()+12e4}else SANTE.lent=0;return TU.get(k)==t&&monteTuile(t,b,T)}).catch(x=>{t.ko=performance.now();if(typeof x!='number'&&++SANTE.ko>2)SANTE.pause=performance.now()+6e4;if(typeof x!='number'&&!/Type|Timeout|Abort/.test(x?.name))console.error(x)})}
   for(const[k,t]of TU)if(t.ko&&performance.now()-t.ko>3e4)oublie(k,t);else if(t.pret&&!V.has(k)&&TU.size>10)oublie(k,t)}
  return on*pres2};
 const cleT=p=>{const[a,b]=tuileDe(...terreVers(p[0],p[1]));return Math.floor(a)+'/'+Math.floor(b)};
 const teinte=()=>{const p=PAL(),nu=+sombre();UN.value=nu;jour.intensity=nu?.52:.98;jour.color.set(nu?'#a9b9dc':'#ffffff');jour.groundColor.set(nu?'#5a5448':'#dcd4c9');sol.intensity=nu?.2:.3;sol.color.set(nu?'#9fb4e6':'#fff6e8');for(const v of vitres)v.emissiveIntensity=nu;for(const[q,a]of lueurs){q.opacity=a*nu;q.visible=!!nu}for(const n in p)if(mats[n])mats[n].uniforms.uC.value.set(p[n]);if(TERM){TERM.uniforms.uC.value.set(p.terre);TERM.uniforms.uS.value.set(p.mer);TERM.uniforms.uL.value=sombre()?.75:1}mats.lgvc.uniforms.uC.value.set(p.terre);mats.casse.uniforms.uC.value.set(sombre()?'#000':'#fff');mats.route.uniforms.uC.value.set(getComputedStyle(racine).getPropertyValue('--l').trim()||'#e0103f');mats.trav.uniforms.uB.value.set(p.bal);mats.fil.uniforms.uC.value.set(sombre()?'#9aa2a8':'#4c5257');mP.color.set(sombre()?'#8b949a':'#767f86');mats.railG.uniforms.uC.value.set(p.rail);mats.railD.uniforms.uC.value.set(p.rail);U.fog.value.set(p.hor);dessA(p.arbre)};
 // ---- gestes
 const pts=new Map,dom=R.domElement;let ec=0;
 const zoom=f=>{B.d=cl(B.d*f,suivi?.7:sans()?.5:.05,1500)};
 dom.onpointerdown=e=>{dom.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);ec=0};
 dom.onpointerup=dom.onpointercancel=e=>{pts.delete(e.pointerId);ec=0};
 dom.onpointermove=e=>{const o=pts.get(e.pointerId);if(!o)return;const dx=e.clientX-o[0],dy=e.clientY-o[1];pts.set(e.pointerId,[e.clientX,e.clientY]);
  if(pts.size>1){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(ec)zoom(ec/d);ec=d;return}
  B.y-=dx*.006;B.p=cl(B.p+dy*.005,.06,1.5)};
 dom.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012))},{passive:false});
 const taille=()=>{R.setSize(LA(),HA(),false);cam.aspect=LA()/HA();cam.updateProjectionMatrix()};addEventListener('resize',()=>{if(tourne)taille()});
 new MutationObserver(()=>{if(T)teinte()}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const haut=()=>cam.aspect<.85,v3=new THREE.Vector3,M4=new THREE.Matrix4,Q=new THREE.Quaternion,E=new THREE.Euler,SC=new THREE.Vector3,alea=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
 const proj=(x,y,z)=>{v3.set(x,y||HY(x,z),z).project(cam);return v3.z<1?[(v3.x+1)/2*LA(),(1-v3.y)/2*HA()]:null};
 let FOC=0,TL={t:0,a:0};
 const image=dt=>{
  m=horloge();
  const e=etat(T,m);xv=xv===null||Math.abs(e.x-xv)>60?e.x:mix(xv,e.x,1-Math.exp(-dt*1.2));e.x=xv;const p0=at(T,e.x),der=T.g.length-1;
  // on cadre l'avant de la rame
  /* point visé : motrice de tête (FOC 0), milieu (.5) ou motrice de queue (1) de la rame */const p=vue=='3d'?at(T,e.x+(TL.t/2-TL.a/2)*(1-2*FOC),e.x):p0;
  // caméra : même scène pour les deux vues, seule l'inclinaison change
  const lg=suivi?.45:.25,a=at(T,e.x-lg,e.x),b=at(T,e.x+lg,e.x),cap=Math.atan2(b[0]-a[0],b[1]-a[1]),k=P?1-Math.exp(-dt*3.2):1;
  const tr=vue=='3d',cy=tr?cap+Math.PI+B.y:B.cy,cd=tr?B.d:B.dc,cp=tr?B.p:1.5699;
  sv=mix(sv,+suivi,k);C.d=Math.exp(mix(Math.log(C.d),Math.log(cd),k));C.p=mix(C.p,cp,k);let dy=(cy-C.y)%(2*Math.PI);if(dy>Math.PI)dy-=2*Math.PI;if(dy<-Math.PI)dy+=2*Math.PI;
  if(suivi&&P&&Math.hypot(p[0]-C.x,p[1]-C.z)<C.d*3){ // la caméra suit avec une demi-seconde de retard, comme au bout d'un ressort amorti
   const w=4,n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;for(let i=0;i<n;i++){VIT.x+=(w*w*(p[0]-C.x)-2*w*VIT.x)*h;VIT.z+=(w*w*(p[1]-C.z)-2*w*VIT.z)*h;VIT.y+=(w*w*dy-2*w*VIT.y)*h;C.x+=VIT.x*h;C.z+=VIT.z*h;C.y+=VIT.y*h;dy-=VIT.y*h}}
  else{VIT.x=VIT.z=VIT.y=0;if(P&&tr&&!suivi){C.x+=p[0]-P[0];C.z+=p[1]-P[1]}C.x=mix(C.x,p[0],k);C.z=mix(C.z,p[1],k);C.y+=dy*k}P=p;
  const s=Math.sin(C.y),c=Math.cos(C.y),cp2=Math.cos(C.p),sp=Math.sin(C.p),bas=tr?C.d*.07:0;
  {const hy=HY(C.x,C.z);CY=CY==null||Math.abs(hy-CY)>C.d?hy:mix(CY,hy,Math.min(1,dt*4))}cam.position.set(C.x+s*cp2*C.d,sp*C.d+CY,C.z+c*cp2*C.d);cam.up.set(-s*sp,cp2,-c*sp);cam.lookAt(C.x,CY,C.z);cam.near=C.d*.05;cam.far=C.d*60+3000;{const W=LA(),H=HA(),z=Z||[0,W,0,H];cam.setViewOffset(W,H,W/2-(z[0]+z[1])/2,H/2-(z[2]+z[3])/2,W,H)};cam.updateMatrixWorld();
  U.fa.value=C.d*5+10;U.fb.value=C.d*26+60;if(C.p>1.2){U.fa.value=1e5;U.fb.value=2e5}
  const L=LV,W=mats,pr=C.d;
  const w=(n,x)=>W[n].uniforms.uW.value=x;const pres=cl((7-C.d)/4,0,1);
  const[lo,hi]=part(T,e.x),bo=T.s[lo]-3,fi=T.s[hi]+3;
  if(pres>0&&(!ORI||ORI.lo!=lo||Math.abs(ORI.s-e.x)>4)){const per=.6*L/MT,x0=Math.max(bo,e.x-16),x1=Math.min(fi,e.x+17),q=[];ORI={s:e.x,lo,x:p0[0],z:p0[1]};for(let x=x0;x<=x1;x+=.1){const u=at(T,x,e.x);q.push(u[0]-p0[0],u[1]-p0[1])}const g=geoR([q]),n=g.attributes.n,dec0=((x0%per)+per)%per;for(let i=0;i<n.count;i++)n.setW(i,n.getW(i)+dec0);VOIE.slice(2).forEach((v,j)=>{if(!j&&v.geometry!=T.geo)v.geometry.dispose();v.geometry=g;v.position.set(p0[0],0,p0[1]);v.updateMatrixWorld()})}
  w('riv',Math.max(.07,pr*.0009)*(1-vilA));w('ruis',Math.max(.0035,pr*.00028));w('front',pr*.0012);const vil=villes(T,e,dt),ef=cl((C.d-1)/3,0,1)*(1-vil);vilA=vil;w('rue',Math.max(.0085,pr*.00045));w('voies',Math.max(1.25*L/MT,pr*.0006));w('railsG',Math.max(.05*L/MT,pr*.00035));w('railsD',Math.max(.05*L/MT,pr*.00035));W.railsG.uniforms.uO.value=.7535*L/MT;W.railsD.uniforms.uO.value=-.7535*L/MT;{const R1=suivi?cl(C.d*.8,1.5,4.2):cl(C.d*1.1,1.5,4.2);CE.uCe.value.set(p0[0],p0[1]);CE.uRa.value.set(R1*.62,R1);CE.uTe.value.set(mats.terre.uniforms.uC.value);RAY=R1}w('lig',0);w('lgv',0);w('lgvc',0);/* carte simplifiée : pas les autres lignes */w('casse',pr*.0052*(1-pres));w('route',pr*.0034*(1-pres));
  const me=L/MT,rl=Math.max(.06*me,pr*.0007)*pres,vo=.7535*me;w('bal',2.05*me*pres);w('sol',9*me*pres);w('parG',.45*me*pres);w('parD',.45*me*pres);W.parG.uniforms.uO.value=4.3*me;W.parD.uniforms.uO.value=-4.3*me;w('trav',1.3*me*pres);W.trav.uniforms.uP.value=.6*me;w('railG',rl);w('railD',rl);W.railG.uniforms.uO.value=vo;W.railD.uniforms.uO.value=-vo;W.fil.uniforms.uY.value=L*.29;w('fil',Math.max(L*.0018,pr*.0007)*pres);VOIE.forEach((v,i)=>v.visible=i<2?pres<1:pres>0&&(i<6||tr));
  // rame : chaque wagon posé sur deux points de la voie, ses deux bogies
  const tous=voitures(T.type),GX=mix(1,Math.max(1,C.d*1.05),sv),GL=mix(1,Math.max(1,C.d/7),sv),cars=tous,LG=L*GL,tl=cars.reduce((z,q)=>z+q.L,0)*LG,_tl=(TL={t:tl,a:(cars[0]?.L||0)*LG}),vis=tr&&(C.d<7||suivi);let x=e.x+tl/2;
  for(const q of cars){const l=q.L*LG,f=at(T,x-l*.14,e.x),g=at(T,x-l*.86,e.x);q.g.visible=vis;q.g.position.set((f[0]+g[0])/2,L*.004+HY((f[0]+g[0])/2,(f[1]+g[1])/2),(f[1]+g[1])/2);q.g.rotation.y=Math.atan2(f[1]-g[1],-(f[0]-g[0]));if(RH){const hf=HY(f[0],f[1]),hg=HY(g[0],g[1]);q.g.rotation.z=Math.atan2(hg-hf,Math.hypot(f[0]-g[0],f[1]-g[1])||1e-9);q.g.position.y=L*.004+(hf+hg)/2}else q.g.rotation.z=0;q.g.scale.set(LG,L*GX,L*GX);x-=l}
  arbres.visible=pres>.3;if(arbres.visible){const pas=L*1.1,n0=Math.floor(e.x/pas)-NA/2|0;E.set(0,C.y,0);Q.setFromEuler(E);for(let i=0;i<NA;i++){const n=n0+i,z=n*pas,u=at(T,z,e.x),r=at(T,z+.4,e.x),dx=r[0]-u[0],dz=r[1]-u[1],h=Math.hypot(dx,dz)||1,o=(alea(n)<.5?-1:1)*L*(.75+alea(n+.3)*alea(n+.7)*9),t0=z<bo||z>fi?0:L*(.28+alea(n+.5)*.3),nd=(-dz*s+dx*c)/h*Math.sign(o),lb=occupe(u[0]-dz/h*o,u[1]+dx/h*o),t=lb?0:nd>.25?t0*cl((Math.abs(o)*Math.tan(C.p)/nd-t0*.8)/(t0*.25+1e-9),0,1):t0;M4.compose(v3.set(u[0]-dz/h*o,HY(u[0]-dz/h*o,u[1]+dx/h*o),u[1]+dx/h*o),Q,SC.set(t,t,t));arbres.setMatrixAt(i,M4)}arbres.instanceMatrix.needsUpdate=true}
  poteaux.visible=tr&&pres>.3;if(poteaux.visible){const pas=L*2.4,n0=Math.round(e.x/pas)-NP/2;for(let i=0;i<NP;i++){const z=(n0+i)*pas,u=at(T,z-.05*L,e.x),r=at(T,z+.05*L,e.x),an=Math.atan2(r[0]-u[0],r[1]-u[1]),t=z<bo||z>fi?0:L;const cp=cotePo(z);E.set(0,an-Math.PI/2+(cp<0?Math.PI:0),0);Q.setFromEuler(E);{const px=(u[0]+r[0])/2-Math.cos(an)*L*.17*cp,pz=(u[1]+r[1])/2+Math.sin(an)*L*.17*cp;M4.compose(v3.set(px,HY(px,pz),pz),Q,SC.set(t,t,t))}poteaux.setMatrixAt(i,M4)}poteaux.instanceMatrix.needsUpdate=true}
  mHautF.emissiveIntensity=mBasF.emissiveIntensity=UN.value*.85,mNat.color.set(sombre()?'#55625a':'#fff'),mCol.color.set(sombre()?'#2a3326':'#fff'),mCol.emissive.set(sombre()?'#1a2216':'#5f6b4c'),mLampe.opacity=Math.min(1,UN.value*1.3);
  if(UN.value&&vis)for(const q of cars)for(const z of q.g.children)if(z.userData.face)z.quaternion.copy(q.g.quaternion).invert().multiply(cam.quaternion);
  {const nx=Math.cos(cap),nz=-Math.sin(cap),sg=Math.sign(nx*s+nz*c)||1,inc=Math.abs(nx*s+nz*c);UV.uCa.value.set(p0[0],p0[1]);UV.uNo.value.set(nx*sg,nz*sg);UV.uK.value=Math.tan(Math.min(1.5,C.p))*.7/Math.max(.04,inc)}
  /* vue maquette : un bloc carré de terrain, posé en losange face à la caméra, qui suit le train ; tout ce qui dépasse est coupé */
  if(FAUX)for(const c of FAUX.children)if(c.isInstancedMesh)c.visible=MAQ?!!c.userData.vox:!c.userData.vox;if(MAQ)FONDM.set(sombre()?'#1b2a44':'#e6ecf2');
  if(TER?.visible){const dm=Math.min(900,Math.max(3,C.d*16)),ce=dm/100;TERM.uniforms.uDem.value=dm;TERM.uniforms.uCen.value.set(Math.round(C.x/ce)*ce,Math.round(C.z/ce)*ce)}
  R.render(sc,cam);
  // étiquettes 2D posées dans la scène
  const pris=[],mk=proj(p0[0],0,p0[1]),gros=sans()||C.d>7&&!suivi;mob.style.display=gros&&mk?'block':'none';if(gros&&mk){mob.style.transform=`translate(${mk[0]}px,${mk[1]}px)`;const h=proj(b[0],0,b[1]);if(h)capG.setAttribute('transform',`rotate(${Math.atan2(h[0]-mk[0],mk[1]-h[1])*180/Math.PI} 14 14)`);pris.push([mk[0]-20,mk[1]-20,mk[0]+20,mk[1]+20])}
  const j0=c=>c?6:-1e4;const met=(key,txt,cls,x,z,ok,lev)=>{const u=ok&&proj(x,0,z),e=lab.get(key)||u&&el(key,txt,cls);if(!e)return;let on=false;if(u){const X=cl(u[0]-e._w/2,j0(cls),Math.max(6,LA()-e._w-6)),Y=u[1]-e._h-lev,r=[X-4,Y-2,X+e._w+4,Y+e._h+2];on=r[2]>0&&r[0]<LA()&&r[1]>(Z?Z[2]:60)&&r[1]<HA()&&!pris.some(q=>q[0]<r[2]&&q[2]>r[0]&&q[1]<r[3]&&q[3]>r[1]);if(on){pris.push(r);e.style.transform=`translate(${X}px,${Y}px)`;e.style.setProperty('--m',lev+'px')}}e.style.visibility=on?'visible':'hidden'};
  const loin=(x,z)=>Math.hypot(x-cam.position.x,z-cam.position.z)<U.fb.value*.75;
  const ordre=T.g.map((g,j)=>j).sort((i,j)=>(i==e.i?-1:j==e.i?1:(i==0||i==der?0:1)-(j==0||j==der?0:1)));
  for(const j of ordre){const [gx,gz]=at(T,T.sg[j]);met('a'+j,T.g[j].replace('Aéroport Charles de Gaulle 2 TGV','Charles de Gaulle TGV'),'arr',gx,gz,loin(gx,gz),tr?34:12);const z=lab.get('a'+j);if(z)z.classList.toggle('fait',T.sg[j]<e.x-.01)}
  if(GARE3)for(const u in GARE3){const g=GARE3[u],ici=C.d<2.6&&Math.hypot(g.c[0]-p0[0],g.c[1]-p0[1])<2.5;if(!ici&&!g.vu)continue;g.vu=ici;g.n??=[...new Set(g.v.map(v=>v[0]))].map(n=>{const q=g.q.find(x=>x[0].split('/').includes(n)),m=q?milieu(q[1]):g.c,l=g.v.filter(v=>v[0]==n).map(v=>v[1]).sort((a,b)=>pLigne(a,...m)[0]-pLigne(b,...m)[0])[0],b=pLigne(l,...m);return[n,m[0]+b[1],m[1]+b[2]]});const mien=T.cib?.find(c=>c?.u==u)?.r;for(const[n,x,z]of g.n){met('q'+u+n,n,'vo',x,z,ici,4);lab.get('q'+u+n)?.classList.toggle('ici',n==mien)}}
  D.villes.forEach(([n,x,z],j)=>met('v'+j,n,'',x/100,z/100,!T.g.some(g=>g.startsWith(n))&&loin(x/100,z/100)&&(C.d>700?j<21:1),4));
  surBouge(Math.abs(B.y-LA3())>.3||Math.abs(B.p-PV())>.2||B.d>DV()*3||B.d<DV()/3)};

 /* terrain en relief autour de la caméra (grille qui suit la vue), coloré : plaine, montagne enneigée, mer */
 TERM=new THREE.ShaderMaterial({uniforms:{...REL,uCen:{value:new THREE.Vector2},uDem:{value:1},uC:{value:new THREE.Color('#d6e4b8')},uS:{value:new THREE.Color('#c6e2f1')},uL:{value:1},fog:U.fog,fa:U.fa,fb:U.fb},
  vertexShader:GLR+'uniform vec2 uCen;uniform float uDem;varying float vH,vD,vL;void main(){vec2 p=uCen+position.xz*uDem;float e=uDem/100.,h=relH(p),hx=relH(p+vec2(e,0.))-relH(p-vec2(e,0.)),hz=relH(p+vec2(0.,e))-relH(p-vec2(0.,e));vec3 n=normalize(vec3(-hx,2.*e,-hz));vL=clamp(dot(n,normalize(vec3(-.6,.55,-.45)))*1.25,0.,1.);vH=relM(p);vec4 m=viewMatrix*vec4(p.x,h-uDem*.003,p.y,1.);vD=-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform vec3 uC,uS,fog;uniform float uL,fa,fb;varying float vH,vD,vL;void main(){vec3 c=vH<.5?uS:mix(mix(uC*vec3(1.04,1.05,.98),uC*vec3(.86,.84,.72),smoothstep(150.,1400.,vH)),vec3(.96),smoothstep(1900.,2700.,vH));if(vH>=.5)c*=mix(.42,1.18,vL*vL);c*=uL;gl_FragColor=vec4(mix(c,fog,smoothstep(fa,fb,vD)),1.);}'});
  TER=new THREE.Mesh(new THREE.PlaneGeometry(2,2,200,200).rotateX(-Math.PI/2),TERM);TER.frustumCulled=false;TER.visible=false;TER.renderOrder=-1;sc.add(TER);
 (async()=>{try{const B='https://raw.githubusercontent.com/cyprienv/wagon.fr/outil-reseau/sortie/',j=await(await fetch(B+'relief.json',{cache:'no-cache'})).json(),im=new Image;im.crossOrigin='anonymous';im.src=B+'relief.png?'+(j.max||0);await im.decode();
   const cv=document.createElement('canvas');cv.width=j.l;cv.height=j.h;const x=cv.getContext('2d');x.drawImage(im,0,0);const px=x.getImageData(0,0,j.l,j.h).data,d=new Float32Array(j.l*j.h);for(let i=0;i<d.length;i++)d[i]=px[4*i]*256+px[4*i+1]-j.off;
   const tx=new THREE.DataTexture(d,j.l,j.h,THREE.RedFormat,THREE.FloatType);tx.magFilter=tx.minFilter=THREE.NearestFilter;tx.needsUpdate=true;
   RH={x0:j.x0,z0:j.z0,c:j.case,l:j.l,h:j.h,d};REL.uRel.value=tx;REL.uRelB.value.set(j.x0,j.z0,j.l,j.h);REL.uRelC.value.set(j.case,0);REL.uRelK.value=ECH*EXAG;
   for(const n of['mer','terre','bois','parc'])if(mats[n])mats[n].visible=false;for(const n of['eau','riv','ruis'])if(mats[n]){mats[n].depthTest=true;mats[n].polygonOffset=true;mats[n].polygonOffsetFactor=-2;mats[n].polygonOffsetUnits=-4}TER.visible=true;if(T&&DERN)faux3(T,DERN)}catch(e){console.warn('relief',e)}})();
 let t0=0;const boucle=t=>{if(!tourne)return;image(Math.min(.1,(t-t0)/1000));t0=t;boucleId=requestAnimationFrame(boucle)};
 let cle='';
 return{zoom,ecarts:()=>T?.cib?.map((c,u)=>{if(!c)return null;const p=at(T,T.sg[u]);return[c.r,+(Math.sqrt(pLigne(c.l,...p)[0])*352.85).toFixed(1),+(Math.hypot(p[0]-c.m[0],p[1]-c.m[1])*352.85).toFixed(0)]}),tunnel(){if(!T?.tn||xv===null)return false;const[lo,hi]=part(T,xv);let a=lo,b=hi;while(b-a>1){const m=a+b>>1;T.s[m]<=xv?a=m:b=m}return!!T.tn[a]},leger:()=>performance.now()<SANTE.pause,
  recentre(){B.d=DV();B.p=PV();B.y=LA3()},
  suivre(on){if(on==suivi)return;suivi=on;this.recentre()},
  zone(z){Z=z},
  marche(on){if(on==tourne)return;tourne=on;cancelAnimationFrame(boucleId);if(on){taille();t0=performance.now();boucleId=requestAnimationFrame(boucle)}},
  // type de rame, arrêts {n,a,d} en minutes, tracé [longitude, latitude] et rang de chaque arrêt dans le tracé
  get faux(){return FAUX},
  maquette(on){on=!!on;if(on==MAQ)return;MAQ=on;for(const n of['mer','terre','riv','front','lig','lgv','lgvc','bois','parc','eau','rue','voies','railsG','railsD','sol','parG','parD'])if(mats[n])mats[n].visible=!on;if(arbres)arbres.visible=!on;sc.background=on?FONDM:null},
  focus(f){FOC=Math.max(0,Math.min(1,+f||0));P=null},
  async train(k,nom,arrets,trace,rangs,gares,tgv){await prepare(k);await chargeGares().catch(()=>{});const voies=arrets.map(a=>a.v||'').join('|'),c=k+nom+trace.length+rangs.join()+voies,cib=listeCibles(arrets);
   if(c!=cle){cle=c;const neuf=!T||T.nom!=nom,x={nom,type:k,g:arrets.map(a=>a.n),i:rangs,p:trace.flatMap(p=>plan(p[0],p[1]))};{const t=detaille(x.p,rangs,gares,tgv,cib);if(t){x.p=t.p;x.i=t.i}}x.p=droitGares(x.p,x.i);if(T)T.geo.dispose();T=voie3(x);T.cib=cib;DERN=arrets;faux3(T,arrets);for(const[k,t]of TU)oublie(k,t);VOIE.forEach(v=>{v.geometry=T.geo;v.position.set(0,0,0);v.updateMatrixWorld()});ORI=null;for(const R of[RAME,RAME2])for(const j in R)R[j].forEach(q=>q.g.visible=false);for(const[j,e]of lab)if(j[0]=='a'){e.remove();lab.delete(j)}P=null;xv=null;if(neuf){B.d=DV();B.p=PV();B.y=LA3();C.d=B.d*6}taille();teinte()}
   T.h=arrets.map((a,i)=>[i?a.a:null,i<arrets.length-1?a.d:null])}}
};
window.Wagon3D=cree}
