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
