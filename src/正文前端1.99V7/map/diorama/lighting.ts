import { GHOST_OWNER, GRID_COLS, GRID_ROWS, OWNER_BLUE_BASE } from '../campus-build-grid';
const dimensions = `vec2(${GRID_COLS}.,${GRID_ROWS}.)`;
// Colors in the miniature palette are authored in display sRGB. The two passes
// share a projection onto the survey plane, so the shadow map is camera-independent.
const projection = `
  uniform vec2 sun;
  vec2 fromLight(vec3 p){return (p.xz-p.y*sun-${dimensions}*.5)/184.+.5;}
`;
export const shadowVertex =
  projection +
  `
 varying float altitude;
 void main(){
   vec3 p=position;
   altitude=(p.y+1.)/24.;
   gl_Position=vec4(fromLight(p)*2.-1.,1.-2.*altitude,1.);
 }
`;
export const shadowPixel = `
 varying float altitude;
 void main(){gl_FragColor=vec4(altitude,0.,0.,1.);}
`;

export const vertex = `
 attribute vec4 paint;
 attribute vec2 landmark;
 uniform vec4 passage;
 uniform float clock;
 uniform float draft;
 uniform float riseId;
 uniform float rise;
 uniform vec4 cursor;
 varying vec3 vPoint;
 varying vec3 vColor;
 varying float vPart;
 flat varying float vOwner;
 vec3 whale(vec3 p) {
   float tail=smoothstep(0.,4.,-p.x);
   float wave=clock*2.15+p.x*.537;
   float yaw=passage.w;
   p.y+=sin(wave)*(.092+tail*.535)+.089*cos(2.43*clock+.27*p.x)*max(0.,abs(p.z)-.82);
   p.z+=tail*sin(wave*.66)*.25;
   p.xz=mat2(cos(yaw),sin(yaw),-sin(yaw),cos(yaw))*p.xz;
   return p+passage.xyz;
 }
 vec3 gull(vec3 p,float id) {
   float wing=abs(p.z),side=mod(id,2.)<.1?-1.:1.;
   float phase=clock*(3.54+.136*id)+id*1.76;
   float angle=sin(phase)*(.35+.26*sin(.93*clock+id*.91))+.12;
   p.y+=wing*sin(angle)*(.74+.28*wing);
   p.z*=cos(angle);
   float flight=mod(clock*4.2+14.,183.);
   p.xz=mat2(.953,-.301,.301,.953)*p.xz;
   p*=1.-id*.079;
   return vec3(flight-10.-id*1.21,10.3+sin(phase*.32)*.32+.219*id,116.-.38*flight+1.31*side*id+1.7*sin(.46*clock+.14*id))+p;
 }
 void main(){
   vColor=paint.rgb/255.;
   vPart=paint.a;
   vOwner=landmark.x+256.*landmark.y;
   vec3 p=position;
   if(paint.a==15.)p=whale(p);
   if(paint.a==16.){p=gull(p,vOwner);vOwner=0.;}
   if(vOwner==${GHOST_OWNER}.)p.xz+=cursor.xy;
   if(paint.a==11.0)p.z+=.064*sin(p.x*5.3+clock*3.9);
   if(vOwner==riseId)p.y=max(.038,p.y*rise);
   vPoint=p;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }
`;
export const pixel =
  projection +
  `
 uniform vec4 passage;
 varying vec3 vPoint;
 varying vec3 vColor;
 varying float vPart;
 flat varying float vOwner;
 uniform vec3 eye;
 uniform sampler2D shade;
 uniform sampler2D paper;
 uniform sampler2D faces;
 uniform vec4 projectionGrid;
 uniform sampler2D lanterns;
 uniform sampler2D survey;
 uniform vec2 shadeStep;
 uniform vec2 light;
 uniform float clock;
 uniform float draft;
 uniform float highlight;
 uniform bool treePass;
 uniform float inspected;
 uniform float hovering;
 uniform float focusPulse;
 uniform float riseId;
 uniform float rise;
 uniform float detail;
 uniform vec4 cursor;
 const vec2 size=${dimensions};
 vec2 projectArt(vec3 p){
   return p.xz*projectionGrid.xy+vec2(0.,projectionGrid.z-projectionGrid.w*p.y);
 }
 float unpackOwner(vec2 channels){
   vec2 bytes=floor(channels*255.+.5);
   return bytes.x+256.*max(0.,bytes.y-${OWNER_BLUE_BASE}.);
 }
 vec3 illustrate(vec3 color,vec3 p,vec3 normal,float owner){
   if(owner==${GHOST_OWNER}.) return color;
   vec2 uv=projectArt(p);
   if(any(lessThan(uv,vec2(0.)))||any(greaterThanEqual(uv,vec2(1.))))return color;
   float id=unpackOwner(textureLod(faces,uv,0.).rb);
   vec3 sourceDir=normalize(vec3(0.,projectionGrid.y,projectionGrid.w));
   float incidence=dot(normal,sourceDir);
   float front=smoothstep(.964,.9995,dot(eye,sourceDir));
   float weight=0.;
   if(owner>0.&&abs(id-owner)<.5)
     weight=mix(.88*smoothstep(.03,.43,incidence),.994,front);
   if(owner<.5&&id<.5)
     weight=mix(p.y<.08 && normal.y>.72 ? .89 : .0,.99,front);
   if(draft<.1)weight=max(weight,smoothstep(.995,.9999,dot(eye,sourceDir)));
   if(weight<.005)return color;
   vec4 printColor=textureLod(paper,uv,0.);
   return mix(color,printColor.rgb,printColor.a*weight);
 }
 float hash(vec2 p){
   vec3 p3=fract(p.xyx*.1031);
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
    vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
      mix(hash(cell+vec2(0,1)),hash(cell+1.),f.x),f.y);
 }
 float sunOcclusion(vec3 p,vec3 normal){
    vec2 q=fromLight(p+normal*.028);
    float v=(p.y+1.11)/24.;
    vec2 offs=shadeStep*.58;
    vec4 s=vec4(texture2D(shade,q-offs).r,texture2D(shade,q+offs).r,
       texture2D(shade,q+vec2(offs.x,-offs.y)).r,texture2D(shade,q+vec2(-offs.x,offs.y)).r);
    return dot(smoothstep(vec4(v),vec4(v+.006),s),vec4(.25));
 }
 vec4 tile(vec2 p){
    if(p.x<0.||p.y<0.||p.x>=size.x||p.y>=size.y)return vec4(0.);
    return texelFetch(survey,ivec2(p),0);
 }
 float line(float d,float w,float s){return 1.-smoothstep(w,w+s,abs(d));}
 float grid(vec2 q,float u){
    vec2 a=abs(fract(q-.5)-.5)/max(fwidth(q),vec2(.001));
    return 1.-smoothstep(u*.24,u*.86,min(a.x,a.y));
 }
 vec3 ocean(vec2 p,float night,float dusk){
    float t=clock*.69;
    vec2 q=vec2(.986*p.x+.155*p.y,-.155*p.x+.986*p.y)*.64;
    vec2 w=vec2(sin(q.y*1.3+t*.69),sin(q.x*1.2-t*.53));
    float foam=noise(q*vec2(.378,1.27)+w*.29+vec2(t*.193,-t*.251));
    float swell=noise(q*vec2(.113,.39)+w*.135+vec2(-t*.096,t*.164));
    vec2 delta=(p-size*.5)/vec2(2.54,2.96);
    float r=length(delta);
    float fade=1.-smoothstep(17.,37.,r);
    vec3 deep=mix(vec3(.029,.185,.409),vec3(.011,.046,.181),night);
    vec3 coast=mix(vec3(.03,.49,.726),vec3(.021,.18,.411),night);
    vec3 color=mix(deep,coast,clamp(fade*.87+.11*(swell-.54)+.054*(foam-.5),0.,1.));
    vec2 d=vec2(1.25+.68*foam,0.);
    float edge=max(max(tile(p+d).r,tile(p-d).r),max(tile(p+d.yx).r,tile(p-d.yx).r));
    float shallows=step(.001,edge);
    color+=vec3(.088,.228,.185)*shallows*(1.-night*.49);
    float caustic=smoothstep(.38,.95,foam);
    float spec=smoothstep(.783,.94,foam+.155*swell);
    color+=vec3(.16,.22,.25)*caustic*(.07+shallows*.54);
    color+=vec3(.058,.094,.108)*spec*(1.-night*.49);
    vec2 ridge=floor(p*vec2(2.3,12.4));
    float glimmer=step(.9,hash(ridge))*smoothstep(.16,.89,sin(ridge.x+ridge.y+clock));
    color+=vec3(.16,.29,.3)*glimmer*(.7+.25*shallows);
    vec2 micro=vec2(sin(q.y*2.3+t*.51),sin(q.x*1.1-t*.57));
    float glint=smoothstep(.81,.96,noise(q*vec2(.81,3.67)+.19*micro+t*vec2(.19,-.27)));
    float path=1.-smoothstep(0.,24.,abs(p.x-62.+p.y*.38+swell*4.));
    color=mix(color,mix(vec3(.408,.314,.617),vec3(.981,.546,.458),path*.83+.14*foam),dusk*.79);
    color+=mix(vec3(.65,.78,.75),vec3(.31,.64,1.),night)*glint*(.16+path*.19);
    color+=vec3(.652,.432,.241)*path*(.53+caustic+.4*spec)*dusk*.382;
    vec2 offset=p-passage.xz;
    if(dot(offset,offset)<104.){
      float a=-passage.w;
      vec2 wake=mat2(cos(a),sin(a),-sin(a),cos(a))*offset;
      float span=length(vec2(wake.x*.29,wake.y*.924));
      float strength=smoothstep(-1.36,-.62,passage.y);
      float headWave=line(span-.91-.15*foam,.037,.12)*smoothstep(-2.,1.7,wake.x);
      float trail=line(abs(wake.y+.113*w.x)-1.12+.19*wake.x,.126,.208)*(1.-smoothstep(-3.,1.7,wake.x))*smoothstep(-9.,-4.,wake.x);
      color*=1.-.28*(1.-smoothstep(.71,1.78,span));
      color+=vec3(.46,.74,.89)*strength*(headWave+trail)*(.26+.72*caustic);
    }
    return min(color,vec3(.936,.959,.978));
 }
 void main(){
   if(treePass){gl_FragColor=vec4(0.,0.,0.,1.);return;}
   int kind=int(vPart+.5);
   float night=light.y,dusk=light.x;
   vec3 p=vPoint;
   if(kind==15||kind==16){
      float sheen=clamp(dot(normalize(cross(dFdx(p),dFdy(p))),normalize(vec3(-.5,1.,.4))),0.,1.);
      vec3 shell=vColor*mix(vec3(.54,.69,.92),vec3(.985),sheen);
      shell=mix(shell,shell*vec3(1.,.838,.734),dusk);
      shell=mix(shell,shell*vec3(.478,.824,1.),night);
      if(kind==15){
        shell=mix(vec3(.09,.7,.885),shell,smoothstep(-.66,-.40,p.y));
        shell+=vec3(.026,.041,.031)*sin(3.9*p.x-2.1*p.z+clock*2.1);
      }
      gl_FragColor=vec4(shell,1.);return;
   }
   if(kind==6){
     vec3 sea=ocean(p.xz,night,dusk);
     vec2 st=(p.xz-size*.5)/184.;
     if(max(abs(st.x),abs(st.y))<.49)sea*=1.-.23*sunOcclusion(p,vec3(0.,1.,0.));
     gl_FragColor=vec4(sea,1.);return;
   }
   vec3 n=normalize(cross(dFdx(p),dFdy(p)));
   vec3 sunDir=normalize(vec3(sun.x,1.,sun.y));
   float direct=dot(n,sunDir);
   float shadow=sunOcclusion(p,n);
   float bright=smoothstep(-.03,.11,direct)*.44+max(0.,direct)*.56;
   float warm=bright*(1.-shadow*.92);
   float sky=max(n.y,0.);
   float ao=.9+.1*smoothstep(.04,1.2,p.y);
   vec3 base=vColor;
   vec3 shine=vec3(0.);
   vec4 cell=tile(p.xz);
   float lawn=step(.5,cell.r);
   vec3 lotColor=(draft>.01?cell.a:cell.r)<.86?vec3(1.,.65,.13):vec3(.016,.838,.719);
   float random=hash(floor(p.xz));
   if(kind==3){
     base*=.991+random*.045;
     float inset=grid(p.xz,.74);
     base*=1.-.092*inset;
   }
   if(kind==7){
     float seam=grid(p.xz*vec2(2.,1.),.48);
     base*=1.-.12*seam*detail;
   }
   if(kind==5||kind==9){
     float wave=noise(p.xz*vec2(1.57,5.37)+vec2(clock*.29,clock*.53));
     shine+=vec3(.27,.39,.48)*smoothstep(.61,.94,wave);
     base*=.96+.11*wave;
   }
   vec3 shaded=mix(vec3(.47,.574,.764),vec3(1.,1.,1.),warm);
   shaded+=vec3(.035,.05,.047)*sky;
   shaded=mix(shaded, mix(vec3(.488,.375,.65),vec3(1.1,.771,.543),warm),dusk);
   shaded=mix(shaded,mix(vec3(.129,.19,.396),vec3(.49,.69,.98),warm*.812),night);
   vec3 color=base*shaded*ao;
   if(kind==1){
     float phase=(p.x+p.z)*.265-p.y*.231;
     float ref=step(.89,fract(phase))*.13+step(.73,fract(phase))*.067;
     float roof=smoothstep(.14,.63,abs(n.y));
     float stripe=(p.x+p.z)*1.24;
     float seed=hash(floor(vec2(stripe,p.y*1.67)));
     float pane=step(.51,seed)*step(.15,fract(stripe))*(1.-roof);
     vec3 shadeBlue=mix(vec3(.083,.21,.49),vec3(.18,.56,.91),.28+.38*seed+ref);
     vec3 roomLight=mix(vec3(1.,.744,.39),vec3(1.,.913,.627),seed);
     vec3 interior=mix(shadeBlue,roomLight,pane);
     vec3 skylight=mix(vec3(.045,.219,.493),vec3(.171,.661,.889),vColor.g+ref*.8);
     color+=vec3(.49,.84,.89)*ref+vec3(.027,.081,.107);
     color=mix(color,mix(interior,skylight,roof),max(night,dusk*.52)*.91);
   }
   if(kind==2)color=mix(base,vec3(1.,.855,.58),step(base.b,base.r)*night*.49);
   if(kind==14)color+=vec3(.17,.088,.024)*(.37+night);
   if(kind==4)color+=vec3(.086,.143,.15)*max(0.,n.y)*(.67-.47*night);
   if(kind==10)color=mix(color,vec3(.18,.99,1.),.64);
   if(kind==8&&p.y<.06&&sky>.7){
      color*=1.-.1*grid(p.xz,.67);
   }
   if(night+dusk>.001){
      float glow=texture2D(lanterns,(p.xz+2.)/(size+4.)).r;
      float pool=texture2D(lanterns,(p.xz+2.)/(size+4.)).g;
      float incidence=exp(-.73*max(0.,p.y-.1));
      color+=vec3(1.,.65,.262)*glow*incidence*(night*.386+dusk*.19);
      color+=vec3(.081,.62,1.)*pool*incidence*(night*.371+dusk*.183);
      if(kind==12)color+=vec3(.1,.17,.26)*night;
   }
   if(cell.r>0. || vOwner>0.)color=illustrate(color,p,n,vOwner);
   vec2 pixelSize=fwidth(p.xz);
   if(p.y<=.08&&sky>.5&&cell.r>.001){
     float borders=grid(p.xz,.985);
     if(lawn>.5&&cell.b<.01&&(draft<.01||cell.a>.5)){
       float show=highlight;
       color=mix(color,lotColor,show*(.48+.31*draft-.13*night));
       color=mix(color,vec3(.74,1.,.92),borders*(.38+.47*draft)*show);
       float keyline=0.;
       for(int j=0;j<4;j++){
         vec2 off=j<2?vec2(j==0?-1.:1.,0.):vec2(0.,j==2?-1.:1.);
         float dist=.5-dot(fract(p.xz)-.5,off);
         vec4 adjacent=tile(p.xz+off);
         keyline=max(keyline,(1.-step(.5,draft>.01?adjacent.a:adjacent.r))*(1.-smoothstep(.05,.12+dot(pixelSize,abs(off)),dist)));
       }
       color=mix(color,vec3(.019,.302,.367),show*keyline*.96);
     }else if(draft>.001){
       color*=1.-.133*draft;
       color=mix(color,vec3(.91,.91,.98),borders*.165*draft*detail);
     }
   }
   float rim=pow(max(0.,1.-abs(dot(n,eye))),3.);
   color+=vec3(.19,.46,.53)*rim*(.19+night*.58);
   color+=shine*(.96-night*.27);
   float owner=vOwner>0.?vOwner:unpackOwner(cell.gb);
   if(owner>0.&&(abs(owner-inspected)<.2||abs(owner-hovering)<.2)){
      color=mix(color,vec3(1.,.78,.218),.142+.091*focusPulse);
      color+=vec3(.43,.31,.083)*rim;
   }
   if(riseId>0.&&abs(vOwner-riseId)<.2)color+=vec3(.15,.64,.72)*(1.-rise);
   vec2 local=p.xz-cursor.xy;
   if(cursor.z>0.&&local.x>=0.&&local.y>=0.&&local.x<cursor.z&&local.y<cursor.w){
     vec2 border=min(local,cursor.zw-local);
     float edge=1.-smoothstep(.04,.094,min(border.x,border.y));
     if(draft>.1){
      vec3 target=lawn>.5&&cell.b<.01?(cell.r<.86?vec3(1.,.65,.13):vec3(.16,1.,.682)):vec3(1.,.21,.324);
      vec2 uv=abs(fract(local)-.5);
      float crossMark=line(uv.x-uv.y,.033,.05)*step(max(uv.x,uv.y),.338);
      color=mix(color,target,.536);
      color=mix(color,vec3(1.,.945,.899),max(edge,crossMark*(1.-lawn)));
     }else if(owner<1.)color+=vec3(.17,.24,.23)+edge*vec3(.24);
   }
   if(vOwner==${GHOST_OWNER}.){
      float bands=step(.58,fract(p.y*3.5-clock*.71));
      vec3 blueprint=mix(vec3(.044,.409,.782),vec3(.32,1.,.982),warm*.58+sky*.31);
      color=blueprint+rim*.33+bands*.09;
   }
   gl_FragColor=vec4(clamp(color,0.,1.),1.);
 }
`;
