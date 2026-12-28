// All sound in the game: music, the living city, feet, little effects and spoken lines. WebAudio only, no library.
//
// Music is written below as notes (SCORE) and played by small recorded or computed instrument notes in audio/fx/.
// Each few bars are mixed ahead of time by the browser on its own thread (OfflineAudioContext), with room echo,
// so while the game runs a whole band costs only one or two playing sounds.
//
// Nothing can sound forever: every one-shot has an end, loops stop when they are not needed, and everything
// pauses when the page is hidden. At most MAXV sounds play at once.
import {S,save} from './save.js';

const ROOT=new URL('../',import.meta.url),FXDIR=new URL('audio/fx/',ROOT);
const AC=window.AudioContext||window.webkitAudioContext,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
const MAXV=24,R=Math.random,clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,lerp=(a,b,t)=>a+(b-a)*t;
const rng=(s=1)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};

/* ------------------------------------------------------------------ the score ------------------------------------------------------------------
 Melody: note/beats, "-" is a rest, "^" in front adds a quick grace note from just below, bars are split by "|".
 Chords: one or two per bar, "." repeats the last one. S = sections, forms = the orders they can be played in.
 parts: how each instrument plays along. L 0 = always there, L 1 = joins in when you run or work.                                            */
export const SCORE={
 morning:{title:'Shutters Up',dbl:{i:'glock',g:.13,up:12},bpm:98,beats:4,swing:.54,
  S:{
   I:{ch:'Cmaj9|D9sus|Cmaj9|D9sus'},
   A:{ch:'Gadd9|Em9|Cmaj9|D9sus|Bm7|Em9|Am9|D13',
    mel:'-/.5 D5/.5 G5/.5 B5/.5 A5/1.5 G5/.5|B5/1 G5/.5 E5/1.5 -/1|-/.5 E5/.5 G5/.5 C6/.5 B5/1 A5/.5 G5/.5|A5/2.5 -/1.5|-/.5 F#5/.5 A5/.5 D6/.5 B5/1 A5/.5 F#5/.5|G5/1.5 F#5/.5 E5/1 -/1|-/.5 C6/.5 B5/.5 G5/.5 E5/1 G5/1|F#5/1 E5/1 D5/1 -/1'},
   A2:{ch:'Gadd9|Em9|Cmaj9|D9sus|Bm7|E7b9|Am9 D13|G69',
    mel:'-/.5 D5/.5 G5/.5 B5/.5 A5/1.5 G5/.5|B5/1 G5/.5 E5/1.5 -/1|-/.5 E5/.5 G5/.5 C6/.5 B5/1 A5/.5 G5/.5|A5/2.5 -/1.5|-/.5 F#5/.5 A5/.5 D6/.5 E6/1.5 D6/.5|B5/1 G#5/.5 B5/1.5 -/1|-/.5 C6/.5 B5/.5 A5/.5 F#5/.5 A5/.5 C6/.5 B5/.5|G5/3 -/1'},
   B:{ch:'Cmaj9|Bm7|Am9|Gmaj9|F#m7b5 B7b9|Em9 A13|Am9|D9sus',
    mel:'E5/2 D5/1 B4/1|D5/1.5 F#5/.5 A5/2|G5/2 E5/1 C5/1|B4/1.5 D5/.5 F#5/2|E5/1 C5/1 D#5/1 F#5/1|G5/1.5 F#5/.5 C#5/1 B4/1|C5/.5 E5/.5 G5/.5 B5/.5 A5/2|G5/1 A5/1 -/.5 D5/.5 E5/.5 F#5/.5'},
   V:{ch:'Cmaj9|Bm7|Cmaj9|D9sus'},
   O:{ch:'Cmaj9|D9sus|G69|G69',mel:'-/.5 E5/.5 G5/.5 C6/.5 B5/1 A5/.5 G5/.5|A5/1 F#5/1 E5/1 D5/1|G5/4|-/4',end:1}},
  forms:['I A A2 B A2 O','I A B V A2 O','V A2 B A O'],
  lead:{A:['flute','clar','flute'],A2:['flute','vibes','clar'],B:['clar','flute','piano'],O:['flute','vibes']},
  parts:[{p:'broken',i:'piano',g:.62,pan:-.22,lo:54,hi:71},{p:'bass2',i:'bass',g:.8},{p:'arpup',i:'harp',g:.34,pan:.38,in:'B V O A2'},{p:'guide',i:'strings',g:.2,pan:.15,in:'B A2 O'},
   {p:'shaker',i:'drums',g:.10,in:'A A2 B'},{p:'brushpop',i:'drums',g:.30,L:1},{p:'off8',i:'pizz',g:.42,pan:.3,L:1,lo:60,hi:77},{p:'shaker16',i:'drums',g:.13,L:1},{p:'kick4',i:'drums',g:.38,L:1}]},

 afternoon:{title:'Cobblestone Stroll',dbl:{i:'glock',g:.11,up:12},bpm:112,beats:4,swing:.64,
  S:{
   I:{ch:'Gm9|C13|F69|D7b9'},
   A:{ch:'F69|F#dim7|Gm9|C9|Am7|D7b9|Gm9 C13|F69 C9',
    mel:'-/.5 D5/.5 C5/.5 F5/1 A5/.5 G5/.5 F5/.5|A5/1 D#5/.5 F#5/1 -/1.5|-/.5 F5/.5 D5/.5 G5/1 Bb5/.5 A5/.5 G5/.5|E5/1.5 D5/.5 C5/1 -/1|^E5/.5 G5/.5 -/.5 C6/1 B5/.5 C6/.5 A5/.5|F#5/1.5 Eb5/.5 D5/1 -/1|-/.5 Bb4/.5 D5/.5 F5/.5 E5/.5 A5/.5 G5/.5 E5/.5|F5/1 -/.5 C5/.5 F5/.5 -/1.5'},
   A2:{ch:'F69|F#dim7|Gm9|C9|Am7|D7b9|Gm9 C13|F69',
    mel:'-/.5 D5/.5 C5/.5 F5/1 A5/.5 G5/.5 F5/.5|A5/1 D#5/.5 F#5/1 -/1.5|-/.5 F5/.5 D5/.5 G5/1 Bb5/.5 A5/.5 G5/.5|E5/1.5 D5/.5 C5/1 -/1|-/.5 C6/.5 A5/.5 E5/1 G5/.5 A5/.5 C6/.5|A5/1 F#5/.5 C6/1 D6/.5 -/1|-/.5 Bb5/.5 A5/.5 F5/.5 E5/.5 D5/.5 E5/.5 G5/.5|F5/2 -/.5 A5/.5 F5/.5 -/.5'},
   B:{ch:'Bbmaj9|Bdim7|Am7|D7b9|G9|G9|Gm9|C13',
    mel:'D5/1.5 F5/.5 A5/1 C6/1|^Ab5/1.5 F5/.5 D5/2|C5/.5 E5/.5 A5/1 -/.5 C6/1 A5/.5|C6/1 A5/.5 F#5/1.5 -/1|B4/.5 D5/.5 F5/1 A5/1.5 G5/.5|F5/.5 D5/.5 B4/1 -/2|Bb4/.5 D5/.5 F5/.5 A5/1.5 G5/1|E5/.5 G5/.5 A5/.5 G5/.5 E5/.5 C5/.5 -/1'},
   V:{ch:'Gm9|C13|Am7|D7b9'},
   O:{ch:'Gm9|C13|F69|F69',mel:'-/.5 Bb5/.5 A5/.5 F5/.5 D5/1 F5/1|E5/.5 G5/.5 A5/.5 G5/.5 E5/1 C5/1|F5/1 -/.5 C5/.5 F5/.5 -/1.5|-/4',end:1}},
  forms:['I A A2 B A2 O','I A B A2 V A2 O','V A2 B V A A2 O'],
  lead:{A:['clar','piano','clar'],A2:['clar','vibes','flute'],B:['flute','piano','vibes'],O:['clar','piano']},
  parts:[{p:'charleston',i:'piano',g:.5,pan:-.25,lo:54,hi:70},{p:'bass2',i:'bass',g:.85,in:'I A A2 V O'},{p:'walk',i:'bass',g:.8,in:'B'},{p:'brushjazz',i:'drums',g:.34,pan:.08},{p:'guide',i:'strings',g:.13,pan:.2,in:'B'},
   {p:'offpizz',i:'pizz',g:.42,pan:.34,in:'A V',lo:60,hi:76},{p:'offpizz',i:'pizz',g:.36,pan:.34,L:1,in:'A2 B O I',lo:60,hi:76},{p:'ridejazz',i:'drums',g:.24,L:1,pan:-.15},{p:'claps24',i:'drums',g:.17,L:1},{p:'marim',i:'marimba',g:.3,L:1,pan:-.4,lo:65,hi:82}]},

 golden:{title:'Honey on the Windows',bpm:132,beats:3,swing:.58,
  S:{
   I:{ch:'Ebmaj9|.|Abmaj9|.'},
   A:{ch:'Ebmaj9|.|Abmaj7#11|.|Gm7|C7b9|Fm9|Bb13|Ebmaj9|Db9#11|Abmaj9|Abm6|Gm7|Cm9|Fm9|Bb9sus',
    mel:'Bb4/1 F5/2|G5/1 D5/2|C5/1 D5/.5 Eb5/.5 G5/1|D5/3|D5/1 F5/2|E5/1 Db5/2|G5/1 Ab5/.5 G5/.5 C5/1|D5/2 G4/1|Bb4/1 F5/2|Ab5/1 G5/2|C6/1 Bb5/.5 G5/.5 Eb5/1|F5/3|D5/1 F5/1 Bb5/1|Bb5/1 G5/.5 Eb5/.5 D5/1|C5/1 Eb5/1 G5/1|F5/3'},
   A2:{ch:'Ebmaj9|.|Abmaj7#11|.|Gm7|C7b9|Fm9|Bb13|Ebmaj9|Db9#11|Abmaj9|Abm6|Gm7|C7b9|Fm9 Bb13|Eb69',
    mel:'Bb4/1 F5/2|G5/1 D5/2|C5/1 D5/.5 Eb5/.5 G5/1|D5/3|D5/1 F5/2|E5/1 Db5/2|G5/1 Ab5/.5 G5/.5 C5/1|D5/2 G4/1|Bb4/1 F5/2|Ab5/1 G5/2|C6/1 Bb5/.5 G5/.5 Eb5/1|F5/3|D5/1 F5/1 Bb5/1|G5/1 E5/.5 G5/.5 Db5/1|Ab5/1 G5/1 D5/1|Eb5/3'},
   B:{ch:'Am7b5|D7b9|Gm9|C13|Fm9|Bb13|Ebmaj9|Bb9sus',
    mel:'C5/1.5 D5/.5 Eb5/1|F#5/2 Eb5/1|D5/1 Bb4/1 A4/1|E5/2 A4/1|Ab5/1.5 G5/.5 Eb5/1|D5/2 C5/1|F5/1 G5/1 D5/1|Eb5/1 F5/2'},
   V:{ch:'Ebmaj9|.|Abmaj9|.|Gm7|Cm9|Fm9|Bb9sus'},
   O:{ch:'Fm9|Bb13|Eb69|.|.|.',mel:'Ab5/1 G5/1 C5/1|D5/2 F5/1|Eb5/3|-/3|-/3|-/3',end:1}},
  forms:['I A B A2 O','I A V B A2 O','V A2 B A2 O'],
  lead:{A:['vibes','flute','piano'],A2:['flute','clar','vibes'],B:['clar','flute','trump'],O:['vibes','flute']},
  parts:[{p:'waltz',i:'piano',g:.66,pan:-.22,lo:53,hi:70},{p:'bass3',i:'bass',g:.8},{p:'brushwaltz',i:'drums',g:.38,pan:.08},{p:'pad',i:'strings',g:.22,pan:.1,lo:55,hi:74,in:'I B A2 V O'},{p:'arpup',i:'harp',g:.26,pan:.4,in:'V O I'},
   {p:'ridewaltz',i:'drums',g:.24,L:1,pan:-.15},{p:'walk3',i:'pizz',g:.36,L:1,pan:.32},{p:'waltzbell',i:'glock',g:.12,L:1,pan:-.4}]},

 night:{title:'Lamplight, Low Tide',bpm:66,beats:4,swing:.6,
  S:{
   I:{ch:'Cm9|Fm9|Cm9|G7b9'},
   A:{ch:'Cm9|Fm9|Bb13|Ebmaj9|Abmaj9|Dm7b5 G7b9|Cm9|G7b9',
    mel:'-/1 G4/.5 C5/.5 D5/1 Eb5/1|G5/1.5 Eb5/.5 C5/2|-/1 F5/.5 Eb5/.5 D5/1 G4/1|Bb4/3 -/1|-/1 C5/.5 Eb5/.5 G5/1 F5/.5 Eb5/.5|F5/1 D5/1 B4/1.5 Ab4/.5|G4/1 Eb5/.5 D5/2.5|-/4'},
   A2:{ch:'Cm9|Fm9|Bb13|Ebmaj9|Abmaj9|Dm7b5 G7b9|Cm9|Cm69',
    mel:'-/1 G4/.5 C5/.5 D5/1 Eb5/1|G5/1.5 Eb5/.5 C5/2|-/1 F5/.5 Eb5/.5 D5/1 G4/1|Bb4/3 -/1|-/1 C5/.5 Eb5/.5 G5/1 Bb5/.5 G5/.5|F5/1 Ab5/.5 F5/.5 D5/1 B4/1|C5/3.5 -/.5|-/4'},
   B:{ch:'Abmaj9|Gm7|Fm9|Ebmaj9|Abmaj9|Gm7 C7b9|Fm9|G9sus G7b9',
    mel:'Eb5/1.5 C5/.5 Bb4/2|D5/1.5 Bb4/.5 G4/2|-/1 Ab4/.5 C5/.5 Eb5/1 G5/1|F5/1 D5/1 Bb4/2|C5/.5 Eb5/.5 G5/3|F5/1 D5/1 E5/1 Db5/1|C5/2 Ab4/1 C5/1|C5/2 B4/2'},
   O:{ch:'Abmaj9|G7b9|Cm69|.',mel:'-/1 C5/.5 Eb5/.5 D5/1 C5/1|B4/3 -/1|C5/4|-/4',end:1}},
  forms:['I A B A2 O','I A2 O','A B A2 O'],
  lead:{A:['trump','vibes','clar'],A2:['trump','piano','trump'],B:['piano','clar','vibes'],O:['vibes','trump']},
  parts:[{p:'ballad',i:'piano',g:.8,pan:-.18,lo:52,hi:70},{p:'bassbal',i:'bass',g:.8},{p:'brushbal',i:'drums',g:.4,pan:.1},{p:'sparkle',i:'vibes',g:.26,pan:.35,in:'B O I'},{p:'pad',i:'strings',g:.15,pan:0,lo:53,hi:70,in:'B A2 O'},
   {p:'ridebal',i:'drums',g:.2,L:1,pan:-.2},{p:'offpizz',i:'pizz',g:.3,pan:.3,L:1,lo:60,hi:76},{p:'shaker',i:'drums',g:.1,L:1}]},

 cafe:{title:"Sal's Rush",dbl:{i:'glock',g:.12,up:12},bpm:148,beats:4,swing:.64,
  S:{
   I:{ch:'Eb6|Edim7|Bb6 G7|C9 F13'},
   A:{ch:'Bb6|G7|C9|F13|Bb6|Bb9|Eb6 Edim7|F13 Bb6',
    mel:'D5/.5 F5/.5 -/.5 D5/.5 F5/.5 G5/.5 -/1|F5/.5 D5/.5 -/.5 B4/.5 D5/1 -/1|E5/.5 G5/.5 -/.5 E5/.5 G5/.5 Bb5/.5 -/1|A5/.5 G5/.5 F5/.5 Eb5/.5 C5/1 -/1|D5/.5 F5/.5 -/.5 D5/.5 F5/.5 Bb5/.5 -/1|^Ab5/1 F5/.5 D5/.5 -/.5 Bb4/.5 C5/.5 D5/.5|Eb5/.5 G5/.5 Bb5/1 C#5/.5 E5/.5 G5/1|F5/.5 D5/.5 C5/.5 A4/.5 Bb4/1 -/1'},
   A2:{ch:'Bb6|G7|C9|F13|Bb6|Bb9|Eb6 Edim7|Bb6',
    mel:'D5/.5 F5/.5 -/.5 D5/.5 F5/.5 G5/.5 -/1|F5/.5 D5/.5 -/.5 B4/.5 D5/1 -/1|E5/.5 G5/.5 -/.5 E5/.5 G5/.5 Bb5/.5 -/1|A5/.5 G5/.5 F5/.5 Eb5/.5 C5/1 -/1|F5/.5 Bb5/.5 -/.5 F5/.5 Bb5/.5 D6/.5 -/1|^C6/1 Ab5/.5 F5/.5 -/.5 D5/.5 F5/.5 Ab5/.5|G5/.5 Bb5/.5 Eb6/1 C#6/.5 Bb5/.5 G5/.5 E5/.5|F5/.5 G5/.5 F5/.5 D5/.5 Bb4/1 -/1'},
   B:{ch:'D9|.|G9|.|C9|.|F13|.',
    mel:'F#5/1 A5/.5 F#5/.5 C5/2|-/.5 C5/.5 D5/.5 F#5/.5 A5/1 -/1|F5/1 G5/.5 F5/.5 B4/2|-/.5 B4/.5 D5/.5 F5/.5 G5/1 -/1|E5/1 G5/.5 E5/.5 Bb4/2|-/.5 Bb4/.5 C5/.5 E5/.5 G5/1 -/1|Eb5/.5 F5/.5 G5/.5 A5/.5 C6/1 A5/1|F5/.5 -/.5 F5/.5 -/.5 F5/1 -/1'},
   V:{ch:'Bb6 G7|C9 F13|Bb6 G7|C9 F13'},
   O:{ch:'Eb6 Edim7|Bb6 G7|C9 F13|Bb6',mel:'Eb5/.5 G5/.5 Bb5/1 C#5/.5 E5/.5 G5/1|F5/1 D5/1 B4/.5 D5/.5 F5/1|E5/.5 D5/.5 E5/.5 G5/.5 A5/.5 G5/.5 F5/.5 A4/.5|Bb4/.5 -/1 F5/.5 Bb5/.5 -/1.5',end:1}},
  forms:['I A A2 B A2 V A B A2 O','I A B A2 V A2 B A2 O'],
  lead:{A:['clar','piano','clar'],A2:['clar','vibes','flute'],B:['piano','clar','trump'],O:['clar']},
  parts:[{p:'stride',i:'piano',g:.55,pan:-.25,lo:55,hi:70},{p:'bass2',i:'bass',g:.9,in:'I A A2 V O'},{p:'walk',i:'bass',g:.8,in:'B'},{p:'brushtrain',i:'drums',g:.28,pan:.08},{p:'blocks',i:'drums',g:.14,pan:.35,in:'A V'},
   {p:'offpizz',i:'pizz',g:.42,pan:.34,L:1,lo:62,hi:78},{p:'claps24',i:'drums',g:.2,L:1},{p:'marim',i:'marimba',g:.34,L:1,pan:-.4,lo:65,hi:82},{p:'tamb',i:'drums',g:.14,L:1}]},

 pier:{title:'Wide Water',bpm:82,beats:4,swing:.5,
  S:{
   I:{ch:'Dadd9|.|G69|.'},
   A:{ch:'Dadd9|.|G69|.|Bm7|A9sus|Gmaj9|A9sus',
    mel:'-/1 A4/1 E5/1 D5/1|F#5/3 E5/1|D5/1.5 E5/.5 B4/2|A4/3 -/1|-/1 D5/1 F#5/1 A5/1|G5/1.5 E5/.5 D5/2|F#5/1 D5/1 B4/1 D5/1|E5/3 -/1'},
   A2:{ch:'Dadd9|.|G69|.|Bm7|A9sus|Gmaj9 A9sus|Dadd9',
    mel:'-/1 A4/1 E5/1 D5/1|F#5/3 E5/1|D5/1.5 E5/.5 B4/2|A4/3 -/1|-/1 D5/1 F#5/1 A5/1|B5/1.5 A5/.5 E5/2|A5/1 F#5/1 D5/1 E5/1|D5/3 -/1'},
   B:{ch:'Em9|F#m7|Gmaj9|A9sus|Bm9|E13|Gmaj9|A9sus',
    mel:'G5/2 F#5/1 B4/1|A5/2 E5/1 C#5/1|B5/1.5 A5/.5 F#5/2|E5/1 A5/1 B5/2|D6/2 C#6/1 A5/1|G#5/2 F#5/1 E5/1|F#5/1.5 D5/.5 A4/2|B4/1 D5/1 E5/2'},
   V:{ch:'Gmaj9|.|Dadd9|.'},
   O:{ch:'Gmaj9|A9sus|Dadd9|.',mel:'A5/1 F#5/1 D5/1 E5/1|E5/2 D5/1 A4/1|D5/4|-/4',end:1}},
  forms:['I A A2 B A2 O','I A V B A2 O','V A2 B V A2 O'],
  lead:{A:['flute','clar','flute'],A2:['clar','flute','flute'],B:['flute','strings','clar'],O:['flute']},
  parts:[{p:'arpwide',i:'harp',g:.5,pan:-.3},{p:'pad',i:'strings',g:.3,pan:.1,lo:54,hi:74},{p:'basslong',i:'bass',g:.75},{p:'kal',i:'kalimba',g:.3,pan:.4,in:'A2 B V O',lo:66,hi:81},{p:'sparkle',i:'piano',g:.32,pan:.2,in:'A B V',up:1},
   {p:'shaker16',i:'drums',g:.14,L:1},{p:'kick4',i:'drums',g:.42,L:1},{p:'off8',i:'marimba',g:.34,L:1,pan:-.35,lo:62,hi:78},{p:'brushpop',i:'drums',g:.24,L:1}]},

 morning2:{title:'First Bagel of the Day',bpm:92,beats:4,swing:.65,dbl:{i:'glock',g:.12,up:12},
  S:{
   I:{ch:'Fmaj9|G9sus|Fmaj9|G9sus'},
   A:{ch:'C69|Am7|Fmaj9|G9sus|Em7|A7b9|Dm9|G13',
    mel:'G4/.5 C5/.5 E5/1 D5/.5 C5/.5 E5/1|A4/.5 C5/.5 E5/1.5 -/.5 D5/.5 C5/.5|A4/.5 C5/.5 F5/1 E5/.5 C5/.5 G5/1|F5/1 D5/1.5 -/1.5|G5/1 E5/.5 B4/.5 D5/1 B4/1|^C#5/.5 E5/.5 G5/1 F5/.5 E5/.5 C#5/1|D5/.5 F5/.5 A5/1.5 G5/.5 F5/.5 D5/.5|E5/1 D5/1 B4/1 -/1'},
   A2:{ch:'C69|Am7|Fmaj9|G9sus|Em7|A7b9|Dm9 G13|C69',
    mel:'G4/.5 C5/.5 E5/1 D5/.5 C5/.5 E5/1|A4/.5 C5/.5 E5/1.5 -/.5 G5/.5 E5/.5|A5/.5 G5/.5 F5/1 E5/.5 C5/.5 G5/1|F5/1 D5/1.5 -/1.5|G5/1 B5/.5 G5/.5 E5/1 D5/1|^C#5/.5 E5/.5 G5/1 Bb5/.5 G5/.5 E5/1|D5/.5 F5/.5 A5/.5 F5/.5 E5/.5 D5/.5 B4/1|C5/2.5 -/1.5'},
   B:{ch:'Fmaj9|F#dim7|C69|A7b9|Dm9|G13|Em7 A7b9|Dm9 G13',
    mel:'A5/1.5 G5/.5 E5/1 C5/1|A5/1.5 F#5/.5 D#5/2|E5/.5 G5/.5 C6/1 A5/.5 G5/.5 E5/1|G5/1 E5/1 C#5/2|F5/1.5 A5/.5 C6/2|B5/1 A5/.5 E5/.5 F5/2|G5/1 D5/1 E5/1 C#5/1|D5/1 F5/1 B4/1 D5/1'},
   V:{ch:'Fmaj9|Em7|Dm9|G9sus'},
   O:{ch:'Fmaj9|G9sus|C69|.',mel:'A5/.5 G5/.5 F5/1 E5/.5 C5/.5 G5/1|F5/1 D5/1 B4/1 D5/1|C5/3 -/1|-/4',end:1}},
  forms:['I A A2 B A2 O','I A B V A2 O','V A2 B A O'],
  lead:{A:['clar','marimba','flute'],A2:['flute','clar','vibes'],B:['piano','flute','clar'],O:['clar','vibes']},
  parts:[{p:'broken',i:'harp',g:.5,pan:-.3,lo:55,hi:72},{p:'bass2',i:'bass',g:.85},{p:'charleston',i:'piano',g:.42,pan:.2,lo:53,hi:69,in:'A2 B V'},{p:'offpizz',i:'pizz',g:.4,pan:.34,in:'A A2 O',lo:60,hi:76},{p:'brushjazz',i:'drums',g:.24,pan:.08},{p:'guide',i:'strings',g:.16,pan:.1,in:'B V'},
   {p:'marim',i:'marimba',g:.34,L:1,pan:-.4,lo:65,hi:82},{p:'claps24',i:'drums',g:.15,L:1},{p:'ridejazz',i:'drums',g:.22,L:1,pan:-.15},{p:'kick4',i:'drums',g:.3,L:1}]},

 afternoon2:{title:'Pigeons at Noon',bpm:124,beats:4,swing:.5,
  S:{
   I:{ch:'Em9|A13|Em9|A13'},
   A:{ch:'Dmaj9|B7b9|Em9|A13|F#m7|B7b9|Em9 A13|D69',
    mel:'F#5/1.5 C#6/1 A5/1 F#5/.5|B5/1 A5/.5 F#5/.5 D#5/1.5 -/.5|E5/.5 G5/.5 B5/1.5 F#5/1 G5/.5|F#5/2.5 -/1.5|A5/1 C#6/.5 E6/1 C#6/.5 A5/1|C6/1 A5/.5 F#5/1.5 -/1|G5/.5 B5/.5 A5/.5 G5/.5 F#5/.5 E5/.5 C#5/1|D5/2 -/2'},
   A2:{ch:'Dmaj9|B7b9|Em9|A13|F#m7|B7b9|Em9 A13|D69',
    mel:'F#5/1.5 C#6/1 A5/1 F#5/.5|B5/1 A5/.5 F#5/.5 D#5/1.5 -/.5|E5/.5 G5/.5 B5/1.5 D6/1 B5/.5|C#6/2 A5/.5 F#5/.5 -/1|E6/1 C#6/.5 A5/1 F#5/.5 A5/1|C6/1 B5/.5 A5/.5 F#5/1 D#5/1|E5/.5 G5/.5 B5/.5 G5/.5 F#5/.5 G5/.5 E5/1|D5/2.5 -/1.5'},
   B:{ch:'Gmaj9|C9|F#m7|B7b9|Em9|Gm6|F#m7 B7b9|Em9 A13',
    mel:'D5/1 F#5/1 A5/1 B5/1|Bb5/1.5 G5/.5 E5/2|A5/1 C#6/1 E5/1.5 F#5/.5|D#5/.5 F#5/.5 A5/.5 C6/1.5 -/1|B5/1.5 G5/.5 E5/1 F#5/1|G5/1 Bb5/1 E5/2|F#5/1 A5/1 D#5/1 F#5/1|G5/.5 F#5/.5 E5/.5 B4/.5 C#5/1 -/1'},
   V:{ch:'Gmaj9|F#m7|Em9|A13'},
   O:{ch:'Gmaj9|A13|D69|.',mel:'B5/1.5 F#5/.5 A5/1 D5/1|E5/1 G5/1 B4/1 C#5/1|D5/3 -/1|-/4',end:1}},
  forms:['I A A2 B A2 O','I A B V A2 B A2 O','V A2 B A O'],
  lead:{A:['flute','clar','flute'],A2:['vibes','flute','trump'],B:['clar','piano','flute'],O:['flute','vibes']},
  parts:[{p:'bossa',i:'piano',g:.5,pan:-.25,lo:54,hi:71},{p:'bassbossa',i:'bass',g:.85},{p:'rimclave',i:'drums',g:.2,pan:.25},{p:'shaker',i:'drums',g:.15,pan:-.1},{p:'arpup',i:'harp',g:.28,pan:.4,in:'I V B O'},{p:'guide',i:'strings',g:.17,pan:.1,in:'A2 B V'},
   {p:'kick4',i:'drums',g:.36,L:1},{p:'shaker16',i:'drums',g:.16,L:1},{p:'marim',i:'marimba',g:.36,L:1,pan:.4,lo:65,hi:82},{p:'brushpop',i:'drums',g:.26,L:1}]},

 golden2:{title:'Last Light on the Bridge',bpm:74,beats:4,swing:.5,
  S:{
   I:{ch:'Dmaj9|E9sus|Dmaj9|E9sus'},
   A:{ch:'Amaj9|F#m9|Dmaj9|E9sus|C#m7|F#m9|Bm9|E9sus',
    mel:'-/.5 E5/.5 A5/1 G#5/1 E5/1|C#5/2 E5/.5 G#5/1.5|F#5/1.5 E5/.5 C#5/1 A4/1|B4/3 -/1|-/.5 E5/.5 G#5/1 B5/1 G#5/1|A5/1.5 B5/.5 G#5/1 E5/1|D5/1 F#5/1 A5/1 C#6/1|B5/3 -/1'},
   A2:{ch:'Amaj9|F#m9|Dmaj9|E9sus|C#m7|F#m9|Bm9 E9sus|A69',
    mel:'-/.5 E5/.5 A5/1 G#5/1 E5/1|C#5/2 E5/.5 G#5/1.5|F#5/1.5 E5/.5 C#5/1 A4/1|B4/3 -/1|-/.5 E5/.5 G#5/1 B5/1 E6/1|C#6/1.5 A5/.5 G#5/1 E5/1|D5/.5 F#5/.5 A5/1 B5/1 F#5/1|A5/3 -/1'},
   B:{ch:'Dmaj9|E9|C#m7|F#m9|Dmaj9|Dm6|Amaj9|E9sus',
    mel:'F#5/1 A5/1 C#6/2|B5/1.5 G#5/.5 F#5/2|E5/1 G#5/1 B5/1.5 A5/.5|G#5/1 F#5/.5 E5/.5 C#5/2|D5/1 F#5/1 C#6/1 A5/1|B5/1.5 A5/.5 F5/2|E5/1 G#5/1 C#6/1.5 B5/.5|A5/1 F#5/1 B4/2'},
   O:{ch:'Dmaj9|E9sus|A69|.',mel:'F#5/1 C#6/1 A5/1 E5/1|B5/2 F#5/1 A5/1|A5/3 -/1|-/4',end:1}},
  forms:['I A B A2 O','I A A2 B A2 O','A B A2 O'],
  lead:{A:['clar','flute','piano'],A2:['flute','trump','flute'],B:['strings','flute','clar'],O:['flute','piano']},
  parts:[{p:'broken',i:'piano',g:.66,pan:-.2,lo:54,hi:72},{p:'pad',i:'strings',g:.26,pan:.1,lo:54,hi:74},{p:'basslong',i:'bass',g:.85},{p:'arpwide',i:'harp',g:.3,pan:.35,in:'A2 B O I'},{p:'sparkle',i:'vibes',g:.24,pan:.3,in:'A B'},{p:'brushbal',i:'drums',g:.22,pan:.1,in:'A2 B'},
   {p:'brushpop',i:'drums',g:.3,L:1},{p:'shaker16',i:'drums',g:.14,L:1},{p:'kick4',i:'drums',g:.38,L:1},{p:'off8',i:'pizz',g:.36,pan:.34,L:1,lo:60,hi:77}]},

 night2:{title:'Fireflies on the Fire Escape',bpm:96,beats:3,swing:.5,
  S:{
   I:{ch:'Fmaj9|Dm9|Bbmaj9|C9sus'},
   A:{ch:'Fmaj9|Dm9|Bbmaj9|C9sus|Am7|Dm9|Gm9|C9sus',
    mel:'A4/1 E5/2|F5/1 E5/1 C5/1|D5/2 F5/1|G5/3|E5/1 C6/2|A5/1 G5/1 F5/1|D5/1 F5/1 A5/1|G5/3'},
   A2:{ch:'Fmaj9|Dm9|Bbmaj9|C9sus|Am7|Dm9|Gm9 C13|F69',
    mel:'A4/1 E5/2|F5/1 E5/1 C5/1|D5/2 F5/1|G5/3|E5/1 C6/2|A5/1 G5/1 F5/1|Bb5/1 A5/1 E5/1|F5/3'},
   B:{ch:'Bbmaj9|Bbm6|Am7|D7b9|Gm9|C13|Fmaj9|C9sus',
    mel:'D5/1 F5/1 A5/1|G5/2 Db5/1|C5/1 E5/1 G5/1|F#5/2 Eb5/1|D5/1 F5/1 Bb5/1|A5/1 G5/1 E5/1|C5/1 E5/1 A5/1|G5/3'},
   O:{ch:'Bbmaj9|C9sus|F69|.|.|.',mel:'D5/1 F5/1 A5/1|G5/2 D5/1|F5/3|-/3|-/3|-/3',end:1}},
  forms:['I A A2 B A2 O','I A B A2 O','I A2 B A A2 O'],
  lead:{A:['vibes','kalimba','flute'],A2:['clar','vibes','vibes'],B:['flute','clar','trump'],O:['vibes']},
  parts:[{p:'waltz',i:'piano',g:.62,pan:-.2,lo:53,hi:69},{p:'bass3',i:'bass',g:.7},{p:'kal',i:'kalimba',g:.26,pan:.4,lo:66,hi:81,in:'A2 B O'},{p:'pad',i:'strings',g:.18,pan:.05,lo:53,hi:71,in:'A2 B O I'},{p:'waltzbell',i:'glock',g:.10,pan:-.4,in:'I B O'},
   {p:'brushwaltz',i:'drums',g:.3,L:1,pan:.08},{p:'walk3',i:'pizz',g:.32,L:1,pan:.32}]},

 pier2:{title:'Sandwiches and Sails',bpm:184,beats:3,swing:.5,
  S:{
   I:{ch:'Dadd9|.|G69|.|Dadd9|.|A9sus|.'},
   A:{ch:'Dadd9|.|A9sus|.|G69|.|A9sus|.|Bm7|.|G69|.|Dadd9|A9sus|Dadd9|.',
    mel:'A4/1 D5/1 F#5/1|A5/2 F#5/1|E5/1 A5/1 B5/1|A5/2 E5/1|D5/1 G5/1 B5/1|D6/2 B5/1|A5/1 G5/1 E5/1|A5/3|D6/2 B5/1|A5/1 F#5/1 D5/1|B4/1 D5/1 G5/1|B5/2 A5/1|F#5/1 A5/1 F#5/1|E5/1 D5/1 B4/1|D5/3|-/3'},
   B:{ch:'G69|.|Dadd9|.|Em9|.|A9sus|.|G69|.|Bm7|.|Em9|A9sus|Dadd9|.',
    mel:'B5/2 D6/1|B5/1 A5/1 G5/1|F#5/2 A5/1|F#5/1 E5/1 D5/1|G5/2 B5/1|A5/1 G5/1 E5/1|A5/3|A4/1 B4/1 D5/1|B5/2 D6/1|E6/1 B5/1 A5/1|D6/2 A5/1|F#5/1 A5/1 B5/1|G5/1 F#5/1 E5/1|B4/1 D5/1 E5/1|D5/3|-/3'},
   V:{ch:'G69|.|A9sus|.|G69|.|A9sus|.'},
   O:{ch:'G69|A9sus|Dadd9|.|.|.',mel:'B5/1 G5/1 A5/1|E5/1 D5/1 E5/1|D5/3|-/3|-/3|-/3',end:1}},
  forms:['I A B A V B A O','I A V A B A O','V A B A B O'],
  lead:{A:['flute','clar','vibes'],B:['clar','flute','flute'],O:['flute']},
  parts:[{p:'arpup',i:'harp',g:.5,pan:-.3},{p:'bass3',i:'bass',g:.8},{p:'pad',i:'strings',g:.2,pan:.1,lo:54,hi:74,in:'B V O'},{p:'oompah',i:'pizz',g:.36,pan:.32,lo:57,hi:73,in:'A B'},{p:'kal',i:'kalimba',g:.24,pan:.42,lo:66,hi:81,in:'B V'},
   {p:'jigshake',i:'drums',g:.2,L:1},{p:'jigdrum',i:'drums',g:.36,L:1},{p:'walk3',i:'marimba',g:.34,L:1,pan:-.38}]},

 cafe2:{title:'Everything With Sesame',bpm:140,beats:4,swing:.64,dbl:{i:'glock',g:.11,up:12},
  S:{
   I:{ch:'Bbmaj9|Bdim7|F69 D9|G9 C13'},
   A:{ch:'F69|D9|G9|C13|F69|D9|G9 C13|F69',
    mel:'A5/.5 -/.5 F5/.5 C6/1 A5/.5 F5/1|F#5/.5 -/.5 D5/.5 A5/1 F#5/.5 C5/1|B4/.5 D5/.5 F5/.5 A5/1 F5/.5 D5/1|E5/1 G5/.5 E5/.5 -/2|A5/.5 -/.5 F5/.5 C6/1 D6/.5 C6/1|F#5/.5 A5/.5 C6/1 A5/.5 F#5/.5 D5/1|F5/.5 D5/.5 B4/.5 D5/.5 E5/.5 G5/.5 A5/.5 E5/.5|F5/1 C5/.5 F5/.5 -/2'},
   B:{ch:'Bbmaj9|Bdim7|F69|D7b9|G9|.|C13|.',
    mel:'D5/.5 F5/.5 Bb5/1 A5/.5 F5/.5 D5/1|D5/.5 F5/.5 ^Ab5/1 F5/1 -/1|C5/.5 F5/.5 A5/1 G5/.5 F5/.5 C5/1|Eb5/.5 F#5/.5 A5/1 C6/1 -/1|B5/1 A5/.5 F5/.5 D5/1 B4/1|D5/.5 F5/.5 A5/1 B5/1 -/1|A5/1 G5/.5 E5/.5 Bb4/1 D5/1|E5/.5 -/.5 E5/.5 -/.5 G5/1 -/1'},
   V:{ch:'F69 D9|G9 C13|F69 D9|G9 C13'},
   O:{ch:'Bbmaj9 Bdim7|F69 D9|G9 C13|F69',mel:'D5/.5 F5/.5 A5/1 Ab5/.5 F5/.5 D5/1|C5/.5 F5/.5 A5/1 F#5/1 D5/1|B4/.5 D5/.5 F5/1 E5/.5 G5/.5 A5/.5 E5/.5|F5/.5 -/1 C5/.5 F5/.5 -/1.5',end:1}},
  forms:['I A A B A V A B A O','I A B A V B A O'],
  lead:{A:['trump','clar','piano','flute'],B:['clar','vibes','trump'],O:['trump','clar']},
  parts:[{p:'stride',i:'piano',g:.55,pan:-.25,lo:55,hi:70},{p:'bass2',i:'bass',g:.9,in:'I A V O'},{p:'walk',i:'bass',g:.85,in:'B'},{p:'brushtrain',i:'drums',g:.28,pan:.08},{p:'blocks',i:'drums',g:.13,pan:.35,in:'B V'},
   {p:'offpizz',i:'pizz',g:.42,pan:.34,L:1,lo:62,hi:78},{p:'claps24',i:'drums',g:.2,L:1},{p:'marim',i:'marimba',g:.34,L:1,pan:-.4,lo:65,hi:82},{p:'tamb',i:'drums',g:.14,L:1}]},

 // Floating on your back in the pool: very slow, no drums.
 drift:{title:'Looking at the Clouds',bpm:66,beats:4,swing:.5,
  S:{
   I:{ch:'Dadd9|G69'},
   A:{ch:'Dmaj9|Gmaj9|Bm9|A9sus|Gmaj9|F#m7|Em9|A9sus',
    mel:'E5/1 A5/3|F#5/1 D5/3|C#5/1 D5/1 F#5/2|E5/3 -/1|B5/3 A5/1|A5/1 E5/2 -/1|G5/1 F#5/1 D5/1 B4/1|E5/3 -/1'},
   A2:{ch:'Dmaj9|Gmaj9|Bm9|A9sus|Gmaj9|F#m7|Em9 A13|D69',
    mel:'E5/1 A5/3|F#5/1 D5/3|C#5/1 D5/1 F#5/2|E5/3 -/1|B5/2 D6/1 B5/1|A5/1 C#6/1 E5/2|G5/1 F#5/1 C#5/1 E5/1|D5/3 -/1'},
   O:{ch:'Gmaj9|A9sus|D69|.',mel:'D5/1 B4/1 A5/2|G5/2 E5/2|D5/4|-/4',end:1}},
  forms:['I A A2 O','I A2 A O'],
  lead:{A:['flute','vibes'],A2:['vibes','clar'],O:['vibes']},
  parts:[{p:'arpwide',i:'harp',g:.46,pan:-.25},{p:'pad',i:'strings',g:.3,pan:.1,lo:54,hi:74},{p:'basslong',i:'bass',g:.7},{p:'sparkle',i:'vibes',g:.2,pan:.35,in:'I A'},{p:'waltzbell',i:'glock',g:.07,pan:-.4,in:'O'}]},

 race:{title:'Catch That Ferry',bpm:164,beats:4,swing:.56,
  S:{
   A:{ch:'Am7|D9|Gmaj9|Em9|Am7|D9|Bm7 E7b9|Am7 D13',
    mel:'E5/.5 G5/.5 A5/.5 C6/1 A5/.5 G5/1|F#5/1.5 A5/.5 -/2|D5/.5 F#5/.5 G5/.5 B5/1 G5/.5 F#5/1|G5/1.5 E5/.5 -/2|E5/.5 G5/.5 A5/.5 C6/1 E6/.5 D6/1|C6/1 A5/.5 F#5/1.5 -/1|D6/.5 B5/.5 A5/.5 F#5/.5 G#5/.5 B5/.5 F5/.5 E5/.5|G5/.5 E5/.5 C5/.5 E5/.5 F#5/1 -/1'},
   B:{ch:'Cmaj9|C#dim7|Gmaj9|E7b9|A9|.|Am7|D9sus',
    mel:'E5/1 G5/1 B5/1 A5/1|G5/1 E5/1 C#5/2|D5/.5 G5/.5 B5/1 A5/.5 G5/.5 F#5/1|G#5/1 B5/1 D6/2|C#6/1 A5/.5 B5/.5 G5/1 E5/1|C#5/.5 E5/.5 G5/1 B5/1 -/1|C6/1 B5/.5 A5/.5 G5/1 E5/1|G5/1 A5/1 -/2'}},
  forms:['A A B A B A'],
  lead:{A:['clar','flute','clar'],B:['flute','clar','vibes']},
  parts:[{p:'charleston',i:'piano',g:.55,pan:-.25,lo:55,hi:71},{p:'walk',i:'bass',g:.9},{p:'brushtrain',i:'drums',g:.32},{p:'offpizz',i:'pizz',g:.46,pan:.34,lo:62,hi:78},{p:'kick4',i:'drums',g:.4},{p:'claps24',i:'drums',g:.18},
   {p:'marim',i:'marimba',g:.36,L:1,pan:-.4,lo:65,hi:82},{p:'tamb',i:'drums',g:.16,L:1}]},

 // The little carousel at the pier: glockenspiel, flute and vibes, like an old music box.
 carousel:{title:'Painted Horses',bpm:168,beats:3,swing:.5,dry:1,
  S:{
   A:{ch:'C6|G9|C6|.|Am7|Em7|Dm7|G9|C6|G9|Em7|A7b9|Dm9|G13|C6|.',
    mel:'E5/2 G5/1|F5/1 D5/1 B4/1|C5/1 E5/1 G5/1|C6/3|A5/1 C6/1 A5/1|G5/2 E5/1|F5/1 E5/1 D5/1|G5/3|E5/2 G5/1|F5/1 D5/1 B4/1|E5/1 G5/1 B5/1|A5/2 E5/1|F5/1 A5/1 F5/1|E5/1 D5/1 B4/1|C5/3|-/3'},
   B:{ch:'Fmaj7|F#dim7|C6|A7b9|Dm9|G13|C6|C9',
    mel:'A5/1 C6/1 A5/1|A5/2 F#5/1|G5/1 E5/1 C5/1|E5/2 G5/1|F5/1 A5/1 C6/1|B5/1 G5/1 E5/1|C6/3|-/3'}},
  forms:['A B A','A A B A'],lead:{A:['glock','flute','glock'],B:['flute','glock']},leadUp:{glock:12},
  parts:[{p:'oompah',i:'vibes',g:.42,lo:58,hi:73},{p:'bass3',i:'bass',g:.5}]},

 // The street musician: tenor saxophone with a friend on double bass. Heard from where they stand.
 busker:{title:'Corner Serenade',bpm:88,beats:4,swing:.62,dry:1,
  S:{
   A:{ch:'Fmaj9|Dm9|Gm9|C13|Am7|D7b9|Gm9 C13|F69',
    mel:'C5/1.5 A4/.5 F4/2|-/.5 E4/.5 F4/.5 A4/.5 C5/1.5 D5/.5|Bb4/1 A4/.5 G4/.5 D4/2|-/1 E4/.5 G4/.5 A4/1 D5/1|C5/1.5 B4/.5 C5/.5 E5/1.5|Eb5/1 C5/.5 A4/.5 F#4/2|-/.5 G4/.5 Bb4/.5 D5/.5 E5/.5 D5/.5 Bb4/.5 G4/.5|A4/1 F4/2 -/1'},
   B:{ch:'Bbmaj9|Bdim7|Am7|D7b9|Gm9|C7b9|F69|C9sus',
    mel:'D5/2 F5/1 D5/1|D5/1.5 B4/.5 Ab4/2|-/.5 G4/.5 C5/.5 E5/.5 G5/1 E5/1|F#5/1 Eb5/.5 D5/.5 C5/1 A4/1|Bb4/1.5 D5/.5 F5/2|E5/1 Db5/.5 Bb4/.5 G4/2|A4/3 -/1|-/4'}},
  forms:['A B A','A A B A'],lead:{A:['sax'],B:['sax']},tr:-3,
  parts:[{p:'bassbal',i:'bass',g:.55}]}};

