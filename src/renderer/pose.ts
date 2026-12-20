import clay from '../../assets/source/jar.json' with {type:'json'};
import { stature } from '../stature';
import { drawWaterGLSL } from '../windlass';
import { playGLSL } from '../play';
import { carriedPart, gripPoint, lampArm } from '../handheld';
import { swordPart } from '../watchman';
import { portraitGLSLTable } from '../speech';

/** Fourth component of the gait. Riders share their mount's clock,
 * wheels use road speed, and stationary workers have their own gestures. */
export function movementCode(kit:string,a:{speed:number;scale:number;path:string;kind:string}):number{
  if(kit==='cart'||kit==='wain')return -2-a.speed/a.scale;
  if(kit==='horse'||kit==='rider')return -1;
  if(kit==='potter')return 2;
  if(kit==='seated')return 6;
  if(kit==='waterer')return 7;
  if(kit==='pitcher')return 8;
  if(kit==='catcher')return 9;
  if(kit==='lampwright')return 10;
  if(kit==='basket')return 11;
  if(kit==='watchman')return 12;
  if(a.path.startsWith('play-'))return 13;
  if(kit==='carrier')return 14;
  if(a.path.startsWith('fountain-')||a.path==='arcade-friend')return 3;
  if(/^stall-\d+-trader$/.test(a.path))return 5;
  if(a.kind==='customer'||a.kind==='merchant')return 1;
  return kit==='citadel'?4:0;
}

const stepMetres=.56;
// Distance per complete stride in local metres. Every representation
// of the horse shares a clock, including the far geometry and teams.
const strides:Record<string,number>={cow:.94,goat:.485,dog:.562,horse:1.17,rider:1.17,cart:1.17,wain:1.17};

/** Convert distance along a path into phase, keeping shorter strides
 * for children and for adults who are moving slowly. */
export function cadence(kind:string,speed:number,scale:number):[number,number]{
  if(speed<=0)return [0,0];
  if(kind==='bird')return [speed/scale*4.46,1];
  if(strides[kind]){
    const v=speed/scale;
    const length=strides[kind]*Math.min(1,Math.sqrt(v/(kind==='goat'?.58:1.33)));
    return [2*Math.PI*v/length,length];
  }
  const velocity=speed/(scale*(kind==='child'?stature.child:1));
  const reach=Math.min(1,Math.sqrt(velocity/1.32));
  return [Math.PI*velocity/(reach*stepMetres),reach];
}

