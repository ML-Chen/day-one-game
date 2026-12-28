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
 morning:{title:'Shutters Up',bpm:98,beats:4,swing:.54,
  S:{
   I:{ch:'Cmaj9|D9sus|Cmaj9|D9sus'},
   A:{ch:'Gadd9|Em9|Cmaj9|D9sus|Bm7|Em9|Am9|D13',
    mel:'-/.5 D5/.5 G5/.5 B5/.5 A5/1.5 G5/.5|B5/1 G5/.5 E5/1.5 -/1|-/.5 E5/.5 G5/.5 C6/.5 B5/1 A5/.5 G5/.5|A5/2.5 -/1.5|-/.5 F#5/.5 A5/.5 D6/.5 C6/1.5 B5/.5|B5/1 F#5/.5 G5/1.5 -/1|-/.5 C6/.5 B5/.5 G5/.5 E5/1 G5/1|F#5/1 E5/1 D5/1 -/1'},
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

 afternoon:{title:'Cobblestone Stroll',bpm:112,beats:4,swing:.64,
  S:{
   I:{ch:'Gm9|C13|F69|D7b9'},
   A:{ch:'F69|F#dim7|Gm9|C9|Am7|D7b9|Gm9 C13|F69 C9',
    mel:'-/.5 C5/.5 D5/.5 F5/1 A5/.5 G5/.5 F5/.5|A5/1 D#5/.5 F#5/1 -/1.5|-/.5 D5/.5 F5/.5 G5/1 Bb5/.5 A5/.5 G5/.5|E5/1.5 D5/.5 C5/1 -/1|^E5/.5 G5/.5 -/.5 C6/1 B5/.5 C6/.5 A5/.5|F#5/1.5 Eb5/.5 D5/1 -/1|-/.5 Bb4/.5 D5/.5 F5/.5 E5/.5 A5/.5 G5/.5 E5/.5|F5/1 -/.5 C5/.5 F5/.5 -/1.5'},
   A2:{ch:'F69|F#dim7|Gm9|C9|Am7|D7b9|Gm9 C13|F69',
    mel:'-/.5 C5/.5 D5/.5 F5/1 A5/.5 G5/.5 F5/.5|A5/1 D#5/.5 F#5/1 -/1.5|-/.5 D5/.5 F5/.5 G5/1 Bb5/.5 A5/.5 G5/.5|E5/1.5 D5/.5 C5/1 -/1|-/.5 C6/.5 A5/.5 E5/1 G5/.5 A5/.5 C6/.5|D6/1 C6/.5 A5/1 F#5/.5 -/1|-/.5 Bb5/.5 A5/.5 F5/.5 E5/.5 D5/.5 E5/.5 G5/.5|F5/2 -/.5 A5/.5 F5/.5 -/.5'},
   B:{ch:'Bbmaj9|Bdim7|Am7|D7b9|G9|G9|Gm9|C13',
    mel:'D5/1.5 F5/.5 A5/1 F5/1|^Ab5/1.5 F5/.5 D5/2|C5/.5 E5/.5 A5/1 -/.5 C6/1 A5/.5|C6/1 A5/.5 F#5/1.5 -/1|B4/.5 D5/.5 F5/1 A5/1.5 G5/.5|F5/.5 D5/.5 B4/1 -/2|Bb4/.5 D5/.5 F5/.5 A5/1.5 G5/1|E5/.5 G5/.5 A5/.5 G5/.5 E5/.5 C5/.5 -/1'},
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
    mel:'Bb4/1 G5/2|F5/1 Eb5/2|C5/1 D5/.5 Eb5/.5 G5/1|D5/3|Bb4/1 F5/2|E5/1 Db5/2|G5/1 Ab5/.5 G5/.5 C5/1|D5/2 G4/1|Bb4/1 G5/2|Ab5/1 G5/2|Bb5/1 C6/.5 Bb5/.5 G5/1|F5/3|D5/1 F5/1 Bb5/1|Bb5/1 G5/.5 Eb5/.5 D5/1|C5/1 Eb5/1 G5/1|F5/3'},
   A2:{ch:'Ebmaj9|.|Abmaj7#11|.|Gm7|C7b9|Fm9|Bb13|Ebmaj9|Db9#11|Abmaj9|Abm6|Gm7|C7b9|Fm9 Bb13|Eb69',
    mel:'Bb4/1 G5/2|F5/1 Eb5/2|C5/1 D5/.5 Eb5/.5 G5/1|D5/3|Bb4/1 F5/2|E5/1 Db5/2|G5/1 Ab5/.5 G5/.5 C5/1|D5/2 G4/1|Bb4/1 G5/2|Ab5/1 G5/2|Bb5/1 C6/.5 Bb5/.5 G5/1|F5/3|D5/1 F5/1 Bb5/1|G5/1 E5/.5 G5/.5 Db5/1|Ab5/1 G5/1 D5/1|Eb5/3'},
   B:{ch:'Am7b5|D7b9|Gm9|C13|Fm9|Bb13|Ebmaj9|Bb9sus',
    mel:'C5/1.5 D5/.5 Eb5/1|F#5/2 Eb5/1|D5/1 Bb4/1 A4/1|E5/2 A4/1|Ab5/1.5 G5/.5 Eb5/1|D5/2 C5/1|F5/1 G5/1 D5/1|Eb5/1 F5/2'},
   V:{ch:'Ebmaj9|.|Abmaj9|.|Gm7|Cm9|Fm9|Bb9sus'},
   O:{ch:'Fm9|Bb13|Eb69|.|.|.',mel:'Ab5/1 G5/1 C5/1|D5/2 F5/1|Eb5/3|-/3|-/3|-/3',end:1}},
  forms:['I A B A2 O','I A V B A2 O','V A2 B A2 O'],
  lead:{A:['vibes','flute','piano'],A2:['flute','clar','vibes'],B:['clar','flute','trump'],O:['vibes','flute']},
  parts:[{p:'waltz',i:'piano',g:.46,pan:-.22,lo:53,hi:70},{p:'bass3',i:'bass',g:.8},{p:'brushwaltz',i:'drums',g:.30,pan:.08},{p:'pad',i:'strings',g:.22,pan:.1,lo:55,hi:74,in:'I B A2 V O'},{p:'arpup',i:'harp',g:.26,pan:.4,in:'V O I'},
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
  parts:[{p:'ballad',i:'piano',g:.55,pan:-.18,lo:52,hi:70},{p:'bassbal',i:'bass',g:.8},{p:'brushbal',i:'drums',g:.26,pan:.1},{p:'sparkle',i:'vibes',g:.26,pan:.35,in:'B O I'},{p:'pad',i:'strings',g:.15,pan:0,lo:53,hi:70,in:'B A2 O'},
   {p:'ridebal',i:'drums',g:.2,L:1,pan:-.2},{p:'offpizz',i:'pizz',g:.3,pan:.3,L:1,lo:60,hi:76},{p:'shaker',i:'drums',g:.1,L:1}]},

 cafe:{title:"Sal's Rush",bpm:148,beats:4,swing:.64,
  S:{
   I:{ch:'Eb6|Edim7|Bb6 G7|C9 F13'},
   A:{ch:'Bb6|G7|C9|F13|Bb6|Bb9|Eb6 Edim7|Bb6 F13',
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
   A:{ch:'Dadd9|.|G69|.|Bm9|A9sus|Gmaj9|A9sus',
    mel:'-/1 A4/1 D5/1 E5/1|F#5/3 E5/1|D5/1.5 E5/.5 B4/2|A4/3 -/1|-/1 D5/1 F#5/1 A5/1|G5/1.5 E5/.5 D5/2|F#5/1 D5/1 B4/1 D5/1|E5/3 -/1'},
   A2:{ch:'Dadd9|.|G69|.|Bm9|A9sus|Gmaj9 A9sus|Dadd9',
    mel:'-/1 A4/1 D5/1 E5/1|F#5/3 E5/1|D5/1.5 E5/.5 B4/2|A4/3 -/1|-/1 D5/1 F#5/1 A5/1|B5/1.5 A5/.5 E5/2|A5/1 F#5/1 D5/1 E5/1|D5/3 -/1'},
   B:{ch:'Em9|F#m7|Gmaj9|A9sus|Bm9|E13|Gmaj9|A9sus',
    mel:'G5/2 F#5/1 B4/1|A5/2 E5/1 C#5/1|B5/1.5 A5/.5 F#5/2|E5/1 A5/1 B5/2|D6/2 C#6/1 A5/1|G#5/2 F#5/1 E5/1|F#5/1.5 D5/.5 A4/2|B4/1 D5/1 E5/2'},
   V:{ch:'Gmaj9|.|Dadd9|.'},
   O:{ch:'Gmaj9|A9sus|Dadd9|.',mel:'A5/1 F#5/1 D5/1 E5/1|E5/2 D5/1 A4/1|D5/4|-/4',end:1}},
  forms:['I A A2 B A2 O','I A V B A2 O','V A2 B V A2 O'],
  lead:{A:['flute','clar','flute'],A2:['clar','flute','flute'],B:['flute','strings','clar'],O:['flute']},
  parts:[{p:'arpwide',i:'harp',g:.5,pan:-.3},{p:'pad',i:'strings',g:.3,pan:.1,lo:54,hi:74},{p:'basslong',i:'bass',g:.75},{p:'kal',i:'kalimba',g:.3,pan:.4,in:'A2 B V O',lo:66,hi:81},{p:'sparkle',i:'piano',g:.32,pan:.2,in:'A B V',up:1},
   {p:'shaker16',i:'drums',g:.14,L:1},{p:'kick4',i:'drums',g:.42,L:1},{p:'off8',i:'marimba',g:.34,L:1,pan:-.35,lo:62,hi:78},{p:'brushpop',i:'drums',g:.24,L:1}]},

 race:{title:'Catch That Ferry',bpm:164,beats:4,swing:.56,
  S:{
   A:{ch:'Am7|D9|Gmaj9|Em9|Am7|D9|Bm7 E7b9|Am7 D13',
    mel:'E5/.5 G5/.5 A5/.5 C6/1 A5/.5 G5/1|F#5/1.5 A5/.5 -/2|D5/.5 F#5/.5 G5/.5 B5/1 G5/.5 F#5/1|G5/1.5 E5/.5 -/2|E5/.5 G5/.5 A5/.5 C6/1 D6/.5 C6/1|A5/1 F#5/.5 A5/1.5 -/1|D6/.5 B5/.5 A5/.5 F#5/.5 G#5/.5 B5/.5 F5/.5 E5/.5|G5/.5 E5/.5 C5/.5 E5/.5 F#5/1 -/1'},
   B:{ch:'Cmaj9|C#dim7|Gmaj9|E7b9|A9|.|Am7|D9sus',
    mel:'E5/1 G5/1 B5/1 A5/1|G5/1 E5/1 C#5/2|D5/.5 G5/.5 B5/1 A5/.5 G5/.5 F#5/1|G#5/1 B5/1 D6/2|C#6/1 B5/.5 A5/.5 G5/1 E5/1|C#5/.5 E5/.5 G5/1 B5/1 -/1|C6/1 B5/.5 A5/.5 G5/1 E5/1|G5/1 A5/1 -/2'}},
  forms:['A A B A B A'],
  lead:{A:['clar','flute','clar'],B:['flute','clar','vibes']},
  parts:[{p:'charleston',i:'piano',g:.55,pan:-.25,lo:55,hi:71},{p:'walk',i:'bass',g:.9},{p:'brushtrain',i:'drums',g:.32},{p:'offpizz',i:'pizz',g:.46,pan:.34,lo:62,hi:78},{p:'kick4',i:'drums',g:.4},{p:'claps24',i:'drums',g:.18},
   {p:'marim',i:'marimba',g:.36,L:1,pan:-.4,lo:65,hi:82},{p:'tamb',i:'drums',g:.16,L:1}]},

 // The street musician: tenor saxophone with a friend on double bass. Heard from where they stand.
 busker:{title:'Corner Serenade',bpm:88,beats:4,swing:.62,dry:1,
  S:{
   A:{ch:'Fmaj9|Dm9|Gm9|C13|Am7|D7b9|Gm9 C13|F69',
    mel:'C5/1.5 A4/.5 F4/2|-/.5 E4/.5 F4/.5 A4/.5 C5/1.5 D5/.5|Bb4/1 A4/.5 G4/.5 D4/2|-/1 E4/.5 G4/.5 A4/1 D5/1|C5/1.5 B4/.5 C5/.5 E5/1.5|Eb5/1 C5/.5 A4/.5 F#4/2|-/.5 G4/.5 Bb4/.5 D5/.5 E5/.5 D5/.5 Bb4/.5 G4/.5|A4/1 F4/2 -/1'},
   B:{ch:'Bbmaj9|Bdim7|Am7|D7b9|Gm9|C7b9|F69|C9sus',
    mel:'D5/2 F5/1 D5/1|D5/1.5 B4/.5 Ab4/2|-/.5 G4/.5 C5/.5 E5/.5 G5/1 E5/1|F#5/1 Eb5/.5 D5/.5 C5/1 A4/1|Bb4/1.5 D5/.5 F5/2|E5/1 Db5/.5 Bb4/.5 G4/2|A4/3 -/1|-/4'}},
  forms:['A B A','A A B A'],lead:{A:['sax'],B:['sax']},tr:0,
  parts:[{p:'bassbal',i:'bass',g:.55}]}};