/* ------------------------------------------------------------------ from score to notes ------------------------------------------------------------------ */
const PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11},pcOf=s=>PC[s[0]]+(s[1]==='#'?1:s[1]==='b'?-1:0);
export const midi=s=>{const a=s[1]==='#'||s[1]==='b';return pcOf(s)+12*(+s.slice(a?2:1)+1);};
// Notes a small hand would choose for each chord, counted up from the root (the bass plays the root).
const COLOR={'':[0,4,7,12],add9:[4,7,12,14],'69':[4,7,9,14],'6':[4,7,9,12],maj7:[4,7,11,12],maj9:[4,7,11,14],'maj7#11':[4,7,11,18],m7:[3,7,10,12],m9:[3,7,10,14],m6:[3,7,9,12],m69:[3,7,9,14],m7b5:[3,6,10,12],dim7:[0,3,6,9],'7':[4,7,10,12],'9':[4,7,10,14],'13':[4,9,10,14],'7b9':[4,7,10,13],'9sus':[5,7,10,14],'9#11':[4,10,14,18]};
const FIFTH={m7b5:6,dim7:6};
export function chord(s){const n=s[1]==='#'||s[1]==='b'?2:1,q=s.slice(n),c=COLOR[q];if(!c)throw Error('chord '+s);return{s,q,r:pcOf(s),c,pcs:c.map(x=>(x+pcOf(s))%12),five:FIFTH[q]||7,minor:/^m(?!aj)|dim/.test(q)};}
// Closest comfortable way to play a chord after the one before it.
function voicing(ch,prev,lo,hi){let best=null,bc=1e9;const p=[...new Set(ch.pcs.map(x=>(x+12)%12))];const place=(i,used,notes)=>{if(i===p.length){const v=[...notes].sort((a,b)=>a-b);let c=Math.abs((v[0]+v[v.length-1])/2-(lo+hi)/2)*.35;for(let k=1;k<v.length;k++){const g=v[k]-v[k-1];if(g===1)c+=k===v.length-1?6:2.2;if(g>7)c+=(g-7)*1.5;if(v[0]<53&&k===1&&g<4)c+=5;}
      if(prev)for(let k=0;k<v.length;k++)c+=Math.abs(v[k]-(prev[k]??prev[prev.length-1]))*.55;if(c<bc){bc=c;best=v;}return;}
    for(let n=lo+((p[i]-lo)%12+12)%12;n<=hi;n+=12)place(i+1,used,[...notes,n]);};place(0,0,[]);return best||p.map(x=>60+x).sort((a,b)=>a-b);}
