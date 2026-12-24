import type { TrainingMode } from './catalog';

export type SlashInk = readonly [core: string, flame: string, spark: string];
type SurfaceInk = readonly [
  dark: string,
  field: string,
  fresnel: string,
  metal: string,
  edge: string,
  beam: string,
  accent: string,
  corona: string,
];
interface StagePalette {
  surface: SurfaceInk;
  ribbon: SlashInk;
}
const swatch = (surface: SurfaceInk, ribbon: SlashInk): StagePalette => ({ surface, ribbon });
export const palettes = {
  day: {
    special: [
      swatch(
        ['#050927', '#2e29b6', '#966cff', '#a8c9ff', '#fcf8ff', '#c097ff', '#5bf4ff', '#8bc7ff'],
        ['#ffffff', '#8863ff', '#8ffaff'],
      ),
      swatch(
        ['#030c33', '#1642da', '#177ffa', '#9cd7ff', '#f2ffff', '#47d1ff', '#37f2fb', '#e1eeff'],
        ['#ffffff', '#14bfff', '#77f3fc'],
      ),
      swatch(
        ['#120723', '#aa215d', '#fb5b32', '#ffb752', '#fff8eb', '#ff9158', '#ffdd68', '#ffd086'],
        ['#fff6cf', '#ff6d3d', '#ffcc8c'],
      ),
    ],
    training: [
      swatch(
        ['#071035', '#3153ba', '#acc0ff', '#c6d5ff', '#faffff', '#89c5ff', '#70f8ec', '#8bb6ff'],
        ['#eaffff', '#549af3', '#7bfffd'],
      ),
      swatch(
        ['#03143e', '#0465aa', '#10d0dc', '#84d9ff', '#fffef7', '#6af7ec', '#6bffdd', '#b9f6ff'],
        ['#dbffff', '#0fe8bd', '#9ef8ff'],
      ),
      swatch(
        ['#170929', '#ac355a', '#fb965d', '#ffce85', '#ffffe8', '#ffdc82', '#ffcd61', '#fb935d'],
        ['#fffde2', '#ffc477', '#ff869e'],
      ),
    ],
  },
  midnight: {
    special: [
      swatch(
        ['#060724', '#311679', '#765bec', '#9f98eb', '#fafbff', '#8a7ce7', '#74dcff', '#e0aaff'],
        ['#ffffff', '#6e54ea', '#7ceaef'],
      ),
      swatch(
        ['#020920', '#102f94', '#1997fa', '#76c6ff', '#f7fdff', '#188eef', '#0df0f7', '#7eddfa'],
        ['#f3fdff', '#3f93ff', '#68f0ff'],
      ),
      swatch(
        ['#100825', '#83164c', '#fc6b53', '#fda987', '#fff7de', '#d14750', '#ffb364', '#ffd29c'],
        ['#fff5e4', '#f75459', '#ffca65'],
      ),
    ],
    training: [
      swatch(
        ['#030921', '#1c3376', '#7e94f8', '#93b3ff', '#f3ffff', '#8bd4fe', '#bac5ff', '#7fc9ef'],
        ['#ffffff', '#8da0ff', '#edf3fa'],
      ),
      swatch(
        ['#040927', '#124468', '#42a8e2', '#a9c7ee', '#f5fcff', '#64b8ee', '#59edff', '#9df5e2'],
        ['#ffffff', '#4ecce9', '#91e5fe'],
      ),
      swatch(
        ['#120929', '#6c285f', '#d37990', '#ffc190', '#fffbdc', '#e3a0ab', '#fac993', '#ff8a84'],
        ['#fff5f1', '#f8a06e', '#fbcfac'],
      ),
    ],
  },
} as const satisfies Record<string, Record<TrainingMode, readonly StagePalette[]>>;

const solarAtmosphere = /* glsl */ `
  float prominence(float angle,float altitude,float station,float span,float peak,float bend,vec3 wind){
    float delta=atan(sin(angle-station),cos(angle-station));
    float s=delta/span;
    if(abs(s)>=1.)return 0.;
    float arch=pow(max(0.,1.-s*s),.62);
    float height=peak*arch*(1.+bend*s+.13*sin(s*3.4+wind.r*1.9));
    float drift=(wind.b-.5)*peak*.15*arch;
    float thickness=max(fwidth(altitude),.0045+.009*peak+.004*arch);
    float thread=abs(altitude-height-drift)/thickness;
    float braid=abs(altitude-height*(.76+.12*s)+.009*arch*(wind.g-.5))/thickness;
    float skirt=abs(altitude-height*.60-drift)/thickness;
    float rope=exp(-thread*thread)+.64*exp(-braid*braid)+.26*exp(-skirt*skirt);
    float vapor=exp(-thread*.25)*(.12+.25*wind.r);
    return (rope+vapor)*(.28+.72*wind.g)*smoothstep(0.,.017,altitude);
  }
  vec2 coronalLight(vec2 radial,float altitude){
    float a=atan(radial.y,radial.x);
    vec2 drift=uFlow*vec2(.0027,-.0019);
    vec3 current=fieldAt(radial*.76+drift);
    vec2 bent=rot((current.g-.5)*altitude*.97)*radial;
    vec3 silk=fieldAt(bent*3.4+current.gb*.43+drift);
    float height=.021+.16*pow(current.r,2.)+.068*smoothstep(.30,.80,silk.g);
    float stream=exp(-altitude/height)*(.10+.67*pow(silk.g,2.4))*(.26+.74*current.r);
    float driftAngle=.055*sin(.12*uFlow);
    float arcs=prominence(a,altitude,.75+driftAngle,.29,.16,.49,silk)
              +prominence(a,altitude,-.54+driftAngle,.37,.23,-.41,current)
              +prominence(a,altitude,2.72-driftAngle,.18,.102,.35,silk);
    float chromosphere=exp(-altitude/(.010+.014*silk.r));
    return vec2(stream,arcs+chromosphere*.85);
  }
`;

