// The customers: how their hair starts, what they say, what they mean, and how to tell if you got it.
import {lerp,ss,clamp} from './common.js';
export const HAIR={
 mina:{type:'straight',color:0x17141a,brow:0x17141a,seed:3,len:(a,y,r)=>Math.abs(a)<.75?.165+.02*r():.23+.02*r()+.05*ss(.9,.2,y)*0,flow:(q,n,a,Y)=>Y<1.02&&Math.abs(a)<.8&&Y>.55?[n.x*.7,-.45,1.1]:null},
 theo:{type:'wavy',color:0x5a3018,color2:0x7a4522,mix:.4,seed:5,len:(a,y,r)=>.27+.04*r()-.05*ss(.6,1,y)*0},
 zuri:{type:'coily',color:0x17100e,seed:7,len:(a,y,r)=>.20+.03*r(),flow:(q,n)=>[n.x,n.y+.12,n.z]},
};