const parseMel=s=>{let t=0;const o=[];s.split('|').forEach((b,i)=>{for(const w of b.trim().split(/\s+/)){const[a,d]=w.split('/'),g=a[0]==='^',n=g?a.slice(1):a;if(n!=='-')o.push({t,d:+d,n:midi(n),g});t+=+d;}});return o;};
const bassNear=(pc,from,lo=28,hi=50)=>{let b=null;for(let n=lo;n<=hi;n++)if(((n-pc)%12+12)%12===0&&(b===null||Math.abs(n-from)<Math.abs(b-from)))b=n;return b;};

// Every way of playing along. c: one bar {bar,beats,ch:[{t,len,c}],next,last,sec}. e(beat,len,note,vel) writes a note. m: memory of this part.
const STRUM=(v,t,len,vel,e,roll=.012)=>v.forEach((n,k)=>e(t,len,n,vel*(k===v.length-1?1.08:.9),k*roll));
const PLAY={
 broken(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi),p=[[0,2,1,3,2,1,3,2],[0,1,2,3,1,2,3,1],[0,3,2,1,3,2,1,2]][c.bar%4===3?2:(c.bar>>1)%2],k=h.len*2;for(let i=0;i<k;i++){if(i&&r()<.10)continue;e(h.t+i/2,Math.max(.9,h.len-i/2),v[p[i%8]],(i%4===0?.78:i%2?.5:.6)*(.92+r()*.14));}if(h.t===0)e(0,h.len,v[0]>=60?v[0]-12:v[0],.5);}},
 charleston(c,e,m,r,o){const P=[[[0,1.2],[1.5,.4]],[[.5,.4],[2.5,.5]],[[0,.4],[1.5,.4],[3,.4]],[[1,.4],[2.5,1]]],two=c.ch.length>1,p=two?[[0,.8],[2,.4],[3.5,.35]]:P[(c.bar*7+(r()*2|0))%4];for(const[t,d]of p){const h=[...c.ch].reverse().find(h=>h.t<=t+.01);if(!m.v||m.c!==h.c.s){m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;}STRUM(m.v,t,d,.62+r()*.16,e,.006);}},
 stride(c,e,m,r,o){for(let b=0;b<4;b++){const h=[...c.ch].reverse().find(h=>h.t<=b);if(m.c!==h.c.s){m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;}if(b%2)STRUM(m.v,b,.32,.7+r()*.1,e,.004);else if(r()<.16)STRUM(m.v.slice(1),b+.5,.25,.45,e,.004);}},
 waltz(c,e,m,r,o){const h=c.ch[0],v=m.v=voicing(h.c,m.v,o.lo,o.hi),k=(c.bar*5+(r()*2|0))%4;if(k===0){STRUM(v,1,.8,.55,e);STRUM(v.slice(1),2,.7,.48,e);}else if(k===1){STRUM(v,1.5,1.3,.58,e);}else if(k===2){e(0,2.8,v[0],.5);e(.5,2.4,v[1],.44);e(1,2,v[2],.5);e(1.5,1.4,v[3]??v[1],.52);e(2,1,v[2],.42);}else{STRUM(v,1,1.8,.56,e,.02);}},
 bossa(c,e,m,r,o){for(const t of c.bar%2?[1,2.5,3.5]:[0,1.5,3]){const h=[...c.ch].reverse().find(h=>h.t<=t+.01);if(m.c!==h.c.s){m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;}STRUM(m.v,t,t===3.5?.45:t%1?.8:.6,.58+r()*.12,e,.008);}},
 bassbossa(c,e,m,r){const a=c.ch[0].c,b=c.ch[1]?.c,n=bassNear(a.r,m.n??38,30,45),f=n+a.five>47?n+a.five-12:n+a.five;e(0,1.4,n,.95);if(b){const q=bassNear(b.r,n,30,45);e(1.5,.45,f,.6);e(2,1.4,q,.88);m.n=q;}else{e(1.5,.45,f,.62);e(2,1.4,f,.82);m.n=n;}if(c.next&&r()<.75)e(3.5,.45,bassNear(c.next.r,m.n,30,45),.6);},
 rimclave(c,e,m,r){for(const t of c.bar%2?[1,2.5]:[0,1.5,3])e(t,.2,'rim',.7+r()*.12);},
 jigshake(c,e,m,r){for(let i=0;i<6;i++)e(i/2,.1,i%2?'shkB':'shkA',(i===0?1:i%2?.45:.65)*(.85+r()*.2));},
 jigdrum(c,e,m,r){e(0,.4,c.bar%2?'kick2':'kick',c.bar%2?.5:.8);if(c.bar%2)e(1,.2,'tapA',.7);if(c.bar%4===3)e(2,.2,'tapC',.6);},
 oompah(c,e,m,r,o){const h=c.ch[0],v=m.v=voicing(h.c,m.v,o.lo,o.hi);for(const b of[1,2])for(const n of v.slice(0,3))e(b,.5,n,b===1?.6:.52);},
 ballad(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi);STRUM(v,h.t,h.len*.96,.55+r()*.08,e,.026);if(h.len>=4&&r()<.75){const u=v.slice(-2);e(h.t+2.5,1.4,u[0],.34);e(h.t+3,1,u[1],.38);if(r()<.4)e(h.t+3.5,.6,u[1]+(h.c.minor?3:2)<78?h.c.pcs.includes((u[1]+3)%12)?u[1]+3:u[1]:u[1],.3);}}},
 guide(c,e,m,r){for(const h of c.ch){const w=[h.c.pcs[0],h.c.pcs[2]];let b=null;for(let n=57;n<=71;n++)if(w.includes(n%12)&&(b===null||Math.abs(n-(m.n??64))<Math.abs(b-(m.n??64))))b=n;m.n=b;e(h.t,h.len*1.02,b,.6);}},
 pad(c,e,m,r,o){for(const h of c.ch){const same=m.c===h.c.s;const v=m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;if(same&&c.beats*c.bar%2)continue;const len=c.hold(h);for(const n of[v[0],v[2],v[3]??v[1]])e(h.t,len,n,.55);}},
 arpup(c,e,m,r,o){const h=c.ch[0],lo=c.beats===3?48:50,root=lo+((h.c.r-lo)%12+12)%12,sc=h.c.c,ns=[root,root+h.c.five,root+12+sc[0]%12,root+12+sc[1]%12,root+12+sc[2]%12,root+24+(sc[3]%12===0?0:sc[3]%12)];const N=c.beats*2,down=c.bar%2;for(let i=0;i<Math.min(N,6);i++)e(i/2,c.beats-i/2+.6,ns[down?5-i:i],.42+.05*(down?6-i:i));},
 arpwide(c,e,m,r){for(const h of c.ch){const lo=43,root=lo+((h.c.r-lo)%12+12)%12,s=h.c.c.map(x=>x%12).sort((a,b)=>a-b),ns=[root,root+h.c.five,root+12,root+12+s[0],root+12+h.c.five,root+12+(s[s.length-1]||12),root+24+s[0],root+24+(s[1]||7)];const pat=c.bar%2?[0,2,4,6,5,4,3,1]:[0,1,3,4,5,7,6,4];for(let i=0;i<h.len*2;i++){if(i&&r()<.12)continue;e(h.t+i/2,1.8,ns[pat[i%8]],(i?.5:.75)+r()*.12);}}},
 sparkle(c,e,m,r,o){if(c.bar%2===0&&r()<.35)return;const h=c.ch[c.ch.length-1],t0=c.beats-1.5-(r()<.5?.5:0),b=72+((h.c.pcs[3%h.c.pcs.length]-72)%12+12)%12,q=[...h.c.pcs].map(p=>72+((p-72)%12+12)%12).sort((x,y)=>x-y);let i=r()*2|0;for(let t=t0;t<c.beats-.01;t+=.5){e(t,2.2,q[i%q.length]+(o.up&&i>1?12:0),.4+r()*.12);i++;}},
 off8(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi);for(let b=0;b<h.len;b++){const u=v[(b*2+c.bar)%v.length];e(h.t+b+.5,.4,u,.7+r()*.1);if(b%2)e(h.t+b,.4,v[(b+1)%v.length],.5);}}},
 offpizz(c,e,m,r,o){for(let b=0;b<c.beats;b++){const h=[...c.ch].reverse().find(h=>h.t<=b);if(m.c!==h.c.s){m.v=voicing(h.c,m.v,o.lo,o.hi);m.c=h.c.s;}if(b%2){e(b,.35,m.v[1],.7);e(b,.35,m.v[m.v.length-1],.65,.004);}else if(b&&r()<.5)e(b+.5,.3,m.v[2],.45);}},
 marim(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi),p=[[0,1,-1,2,3,-1,2,-1],[3,-1,2,1,-1,2,3,-1]][c.bar%2];for(let i=0;i<h.len*2;i++){const k=p[i%8];if(k>=0)e(h.t+i/2,.5,v[k%v.length],(i%2?.55:.7)+r()*.1);}}},
 kal(c,e,m,r,o){for(const h of c.ch){const v=m.v=voicing(h.c,m.v,o.lo,o.hi);[[.5,2],[1,3],[2.5,1],[3,2],[3.5,3]].forEach(([t,k])=>{if(t<h.len&&r()<.8)e(h.t+t,1.4,v[k%v.length],.5+r()*.2);});}},
 waltzbell(c,e,m,r){const h=c.ch[0];if(c.bar%2)return;const q=[...h.c.pcs].map(p=>84+((p-84)%12+12)%12).sort((x,y)=>x-y);e(0,2,q[c.bar/2%q.length|0],.6);e(2,1.5,q[(c.bar/2+1)%q.length|0],.42);},
 bass2(c,e,m,r){for(const h of c.ch){const b=bassNear(h.c.r,m.n??38,31,46);e(h.t,h.len===4?1.7:1.6,b,.95);if(h.len===4){let f=b+h.c.five;if(f>48)f-=12;e(2,1.5,r()<.8?f:b+12>48?b:b+12,.82);}m.n=b;}
   if(c.next&&r()<.55){const t=bassNear(c.next.r,m.n,31,46);e(c.beats-.5,.45,t+(r()<.5?-1:t>40?2:-2),.62);}},
 walk(c,e,m,r){for(const h of c.ch){let b=bassNear(h.c.r,m.n??40,30,48);const nx=h===c.ch[c.ch.length-1]?c.next:c.ch[1].c,g=nx?bassNear(nx.r,b,30,48):b,third=h.c.minor?3:h.c.q==='9sus'?5:4;let line;if(h.len>=4){const up=g>=b?1:-1;line=up>0?[b,b+third,b+h.c.five,0]:[b,b-12+(h.c.q.includes('maj')||h.c.q==='69'||h.c.q==='6'?9:10),b-12+h.c.five,0];if(line.some(n=>n&&n<28))line=[b,b+third,b+h.c.five,0];line[3]=g+(line[2]>g?1:-1);if(c.same)line=[b,b+h.c.five,b+12>50?b:b+12,b+h.c.five];}else line=[b,g+(b>g?1:b<g?-1:7)];line.forEach((n,i)=>e(h.t+i,.92,n,(i%2?.98:.86)+r()*.05));m.n=line[line.length-1];}},
 bass3(c,e,m,r){const h=c.ch[0],b=bassNear(h.c.r,m.n??38,31,46);if(c.bar%2&&c.held)e(0,2.6,b+h.c.five>47?b+h.c.five-12:b+h.c.five,.8);else e(0,2.6,b,.95);if(c.ch[1])e(c.ch[1].t,1.2,bassNear(c.ch[1].c.r,b,31,46),.85);else if(c.next&&r()<.4)e(2,.9,bassNear(c.next.r,b,31,46)+(r()<.5?-1:2),.6);m.n=b;},
 bassbal(c,e,m,r){for(const h of c.ch){const b=bassNear(h.c.r,m.n??38,29,45);e(h.t,h.len>2?2.4:1.8,b,.95);if(h.len>2){const f=b+h.c.five>47?b+h.c.five-12:b+h.c.five;e(h.t+2.5,.5,f,.55);e(h.t+3,1,r()<.5?b:f,.72);}m.n=b;}},
 basslong(c,e,m,r){for(const h of c.ch){const b=bassNear(h.c.r,m.n??38,29,45);if(c.held&&c.bar%2){e(2,1.8,b+12>48?b:b+12,.5);}else e(h.t,Math.min(3.6,h.len),b,.9);m.n=b;}},
 // drums and little noises
 shaker(c,e,m,r){for(let i=0;i<c.beats*2;i++)e(i/2,.1,i%2?'shkB':'shkA',(i%4===2?1:i%2?.6:.8)*(.85+r()*.2));},
 shaker16(c,e,m,r){for(let i=0;i<c.beats*4;i++)e(i/4,.08,i%2?'shkB':'shkA',(i%4===2?1:i%4===0?.7:.45)*(.85+r()*.25));},
 brushpop(c,e,m,r){e(1,.3,'tapA',.8);e(3,.3,'tapC',.9);if(r()<.4)e(3.5,.2,'tapB',.35);if(c.bar%4===3){e(2.5,.2,'tapB',.4);e(3.5,.2,'tapA',.6);}},
 kick4(c,e,m,r){e(0,.4,'kick',.9);e(2,.4,'kick',.75);if(c.bar%2)e(1.5,.4,'kick',.45);},
 brushjazz(c,e,m,r){e(0,.5,'swA',.55);e(2,.5,'swB',.55);e(1,.3,'tapA',.75);e(3,.3,'tapC',.8);if(r()<.5)e(1.5,.2,'tapB',.3);if(r()<.5)e(3.5,.2,'tapB',.32);e(1,.1,'hatP',.35);e(3,.1,'hatP',.35);e(0,.4,'kick',.5);if(c.bar%4===3){e(2.5,.2,'tapA',.45);e(3.5,.2,'tapC',.55);}},
 brushtrain(c,e,m,r){for(let i=0;i<8;i++)e(i/2,.2,['tapB','tapB','tapA','tapB'][i%4],[.42,.3,.95,.36][i%4]*(.9+r()*.2));e(0,.4,'kick',.75);e(2,.4,'kick',.65);if(c.bar%4===3){e(3.25,.2,'tapA',.5);e(3.75,.2,'tapC',.6);}},
 brushwaltz(c,e,m,r){e(0,.6,c.bar%2?'swB':'swA',.6);e(1,.3,'tapB',.55);e(2,.3,'tapA',.62);if(r()<.35)e(2.5,.2,'tapB',.32);if(c.bar%2===0)e(0,.4,'kick',.4);e(1,.1,'hatP',.3);},
 brushbal(c,e,m,r){e(0,1,'swB',.55);e(1,1,'swA',.5);e(2,1,'swB',.55);e(3,1,'swA',.5);e(1,.2,'tapB',.3);e(3,.2,'tapB',.34);},
 ridejazz(c,e,m,r){for(const[t,v]of[[0,.7],[1,.9],[1.5,.5],[2,.7],[3,.9],[3.5,.5]])e(t,1.2,v>.6?'rideA':'rideB',v*(.9+r()*.2));},
 ridewaltz(c,e,m,r){e(0,1.4,'rideA',.8);e(1,1,'rideB',.7);e(1.5,.8,'rideB',.45);e(2,1,'rideB',.75);},
 ridebal(c,e,m,r){for(const[t,v]of[[0,.6],[1,.75],[1.66,.35],[2,.6],[3,.75],[3.66,.35]])e(t,1.4,'rideB',v);},
 claps24(c,e,m,r){e(1,.2,'clapA',.75);e(3,.2,'clapB',.85);},
 blocks(c,e,m,r){const p=[[0,'blkB'],[.5,'blkA'],[1.5,'blkA'],[2,'blkB'],[3,'blkA']];if(c.bar%4===3)for(const[t,n]of p)e(t,.2,n,.7);else if(c.bar%2)e(3,.2,'blkA',.5);},
 tamb(c,e,m,r){for(let b=0;b<4;b++){e(b+.5,.2,'tambS',.55);if(b%2)e(b,.2,'tamb',.7);}},
 walk3(c,e,m,r){const h=c.ch[0],b=48+((h.c.r-48)%12+12)%12,t=h.c.minor?3:h.c.q==='9sus'?5:4;[b,b+t,b+h.c.five].forEach((n,i)=>e(i,.5,n+12,.6+(i===0?.15:0)));}};