// Share exact limb motion, pivots and clock between eye and shadow passes.
export const rigGLSL=`        attribute vec4 joint;
        attribute vec4 pigment;
        attribute vec2 lips; // signed jaw weight, depth behind the lip
        attribute vec4 costume; // RGB dye, signed vertical component of the road tangent
        attribute vec4 gait;
        attribute vec4 attention; // focus direction, gesture, listener nod (negative for sentries)
        attribute float hatBlock; // bare, standard, narrow skull or tied veil
        uniform float lifeTime;
        ${portraitGLSLTable}
        mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
        const float hipY=${stature.hip}, kneeY=${stature.knee}, ankleY=${stature.ankle};
        const float shoulderY=${stature.shoulder}, elbowY=${stature.elbow}, neckY=${stature.neck};
        // Pivots scale with the wearer. Seated figures include the
        // saddle or box height and use an unscaled portrait.
        float wearerScale(float part){
          if(part==1.||part==7.)return joint.y/hipY;
          if(part==2.||part==9.||part==10.)return joint.y/shoulderY;
          return part==3.?joint.y/neckY:1.;
        }
        struct StepFrame {vec2 hip;vec2 hinge;vec2 ankle;mat2 sole;};
        StepFrame walkingLeg(float phase,float stride,float side){
          // Signed progress along a stride. On the planted half, translate
          // back at exactly the speed of the path. A cubic swing brings the
          // ankle ahead without a discontinuity in velocity at touchdown.
          float cycle=fract(phase*.15915494309+(side>0.?.263:.763));
          float swing=clamp((cycle-.526)/.474,0.,1.);
          float advance=.526-2.*cycle+2.*swing*swing*(3.-2.*swing);
          float arc=sin(swing*3.14159265);
          float height=gait.z*.09*arc*arc;
          float rollFoot=gait.z*.225*arc*sin(swing*6.2831853);

          // Two bones in the sagittal plane. Use the same ankle datum
          // and heel for a short walker, scaled by the actual hip pivot.
          float slope=costume.w;
          float run=sqrt(max(0.,1.-slope*slope));
          mat2 pavement=mat2(run,-slope,slope,run);
          vec2 hip=vec2(hipY-(.059+.264*abs(slope))*stride*stride,0.);
          vec2 ankle=pavement*vec2(ankleY+height,gait.z*advance*${stepMetres});
          vec2 direction=ankle-hip;
          float span=max(.01,length(direction));
          direction/=span;
          const float thigh=hipY-kneeY, shin=kneeY-ankleY;
          // On a slope the downhill ankle can be beyond full extension.
          // Ease the hip towards the planted foot before the knee locks.
          const float reach=thigh+shin-.001, ease=.014;
          float follow=clamp(.5+.5*(span-reach)/ease,0.,1.);
          float lengthSolved=mix(span,reach,follow)-ease*follow*(1.-follow);
          hip+=direction*(span-lengthSolved);
          float along=.5*(lengthSolved+(thigh*thigh-shin*shin)/lengthSolved);
          float flex=sqrt(max(0.,thigh*thigh-along*along));
          vec2 hinge=hip+direction*along+vec2(direction.y,-direction.x)*flex;
          return StepFrame(hip,hinge,ankle,pavement*turn(rollFoot));
        }

        // Intersect the moving shin and thigh with a horizontal ring of
        // fabric. Use the same ankle and knee as the actual hidden limb.
        float insideFold(StepFrame leg,float h){
          vec2 d=h<leg.hinge.x?leg.ankle:leg.hip;
          float w=clamp((h-leg.hinge.x)/(d.x-leg.hinge.x),0.,1.);
          return mix(leg.hinge.y,d.y,w);
        }
        float skirt(float h,float x,float z,float phase,float stride,bool cloak){
          float l=insideFold(walkingLeg(phase,stride,-1.),h);
          float r=insideFold(walkingLeg(phase,stride, 1.),h);
          float leg=mix(l,r,smoothstep(-.082,.082,x));
          float pull=1.-smoothstep(hipY-.188,hipY+.036,h);
          float depth=cloak?-.271:z;
          // Ease the surface over the kneecap. Keep the cloth spanning
          // the opening between both legs instead of clinging to each.
          float f=clamp(depth*8.,-1.,1.);
          float gap=.194+.176*(1.-smoothstep(.0,.09,abs(x)));
          float movement=leg*.76+f*(abs(l-r)*gap+abs(leg)*.22);
          // Leave slack below the knee, tracking the thigh more closely
          // where the fabric would otherwise cut across the raised leg.
          movement*=mix(.68,.864,smoothstep(kneeY-.12,kneeY+.1,h));
          if(cloak)movement=min(0.,movement)*1.14;
          return movement*pull;
        }
`;
export const poseGLSL=`
        float part=abs(joint.w);
        float side=sign(joint.w);
        float phase=lifeTime*gait.y+gait.x;
        float idle=lifeTime*1.72+gait.x;
        float stride=sin(phase)*gait.z;
        float pitch=0.;
        float yaw=0.;
        float roll=0.;
        float bob=0.;
        vec3 local=position-joint.xyz;
        bool carried=part==${carriedPart}.;
        vec3 unposed=objectNormal;
        const vec3 grip=vec3(${gripPoint.join(',')});
        if(carried)local=grip-joint.xyz;
        if(part==1. && gait.z>0.){
          StepFrame solved=walkingLeg(phase,stride,side);
          float scaleLeg=wearerScale(part);
          vec2 hip=solved.hip,hinge=solved.hinge,ankle=solved.ankle;
          vec2 hi=normalize(hip-hinge),lo=normalize(hinge-ankle);
          mat2 upper=mat2(hi,vec2(-hi.y,hi.x));
          mat2 lower=mat2(lo,vec2(-lo.y,lo.x));
          mat2 shoe=solved.sole;
          vec2 rest=position.yz/scaleLeg;
          float heel=1.-smoothstep(ankleY-.012,ankleY+.075,rest.x);
          float top=smoothstep(kneeY-.069,kneeY+.069,rest.x);
          vec2 thighPoint=hip+upper*(rest-vec2(hipY,0.));
          vec2 shinPoint=ankle+lower*(rest-vec2(ankleY,0.));
          vec2 sole=ankle+shoe*(rest-vec2(ankleY,0.));
          vec2 point=mix(mix(shinPoint,thighPoint,top),sole,heel);
          local.yz=point*scaleLeg-joint.yz;
          vec2 faced=objectNormal.yz;
          objectNormal.yz=mix(mix(lower*faced,upper*faced,top),shoe*faced,heel);
        }else if(part==1.){
          // Shift a little weight onto one foot at rest. The stance is
          // fixed per actor, so a change of gaze cannot slide either foot.
          float size=wearerScale(part);
          float foot=1.-smoothstep(ankleY,hipY,position.y/size);
          float stance=fract(gait.x*1.721);
          yaw=-side*foot*(.083+.103*stance);
          if(gait.w!=4.)local.z+=side*foot*size*.089*(stance-.5);
        }else if(part==6. && gait.z>0.){
          // Four-beat walk to diagonal trot. In stance the hoof moves
          // backwards by the exact distance covered by the body. A
          // cubic return meets the ground with the same velocity.
          float trot=smoothstep(8.75,13.25,gait.y);
          float fore=step(0.,side*joint.x);
          float cycle=fract(phase*.15915494309+(side>0.?0.:.5)
                           -.25*(1.-fore)*(1.-trot));
          float contact=mix(.641,.528,trot);
          float flight=clamp((cycle-contact)/(1.-contact),0.,1.);
          float arc=sin(3.14159265*flight);
          float progress=.5*contact-cycle+flight*flight*(3.-2.*flight);
          float flex=gait.z*arc*arc;
          vec2 shift=vec2(.12*flex,gait.z*progress);

          // Bend the carpus forwards and the hock backwards. Interpolate
          // the two bones over the knee crease. Fade into the continuous
          // barrel above the joint and keep the entire planted sole rigid.
          float h=joint.y;
          float height=position.y/h;
          vec2 hinge=vec2(.573*h,0.);
          vec2 stepKnee=hinge+.446*shift+vec2(.032,(fore-.5)*.226)*flex;
          vec2 calf=stepKnee-shift-vec2(.14*h,0.);
          vec2 thigh=vec2(h,0.)-stepKnee;
          mat2 lower=mat2(calf/(h*.433),normalize(vec2(-calf.y,calf.x)));
          mat2 upper=mat2(thigh/(h*.427),normalize(vec2(-thigh.y,thigh.x)));
          float top=smoothstep(.48,.67,height);
          float bone=smoothstep(.16,.363,height);
          float skin=1.-smoothstep(.627,.997,height);
          mat2 turnLeg=mat2(mix(lower[0],upper[0],top),mix(lower[1],upper[1],top));
          vec2 rest=vec2(position.y,local.z);
          vec2 point=stepKnee+turnLeg*(rest-hinge);
          mat2 hoof=turn(.274*arc*arc*sin(6.2831853*flight));
          vec2 heel=vec2(.107*h,0.);
          vec2 shoe=heel+shift+hoof*(rest-heel);
          local.yz+=skin*(mix(shoe,point,bone)-rest);
          vec2 n=objectNormal.yz;
          objectNormal.yz=mix(n,mix(hoof*n,turnLeg*n,bone),skin);
        }else if((part==2. || part==9. || part==10. || carried) && !(gait.w==7.&&side<0.)) {
          pitch=-side*stride*.291+.025*sin(idle);
          float reach=smoothstep(.22,.96,sin(idle*.77+side+gait.x*.27));
          if(attention.w>.5){
            // Gesture with one arm. The other hand settles first.
            float mainHand=step(.0,side*(fract(.819*gait.x)-.5));
            reach=attention.z*mix(.24,1.,mainHand)+.038*reach;
          }
          float bend=-.135-.119*stride*side;
          if(gait.w==11.&&gait.z>0.&&side<0.){
            // With a full basket the elbow stays outside the hip and
            // only the unloaded arm makes the complete counter-swing.
            pitch=.092*stride+.017*sin(idle);
            roll=-.224+.012*cos(phase);
            bend=-.196-.032*stride;
          }else if(gait.w==14.){
            pitch=-side*stride*.205+.014*sin(idle);
            bend=-.3-.08*stride*side;
          }else if(gait.z==0.) {
            if(gait.w==2.) {
              pitch=-.019+.049*sin(idle*1.29+side);
              roll=.07*cos(idle*1.83+side);
            } else if(gait.w==5.) {
              // The trader is immediately behind the counter. Bend
              // the elbow before reaching out across the high tray.
              pitch=-.356-.262*reach;
              bend=-1.357-.154*reach;
              yaw=side*(.058+.158*reach);
            } else if(gait.w==10.&&side<0.){
              float show=${lampArm.gesture}*attention.z+${lampArm.rest}*(.5+.5*sin(idle*.82));
              pitch=${lampArm.pitch}-${lampArm.lift}*show;
              bend=${lampArm.bend}-${lampArm.flex}*show;
              yaw=${lampArm.yaw}+${lampArm.turn}*show;
            } else if(gait.w==11.&&side<0.){
              roll=-.285+.011*sin(idle*.513);
              pitch=.021+.033*sin(idle*.603);
              bend=-.246+.052*cos(idle);
            } else if(gait.w==1.||gait.w==11.) {
              pitch=-.091-.47*reach;
              bend=-.242-1.172*reach;
              yaw=side*.19*reach;
            } else if(gait.w==3.||gait.w==10.) {
              pitch=-.123-.336*reach;
              bend=-.19-1.08*reach;
              yaw=side*.23*reach;
            } else if(gait.w==13.){
              float wave=smoothstep(.259,.876,sin(.73*idle+gait.x));
              float ask=wave*(side<0.?.92:.43);
              pitch=-.081-.415*ask;
              bend=-.219-1.157*ask;
              yaw=side*.37*ask;
            } else if(gait.w==4.||gait.w==12.){
              pitch=.011*sin(idle);
              bend=-.045;
            } else pitch=.024*sin(idle+side)-.077*reach;
          }
          if(part==10.||carried){
            float size=wearerScale(part);
            vec2 elbow=vec2(elbowY-shoulderY,${stature.elbowZ})*size;
            bend*=1.-smoothstep(-.058,.058,(local.y-elbow.x)/size);
            local.yz=elbow+turn(bend)*(local.yz-elbow);
            objectNormal.yz=turn(bend)*objectNormal.yz;
          }
        }else if(part==3. || part==13. || part==15.) {
          // Keep the scan and its headdress registered in atlas space.
          // Fit them together about the crown, blending into the neck.
          float unit=wearerScale(part);
          bool young=unit<.9;
          float h=local.y/unit;
          // A shorter child has a larger head relative to the body.
          float youth=young?1.-smoothstep(.65,.97,length(instanceMatrix[1].xyz)):0.;
          float size=(young?1.066+.114*youth:.927)+.034*(fract(gait.x*.75)-.5);
          // The scan ends in a flat cut. Bury it within the collar
          // even when a bowed head exposes the nape.
          float join=smoothstep(.032,.086,h+.054*smoothstep(.077,.123,local.z/unit));
          // Shape the face in the original head frame. Keep the brow under
          // the hat band, and the back of the jaw inside the cheek guards.
          // The texture coordinates stay in the measured scan.
          if(pigment.w>5.5&&pigment.w<6.5){
            vec3 variation=2.*fract(gait.x*vec3(3.71,2.139,1.593)) - 1.;
            vec2 across=local.xz/unit;
            float front=smoothstep(.014,.093,across.y);
            float jaw=join*(1.-smoothstep(.078,.149,h));
            float cheek=smoothstep(.064,.132,h)*(1.-smoothstep(.134,.212,h));
            float eye=1.784-.001*features[studyIndex(pigment.w)].z-neckY;
            float nose=(1.-smoothstep(.006,.026,abs(across.x)))*
              (1.-smoothstep(.006,.041,abs(h-eye+.026)))*front;
            float width=1.+(.108*variation.x+.033*variation.y)*jaw+
              (.067*variation.y+(young?.042:0.))*cheek;
            local.x*=width;
            objectNormal.x/=width;
            local.z+=unit*(front*(.009*jaw*variation.y+.004*cheek*variation.x)+.008*nose*variation.z);
            local.y+=unit*(.0075*variation.z*jaw+.004*variation.x*cheek)*front;
            if(young){
              // Shorten the lower face without moving the lip seam.
              // Hollow the throat under the jaw, clear of the collar.
              float lower=1.-smoothstep(.061,.101,h);
              float tip=smoothstep(.071,.109,across.y);
              local.y+=unit*.008*lower*tip;
              local.z-=unit*lower*(.007*front+.006*(1.-tip)*smoothstep(.028,.065,across.y));
              local.x*=1.-.061*lower*front;
            }
          }
          if(hatBlock==4.&&((pigment.w>=1.&&pigment.w<2.)||pigment.w==3.)){
            // With short hair there is no plait to support the turned
            // edge. Take the fullness out behind the ears. Grade the
            // distant hair shell with it, leaving the forehead free.
            float band=1.-smoothstep(.213,.298,h);
            float depth=local.z/unit;
            float sides=band*(1.-smoothstep(.018,.083,depth));
            local.x-=sides*(.059*local.x+.004*unit);
            local.z+=unit*.016*band*smoothstep(.011,.09,-depth);
            objectNormal.x/=1.-.059*sides;
          }
          if(hatBlock==3.&&pigment.w==1.75){
            // Parted hair leaves less volume over the ears and at the
            // back. Take in the coif while leaving the hem on the shoulders.
            float tie=smoothstep(.031,.194,h);
            float back=smoothstep(.012,.097,-local.z);
            local.x-=tie*(.103*local.x+.0035);
            local.z+=tie*(.002-.093*local.z+.009*back);
            objectNormal.xz/=1.-tie*vec2(.103,.093);
            local.y-=.006*tie;
          }
          // The narrower scan has a higher brow, a shallower occiput
          // and a little more hair at the front. Grade the entire hat,
          // including hinges and lining, before turning round the neck.
          if(hatBlock==2.&&pigment.w!=2.&&(pigment.w<5.5||pigment.w>6.5)){
            float band=smoothstep(.122,.198,h)*(1.-smoothstep(.248,.324,h));
            float front=smoothstep(-.058,.096,local.z);
            float width=.923+.051*smoothstep(.254,.347,h);
            local.x*=width;
            objectNormal.x/=width;
            local.z+=.014*band*(1.-front)+.004*front*smoothstep(.245,.3,h);
            local.y+=band*(.003+.008*front)-.004*smoothstep(.265,.316,h);
            if(pigment.w==9.&&h<.109){
              float chin=smoothstep(.054,.109,local.z);
              local.z+=chin*.009*(2.*fract(gait.x*2.139)-1.);
              local.y+=chin*.0075*(2.*fract(gait.x*1.593)-1.);
            }
          }
          local.xz*=size;
          local.x*=.969+.062*fract(gait.x*1.721);
          float lift=young?.021+(h-.071)*(size-1.):(h-.309)*(size-1.)+.004;
          local.y+=unit*mix(-.024,lift,join);
          // Hold a direction between quick glances. Two differently
          // paced oscillators keep passers-by from scanning in unison.
          float drift=lifeTime*(.149+.112*fract(.687*gait.x))+gait.x;
          float choice=floor(drift)+smoothstep(.877,1.,fract(drift));
          yaw=(gait.w==4.?.083:gait.w==12.?.517:.282)*sin(choice*4.141+gait.x)+.039*sin(idle*.53);
          if(gait.w==8.||gait.w==9.)yaw=0.;
          pitch=.031*sin(idle*1.17)+.038*cos(choice*2.7)+(gait.w==2.?.22:.043);
          if(gait.w==7.){
            pitch+=.298;
            yaw-=.883;
          }
          if(gait.w==6.){
            // From the seat, look up from the folded hands to the road.
            float listen=smoothstep(-.58,.44,sin(idle*.251));
            pitch+=.31-.371*listen;
            yaw+=.435*listen;
          }
          if(attention.w<0.){
            yaw=attention.x+.016*sin(idle*.534);
            pitch=attention.y+.014*cos(idle*.792);
          }else if(attention.w>.5){
            float inspect=gait.w==2.?.245:gait.w==1.||gait.w==5.?.19:0.;
            inspect*=smoothstep(.19,.89,sin(idle*.678+gait.x))*(1.-attention.z);
            yaw=attention.x*.905+sin(idle*.849)*.053;
            pitch=attention.y*.917+attention.w-1.+.027*sin(idle*1.224)+inspect;
            if(attention.z>0.&&lips.x!=0.){
              // The lips part for a syllable and seal between words.
              // Bring the chin down and back about the hinge at the ear.
              float beat=idle*13.73+1.12*sin(idle*3.79);
              float word=smoothstep(-.86,-.19,sin(idle*4.32+1.41));
              float open=word*smoothstep(-.78,.79,sin(beat)+.19*sin(idle*19.81));
              float shift=unit*lips.x*attention.z*.0081*open;
              local.y+=shift;
              local.z+=shift*.188;
            }
          }
          if(pigment.w==1.75){
            // Let the fabric turn with the hair down to the jaw. Ease
            // the rotation out between the jaw and the shoulder seam.
            float free=smoothstep(-.032,.095,h);
            pitch*=free;
            yaw*=free;
            local.x+=(1.-free)*.005*sin(idle+6.9*local.z);
            local.z-=(1.-free)*.008*(.5+.5*cos(idle*.82+5.1*local.x));
          }
        }else if(part==7.){
          // The moving knee carries the cloth. Advance each half of
          // long skirts independently, with some overlap across the pleats.
          float size=wearerScale(part);
          if(gait.z>0.&&position.y<(hipY+.04)*size){
            vec3 rest=position/size;
            float fall=max(0.,.92-rest.y);
            float shift=fall*stride;
            float h=rest.y+.031*abs(shift)-.039*stride*stride/size;
            float clothTravel=skirt(h,rest.x,rest.z,phase,stride,false);
            local.z+=size*clothTravel;
            local.y+=size*(.031*abs(shift)+.049*abs(clothTravel));
            local.x+=.017*size*fall*sin(idle+rest.z*8.);
            objectNormal.y+=objectNormal.z*clothTravel*.92;
          }
        }else if(part==${swordPart}.){
          pitch=.049*stride+.017*gait.z*cos(phase);
          yaw=.042*stride;
          bob=.006*sin(idle)-.039*stride*stride;
        }else if(part==4.) {
          pitch=lifeTime*(-2.-gait.w)/.55;
        }else if(part==5.) {
          roll=side*.58*sin(lifeTime*8.6+gait.x);
        }else if(part==11.) {
          float hem=smoothstep(.1,1.24,-local.y);
          local.z+=hem*(.024*sin(idle*1.38+local.y*3.1+local.x*4.)-.105*gait.z);
          if(gait.z>0.&&position.y<hipY+.04)
            local.z+=skirt(position.y-.039*stride*stride,position.x,position.z,phase,stride,true);
          local.x+=hem*(.018*sin(idle*.92+local.y*1.8)+.04*stride);
        }else if(part==8.) {
          roll=sin(idle)*.14*smoothstep(.03,.35,-local.y);
        }
        if(gait.w==6.){
          // The seated body yields above the waist, leaving both boots
          // and the contact with the seat immobile.
          float back=smoothstep(.69,1.165,position.y);
          local.z+=back*(.019-.018*sin(idle*.63)+.029*attention.z);
          local.x+=back*.012*cos(idle*.4);
          bob=back*.005*sin(idle);
        }else if(part>=12.&&part<=17.) {
          // Keep both hands close to the reins. The rider follows the
          // gait from the saddle and the driver absorbs the axle bounce.
          float riding=part==16.?1.:1.-step(13.5,part);
          float weight=smoothstep(.92,2.24,position.y);
          // Fade the rider's hand motion to zero along each rein.
          if(part==16.)weight*=1.-smoothstep(.47,1.302,position.z);
          if(part==17.)weight*=1.-smoothstep(-.107,2.902,position.z);
          float seatTime=phase*(.5+.5*riding);
          bob=(.009+.023*riding)*weight*sin(seatTime*2.);
          local.x+=weight*(.012*sin(seatTime)+.006*sin(idle*.71));
          local.z+=weight*(.012*cos(2.*seatTime)+(.014+.045*smoothstep(1.63,2.24,position.y))*riding);
        }
        if(gait.w<0.&&(part==0.||part==16.||part==17.)){
          // The mount carries the bit, bridle and forward end of both
          // reins. Transfer the head nod to the same points on them.
          float front=gait.w<=-2.?1.6:0.;
          float neck=smoothstep(.49,1.032,position.z-front)*smoothstep(1.045,1.533,position.y);
          float nod=neck*(.013*sin(idle*.89)+.036*gait.z*sin(2.*phase+.17));
          vec2 lever=position.yz-vec2(1.283,front+.419);
          local.yz+=turn(nod)*lever-lever;
          objectNormal.yz=turn(nod)*objectNormal.yz;
          local.x+=neck*.012*sin(1.17*idle);
        }
        vec3 bindNormal=objectNormal;
        mat2 rx=turn(pitch), ry=turn(yaw), rz=turn(roll);
        local.yz=rx*local.yz; local.xz=ry*local.xz; local.xy=rz*local.xy;
        objectNormal.yz=rx*objectNormal.yz; objectNormal.xz=ry*objectNormal.xz; objectNormal.xy=rz*objectNormal.xy;
        if((part>=2.&&part<=3.)||part==7.||(part>=9.&&part<12.)||carried){
          float size=wearerScale(part);
          bob=size*(.006*sin(idle)-.039*stride*stride);
          // Carry the shoulders (and the arms attached to them) over
          // the planted foot. Let the chest turn against the leading leg.
          float upper=part==7.||part==11.?smoothstep(.74,1.39,position.y/size):1.;
          float lean=upper*size*(gait.z>0.?1.:1.-step(3.5,gait.w));
          if(gait.w==14.){
            // Hinge at the hips to balance the frame and the rolls.
            mat2 forward=turn(.094+.012*cos(phase*2.));
            vec2 hip=vec2(hipY,0.);
            local.yz=hip+forward*(local.yz+joint.yz-hip)-joint.yz;
            objectNormal.yz=forward*objectNormal.yz;
          }
          if(gait.z>0.&&part!=3.){
            mat2 twist=turn(.081*upper*stride);
            local.xz=twist*(local.xz+joint.xz)-joint.xz;
            objectNormal.xz=twist*objectNormal.xz;
          }
          local.x+=lean*(.011*sin(idle*.914)+.019*gait.z*cos(phase));
          local.z+=lean*(.008*cos(idle*.742)+.023*gait.z);
        }
        if(carried){
          // Both ends of the bar turn with the knuckles. The bail below
          // it pivots towards the vertical and the load trails the step.
          float sway=gait.w==10.?${lampArm.sway}:.04;
          mat2 lag=turn(sway*sin(idle*.721-.7));
          vec3 load=position-grip;
          float tie=1.-smoothstep(.021,.116,-load.y);
          vec3 handle=load,barNormal=unposed;
          handle.xz=ry*handle.xz;
          handle.xy=rz*handle.xy;
          barNormal.xz=ry*barNormal.xz;
          barNormal.xy=rz*barNormal.xy;
          if(gait.z>0.){
            mat2 twist=turn(.081*stride);
            handle.xz=twist*handle.xz;
            barNormal.xz=twist*barNormal.xz;
          }
          load.yz=lag*load.yz;
          local+=mix(load,handle,tie);
          objectNormal=unposed;
          objectNormal.yz=lag*objectNormal.yz;
          objectNormal=normalize(mix(objectNormal,barNormal,tie));
        }
        // The clay stays on its board in metre units even for differently
        // sized workers. Let the elbow absorb the reach. The fingers can
        // slide along the circumference but cannot pass through the jar.
        if(part==9. && gait.w==2. && position.z>.21){
          const float centre=${clay.depth+clay.setback};
          float anchor=smoothstep(.21,.455,position.z);
          float size=length(instanceMatrix[1].xyz);
          mat2 grip=turn(.094*sin(idle*1.29+side));
          vec3 point=position;
          point.xz=grip*(point.xz-vec2(0.,centre))+vec2(0.,centre);
          local=mix(local,point/size-joint.xyz,anchor);
          bindNormal.xz=grip*bindNormal.xz;
          objectNormal=mix(objectNormal,bindNormal,anchor);
          bob*=1.-anchor;
        }
        ${drawWaterGLSL}
        ${playGLSL}`;