const solarSurface = /* glsl */ `
  vec3 thermalColor(float heat){
    vec3 red=mix(vec3(.027,.0012,.0006),vec3(.584,.021,.0024),smoothstep(.04,.36,heat));
    vec3 amber=mix(red,vec3(1.,.258,.0103),smoothstep(.30,.61,heat));
    vec3 gold=mix(amber,vec3(1.,.578,.060),smoothstep(.55,.79,heat));
    return mix(gold,vec3(1.,.930,.672),smoothstep(.72,.99,heat));
  }
  // Each magnetic pair and its loop footpoints share a local tangent plane on the rotating sphere.
  vec3 activeRegion(vec3 p,vec3 centre,float turn,float extent,vec3 flow){
    if(dot(p,centre)<.83)return vec3(0.);
    vec3 east=normalize(cross(vec3(0.,1.,0.),centre)),north=cross(centre,east);
    vec2 q=rot(turn)*vec2(dot(p,east),dot(p,north))/extent+(flow.rg-.5)*.028;
    float plage=exp(-dot(q*vec2(4.8,9.4),q*vec2(4.8,9.4)));
    vec2 lead=(q+vec2(.090,-.015))*vec2(32.,44.);
    vec2 follower=(q-vec2(.112,-.032))*vec2(45.,58.);
    float core=min(length(lead),length(follower));
    float pores=length((q-vec2(.16,.021))*vec2(85.,92.));
    float umbra=1.-smoothstep(.48,.94,core);
    float radial=.5+.5*cos(atan(lead.y,lead.x)*17.+flow.b*7.);
    float penumbra=(1.-smoothstep(.89,1.96,core))*(.18+.095*radial);
    float spots=.73*umbra+penumbra+.30*(1.-smoothstep(.40,1.,pores));
    float u=sat((q.x+.136)/.305),arch=4.*u*(1.-u);
    float spline=mix(-.020,.038,u)+arch*(.19+.043*sin(4.*u+flow.b))+(flow.g-.5)*.022;
    float strands=exp(-abs(q.y-spline)*151.)+.68*exp(-abs(q.y-spline+.045*arch)*204.);
    strands+=.38*exp(-abs(q.y-spline+.094*arch)*188.);
    return vec3(plage,spots,strands*arch*(.38+.62*flow.r));
  }
  vec3 plasmaField(vec3 p,vec3 weights){
    return fieldAt(p.yz+vec2(.19,.67))*weights.x
         + fieldAt(p.zx+vec2(.52,.24))*weights.y
         + fieldAt(p.xy+vec2(.83,.36))*weights.z;
  }
  vec3 photosphere(vec3 p,float facing,float cards){
    vec3 weights=p*p;
    vec3 drift=uFlow*vec3(.0036,-.0024,.0017);
    vec3 gyre=plasmaField(p*.58+drift,weights);
    vec3 bend=plasmaField(p*1.12+(gyre.gbr-.5)*.67-drift*.61,weights)-.5;
    vec3 flow=p*1.63+(gyre.brg-.5)*.58+bend*.54;
    vec3 fire=plasmaField(flow+drift*.31,weights);
    vec3 fine=plasmaField(p*5.2+fire.brg*.57+bend*.83-drift,weights);
    vec2 threadUv=vec2(dot(flow,vec3(2.7,1.2,-.91)),dot(flow,vec3(-1.04,6.8,2.14)))+.71*fire.rg+drift.xy*.41;
    float threads=fieldAt(threadUv).g;
    float strands=exp(-abs(threads-.57)*12.)*smoothstep(.37,.75,fire.r);
    float filament=smoothstep(.50,.72,fine.r)*(1.-smoothstep(.018,.103,abs(fire.b-.43)));
    vec3 activity=activeRegion(p,vec3(.299,.342,.891),-.43,1.12,fire)
                 +activeRegion(p,vec3(-.769,-.259,.585),.68,.84,fine)
                 +activeRegion(p,vec3(.646,-.391,-.656),-.12,1.,fire)
                 +activeRegion(p,vec3(-.627,.358,-.692),.35,.93,fine);
    float fibrils=fieldAt(threadUv*vec2(2.1,2.8)+fine.gb*.23-drift.xy*.5).r;
    float convection=.68+.42*(fire.r-.5)+.22*(gyre.g-.5)+.18*(fine.b-.5)+.095*strands+.075*fibrils-.14*filament;
    float limb=.20*(1.-pow(facing,.67));
    float heat=convection+.12*facing-limb+.29*activity.x+.31*activity.z;
    heat-=cards*(.60+.052*uNight)+activity.y*(1.-.44*cards);
    vec3 color=thermalColor(heat);
    float chromosphere=pow(1.-facing,15.)*(.52+.48*fine.g);
    return color+vec3(1.,.71,.29)*chromosphere;
  }
`;

const colors = /* glsl */ `
  uniform vec3 uDark,uField,uFresnel,uMetal,uEdge,uLight,uAccent,uCorona,uStyle;
  uniform float uTime,uFlow,uSpecial,uNight,uIgnition,uSurvey,uSunward;
  const float TAU=6.28318530718;
  mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  float sat(float x){return clamp(x,0.,1.);}
  float hash21(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float stroke(float d,float width){return 1.-smoothstep(width,width+max(fwidth(d)*.8,.0001),abs(d));}
`;
const weather = /* glsl */ `
  uniform sampler2D uWeather;
  vec3 fieldAt(vec2 p){return textureGrad(uWeather,(fract(p)*256.+1.)/258.,dFdx(p)*(256./258.),dFdy(p)*(256./258.)).rgb;}
  float pinStars(vec2 p,float density){
    vec2 cell=floor(p),f=fract(p)-.5;
    float seed=hash21(cell);
    vec2 offset=.68*(vec2(seed,hash21(cell+19.23))-.5);
    float width=clamp(length(fwidth(p))*.46,.034,.18);
    float point=1.-smoothstep(width*.22,width*1.6,length(f-offset));
    return point*smoothstep(1.-density,1.,seed);
  }
`;
const end = /* glsl */ `
  #include <colorspace_fragment>
}
`;
export const surfaceVertex = /* glsl */ `
  varying vec2 vUv;
  void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
export const fieldVertex = /* glsl */ `
  varying vec2 vUv;
  void main(){vUv=uv;gl_Position=vec4(position.xy*2.,.99999,1.);}