// Instrument manners: rel = how long a note rings after the finger leaves, bright = tone follows loudness
const MAN={piano:{rel:.28,ring:.35,br:1,g:1.1},harp:{rel:.7,ring:1.6},vibes:{rel:.6,ring:.9,br:1},flute:{rel:.12,wind:1,g:.8},clar:{rel:.1,wind:1,g:.74},sax:{rel:.12,wind:1,g:.95},trump:{rel:.16,wind:1,g:.8},bass:{rel:.1,ring:.05,g:.68},pizz:{rel:.2,ring:.5},strings:{rel:.45,wind:1,pad:1,g:1.3},glock:{rel:.5,ring:1.6},marimba:{rel:.2,ring:.8},kalimba:{rel:.4,ring:1.2},drums:{rel:.1,ring:3,g:1.2}};
const LEADG={glock:.6,marimba:.95,kalimba:.74,flute:.86,clar:.82,vibes:.82,piano:.76,trump:.86,sax:1.1,strings:.72},LEADPAN={glock:0,marimba:-.1,kalimba:.1,flute:.12,clar:.1,vibes:.05,piano:-.05,trump:.08,sax:0,strings:0};

// One section (8 bars or so) becomes a list of notes {t,d (seconds), n, v, i, g, pan, L}.
function* writeSection(T,id,lead,mem,r,t0,nextFirst){const s=T.S[id],B=T.beats,spb=60/T.bpm,sw=T.swing,out=[];
  const time=b=>{const w=Math.floor(b+1e-6),f=b-w;return t0+(w+(f<.5?f*2*sw:sw+(f-.5)*2*(1-sw)))*spb;};
  const tr=T.tr||0;let last='';const bars=s.ch.split('|').map(b=>{const l=b.trim().split(/\s+/).map(x=>x==='.'?last:(last=x));return l.map((x,i)=>({t:i*B/l.length|0,len:B/l.length,c:chord(x)}));});bars.forEach(b=>{if(b.length>1){b[0].len=Math.ceil(B/2);b[1].t=Math.ceil(B/2);b[1].len=B-b[1].t;}b.forEach(h=>{if(tr&&!h.c.tr){h.c.r=(h.c.r+tr+12)%12;h.c.pcs=h.c.pcs.map(p=>(p+tr+12)%12);h.c.tr=1;}});});
  const n=bars.length;let fin=n;if(s.end){fin=n-1;while(fin>0&&bars[fin-1][bars[fin-1].length-1].c.s===bars[n-1][0].c.s)fin--;}
  const nz=()=>(r()+r()+r()-1.5)*.009;
  for(let pi=0;pi<T.parts.length;pi++){const o=T.parts[pi];if(o.in&&!o.in.split(' ').includes(id))continue;const m=mem[pi]||(mem[pi]={}),man=MAN[o.i];for(let b=0;b<Math.min(n,fin);b++){const ch=bars[b],nx=bars[b+1]?bars[b+1][0].c:nextFirst;
      const c={bar:b,beats:B,ch,next:nx,sec:id,held:b>0&&bars[b-1][bars[b-1].length-1].c.s===ch[0].c.s,same:nx&&nx.s===ch[0].c.s,hold:h=>{let len=h.len;if(h===ch[ch.length-1])for(let k=b+1;k<Math.min(n,fin);k++){if(bars[k].length===1&&bars[k][0].c.s===h.c.s&&len<B*1.99)len+=B;else break;}return Math.min(len,4.4/spb);}};
      PLAY[o.p](c,(t,d,note,v,late=0)=>{const a=time(b*B+t);out.push({t:Math.max(0,a+nz()+late),d:d*spb,n:note,v,i:o.i,g:o.g*(man.g||1),pan:o.pan||0,L:o.L||0});},m,r,o);}yield;}
  if(s.mel){let mel=parseMel(s.mel);const G=LEADG[lead],oct=lead==='trump'&&Math.max(...mel.map(x=>x.n))>84?-12:T.leadUp?.[lead]||0;mel.forEach((x,k)=>{const nx=mel[k+1],pv=mel[k-1],leg=pv&&Math.abs(pv.t+pv.d-x.t)<.01&&Math.abs(pv.n-x.n)<=5&&pv.n!==x.n,wind=MAN[lead].wind;
      const strong=x.t%1===0?(x.t%B===0?.1:.05):0,arch=.06*Math.sin(Math.PI*((x.t%(4*B))/(4*B))),v=clamp(.72+strong+arch+(x.n-74)*.006+(r()-.5)*.07,.4,1);
      const a=time(x.t)+nz()*.7+(wind?-.026:.003),end=time(x.t+x.d),join=nx&&Math.abs(nx.t-x.t-x.d)<.01;let d=end-time(x.t);if(wind)d=join?d+.03:d*.9;else if(x.d<=.5&&!join)d*=.7;
      if(x.g)out.push({t:a-.07,d:.075,n:x.n-1+oct+tr,v:v*.6,i:lead,g:G,pan:LEADPAN[lead],L:0,lead:1});
      out.push({t:Math.max(0,a),d,n:x.n+oct+tr,v,i:lead,g:G,pan:LEADPAN[lead],L:0,leg:wind&&leg,lead:1});
      if(T.dbl&&/^A/.test(id)&&x.d<=1.5)out.push({t:Math.max(0,a+.018),d:.5,n:x.n+T.dbl.up,v:v*.8,i:T.dbl.i,g:T.dbl.g,pan:.3,L:1});});}
  if(s.end){const c=bars[fin][0].c,t=time(fin*B),v=voicing(c,null,55,74),root=bassNear(c.r,38,31,43),dry=T.dry;if(!dry){v.forEach((n,k)=>out.push({t:t+k*.035,d:3.4,n,v:.6,i:'piano',g:.6,pan:-.15,L:0}));out.push({t:t+.9,d:3,n:v[v.length-1]+12,v:.42,i:'vibes',g:.4,pan:.3,L:0});out.push({t,d:2.5,n:'tri',v:.5,i:'drums',g:.12,pan:.3,L:0});}out.push({t,d:2.6,n:root,v:.9,i:'bass',g:1,pan:0,L:0});}
  else if(!T.dry&&id!=='I')out.push({t:t0,d:2.4,n:id==='B'?'tri':'rideB',v:.6,i:'drums',g:id==='B'?.10:.16,pan:-.3,L:0});
  if(id==='B'&&!T.dry&&T.bpm<140)out.push({t:t0+(n*B-1)*spb,d:2,n:'fcym',v:.4,i:'drums',g:.1,pan:.35,L:0});
  const len=n*B*spb;out.sort((a,b)=>a.t-b.t);return{ev:out,len,bars:n,first:bars[0][0].c};}
// A whole piece, ready to be mixed a few bars at a time. pieceWriter writes one section per step, so no frame has to do it all.
export function pieceWriter(name,seed=1,formNo=0){const T=SCORE[name],r=rng(seed*7919+13),form=T.forms[formNo%T.forms.length].split(' '),mem={},blocks=[],cnt={},spb=60/T.bpm,inst=new Set(T.parts.map(p=>p.i));let t=0,k=0;if(T.S.O)['piano','vibes','bass','drums'].forEach(i=>inst.add(i));if(T.dbl)inst.add(T.dbl.i);if(!T.dry)inst.add('drums');
  let g=null,id;const w={piece:null,step(){if(g){const q=g.next();if(!q.done)return false;g=null;return done(q.value);}id=form[k];const o=T.lead[id];let lead=null;if(o){cnt[id]=(cnt[id]??seed)+1;lead=o[cnt[id]%o.length];inst.add(lead);}const nx=form[k+1]&&chord(T.S[form[k+1]].ch.split('|')[0].trim().split(/\s+/)[0]);g=writeSection(T,id,lead,mem,r,.03,nx);return false;}};
  const done=s=>{
    const barLen=T.beats*spb,per=Math.max(2,Math.min(s.bars,Math.round(9/barLen/2)*2));for(let b=0;b<s.bars;b+=per){const a=b*barLen,z=Math.min(s.len,(b+per)*barLen);blocks.push({t:t+a,len:z-a,ev:s.ev.filter(e=>e.t-.03>=(b?a-.025:-9)&&e.t-.03<(b+per<s.bars?z-.025:1e9)).map(e=>({...e,t:Math.max(0,e.t-a)})),sec:id,last:false});}t+=s.len;
    if(++k<form.length)return false;blocks[blocks.length-1].last=true;w.piece={name,T,form,blocks,len:t,inst:[...inst]};return true;};return w;}