`;
export const fieldFragment =
  colors +
  weather +
  solarAtmosphere +
  /* glsl */ `
  uniform vec3 uPlanetView,uFocusView;
  uniform vec2 uLens,uPointer;
  uniform float uRadius;
  varying vec2 vUv;
  void main(){
    float aspect=uLens.x/uLens.y;
    vec2 screen=(vUv-.5)*vec2(aspect,1.);
    vec2 centre=-.5*uFocusView.xy/(uFocusView.z*uLens)*vec2(aspect,1.);
    vec2 cloudPos=screen-centre-vec2(.15,.24)+uPointer*.018;
    vec2 disk=cloudPos*vec2(.88,1.34);
    float r=length(disk),theta=atan(disk.y,disk.x);
    float whirl=2.7*exp(-r*2.8)+.078*uFlow;
    vec2 curl=rot(whirl)*disk;
    vec2 skyMap=curl*1.64+vec2(.34,.84);
    vec2 shear=fieldAt(skyMap*.55+vec2(.004,-.0018)*uFlow).rg-.5;
    vec3 gas=fieldAt(skyMap+shear*.40+vec2(.0008,-.00038)*uFlow);
    float arms=.5+.5*sin(theta*2.+whirl*2.6+r*8.+(gas.g-.5)*3.6);
    float ridge=smoothstep(.31,.81,gas.r*.73+gas.g*.27+.22*arms);
    float galaxy=exp(-r*(1.9-.55*uStyle.z))*(.22+.78*arms);
    float filaments=pow(sat(1.-abs(gas.b-.48)*3.8),3.)*ridge;
    vec3 nebula=mix(mix(uField,uAccent,.37),mix(uField,uFresnel,.16+.27*uStyle.z),uSpecial);
    vec3 col=uDark+nebula*ridge*(.18+.85*galaxy)*mix(.46,1.,uSpecial);
    col+=mix(uAccent,uCorona,.54*uSpecial)*filaments*galaxy*(.22+.44*uStyle.z);
    col+=uCorona*exp(-r*r*100.)*(.14+.27*uStyle.z);
    col=mix(col,vec3(.001,.003,.022)+.25*col,uSurvey);
    vec2 starSky=screen+uPointer*.004;
    float stars=pinStars(starSky*115.+3.6,.16)+pinStars((starSky+uPointer*.007)*69.-7.,.15)*1.18;
    col+=mix(uEdge,uMetal,.37)*stars*(.33+.84*ridge);
    vec2 angular=(vUv*2.-1.)*uLens;
    vec3 ray=normalize(vec3(angular,-1.));
    float outside=max(0.,length(cross(ray,uPlanetView))-uRadius);
    float corona=exp(-outside*8.)+.58*exp(-outside*2.2)+.12*exp(-outside*.60);
    float arcLight=.24+.76*smoothstep(-.54,.40,screen.y+screen.x*.30);
    vec3 limbTint = uStyle.x*mix(vec3(.43,.59,.76),uCorona,.20*uSpecial*(1.-uNight))
                  + uStyle.y*vec3(.095,.52,.95);
    col+=arcLight*uIgnition*(limbTint*corona*.62+(limbTint*.61+uEdge*.39*(1.-uStyle.z))*exp(-outside*24.)*.81);
    if(uStyle.z>.002 && outside<uRadius*.40){
      vec3 tangent=normalize(ray*dot(ray,uPlanetView)-uPlanetView);
      vec2 flare=coronalLight(normalize(tangent.xy),outside/uRadius);
      float fringe=1.-smoothstep(.26,.40,outside/uRadius);
      col+=(vec3(.92,.19,.022)*flare.x+vec3(1.,.46,.097)*flare.y+
            vec3(1.,.88,.55)*exp(-outside/uRadius*116.))*(fringe*uStyle.z*uIgnition);
    }
    col*=1.-.31*smoothstep(.42,1.14,length(screen*vec2(.85,1.14)));
    gl_FragColor=vec4(col,1.);
` +
  end;

const celestialSurface =
  solarSurface +
  /* glsl */ `
  uniform sampler2D uAtlas;
  vec2 coordinates(vec3 p){
    return vec2(atan(p.x,p.z)/TAU+.5,asin(clamp(p.y,-1.,1.))/3.14159265+.5);
  }
  vec3 atlasAt(vec2 uv,float band){
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    return textureGrad(uAtlas,vec2(fract(uv.x),band+clamp(uv.y,.002,.998)*.5),
                       dx*vec2(1.,.5),dy*vec2(1.,.5)).rgb;
  }
  float surveyGrid(vec2 p){
    vec2 d=abs(fract(p+.5)-.5)/clamp(fwidth(p),vec2(.0002),vec2(.48));
    return 1.-smoothstep(.12,1.05,min(d.x,d.y));
  }
  vec3 moonRock(vec2 uv,vec3 p,vec3 n,vec3 light,float rim,float warm,float distant){
    vec3 relief=fieldAt(uv*vec2(3.,2.));
    vec3 crust=fieldAt(uv*vec2(13.,7.)+.32*relief.gb);
    vec3 rock=atlasAt(uv+(crust.rg-.5)*vec2(.0025,.004),.5);
    float maria=atlasAt(uv+(relief.rg-.5)*vec2(.034,.047)+(crust.gb-.5)*.006,.5).r;
    float grain=fieldAt(uv*vec2(41.,21.)+.21*crust.gb).r;
    vec2 reliefNormal=(rock.gb-vec2(.502))*2.;
    float slope=dot(reliefNormal,light.xy)*(1.10-.16*abs(p.y));
    float incident=dot(n,light);
    float daylight=smoothstep(-.10,.22,incident-.33*slope);
    float ridges=1.-abs(2.*crust.b-1.);
    float albedo=mix(.12+.075*crust.g,.82,smoothstep(.18,.85,maria+.23*(relief.b-.5)+.105*(crust.g-.5)));
    albedo*=.67+.25*grain+.24*crust.g+.14*ridges*ridges;
    vec3 shadow=vec3(.028,.046,.075)*(.33+.81*albedo);
    vec3 chalk=vec3(.88,.94,1.)*albedo*(.34+.71*max(incident-.75*slope,0.));
    vec3 silver=mix(vec3(.51,.69,.92),vec3(.95,.58,.38),.34*warm);
    return mix(shadow,chalk,daylight)+silver*pow(rim,4.8)*(.22+.43*daylight+.10*distant);
  }
  vec3 oceanWorld(vec2 uv,vec3 p,vec3 n,vec3 eye,vec3 light,float rim,float warm,float distant){
    vec3 relief=fieldAt(uv*vec2(8.,4.));
    vec3 stone=fieldAt(uv*vec2(39.,19.)+.18*relief.gb);
    vec3 continent=atlasAt(uv+(relief.rg-.5)*vec2(.015,.025)+(stone.gb-.5)*.0035,0.);
    float land=smoothstep(.21,.70,continent.r);
    float mountains=stone.g;
    float altitude=sat((relief.b-.35)*1.4+.41*mountains);
    vec3 ground=mix(vec3(.048,.16,.088),vec3(.19,.30,.13),altitude);
    ground=mix(ground,vec3(.59,.37,.16)*(.69+.6*altitude),continent.g*.89);
    float ice=smoothstep(.86,.97,abs(p.y)+.03*relief.b);
    ground*=.84+.31*mountains+.12*smoothstep(.43,.69,relief.g);
    vec3 water=mix(vec3(.004,.038,.16),vec3(.018,.22,.40),.50*relief.r+.48*continent.r);
    vec3 surface=mix(mix(water,ground,land),vec3(.72,.84,.87),ice);
    vec2 air=uv*vec2(5.,3.)+vec2(uFlow*.0032,0.);
    vec2 cell=vec2(mod(floor(air.x),5.),floor(air.y)),eddy=fract(air)-.5;
    vec2 offset=(vec2(hash21(cell+1.),hash21(cell+9.))-.5)*.17;
    eddy-=offset;
    float vortex=1.-smoothstep(.035,.42,length(eddy*vec2(.90,1.13)));
    vec2 wind=air+(rot((1.75+1.05*hash21(cell))*vortex*vortex)*eddy-eddy);
    vec3 front=fieldAt(wind*vec2(.80,.86)+vec2(.27,.41));
    vec3 stream=fieldAt(wind*vec2(1.20,2.65)+(front.rg-.5)*.74+vec2(-.0018,.0007)*uFlow);
    float wisps=.5+.5*sin(32.*wind.y+7.8*front.g+3.1*stream.r);
    float cirrus=fieldAt(wind*vec2(4.,6.)+.46*stream.gb-uFlow*.0017).g;
    float cloud=smoothstep(.51,.77,.48*stream.r+.22*front.r+.11*wisps+.19*cirrus);
    float incident=dot(n,light);
    float daylight=smoothstep(-.20,.22,incident);
    surface*=mix(.10,.027,uSurvey)+daylight*(.36+.70*max(incident,0.));
    surface+=vec3(.43,.78,.92)*pow(max(0.,dot(n,normalize(light+eye))),34.)*(1.-land)*(.68-.45*cloud);
    vec3 vapor=mix(vec3(.14,.24,.33),vec3(.92,.97,1.),daylight*(.61+.38*max(incident,0.)));
    surface=mix(surface,vapor,cloud*.86*mix(1.,.16+.84*daylight,uSurvey));
    if(uSurvey>.005 && incident<.18){
      vec2 town=uv*vec2(810.,405.);
      float density=smoothstep(.46,.72,.73*relief.r+.27*stone.g);
      float ports=land*(1.-ice)*(1.-smoothstep(.42,.90,continent.g))*(1.-daylight);
      float streets=pinStars(town,.53)+.45*pinStars(town*.43,.35);
      float city=ports*density*(.074+1.34*streets);
      surface+=uSurvey*city*vec3(1.,.55,.17);
      surface+=vec3(.075,.02,.005)*exp(-abs(incident)*15.)*uSurvey;
    }
    surface+=vec3(.18,.63,.83)*surveyGrid(uv*vec2(24.,12.))*.066*distant;
    return surface+mix(vec3(.10,.57,1.),vec3(.91,.58,.23),.30*warm*(1.-daylight))*pow(rim,3.65)*(.53+.40*daylight);
  }
  vec3 bodySurface(vec3 p,vec3 n,vec3 eye,vec3 weights,float distant,float exposure,float cards){
    vec2 uv=coordinates(p);
    vec3 light=normalize(vec3(mix(-.69,.70,distant),.57,mix(.52,.28,distant)));
    light=normalize(mix(light,vec3(sin(uSunward),.19,cos(uSunward)),uSurvey*distant));
    float facing=sat(dot(n,eye)),rim=1.-facing,warm=uSpecial*(1.-uNight);
    vec3 color=vec3(0.);
    if(weights.x>.002)color+=moonRock(uv,p,n,light,rim,warm,distant)*weights.x;
    if(weights.y>.002)color+=oceanWorld(uv,p,n,eye,light,rim,warm,distant)*weights.y;
    color*=exposure;
    if(weights.z>.002)color+=photosphere(p,facing,cards)*weights.z;
    return color;
  }
`;
export const planetVertex = /* glsl */ `
  uniform mat4 uChartFrame;
  varying vec3 vPoint,vNormal,vEye;
  void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    vPoint=mat3(uChartFrame)*position;vNormal=normalMatrix*normal;vEye=-p.xyz;
    gl_Position=projectionMatrix*p;
  }