export function writePiece(name,seed,formNo){const w=pieceWriter(name,seed,formNo);while(!w.step());return w.piece;}

/* ------------------------------------------------------------------ files ------------------------------------------------------------------ */
// Each mp3 holds many short notes in a row. A tiny tick at its start tells us where the browser put time zero (decoders differ by up to 50 ms).
let man=null;const bank=new Map();const getMan=()=>man||(man=fetch(new URL('sprites.json',FXDIR)).then(r=>{if(!r.ok)throw 0;return r.json();}).catch(()=>{man=null;return{};}));
const decode=(c,b)=>new Promise((ok,no)=>{const p=c.decodeAudioData(b,ok,no);if(p&&p.catch)p.catch(no);});
export function loadBank(c,name){if(bank.has(name))return bank.get(name);const p=(async()=>{const[m,b]=await Promise.all([getMan(),fetch(new URL(name+'.mp3',FXDIR)).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();})]);const B=await decode(c,b),d=B.getChannelData(0),n=Math.min(d.length,B.sampleRate*.09|0);let k=0;for(let i=1;i<n;i++)if(Math.abs(d[i])>Math.abs(d[k]))k=i;const off=k/B.sampleRate-.02034;
    const L=(m[name]||[]).map(([tag,o,dur])=>({tag,o:Math.max(0,o+off),dur}));const by={};if(typeof L[0]?.tag==='string')for(const x of L)(by[x.tag.split('#')[0]]||(by[x.tag.split('#')[0]]=[])).push(x);const v={B,L,by};p.v=v;return v;})();
  p.catch(()=>bank.delete(name));bank.set(name,p);return p;}
const ready=name=>bank.get(name)?.v||null;
// A small warm room made of delay lines (four echoes per ear with soft walls). Much cheaper to set up than a convolver.
function room(c,mono){const inp=c.createGain(),pre=c.createDelay(.1);pre.delayTime.value=.014;inp.connect(pre);const mk=(x,D,k)=>{const s=c.createGain(),d=c.createDelay(.1),o=c.createGain(),f=c.createGain(),n=c.createGain();d.delayTime.value=D;f.gain.value=k;n.gain.value=-k;x.connect(s);s.connect(d);d.connect(o);d.connect(f).connect(s);s.connect(n).connect(o);return o;};
  const ear=(D,A,lv)=>{let x=pre;for(const a of A)x=mk(x,a,.62);const sum=c.createGain();sum.gain.value=lv;for(const t of D){const s=c.createGain(),d=c.createDelay(.1),l=c.createBiquadFilter(),g=c.createGain();d.delayTime.value=t;l.type='lowpass';l.frequency.value=3900;l.Q.value=-4;g.gain.value=10**(-3*t/1.55);x.connect(s);s.connect(d);d.connect(l).connect(g).connect(s);d.connect(sum);}const h=c.createBiquadFilter();h.type='highpass';h.frequency.value=170;h.Q.value=-3;sum.connect(h);return h;};
  const L=ear([.0311,.0379,.0431,.0463],[.0083,.0121],.4);if(mono){L.connect(c.destination);return inp;}const Q=ear([.0293,.0359,.0407,.0487],[.0091,.0113],.26),m=c.createChannelMerger(2);L.connect(m,0,0);Q.connect(m,0,1);m.connect(c.destination);return inp;}


/* ------------------------------------------------------------------ mixing a few bars ahead of time ------------------------------------------------------------------ */
const TAIL=2.6,SEND={piano:.2,harp:.3,vibes:.3,flute:.34,clar:.3,sax:.22,trump:.42,bass:.05,pizz:.24,strings:.4,glock:.4,marimba:.24,kalimba:.3,drums:.12};
const pick=(L,n)=>{let b=L[0];for(const x of L)if(Math.abs(x.tag-n)<Math.abs(b.tag-n))b=x;return b;};
// Returns a job; call job.step(k) until it is done, then await job.out. This way building the notes never costs a whole frame.
function mixJob(blk,layer,sr,mono){const ev=blk.ev.filter(e=>e.L===layer);if(!ev.length)return null;const len=Math.ceil((blk.len+TAIL+(blk.last?2:0))*sr),c=new OAC(mono?1:2,len,sr);const dry=c.createGain(),wet=room(c,mono);dry.connect(c.destination);if(mono)wet.gain.value=.4;
  const strip=new Map(),chan=e=>{const k=e.i+'|'+e.pan+(e.lead?'L':'');let s=strip.get(k);if(!s){s=c.createGain();let o=s;if(e.pan&&!mono&&c.createStereoPanner){const p=c.createStereoPanner();p.pan.value=e.pan;s.connect(p);o=p;}o.connect(dry);const w=c.createGain();w.gain.value=SEND[e.i]||.2;o.connect(w).connect(wet);strip.set(k,s);}return s;};
  const note=e=>{const bk=ready(e.i);if(!bk)return;const M=MAN[e.i];let s,rate=1;if(typeof e.n==='string'){s=bk.by[e.n]?.[0];}else{s=pick(bk.L,e.n);rate=2**((e.n-s.tag)/12);}if(!s)return;const src=c.createBufferSource(),g=c.createGain();src.buffer=bk.B;src.playbackRate.value=rate;const skip=e.leg?.09:0,most=s.dur/rate-skip/rate,vol=e.g*(e.v**1.35);
    const at=M.pad?Math.min(.35,e.d*.3):e.leg?.045:M.wind?.012:.0015,ring=M.wind?0:M.ring||0,hold=Math.min(e.d+ring,most-.02),rel=Math.min(M.rel,Math.max(.02,most-hold+.0));const P=g.gain;P.setValueAtTime(M.wind?.0001:vol*.9,e.t);P.linearRampToValueAtTime(vol,e.t+at);if(M.wind&&!M.pad&&hold>.8){P.linearRampToValueAtTime(vol*1.12,e.t+hold*.45);P.linearRampToValueAtTime(vol*.8,e.t+hold);}else P.setValueAtTime(vol,e.t+Math.max(at,hold));P.linearRampToValueAtTime(0,e.t+Math.max(at,hold)+rel);
    let o=g;if(M.br){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=900+9000*e.v**2;f.Q.value=.4;src.connect(f).connect(g);}else src.connect(g);o.connect(chan(e));src.start(e.t,s.o+skip,Math.min(s.dur-skip,(hold+rel+.05)*rate));};
  let i=0,go;const job={done:false,out:new Promise(r=>go=r),step(k){for(;k>0&&i<ev.length;k--)note(ev[i++]);if(i>=ev.length&&!job.done){job.done=true;const p=c.startRendering();if(p&&p.then)p.then(go,()=>go(null));else c.oncomplete=e=>go(e.renderedBuffer);}}};return job;}

/* ------------------------------------------------------------------ the mixer ------------------------------------------------------------------ */
let C=null,out,duckG,quietG,diveM,diveS;const bus={};let vol={music:.8,effects:.8,voices:.9};try{const v=JSON.parse(localStorage.getItem('dayone_vol')||'null');if(v)for(const k in vol)if(Number.isFinite(v[k]))vol[k]=clamp(v[k]);}catch{}
const MIX={music:1.1,effects:.5,voices:1,amb:.8},on=()=>!!C&&C.state==='running'&&!S.mute;
const setG=(p,v,s=.05)=>{if(C)p.setTargetAtTime(v,C.currentTime,s);};
function levels(s=.05){if(!C)return;setG(out.gain,S.mute?0:1,.03);setG(bus.music.gain,S.music===false?0:vol.music/.8*MIX.music,s);setG(bus.fx.gain,vol.effects/.8*MIX.effects,s);setG(bus.amb.gain,vol.effects/.8*MIX.amb,s);setG(bus.voice.gain,vol.voices/.9*MIX.voices,s);}
function make(){if(C||!AC)return;try{C=new AC({latencyHint:'interactive'});}catch{try{C=new AC();}catch{return;}}const g=v=>{const n=C.createGain();n.gain.value=v;return n;};out=g(S.mute?0:1);const lim=C.createDynamicsCompressor();lim.threshold.value=-4.5;lim.knee.value=3;lim.ratio.value=16;lim.attack.value=.003;lim.release.value=.18;const trim=g(.794);/* the browser's compressor adds 2 dB by itself; take it back */out.connect(lim).connect(trim).connect(C.destination);
  for(const k of['music','fx','amb','voice'])bus[k]=g(0);duckG=g(1);quietG=g(1);const low=()=>{const f=C.createBiquadFilter();f.type='lowpass';f.Q.value=-3;f.frequency.value=C.sampleRate/2;return f;};diveM=low();diveS=low();bus.music.connect(quietG).connect(duckG).connect(diveM).connect(out);diveS.connect(out);bus.amb.connect(diveS);bus.fx.connect(diveS);bus.voice.connect(out);levels(.01);
  loadBank(C,'fx').catch(()=>{});setTimeout(()=>loadBank(C,'amb').catch(()=>{}),400);}
// iPhone and Chrome only allow sound after a tap or key. Every tap also wakes the sound up again after a phone call or a locked screen.
export function unlock(){make();if(C&&C.state!=='running'&&!document.hidden)C.resume().catch(()=>{});}
for(const e of['pointerdown','pointerup','touchend','keydown','click'])addEventListener(e,unlock,{capture:true,passive:true});
const sleep=()=>{if(C){C.suspend().catch(()=>{});stopVoice();}};document.addEventListener('visibilitychange',()=>{if(document.hidden)sleep();else C?.resume().catch(()=>{});});addEventListener('pagehide',sleep);addEventListener('pageshow',()=>{if(C&&!document.hidden)C.resume().catch(()=>{});});
export const audio=()=>C?{ctx:C,fx:bus.fx}:null;
export function setMuted(b){S.mute=!!b;save();if(b)stopVoice();levels();}export const setMute=setMuted;
export function setMusic(b){S.music=!!b;save();levels(.12);}
export function setVolume(music=vol.music,effects=vol.effects,voices=vol.voices){vol={music:clamp(music),effects:clamp(effects),voices:clamp(voices)};try{localStorage.setItem('dayone_vol',JSON.stringify(vol));}catch{}levels();}
export const getVolume=()=>({...vol,muted:!!S.mute,musicOn:S.music!==false});

// Every playing sound is on this list. When it is full, the least important one makes room.
const live=new Set();
function start({B,o=0,dur,rate=1,v=1,pan=0,lp=0,to,pri=3,loop=null,when=0,fade=0}){if(!C||!B)return null;if(live.size>=MAXV-2){let w=null;for(const h of live)if(h.pri<pri&&(!w||h.pri<w.pri||h.pri===w.pri&&h.t<w.t))w=h;if(!w)return null;w.stop(.02);}
  const s=C.createBufferSource(),g=C.createGain(),t=Math.max(C.currentTime,when);s.buffer=B;s.playbackRate.value=rate;let n=s;let f=null,p=null;if(lp){f=C.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;f.Q.value=.3;n.connect(f);n=f;}n.connect(g);n=g;if((pan||loop)&&C.createStereoPanner){p=C.createStereoPanner();p.pan.value=pan;n.connect(p);n=p;}n.connect(to||bus.fx);
  if(fade){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+fade);}else g.gain.value=v;
  const h={pri,t,g,p,f,s,stop(q=.05){if(h.dead)return;h.dead=true;live.delete(h);const c=C.currentTime;try{g.gain.cancelScheduledValues(c);g.gain.setTargetAtTime(0,c,q/3);s.stop(c+q*1.6);}catch{try{s.stop();}catch{}}}};
  s.onended=()=>{live.delete(h);h.dead=true;n.disconnect();h.done?.();};if(loop){s.loop=true;s.loopStart=loop[0];s.loopEnd=loop[1];s.start(t,o);}else s.start(t,o,dur);live.add(h);return h;}
export const playing=()=>live.size;
const later=[];const after=(sec,name,o)=>{later.push({t:C.currentTime+sec,name,o});};
function due(){const now=C.currentTime;for(let i=0;i<later.length;i++){const l=later[i];if(l.t<now+.09){later.splice(i--,1);if(l.t>now-.4)play(l.name,{...l.o,when:Math.max(.001,l.t-now)});}}}

/* ------------------------------------------------------------------ music that follows the day ------------------------------------------------------------------ */
// One band plays one piece, a few bars at a time. It always has the next bars mixed before the current ones end.
const LEVEL={race:.8,cafe:.93,cafe2:.9};// busy pieces a little lower
class Band{constructor(to){this.to=to;this.cur=null;this.wait=0;this.n=(R()*50)|0;}
  begin(name){const c=this.cur={name,g:C.createGain(),lay:null,bi:0,jobs:null,t0:0,ready:false,dead:false};c.g.gain.value=LEVEL[name]||1;c.g.connect(this.to());c.lay=[C.createGain(),C.createGain()];c.lay[1].gain.value=this.energy||0;for(const l of c.lay)l.connect(c.g);const seed=++this.n;c.write=pieceWriter(name,seed,(seed*7)%11);}
  fade(sec=1.6){const c=this.cur;if(!c)return;this.cur=null;c.dead=true;const t=C.currentTime;c.g.gain.setTargetAtTime(0,t,sec/4);setTimeout(()=>{for(const h of c.srcs||[])h.stop(.05);try{c.g.disconnect();}catch{}},sec*1000+150);}
  setEnergy(e){this.energy=e;const c=this.cur;if(c&&Math.abs((c.e??0)-e)>.02){c.e=e;c.lay[1].gain.setTargetAtTime(e,C.currentTime,e>.5?.5:1.3);}}
  tick(){const c=this.cur;if(!c)return;const now=C.currentTime;
    if(c.write){if(c.write.step()){c.p=c.write.piece;c.write=null;c.load=Promise.all(c.p.inst.map(i=>loadBank(C,i))).then(()=>{c.ready=true;c.t0=C.currentTime+.4;}).catch(()=>{c.fail=true;});}return;}
    if(c.fail){this.cur=null;this.wait=20;return;}if(!c.ready)return;c.srcs=(c.srcs||[]).filter(h=>!h.dead);
    if(!c.jobs&&c.bi<c.p.blocks.length&&(c.t0-now<14)){const b=c.p.blocks[c.bi];c.jobs=[0,1].map(l=>mixJob(b,l,C.sampleRate,c.p.T.dry));c.got=0;c.buf=[];c.need=c.jobs.filter(Boolean).length;c.jobs.forEach((j,l)=>j?.out.then(B=>{if(B)c.buf[l]=B;c.got++;}));}
    if(c.jobs){let left=5;for(const j of c.jobs)if(j&&!j.done&&left>0){j.step(left);left=0;}
      if(c.got>=c.need){const b=c.p.blocks[c.bi];if(c.t0<now+.03)c.t0=now+.06;c.buf.forEach((B,l)=>{if(B){const h=start({B,when:c.t0,to:c.lay[l],pri:9});if(h)c.srcs.push(h);}});c.t0+=b.len;c.bi++;c.jobs=null;c.buf=null;}}
    if(c.bi>=c.p.blocks.length&&now>c.t0+2){this.cur=null;this.wait=null;setTimeout(()=>{try{c.g.disconnect();}catch{}},4000);}}
}
let band=null,busk=null,mood='',forced=null,restT=2.5;
const SHORT={cafe:[5,9],race:[1,2]};
// Two tunes for each mood take turns.
const turn={},tune=m=>{const two=SCORE[m+'2'];if(!two)return m;turn[m]=turn[m]===undefined?R()<.5:!turn[m];return turn[m]?m+'2':m;},moodOf=n=>n.replace(/2$/,'');
function wantMusic(st){if(forced)return forced;const pl=String(st.place||'');if(/race/.test(pl)||st.activity==='race')return'race';if(/caf|sal|kitchen|shift/i.test(pl)||st.activity==='shift')return'cafe';if(/pier|ferry|boat|pool/i.test(pl)||(!pl||pl==='city')&&ear.set&&onPier(ear.x,ear.z))return'pier';const h=st.hour??15;return h<5||h>=20.5?'night':h<11?'morning':h<16.5?'afternoon':'golden';}
const strong=k=>k==='cafe'||k==='race'||k==='pier';
function music(dt,st){if(!band){band=new Band(()=>bus.music);busk=new Band(()=>buskG);}
  const w=wantMusic(st);if(w!==mood){const jump=strong(w)&&w!=='pier'||strong(mood)&&mood!=='pier';if(band.cur&&moodOf(band.cur.name)!==w&&jump){band.fade(1.8);restT=w==='race'?.2:1.6;}else if(!band.cur&&strong(w))restT=Math.min(restT,2.5);mood=w;}
  if(S.music===false||S.mute){if(band.cur)band.fade(.5);restT=Math.max(restT,1.5);}
  else if(band.cur)band.tick();
  else{if(band.wait===null){const[a,b]=SHORT[mood]||[38,80];restT=a+R()*(b-a);band.wait=0;}else if(band.wait>0){restT=band.wait;band.wait=0;}if((restT-=dt)<=0){band.begin(forced||tune(mood));restT=30;}}
  const fast=clamp(((st.speed||0)-4.4)/3.5),act=st.activity?.9:0;eTarget=Math.max(fast,act);energy+=(eTarget-energy)*(1-Math.exp(-dt/(eTarget>energy?.7:2.6)));band.setEnergy(energy);}
// Floating on the back (st.float): the world gets muffled at once; after two seconds the slow tune 'drift' begins and is allowed to finish.
let floatT=0,under=false,driftAt=-999;function floating(dt,st){const f=!!st.float;floatT=f?floatT+dt:0;if(f!==under){under=f;const t=C.currentTime,go=(p,v)=>{p.cancelScheduledValues(t);p.setTargetAtTime(v,t,f?.25:.12);};go(diveM.frequency,f?1700:C.sampleRate/2);go(diveS.frequency,f?620:C.sampleRate/2);}
  if(floatT>2&&!forced&&band&&S.music!==false&&!S.mute&&mood!=='race'&&band.cur?.name!=='drift'&&C.currentTime-driftAt>140){driftAt=C.currentTime;if(band.cur)band.fade(2.4);band.begin('drift');restT=30;}}
let energy=0,eTarget=0,buskG=null,buskP=null,buskT=0;
// For the test page and for scenes that want one piece: playTheme('golden'), playTheme(null) gives it back to the clock.
export function playTheme(n){forced=n&&SCORE[n]?n:null;if(!C)return;if(band?.cur&&band.cur.name!==forced)band.fade(.8);restT=.3;}
export const nowPlaying=()=>band?.cur?{name:band.cur.name,title:SCORE[band.cur.name].title,energy:+energy.toFixed(2)}:null;

/* ------------------------------------------------------------------ where a sound comes from ------------------------------------------------------------------ */
const ear={x:0,z:0,yaw:0,set:false};const spat=(x,z,near=3,far=40)=>{const dx=x-ear.x,dz=z-ear.z,d=Math.hypot(dx,dz),c=Math.cos(ear.yaw),s=Math.sin(ear.yaw),side=dx*c-dz*s,front=-dx*s-dz*c,g=d>=far?0:near/(near+Math.max(0,d-near))*Math.min(1,(far-d)/(far*.3));return{d,g,pan:clamp(side/Math.max(d,2.5),-1,1)*.85,lp:d>far*.35||front<-1?Math.max(1400,9000-d/far*6500-(front<-1?2200:0)):0};};

/* ------------------------------------------------------------------ effects ------------------------------------------------------------------ */
// name in the game -> recording in audio/fx/fx.mp3, loudness, how much the pitch may wander, importance, shortest gap in seconds
const E=(s,v=1,w=.03,pri=4,gap=.03)=>({s,v,w,pri,gap});
export const EFFECTS={
 step:E('stStone',.38,.06,2,.1),stepStone:E('stStone',.38,.06,2,.1),stepWood:E('stWood',.44,.06,2,.1),stepAsphalt:E('stAsph',.38,.06,2,.1),stepGrass:E('stGrass',.4,.07,2,.1),stepWater:E('stWater',.44,.08,2,.1),stepIndoors:E('stIn',.38,.06,2,.1),wood:E('stWood',.44,.06,2,.1),
 jump:E('jump',.5),land:E('land',.6,.05,4,.15),splash:E('splash',.8,.05),waterPour:E('pour',.6,.04),
 door:E('door',.6,.01),pick:E('pick',.55,.01),good:E('good',.7,0,6),wrong:E('wrong',.7,.01,6),boing:E('boing',.6,.06),
 register:E('register',.7,.01,6),coin:E('coin',.45,.02,5,.02),coins:E('coin',.45,.02,5,.02),tick:E('tick',.35,.01),shutter:E('shutter',.7,.02,6),pigeonPhoto:E('photoWin',.7,0,7),
 pop:E('pop',.45,.05),back:E('back',.4,.03),bubble:E('bubble',.6,.16,3,.02),key:E('key',.55,0,6),stamp:E('stamp',.7,.03),
 countdown:E('count',.65,0,7),go:E('go',.7,0,7),fanfare1:E('fan1',.7,0,7),fanfare2:E('fan2',.75,0,7),fanfare3:E('fan3',.8,0,8),fanfare:E('fan2',.75,0,7),
 coo:E('coo',.5,.05,3,.25),flap:E('flap',.62,.06,5,.35),flutter:E('flutter',.45,.08,3,.2),purr:E('purr',.5,.04,3,2.5),squeak:E('squeak',.4,.08,3,.3),gull:E('gull',.35,.06,3,.4),chirp:E('bird',.3,.1,2,.2),woof:E('woof',.5,.08,3,.3),meow:E('meow',.45,.05,3,.4),
 robot:E('robot',.4,.06,3,.1),robotSad:E('robotSad',.4,.02),roll:E('roll',.4,.06),truck:E('truck',.35,0,3),whoosh:E('whoosh',.45,.06),cheer:E('cheer',.5,.02,5),crowdLaugh:E('laugh',.5,.03,5),bagelBounce:E('bounce',.6,.05),bikeBell:E('bike',.4,.02),
 rewind:E('rewind',.6,0,6),horn:E('ferry',.6,.01,3,5),bell:E('church',.5,0,4,.5),crosswalk:E('xwalk',.35,0,2,.3),subway:E('subway',.6,.05,3,3),cup:E('cup',.35,.12,2,.05),stroke:E('stroke',.34,.08,3,.15),lap:E('lap',.26,.12,2,.2),guard:E('guard',.4,.03,3,1),whistle:E('whistle',.45,.03,5,.3),shake:E('shake',.55,.06,4,.5),fwUp:E('fwUp',.4,.08,4,.1),fwBang:E('fwBang',.75,.09,5,.06),wow:E('wow',.65,0,6),siren:E('honk',.2,.08,2,1)};
export const eventNames=()=>Object.keys(EFFECTS).concat('pianoKey');
const lastAt={},lastPick={};let surface='';
const SURF={stone:'stStone',cobble:'stStone',walk:'stStone',pavement:'stStone',wood:'stWood',pier:'stWood',asphalt:'stAsph',road:'stAsph',grass:'stGrass',green:'stGrass',water:'stWater','water edge':'stWater',puddle:'stWater',indoors:'stIn',indoor:'stIn',floor:'stIn'};
function variant(name){const bk=ready('fx'),L=bk&&bk.by[name];if(!L)return null;let i=R()*L.length|0;if(L.length>1&&i===lastPick[name])i=(i+1)%L.length;lastPick[name]=i;return{B:bk.B,s:L[i]};}
export function play(name,{x,z,volume=1,pitch=1,pan=0,when=0}={}){if(!on())return null;if(name==='pianoKey')return pianoKey(pitch|0,{x,z,volume});const e=EFFECTS[name];if(!e)return null;const t=C.currentTime;if(t-(lastAt[name]??-9)<e.gap&&!when)return null;lastAt[name]=t;
  const id=(name==='step'||name==='wood')&&SURF[surface]?SURF[surface]:e.s,k=variant(id);if(!k)return null;let v=e.v*volume,p=pan,lp=0;if(x!==undefined&&z!==undefined&&ear.set){const q=spat(x,z);v*=q.g;p=q.pan;lp=q.lp;}if(v<.004)return null;const rate=pitch*(1+(R()*2-1)*e.w);
  return start({B:k.B,o:k.s.o,dur:k.s.dur,rate,v,pan:p,lp,pri:e.pri,when:when?t+when:0});}
// Older short form used all over the game: sfx(name, loudness, left/right)
export function sfx(name,v=1,pan=0){try{return play(name,{volume:Number.isFinite(v)?v:1,pan:clamp(+pan||0,-1,1)});}catch{return null;}}
// Street piano: 12 keys from middle C (0) to B (11); more keys work too.
export function pianoKey(i,{x,z,volume=1}={}){if(!on())return null;const bk=ready('piano');if(!bk){const t0=performance.now();loadBank(C,'piano').then(()=>{if(performance.now()-t0<1500&&ready('piano'))pianoKey(i,{x,z,volume});}).catch(()=>{});return null;}const n=60+i,s=pick(bk.L,n);let v=.85*volume,pan=clamp((i-6)/14,-.5,.5),lp=0;if(x!==undefined&&ear.set){const q=spat(x,z,4,45);v*=q.g;pan=q.pan;lp=q.lp;}return start({B:bk.B,o:s.o,dur:Math.min(s.dur,2.6),rate:2**((n-s.tag)/12),v,pan,lp,pri:6});}
// Counts money up one dollar at a time, a little higher and faster each time, then rings the register. Returns the seconds it takes.
export function countMoney(dollars,onEach){const n=Math.max(1,Math.min(40,Math.round(dollars)));let t=.02;for(let i=0;i<n;i++){const k=i;if(on())after(t,'coins',{pitch:2**(Math.min(k,14)*.5/12),volume:.8+.2*(k%5===0)});if(onEach)setTimeout(()=>onEach(k+1),t*1000);t+=Math.max(.055,.15-.006*i);}if(on())after(t+.05,'register');return t+.05;}