`;
export const planetFragment =
  colors +
  weather +
  celestialSurface +
  /* glsl */ `
  uniform float uScan,uDpr,uTurn;
  uniform vec3 uCardBounds;
  uniform vec2 uViewport;
  varying vec3 vPoint,vNormal,vEye;
  void main(){
    vec3 p=normalize(vPoint),n=normalize(vNormal),eye=normalize(vEye);
    p.xz=rot(uTurn)*p.xz;
    vec2 screen=gl_FragCoord.xy/(uViewport*uDpr);
    float exposure=mix(mix(.12,.51,smoothstep(.18,.63,screen.x)),1.21,uSurvey);
    float fromTop=1.-screen.y;
    float rows=smoothstep(uCardBounds.y-.20,uCardBounds.y+.06,fromTop)*(1.-smoothstep(uCardBounds.z-.06,uCardBounds.z+.20,fromTop));
    float cards=(1.-smoothstep(uCardBounds.x-.06,uCardBounds.x+.18,screen.x))*(.78+.22*rows)*(1.-uSurvey);
    vec3 surface=bodySurface(p,n,eye,uStyle,1.,exposure,cards);
    float facing=sat(dot(n,eye)),rim=1.-facing;
    vec3 limb=uStyle.x*mix(vec3(.49,.63,.77),uCorona,.28*uSpecial*(1.-uNight))
              +uStyle.y*vec3(.07,.49,.94)+uStyle.z*vec3(1.,.57,.19);
    float scanDist=abs(dot(p,normalize(vec3(.85,.12,.48)))-(uScan*2.3-1.15));
    float scan=exp(-scanDist*100.)*sin(3.14159*uScan);
    vec3 col=surface+mix(uDark,uField,.075)*(.27+.37*rim)*(1.-uStyle.z);
    col+=limb*(.74*pow(rim,6.)+.65*pow(rim,19.)+.13*scan)*uIgnition;
    gl_FragColor=vec4(col,1.);
` +
  end;

export const wheelVertex = /* glsl */ `
  attribute float aWheel,aDetail;
  uniform mat4 uWheels[4];
  varying vec2 vCircle;
  varying vec3 vNormal,vEye;
  varying float vDetail,vDepth,vWheel;
  void main(){
    mat4 axle=uWheels[int(aWheel)];
    vec4 local=axle*vec4(position,1.);
    vec4 p=modelViewMatrix*local;
    vEye=-p.xyz;vNormal=normalMatrix*mat3(axle)*normal;
    vCircle=position.xy;vDetail=aDetail;vWheel=aWheel;vDepth=clamp(.59+.11*local.z,.12,1.);
    gl_Position=projectionMatrix*p;
  }
`;
export const wheelFragment =
  colors +
  /* glsl */ `
  uniform float uMetalBand,uStrike;
  varying vec2 vCircle;
  varying vec3 vNormal,vEye;
  varying float vDetail,vDepth,vWheel;
  void main(){
    float turn=atan(vCircle.y,vCircle.x)/TAU;
    float key=.5+.5*cos(TAU*(2.*turn-.06+.08*vWheel));
    if(uMetalBand<.5){
      vec3 wire=mix(uMetal,uEdge,.05+.54*pow(key,14.));
      gl_FragColor=vec4(wire,(.13+.61*vDepth)*abs(vDetail)*(vDetail<0.?uSpecial:1.));
    }else{
      float t=vDetail;
      vec3 n=normalize(vNormal),eye=normalize(vEye);if(dot(n,eye)<0.)n=-n;
      vec3 reflected=reflect(-eye,n);
      float steel=pow(abs(dot(n,normalize(vec3(-.45,.76,.49)))),3.);
      float spec=pow(max(0.,dot(reflected,normalize(vec3(.5,.58,.65)))),62.);
      float softbox=exp(-65.*abs(reflected.x+.54*reflected.y-.28));
      float bevel=1.-smoothstep(.10,.23,t)+smoothstep(.78,.91,t);
      float rail=stroke(t-.14,.018)+stroke(t-.83,.016);
      vec3 alloy=mix(uMetal,vec3(.58,.72,.86),uNight*.80);
      vec3 body=alloy*(.014+.067*key+(.14+.48*steel)*bevel)+uDark*.47;
      body+=alloy*pow(key,9.)*(.12+.49*bevel);
      body=mix(body,uEdge,sat(spec+.76*softbox+.78*rail*(.19+.81*key)));
      float cell=fract(turn*64.+.5)-.5;
      vec2 star=abs(vec2(cell*1.8,(t-.5)*1.8));
      float aperture=sqrt(star.x)+sqrt(star.y);
      if(aperture<.59 && vWheel<2.5)discard;
      float etch=stroke(aperture-.73,.029);
      float diagonal=stroke(abs(cell)*1.28-abs(t-.5)-.19,.015);
      body=mix(body,alloy*(.14+.80*pow(key,3.)),sat(etch+diagonal*.51));
      body+=alloy*(.06*pow(key,17.)+.13*uStrike)*bevel;
      gl_FragColor=vec4(body*(.39+.61*vDepth),.99);
    }
` +
  end;

const engraving = /* glsl */ `
  float ring(float r,float radius,float w){return stroke(r-radius,w);}
  vec2 cellOnRing(vec2 p,float count,float radius,float phase){
    float pitch=TAU/count,a=mod(atan(p.y,p.x)+phase+.5*pitch,pitch)-.5*pitch;
    return length(p)*vec2(cos(a),sin(a))-vec2(radius,0.);
  }
  float starCut(vec2 p){vec2 s=sqrt(abs(p));return (s.x+s.y)*(s.x+s.y);}
`;
export const dialFragment =
  colors +
  weather +
  engraving +
  /* glsl */ `
  varying vec2 vUv;
  uniform float uStrike;
  void main(){
    vec2 p=vUv*2.-1.;
    float r=length(p);if(r>1.)discard;
    float a=atan(p.y,p.x),turn=a/TAU,drift=uTime*.027;
    vec3 gas=fieldAt(rot(.34)*p*.44+uFlow*.003);
    float reflected=.5+.5*cos(2.*a-1.1+.35*sin(uTime*.18));
    float cells=abs(fract(turn*24.+.5)-.5);
    float glass=.12+.43*gas.r+.32*reflected;
    float pane=smoothstep(.49,.50,r)*(1.-smoothstep(.80,.815,r))*smoothstep(.02,.09,cells);
    vec3 col=mix(uDark*.72,uField*.115,glass*glass)*(.44+.56*reflected);
    col+=uAccent*(.005+.040*pow(gas.b,4.))*(.6+.4*cos(a*12.));
    col=mix(col,col*.36+uMetal*.009,pane);
    float tracer=ring(r,.46,.0017)+ring(r,.485,.0027)+ring(r,.589,.0016)+ring(r,.636,.0024);
    tracer+=ring(r,.82,.0023)+ring(r,.85,.0033)+ring(r,.944,.0032)+ring(r,.975,.0018);
    float ticks=(1.-smoothstep(.075,.15,abs(fract(turn*144.+.5)-.5)))*smoothstep(.605,.614,r)*(1.-smoothstep(.636,.642,r));
    float radial=(1.-smoothstep(.012,.031,cells))*smoothstep(.15,.33,r)*(1.-smoothstep(.80,.83,r));
    float outer=smoothstep(.851,.858,r)*(1.-smoothstep(.974,.983,r));
    col=mix(col,mix(uDark,uMetal,.037+.18*pow(reflected,6.)),outer*.97);
    vec2 hole=cellOnRing(p,48.,.912,drift);
    float stars=starCut(hole*vec2(.86,1.18));
    col=mix(col,uMetal*(.28+.61*reflected),outer*(1.-smoothstep(.039,.047,stars)));
    col+=uEdge*outer*ring(stars,.047,.0015)*.48;
    vec2 jewel=cellOnRing(p,8.,.735,-drift*.7);
    float cavity=length(jewel);
    float medallion=1.-smoothstep(.107,.113,cavity);
    vec3 enamel=mix(uDark,mix(uFresnel,uAccent,.40),.052+.18*smoothstep(.02,.09,cavity)+.24*pow(gas.g,3.));
    col=mix(col,enamel,medallion);
    float bezel=smoothstep(.085,.094,cavity)*(1.-smoothstep(.106,.113,cavity));
    col+=uMetal*bezel*(.25+.74*smoothstep(-.052,.052,jewel.y-jewel.x))+uEdge*.57*ring(cavity,.111,.0023);
    float diamond=abs(jewel.x)+abs(jewel.y*.63);
    float glyph=stroke(diamond-.048,.0028)+stroke(diamond-.029,.0018);
    float station=mod(floor((a-drift*.7)*8./TAU+.5)+16.,4.);
    if(station<.5)glyph+=stroke(jewel.x,.0024)*(1.-smoothstep(.01,.066,abs(jewel.y)));
    else if(station<1.5)glyph=ring(length(jewel+vec2(.012,0.)),.034,.0031)*(1.-smoothstep(.015,.039,jewel.x))+ring(length(jewel-vec2(.026,0.)),.012,.0025);
    else if(station<2.5)glyph=stroke(max(abs(jewel.y)*.866+jewel.x*.5,-jewel.x)-.024,.0027)+ring(cavity,.014,.0022);
    else glyph=stroke(starCut(jewel*vec2(.87,1.34))-.062,.004)+ring(cavity,.053,.0019);
    col+=uEdge*glyph*medallion*(.48+.36*reflected);
    float trig=length(cellOnRing(p,12.,.43,drift*.8));
    col+=mix(uMetal,uEdge,.14)*sat(tracer*.43+ticks*.39+radial*.16+ring(trig,.041,.0016)*.65);
    float celestial=pinStars(p*88.+gas.rg*.38,.23)*(1.-outer);
    col+=uEdge*celestial*.57+uAccent*exp(-r*r*21.)*(.048+uStrike*.26);
    float alpha=sat(.86+.09*outer+.13*medallion+.05*pane+.08*sat(tracer+ticks+glyph));
    gl_FragColor=vec4(col,alpha);
` +
  end;

const rays = /* glsl */ `
  float lance(vec2 p,float count,float phase,float minLen,float maxLen,float width){
    float a=atan(p.y,p.x)/TAU+phase,id=floor(a*count+.5),r=length(p);
    float seed=hash21(vec2(mod(id,count),count));
    float tip=mix(minLen,maxLen,seed);
    float side=abs(fract(a*count+.5)-.5)*max(.001,r);
    float w=width*sat(1.-r/tip)*(.48+.52*seed);
    return (1.-smoothstep(w,w+max(.0015,fwidth(side)*.72),side))*(1.-smoothstep(.85*tip,tip,r));
  }
`;
export const burstFragment =
  colors +
  rays +
  /* glsl */ `
  varying vec2 vUv;
  uniform float uStrike;
  void main(){
    vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;
    float beat=.9+.10*cos(uFlow*1.18);
    float fan=lance(p,16.,uTime*.002,.57,.96,.029);
    float crown=lance(p,12.,-uTime*.003,.66,1.,.035);
    float needles=lance(p,64.,.019,.28,.9,.007);
    float crossLight=lance(p,4.,.006,.97,1.,.019);
    float beams=mix(fan,crown,uStyle.z)+needles*.31+crossLight*(.73+.96*uStyle.y);
    float mist=exp(-r*r*28.);
    vec3 col=mix(uFresnel,uEdge,sat(1.-r*.78+.26*beams));
    float alpha=beat*(.052*mist+beams*(.25+.26*uSpecial)*smoothstep(.07,.29,r))*(.74+.64*uStrike);
    gl_FragColor=vec4(col,sat(alpha));
` +
  end;
export const gloryVertex = /* glsl */ `
  uniform float uFlow;
  attribute float aLayer;
  varying vec2 vRay,vDial;
  varying float vLayer;
  void main(){
    float a=-uFlow*.005655,c=cos(a),s=sin(a);
    vDial=position.xy*2.;vRay=uv;vLayer=aLayer;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(mat2(c,s,-s,c)*position.xy,0.,1.);
  }
`;
export const gloryFragment =
  colors +
  engraving +
  /* glsl */ `
  uniform float uBeamLight,uHeader,uDpr;
  uniform vec2 uViewport;
  varying vec2 vRay,vDial;
  varying float vLayer;
  void main(){
    float r=length(vDial),light=0.;vec3 tint;
    if(vLayer>.5){
      float edge=1.-vRay.y-abs(vRay.x);
      float fine=smoothstep(0.,max(fwidth(edge)*.83,.001),edge)*(1.-smoothstep(.76,1.,vRay.y));
      float cone=.25+.75*smoothstep(-.8,.37,vDial.y/max(r,.01));
      light=fine*cone*(vLayer<1.5?1.02:.36)*(1.-smoothstep(.27,.96,r));
      tint=mix(uLight,uEdge,.57-.32*vRay.y);
    }else{
      if(r>.61)discard;
      float a=atan(vDial.y,vDial.x),turn=a/TAU;
      float ringLight=ring(r,.296,.0011)+ring(r,.323,.0019);
      ringLight+=ring(r,.496,.0013)*smoothstep(-.5,.2,cos(a*6.+.61));
      ringLight+=ring(r,.54,.0025)*smoothstep(.5,.84,cos(a*12.));
      float ticks=stroke(fract(turn*120.+.5)-.5,.05)*smoothstep(.312,.316,r)*(1.-smoothstep(.328,.332,r));
      float corona=(.34*exp(-r*r*10.)+.12*exp(-abs(r-.26)*14.))*(1.-smoothstep(.48,.61,r));
      light=ringLight*.47+ticks*.40+corona;
      tint=mix(uLight,uMetal,.36+.22*cos(4.*a));
    }
    float fromTop=uViewport.y-gl_FragCoord.y/uDpr;
    float sky=smoothstep(uHeader-4.,uHeader+min(82.,uViewport.y*.105),fromTop);
    gl_FragColor=vec4(tint,sat(.61*light*uBeamLight*sky*(.93+.07*sin(uFlow*.71))));
` +
  end;
export const impactVertex = /* glsl */ `
  uniform float uImpact;
  varying vec2 vRing;
  void main(){
    vRing=position.xy;
    float spread=1.-pow(1.-uImpact,2.);
    vec3 p=vec3(position.xy*mix(.55,3.08,spread),(.9-length(position.xy))*(1.-uImpact)*.8+.19*spread);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }
`;
export const impactFragment =
  colors +
  /* glsl */ `
  uniform float uImpact;
  varying vec2 vRing;
  void main(){
    float r=length(vRing);
    float a=atan(vRing.y,vRing.x);
    float wave=stroke(r-.958,.004),echo=stroke(r-.88,.0027);
    float lobes=.30+.70*pow(.5+.5*cos(5.*a+uImpact*3.),2.);
    float seeds=fract(a/TAU*73.+.5)-.5;
    float dust=stroke(seeds,.034)*exp(-abs(r-(.84+.11*hash21(vec2(floor(a*73./TAU+.5),7.))))*86.);
    vec3 tint=mix(uFresnel,mix(uMetal,uEdge,.28),wave);
    gl_FragColor=vec4(tint,(wave*lobes+.54*echo+.68*dust)*pow(1.-uImpact,1.25));
` +
  end;

// A camera-facing sphere has an analytic silhouette and writes its surface depth for the gimbals.
export const bodyVertex = /* glsl */ `
  varying vec2 vDisk;
  varying vec2 vDepth;
  void main(){
    vDisk=position.xy*2.64;
    vec4 centre=modelViewMatrix[3];
    float radius=length(modelViewMatrix[0].xyz)*.68;
    vDepth=vec2(-centre.z,radius);
    centre.xy+=vDisk*radius;
    gl_Position=projectionMatrix*centre;
  }
`;
export const bodyFragment =
  colors +
  weather +
  solarAtmosphere +
  celestialSurface +
  /* glsl */ `
  uniform vec3 uBodyStyle;
  uniform float uSpin,uTilt,uForeground,uPulse;
  uniform mat4 projectionMatrix;
  varying vec2 vDisk,vDepth;
  void main(){
    float r=length(vDisk);
    if(r>1.17+.145*uBodyStyle.z)discard;
    float z=sqrt(max(.00001,1.-r*r));
    vec3 n=normalize(vec3(vDisk,z)),p=n;
    p.xy=rot(uTilt)*p.xy;p.yz=rot(.17)*p.yz;p.xz=rot(uSpin)*p.xz;
    vec3 body=bodySurface(p,n,vec3(0.,0.,1.),uBodyStyle,0.,1.,0.);
    vec3 halo=uBodyStyle.x*vec3(.60,.73,.86)+uBodyStyle.y*vec3(.13,.61,1.)+uBodyStyle.z*vec3(1.,.49,.13);
    float aa=max(fwidth(r),.0005);
    float disk=1.-smoothstep(1.-aa,1.,r);
    float haze=exp(-max(0.,r-1.)*mix(28.,14.,uBodyStyle.z))*(1.-smoothstep(1.08,1.17,r));
    float glow=haze*(.23+.31*uBodyStyle.y+.43*uBodyStyle.z);
    if(uBodyStyle.z>.002 && r>.98){
      vec2 flare=coronalLight(vDisk/r,max(r-1.,0.));
      float light=flare.x+.91*flare.y;
      halo=mix(halo,mix(vec3(1.,.22,.027),vec3(1.,.80,.42),sat(light)),uBodyStyle.z);
      glow=mix(glow,sat(light)*(1.-smoothstep(1.24,1.315,r)),uBodyStyle.z);
    }
    vec3 col=mix(halo,body,disk)+halo*uPulse*.09;
    float depth=vDepth.x-vDepth.y*z;
    if(r>=1.)depth=vDepth.x+vDepth.y*1.5;
    gl_FragDepth=(.5*(projectionMatrix[3].z/depth-projectionMatrix[2].z)+.5)*mix(1.,.08,uForeground);
    gl_FragColor=vec4(col,disk+(1.-disk)*glow);
` +
  end;
export const instrumentVertex = /* glsl */ `
  attribute float aPart,aBevel;
  uniform float uOpen,uPhase,uForeground;
  uniform vec3 uBodyStyle;
  varying vec3 vNormal;
  varying float vBevel,vPart,vAngle;
  mat2 rotate(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    vec3 p=position,n=normal;
    if(aPart>2.5){
      float a=.86+uPhase;
      vec3 orbit=vec3(cos(a),sin(a)*cos(1.08),sin(a)*sin(1.08))*.91;
      orbit.xy=rotate(-.44)*orbit.xy;
      p+=orbit;
    }
    if(uBodyStyle.z>.5 && aPart>1.5){
      float flame=sin(10.*p.x+4.1*p.y+uPhase)*sin(3.7*p.y-uPhase*.6);
      p.xy*=1.+.032*flame;p.z+=.042*flame;
    }
    float open=smoothstep(0.,1.,uOpen);
    if(aPart>.5){
      p*=.50+.50*open;
      p.yz=rotate((1.-open)*.89)*p.yz;
      n.yz=rotate((1.-open)*.89)*n.yz;
    }
    vPart=aPart;vBevel=aBevel;vAngle=atan(p.y,p.x);
    vNormal=normalMatrix*n;
    vec4 centre=modelViewMatrix[3];
    vec3 delta=mat3(modelViewMatrix)*p;
    vec4 view=centre+vec4(delta,0.);
    view.xy+=centre.xy*delta.z/centre.z;
    gl_Position=projectionMatrix*view;
    gl_Position.z=mix(gl_Position.z,-gl_Position.w+.08*(gl_Position.z+gl_Position.w),uForeground);
  }
`;
export const instrumentFragment =
  colors +
  /* glsl */ `
  uniform vec3 uBodyStyle;
  uniform float uOpen;
  varying vec3 vNormal;
  varying float vBevel,vPart,vAngle;
  void main(){
    float open=smoothstep(.015,.70,uOpen);
    if(vPart>.5 && open<.018)discard;
    vec3 n=normalize(vNormal);
    float key=.5+.5*cos(2.*vAngle-1.2);
    float bevel=abs(vBevel),flash=pow(key,6.);
    vec3 alloy=mix(vec3(.50,.63,.77),uMetal,.28+.18*uBodyStyle.y);
    vec3 metal=alloy*(.14+.48*key+.32*bevel)+vec3(.76,.88,.96)*flash*(.4+.53*bevel);
    float flame=.5+.5*cos(vAngle*6.+uTime*.57);
    vec3 gold=mix(vec3(.91,.29,.048),vec3(1.,.88,.52),.30+.43*bevel+.25*flame);
    if(vPart>1.5)gold=mix(vec3(1.,.22,.024),vec3(1.,.91,.56),sat(.31+.42*flame+.36*(1.-bevel)));
    vec3 col=mix(metal,gold,uBodyStyle.z);
    if(vPart>2.5)col=vec3(.76,.82,.90)*(.11+.94*max(0.,dot(n,normalize(vec3(-.49,.62,.61)))));
    gl_FragColor=vec4(col,vPart<.5?.67:.96*open);
` +
  end;

export const socketVertex = /* glsl */ `
  uniform vec2 uViewport;
  uniform vec3 uSockets[3];
  varying vec2 vFace;
  void main(){
    vec3 seat=uSockets[gl_InstanceID];
    vFace=position.xy*2.;
    vec2 px=seat.xy+vec2(vFace.x,-vFace.y)*seat.z;
    gl_Position=vec4(px/uViewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  }
`;
export const socketFragment =
  colors +
  /* glsl */ `
  varying vec2 vFace;
  void main(){
    vec2 q=abs(vFace);
    if(max(max(q.x,q.y),dot(q,vec2(.707107)))>1.)discard;
    float floorLight=exp(-dot(vFace,vFace)*2.4);
    vec3 stone=vec3(.003,.005,.011)+mix(uDark,uMetal,.027)*floorLight;
    gl_FragColor=vec4(stone,.98-.19*floorLight);
` +
  end;
export const horizonVertex = /* glsl */ `
  uniform vec2 uLens,uPointer;
  uniform sampler2D uWeather;
  uniform float uFlow;
  varying vec4 vAir;
  float vapor(vec2 p){return textureLod(uWeather,(fract(p)*256.+1.)/258.,0.).g;}
  void main(){
    float x=(uv.x-.55)*uLens.x/uLens.y;
    float curve=.27-.24*x*x+.085*x+.012*uPointer.x;
    float altitude=mix(-.23,.69,uv.y);
    float fold=vapor(vec2(x*.52+.30,uFlow*.006+altitude*.12+.30));
    vAir=vec4(uv.x,x,altitude,fold);
    gl_Position=vec4(position.x*2.,mix(-1.,.18,curve+altitude),.99,1.);
  }
`;
export const horizonFragment =
  colors +
  weather +
  /* glsl */ `
  varying vec4 vAir;
  void main(){
    float x=vAir.y,altitude=vAir.z,fold=vAir.w;
    float f=.5+.5*sin(11.*x+1.21*sin(4.3*x+uFlow*.12)-uFlow*.43);
    float height=.05+.16*f+.12*fold;
    float curtain=exp(-max(altitude,0.)/height)*smoothstep(-.037,.013,altitude);
    float ribbons=fieldAt(vec2(x*1.24+.24*fold+uFlow*.009,altitude*.13+.62)).g;
    float rays=ribbons*ribbons*(.56+.44*cos(x*81.+19.*fold+sin(21.*x+uFlow*.18)));
    float air=exp(-abs(altitude)*12.);
    float limb=exp(-altitude*altitude*3400.);
    float haze=exp(-abs(altitude-.022)*30.)*(.28+.72*fold);
    float exposure=mix(.15,1.,smoothstep(.25,.73,vAir.x));
    vec3 color=mix(uFresnel,uAccent,(1.-uSpecial)*.80+.15*uStyle.z);
    color=mix(color,uCorona,.30*air+.38*limb);
    float alpha=.15*air+.25*limb+.34*haze+(.11+.60*rays)*curtain*fold;
    float fade=smoothstep(-.23,-.13,altitude)*(1.-smoothstep(.44,.69,altitude));
    gl_FragColor=vec4(color,alpha*exposure*fade);
` +
  end;

export const beamVertex = /* glsl */ `
  attribute float aBeam;
  uniform vec3 uStyle;
  varying vec2 vUv;
  varying float vStrength,vBeam;
  void main(){
    float lane=aBeam-1.;
    float angle=dot(uStyle,vec3(lane*.071,-.42+lane*.16,lane*.33));
    float w=dot(uStyle,vec3(.86,.56,.67));
    vec2 p=position.xy*vec2(4.2*w,11.2);
    p.x+=lane*(1.08+.14*p.y*uStyle.z);
    p=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p;
    vStrength=abs(lane)<.5?uStyle.z:1.;vBeam=aBeam;vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,lane*.18,1.);
  }
`;
export const beamFragment =
  colors +
  weather +
  /* glsl */ `
  varying vec2 vUv;varying float vStrength,vBeam;
  uniform float uBeamLight;
  void main(){
    float x=abs(vUv.x-.5);
    float flutes=fieldAt(vec2(vUv.x*1.87+.16*vBeam,vUv.y*.09-uFlow*.009)).r;
    float shaft=exp(-x*x*21.)*(.28+.86*pow(flutes,1.7));
    shaft+=exp(-abs(x-.26)*83.)*.27+exp(-abs(x-.315)*190.)*.14;
    float ends=smoothstep(0.,.24,vUv.y)*(1.-smoothstep(.78,1.,vUv.y));
    vec3 light=mix(uLight,uCorona,.20+.31*vBeam);
    gl_FragColor=vec4(light,shaft*ends*vStrength*uBeamLight*.68);
` +
  end;

export const orbitVertex = /* glsl */ `
  varying vec2 vOrbit;
  void main(){vOrbit=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
export const orbitFragment =
  colors +
  weather +
  /* glsl */ `
  uniform vec2 uOrbitRadii;
  varying vec2 vOrbit;
  void main(){
    float t=(length(vOrbit)-uOrbitRadii.x)/(uOrbitRadii.y-uOrbitRadii.x),a=atan(vOrbit.y,vOrbit.x);
    float vapor=fieldAt(vec2(a/TAU+uFlow*.004,t*.22)).r;
    float striae=exp(-abs(t-.17)*58.)+.61*exp(-abs(t-.71)*91.);
    float veil=sin(3.14159*sat(t))*(.27+.63*vapor)*(.72+.28*cos(a*3.+uTime*.19));
    float marks=stroke(fract(a/TAU*180.+.5)-.5,.07)*smoothstep(.70,.73,t)*(1.-smoothstep(.83,.97,t));
    vec3 ink=uStyle.x*mix(vec3(.51,.62,.74),uMetal,.18)+uStyle.y*vec3(.18,.58,.83)+uStyle.z*vec3(1.,.42,.08);
    gl_FragColor=vec4(mix(ink,uEdge,.34*striae+.22*marks),(.34*veil+.57*striae+.32*marks)*(.57+.39*uStyle.z));
` +
  end;
export const satelliteVertex = /* glsl */ `
  uniform float uFlow,uDpr;
  varying float vSize;
  void main(){
    float a=position.x*6.2831853+uFlow*(.023+.011*position.z);
    float radius=7.88+position.y*.75;
    vec4 p=modelViewMatrix*vec4(cos(a)*radius,sin(a)*radius,0.,1.);
    gl_Position=projectionMatrix*p;vSize=position.z;
    gl_PointSize=clamp((4.+position.z*15.)*14./(-p.z),3.,26.)*uDpr;
  }
`;
export const satelliteFragment =
  colors +
  /* glsl */ `
  varying float vSize;
  void main(){vec2 p=gl_PointCoord*2.-1.;float r=length(p);if(r>1.)discard;
    float side=sat(.38-p.x*.54-p.y*.59),edge=pow(r,7.);
    gl_FragColor=vec4(mix(uDark,uMetal,side)+uEdge*edge*.70,(1.-smoothstep(.77,1.,r))*.91);
` +
  end;

export const motesVertex = /* glsl */ `
  uniform float uTime,uFlow,uDpr,uLayer,uSpecial,uSurvey;
  uniform vec3 uStyle;
  uniform vec2 uLens,uViewport;
  varying float vSeed,vLight,vSize;
  void main(){
    float seed=position.z,v=position.y,t=uFlow;
    float depth=-9.+5.*seed;
    vec2 xy=position.xy;
    float size=1.;
    if(uLayer<.5){
      xy.x+=.004*sin(t*.21+v*25.);depth=-8.+9.*seed;
      size=.9+2.4*seed;
    }else if(uLayer<1.5){
      float near=step(.79,seed),mid=step(.42,seed)-near;
      depth=mix(-3.5,3.9,seed);
      xy.y=fract(v+t*(.009+.015*seed));
      xy.x+=sin(v*31.+xy.y*5.+t*.15)*(.016+.045*seed)+.15*xy.y*uStyle.y;
      size=2.+3.*seed+mid*(5.+9.*position.x)+near*(18.+30.*position.x);
    }else{
      xy+=vec2(.003*sin(t*.14+seed*21.),.003*cos(t*.13+v*25.));
      depth=2.55+seed;
      size=33.+53.*seed;
    }
    vec3 world=vec3((xy-.5)*2.*uLens*(13.069-depth),depth);
    vec4 p=modelViewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*p;
    gl_Position.z=mix(gl_Position.z,.998*gl_Position.w,uSurvey);
    gl_PointSize=clamp(size*sqrt(uViewport.y/900.),1.,100.)*uDpr;
    vSize=size;vSeed=seed;
    vLight=(.72+.28*sin(t*.75+v*39.))*smoothstep(0.,.08,xy.y)*(1.-smoothstep(.93,1.,xy.y));
  }
`;
export const motesFragment =
  colors +
  /* glsl */ `
  uniform float uLayer;
  varying float vSeed,vLight,vSize;
  void main(){
    vec2 p=gl_PointCoord*2.-1.;float r=length(p);vec3 tint;float alpha;
    if(uLayer<.5){
      tint=mix(uMetal,uEdge,vSeed);alpha=(1.-smoothstep(.08,1.,abs(p.x)+abs(p.y)))*.86;
    }else if(uLayer<1.5){
      if(r>1.)discard;
      float sharp=1.-smoothstep(4.,16.,vSize);
      float core=exp(-r*r*mix(4.2,26.,sharp));
      float bokeh=(1.-smoothstep(.62,1.,r))*(.22+.22*exp(-abs(r-.68)*9.));
      alpha=mix(core*.36+bokeh,core*.84+exp(-r*2.5)*.52,sharp)*mix(.41,.69,uSpecial)*(1.-.91*uSurvey);
      tint=mix(uCorona,uEdge,sharp*.68)*(.68+.34*vSeed);
    }else{
      vec2 q=abs(p);float l=max(q.x,q.y),s=min(q.x,q.y);
      float line=exp(-s*mix(115.,47.,exp(-l*9.)))*pow(1.-sat(l),1.6);
      float small=exp(-min(abs(p.x+p.y),abs(p.x-p.y))*78.)*exp(-r*9.);
      float halo=exp(-r*r*44.);
      alpha=sat(1.34*line+.39*small+.37*halo);
      tint=mix(uEdge,mix(uAccent,uCorona,step(0.,p.x+p.y)),sat(l*1.6));
    }
    gl_FragColor=vec4(tint,alpha*vLight);
` +
  end;
export const meteorVertex = /* glsl */ `
  attribute float aMeteor;
  uniform float uFlow,uSpecial,uSurvey;
  uniform vec2 uLens;
  uniform vec3 uStyle;
  varying vec2 vUv;varying float vAmplitude;
  void main(){
    float id=aMeteor+1.,seed=fract(id*.618034);
    float progress=fract(seed+.031*uFlow*(.75+.6*fract(id*.4142)));
    float slope=.38+.23*uStyle.y+.07*seed;
    vec2 dir=normalize(vec2(-1.,-slope)),side=vec2(-dir.y,dir.x);
    float length=mix(.075,.23,seed)*(.73+.72*uStyle.y);
    vec2 pos=vec2(fract(id*.379)-.5,.53-fract(id*.671)*.70)*vec2(uLens.x/uLens.y,1.);
    pos+=dir*(progress-.5)*1.1;
    pos+=dir*((position.x-.94)*length)+side*position.y*.0055;
    gl_Position=vec4(pos*2.*vec2(uLens.y/uLens.x,1.),mix(.5,.998,uSurvey),1.);
    vUv=uv;vAmplitude=smoothstep(.02,.21,progress)*(1.-smoothstep(.7,.98,progress))*(.5+.5*uSpecial);
  }
`;
export const meteorFragment =
  colors +
  /* glsl */ `
  varying vec2 vUv;varying float vAmplitude;
  void main(){
    float h=abs(vUv.y-.5)*2.,x=vUv.x;
    float tail=exp(-h*(15.-9.*x))*smoothstep(0.,.89,x)*(1.-smoothstep(.935,.955,x));
    float head=sat(1.-abs(x-.94)*19.-h*1.5);
    float flare=exp(-abs(x-.94)*73.-h*1.9);
    gl_FragColor=vec4(mix(uAccent,uEdge,x*.84),vAmplitude*sat(.82*tail+head+.60*flare));
` +
  end;