/* ------------------------------------------------------------------ the living city ------------------------------------------------------------------ */
// Real places, in the game's metres (east = +x, south = +z)
const CHURCH=[[-236,266,1],[0,-89,1.122]],SUBWAY=[[152,33],[17,410],[-152,455],[-228,333],[-330,560],[196,120]],HORN=[[900,760],[1000,300],[-700,500]];
const beds={};function bed(name,v,pan=0){let b=beds[name];if(v<.004){if(b&&b.h&&!b.off){b.off=C.currentTime+3;setG(b.h.g.gain,0,.7);}else if(b&&b.h&&C.currentTime>b.off){b.h.stop(.1);b.h=null;b.v=0;}return;}if(!b)b=beds[name]={v:0};b.off=0;if(!b.h||b.h.dead){const bk=ready('amb'),s=bk&&bk.by[name]?.[0];if(!s)return;b.h=start({B:bk.B,o:s.o+.1+R()*(s.dur-.4),loop:[s.o+.1,s.o+s.dur-.1],v:.0001,to:bus.amb,pri:7});b.v=0;if(!b.h)return;}if(Math.abs(b.v-v)>.006){b.v=v;setG(b.h.g.gain,v,.45);}if(b.h.p&&Math.abs((b.pan||0)-pan)>.03){b.pan=pan;setG(b.h.p.pan,pan,.15);}}
const T={pk:0,lap:1,kids:3,splash:5,guard:25,gull:5,horn:14,bird:4,honk:9,cup:2,sub:8,walk:0,slow:0,k:0};let hourWas=-1,near=[],buskAt=null;
const onPier=(x,z)=>(x-497)*.603+(z-492)*.798>9&&x>430&&x<760;
function ambience(dt,st){const h=st.hour??15,night=clamp(h>=19.5?(h-19.5)/1.5:h<6.5?(6.5-h)/1.5:0),inn=st.indoors?1:0,out1=1-inn*.82,water=st.water??0;T.slow-=dt;for(const k of['gull','horn','bird','honk','cup','sub','walk'])T[k]-=dt;
  if(T.slow<=0){T.slow=.12;const kinds={};const see=(L,kind)=>{if(L)for(const n of L){const dx=n.x-ear.x,dz=n.z-ear.z;if(dx>70||dx<-70||dz>70||dz<-70)continue;const d=Math.hypot(dx,dz),k=kind||n.kind;if(!kinds[k]||d<kinds[k].d)kinds[k]={d,x:n.x,z:n.z};}};see(near);const w=st.street;if(w){see(w.trees,'tree');see(w.tables,'table');see(w.spots);}T.kinds=kinds;if((kinds.piano||kinds.chimes)&&!ready('piano')&&C.currentTime>T.pk){T.pk=C.currentTime+10;loadBank(C,'piano').catch(()=>{});}if(kinds.spray&&!(kinds.hydrant?.d<kinds.spray.d))kinds.hydrant=kinds.spray;const K=(k,near=3,far=40)=>kinds[k]?spat(kinds[k].x,kinds[k].z,near,far):{g:0,pan:0};
    bed('city',(.30-.12*night)*out1*(1-.45*water));bed('water',water*.5*out1);const tr=K('tree',4,28);bed('leaves',Math.max(tr.g*.4,.05)*out1,tr.pan*.6);bed('crickets',night*(.05+.3*Math.max(tr.g,st.surface==='grass'?.7:0))*out1,tr.pan*.4);
    const cf=K('cafe',4,30),tb=K('table',4,24),cc=cf.g>tb.g?cf:tb;bed('murmur',Math.max(cc.g*.45*(1-.4*night),/caf|sal/i.test(st.place||'')?.4:0),cc.pan*.7);const fo=K('fountain',3,30),hy=K('hydrant',3,26),ff=fo.g>hy.g?fo:hy;bed('fountain',ff.g*.5,ff.pan);
    // street musician
    let mu=K('musician',4,55),ck=K('carousel',5,60);const which=ck.g>mu.g?'carousel':'busker';if(ck.g>mu.g)mu=ck;buskAt=mu.g>0?mu:null;if(busk?.cur&&buskAt&&busk.cur.name!==which)busk.fade(1.2);if(!buskG&&buskAt){buskG=C.createGain();buskG.gain.value=0;const o=buskG;if(C.createStereoPanner){buskP=C.createStereoPanner();o.connect(buskP).connect(bus.amb);}else o.connect(bus.amb);}
    if(buskG){const want=buskAt?mu.g*1.5:0;setG(buskG.gain,want,.25);if(buskP)setG(buskP.pan,mu.pan,.2);buskT=buskAt?6:buskT-.12;const close=buskAt?clamp((mu.g-.12)/.22):0;setG(quietG.gain,1-close,.8);
      if(buskAt&&!busk?.cur&&busk){if(busk.wait===null){buskRest=5+R()*7;busk.wait=0;}if((buskRest-=.12)<=0)busk.begin(which);}else if(busk?.cur&&buskT<0)busk.fade(1);}
    // The hour from two real churches: they count the hour at 9, 12, 3, 6 and 9 and give one stroke at the other hours, because a game hour is short.
    const hr=Math.floor(h);if(hourWas<0)hourWas=hr;else if(hr!==hourWas){const jump=(hr-hourWas+24)%24>1;hourWas=hr;if(!jump&&!inn){let b=CHURCH[0],bd=1e9;for(const c of CHURCH){const d=Math.hypot(c[0]-ear.x,c[1]-ear.z);if(d<bd){bd=d;b=c;}}const q=spat(b[0],b[1],60,900),n=hr%3===0&&hr>=9&&hr<=21?(hr+11)%12+1:1,soft=hr<8||hr>21?.5:1;for(let i=0;i<n;i++)after(.05+i*1.7,'bell',{volume:(.25+.75*q.g)*soft,pan:q.pan*.8,pitch:b[2]});}}}
  if(inn)return;const K=T.kinds||{},day=1-night;
  if(T.gull<0){T.gull=5+R()*13;if(water>.12&&day>.3)play('gull',{volume:(.35+.65*water)*(.5+R()*.5),pan:R()*1.6-.8});}
  if(T.horn<0){T.horn=75+R()*95;const p=HORN[water>.1?0:R()*3|0],q=spat(p[0],p[1],160,2200);play('horn',{volume:.35+.6*Math.max(q.g,water*.8),pan:q.pan*.7});}
  if(T.bird<0){T.bird=2.5+R()*7;const p=K.tree;if(day>.4&&(p&&p.d<30||R()<.3))play('chirp',p&&p.d<30?{x:p.x+R()*6-3,z:p.z+R()*6-3,volume:1.2}:{volume:.35,pan:R()*1.6-.8});}
  // the swimming pool: water slapping on the sides, children playing at the far end, now and then a splash and the lifeguard's whistle
  if(st.place==='pool'){for(const k of['lap','kids','splash','guard'])T[k]-=dt;const a=R()*6.283,at=d=>({x:ear.x+Math.cos(a)*d,z:ear.z+Math.sin(a)*d}),open=day>.3;
    if(T.lap<0){T.lap=.7+R()*1.7;play('lap',{volume:.45+R()*.55,pan:R()*1.6-.8});}
    if(T.kids<0){T.kids=6+R()*10;if(open)play('crowdLaugh',{...at(17+R()*8),volume:1.6,pitch:1.28+R()*.24});}
    if(T.splash<0){T.splash=7+R()*13;if(open)play('splash',{...at(16+R()*9),volume:1.1,pitch:.85+R()*.4});}
    if(T.guard<0){T.guard=45+R()*60;if(open&&st.activity!=='race')play('guard',{...at(20),volume:1.5});}}
  if(T.honk<0){T.honk=11+R()*26;play('siren',{volume:(.4+R()*.5)*(1-.5*night),pan:R()*1.8-.9});}
  if(T.cup<0){T.cup=.7+R()*2.6;const p=K.table&&(!K.cafe||K.table.d<K.cafe.d)?K.table:K.cafe;if(p&&p.d<14)play('cup',{x:p.x+R()*2-1,z:p.z+R()*2-1});}
  if(T.walk<0){T.walk=1.05;const p=K.crosswalk;if(p&&p.d<16)play('crosswalk',{x:p.x,z:p.z,volume:.8});}
  if(T.sub<0){T.sub=3;let b=null,bd=34;for(const s of SUBWAY){const d=Math.hypot(s[0]-ear.x,s[1]-ear.z);if(d<bd){bd=d;b=s;}}const p=K.subway&&K.subway.d<34?[K.subway.x,K.subway.z]:b;if(p){T.sub=28+R()*45;const q=spat(p[0],p[1],8,42);play('subway',{volume:q.g,pan:q.pan*.5});}}}
let buskRest=1;
// Call once per frame. street: the object from street.js (its trees, tables and spots make sound). st: {street,x,z,speed,surface,hour,place,camYaw,near:[{kind,x,z}],water:0..1,indoors,activity,float}. Everything is optional.
export function update(dt,st={}){if(!C||C.state!=='running')return;if(st.x!==undefined){ear.x=st.x;ear.z=st.z;ear.set=true;}if(st.camYaw!==undefined)ear.yaw=st.camYaw;near=st.near||[];surface=st.surface||(ear.set&&onPier(ear.x,ear.z)?'wood':'stone');
  due();music(dt,st);floating(dt,st);if(busk?.cur)busk.tick();if(!S.mute)ambience(dt,st);tickVoice();}
// Older form, still fine: tickSound(dt,{water,night,out})
export function tickSound(dt,o={}){update(dt,{hour:o.hour??((o.night||0)>.5?22:15),...o,indoors:o.indoors??o.out===false});}

// The street tells what happens there: window event 'street' {kind,x,z,note}. A known name plays; note chooses the key on the street piano.
addEventListener('street',e=>{const d=e.detail||{};if(d.kind==='piano'||d.kind==='key'&&Number.isFinite(d.note))pianoKey((d.note|0)>=36?(d.note|0)-60:d.note|0,{x:d.x,z:d.z});else play({spray:'splash',hydrant:'splash',bubbles:'bubble',ring:'bikeBell',steam:'whoosh',horn:'horn'}[d.kind]||d.kind,{x:d.x,z:d.z});});

/* ------------------------------------------------------------------ spoken lines ------------------------------------------------------------------ */
// One line at a time. The music steps back while somebody speaks. Missing files are silently skipped.
const vb=new Map();let cur=null,line=0,ducked=false;const queue=[];
const loadV=u=>{const k=String(u);if(!vb.has(k)){if(vb.size>24)vb.delete(vb.keys().next().value);vb.set(k,fetch(u).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(b=>decode(C,b)).catch(()=>{vb.delete(k);return null;}));}return vb.get(k);};
function duck(b){if(ducked===b||!C)return;ducked=b;setG(duckG.gain,b?.42:1,b?.12:.5);setG(bus.amb.gain,vol.effects/.8*MIX.amb*(b?.6:1),b?.12:.5);}
function speak(B){stopVoice(true);duck(true);const h=start({B,to:bus.voice,pri:20});cur=h;if(h)h.done=()=>{if(cur===h){cur=null;quietAt=C.currentTime+.35;}};return h?B.duration:0;}
let quietAt=0,coming=false;function tickVoice(){if(!cur&&!coming&&queue.length){const q=queue.shift(),id=line;coming=true;loadV(q.u).then(B=>{coming=false;q.r(B&&on()&&!cur&&id===line?speak(B):0);});}if(ducked&&!cur&&C.currentTime>quietAt)duck(false);}
let known=null;export async function initVoices(){try{const r=await fetch(new URL('audio/index.json',ROOT));known=r.ok?new Set(Object.keys(await r.json())):null;}catch{known=null;}}
// say(name): plays audio/<name>.mp3 now (a line still playing stops). Resolves to its length in seconds, or 0.
export async function say(n){if(!n||!C||S.mute||known&&!known.has(n))return 0;const id=++line,B=await loadV(new URL(`audio/${n}.mp3`,ROOT));if(!B||!on()||id!==line)return 0;return speak(B);}
// voice(url): same, but waits politely until the line before it has ended.
export function voice(url){if(!C||S.mute)return Promise.resolve(0);const u=new URL(url,ROOT);loadV(u);return new Promise(r=>{if(queue.length>2)queue.shift().r(0);queue.push({u,r});});}
export function stopVoice(soft){if(!soft){line++;while(queue.length)queue.shift().r(0);}const h=cur;cur=null;h?.stop(.06);if(C)quietAt=C.currentTime+.3;}

// Everything in one object, for anyone who prefers that.
export function createSound(){return{unlock,setMuted,setMusic,setVolume,getVolume,update,play,sfx,voice,say,stopVoice,initVoices,playTheme,nowPlaying,pianoKey,countMoney,playing,eventNames,audio};}

/* ------------------------------------------------------------------ for the test page ------------------------------------------------------------------ */
export async function renderPiece(name,{seed=1,form=0,energy=1,sr=44100,only='',blocks=99}={}){const tails=[];const c=new OAC(2,64,sr),p=writePiece(name,seed,form);p.blocks=p.blocks.slice(0,blocks);p.len=p.blocks[p.blocks.length-1].t+p.blocks[p.blocks.length-1].len;if(only)for(const b of p.blocks)b.ev=b.ev.filter(e=>only==='lead'?e.lead:!e.lead&&e.i===only);await Promise.all(p.inst.map(i=>loadBank(c,i)));const n=Math.ceil((p.len+TAIL+2.2)*sr),L=new Float32Array(n),Q=new Float32Array(n);
  for(const b of p.blocks)for(const l of energy?[0,1]:[0]){const j=mixJob(b,l,sr,p.T.dry);if(!j)continue;j.step(1e9);const o=await j.out,a=o.getChannelData(0);let q=0;for(let i=a.length-400;i<a.length;i++)q=Math.max(q,Math.abs(a[i]));tails.push(+(20*Math.log10(q+1e-9)).toFixed(0));const zz=0;const z=o.numberOfChannels>1?o.getChannelData(1):a,s=Math.round(b.t*sr),g=l?energy:1;for(let i=0;i<a.length&&s+i<n;i++){L[s+i]+=a[i]*g;Q[s+i]+=z[i]*g;}}return{L,R:Q,sr,piece:p,tails};}
export const _room=room;
