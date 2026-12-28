/* Small pictures on cards and buttons, made with the clay pen and the real things of the game,
   so that a child who cannot read can see what each choice says. Box 100 x 100. */
'use strict';
const T_=(p,id,x,y,s,o={})=>{const g=p.g;g.save();g.translate(x-s/2,y-s);g.scale(s/100,s/100);const q=new Pen(g,o.st||p.st,p.k*s/100,{mood:o.mood||'ok',f:o.f||0,word:MYWORD,pic:MYPIC});if(o.a){g.translate(50,50);g.rotate(o.a);g.translate(-50,-50)}if(o.flip){g.translate(100,0);g.scale(-1,1)}(DRAW[id]||DRAW.box)(q);g.restore()};
const ruler=(p,x,y0,y1)=>{p.b(x-5,y1,10,y0-y1,2,'#ffd34d');for(let y=y0-8;y>y1+4;y-=9)p.l(`M${x-5} ${y}h5`,1.600,'#8a5a1e')};
const arrow=(p,x,y,a,s=1,c='#e4483a')=>{const g=p.g;g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);p.f('M-20 -6H2V-16L22 0L2 16V6H-20Z',c);g.restore()};
const squig=(p,c='#d63a7e')=>{};
const sw=(p,x,y,l,c)=>{for(let i=0;i<3;i++)p.l(`M${x} ${y+i*13}h${-l+i%2*10}`,4.5,c||'#8e5fd0')};
const ICO={
 // buttons
 close(p){p.b(22,10,56,82,5,'#a8623a');p.b(30,18,40,74,3,'#ffe39a');p.f('M30 18L58 28V98L30 92Z','#e4483a');p.e(52,60,3.500,3.500,'#ffd34d');arrow(p,76,56,0,.8,'#1fa79a')},
 back(p){arrow(p,50,50,Math.PI,1.900,'#1fa79a')},
 mute(p){p.f('M14 38H32L54 18V82L32 62H14Z','#fff3df');p.l('M66 38Q74 50 66 62M76 28Q90 50 76 72',6,'#1fa79a')},
 muted(p){p.f('M14 38H32L54 18V82L32 62H14Z','#c9c0de');p.l('M66 38L88 62M88 38L66 62',7,'#e4483a')},
 pause(p){p.b(24,20,20,60,6,'#e4483a');p.b(56,20,20,60,6,'#e4483a')},
 play(p){p.f('M30 16Q30 10 37 13L84 45Q89 50 84 55L37 87Q30 90 30 84Z','#2fae66')},
 again(p){p.l('M76 34A32 32 0 1 0 82 56',12,'#2fae66');p.f('M88 14V44H58Z','#2fae66')},
 undo(p){p.l('M30 36H62Q82 38 80 58Q78 76 58 76H34',11,'#3f8fd1');p.f('M36 14V58L8 36Z','#3f8fd1')},
 wrench(p){p.l('M38 62L76 24',15,'#8f9ab8');p.f('M66 8Q84 4 92 18L78 24L80 34L92 32Q90 48 72 44L58 34Q56 16 66 8Z','#a9b4cf');p.l('M36 64L18 82',18,'#e4483a')},
 dice(p){p.f('M50 8L90 28L50 50L10 28Z','#ff7f6a');p.f('M10 28L50 50V94L10 72Z','#e4483a');p.f('M90 28L50 50V94L90 72Z','#b52f3a');p.e(50,28,8,5,'#fff');p.e(24,52,5,7,'#fff');p.e(37,72,5,7,'#fff');p.e(70,61,5,7,'#fff')},
 keys(p){p.b(6,26,88,50,9,'#fff3df');for(let j=0;j<2;j++)for(let i=0;i<5;i++)p.b(14+i*15,33+j*13,11,10,3,['#1fa79a','#e4483a','#ffc53d','#d63a7e','#3f8fd1'][(i+j*2)%5]);p.b(26,60,48,10,3,'#c9b8e0')},
 shelf(p){p.b(6,46,88,8,2,'#a8623a');p.b(6,88,88,8,2,'#a8623a');for(const[x,h,c]of[[12,32,'#e4483a'],[30,26,'#1fa79a'],[48,36,'#ffc53d'],[68,28,'#d63a7e']])p.b(x,46-h,15,h,2,c);for(const[x,h,c]of[[14,28,'#3f8fd1'],[34,24,'#ffc53d'],[54,30,'#e4483a']])p.b(x,88-h,17,h,2,c)},
 faces(p){T_(p,'friend',66,98,62);T_(p,'bro',32,98,58)},
 check(p){p.l('M18 54L42 78L84 24',17,'#2fae66')},
 no(p){p.l('M26 26L74 74M74 26L26 74',15,'#e4483a')},
 trash(p){p.f('M26 34H74L68 92H32Z','#8f9ab8');p.b(18,22,64,11,4,'#6a7492');p.b(40,12,20,10,4,'#6a7492');p.l('M42 46v32M58 46v32',4,'#5a6382')},
 pencil(p){p.f('M66 6L94 34L38 90L8 96L14 64Z','#ffc53d');p.f('M66 6L94 34L82 46L54 18Z','#ff8fb0');p.f('M8 96L14 64L38 90Z','#f0d0a0');p.f('M8 96L11 80L24 92Z','#33214f')},
 send(p){p.b(8,24,54,54,8,'#fff3df');T_(p,'pizza',22,48,22);T_(p,'star',47,48,22);T_(p,'duck',22,74,22);T_(p,'cat',47,74,22);arrow(p,78,50,0,.95,'#1fa79a')},
 open(p){p.b(38,24,54,54,8,'#fff3df');T_(p,'pizza',52,48,22);T_(p,'star',77,48,22);T_(p,'duck',52,74,22);T_(p,'cat',77,74,22);arrow(p,22,50,0,.95,'#d63a7e')},
 link(p){p.l('M42 58L58 42',10,'#1fa79a');p.l('M52 28L62 18Q76 8 86 20Q94 32 82 42L70 52M48 72L38 82Q24 92 14 80Q6 68 18 58L30 48',11,'#1fa79a')},
 plus(p){p.l('M50 18V82M18 50H82',18,'#e4483a')},
 hammer(p){p.l('M26 90L62 42',12,'#a8623a');p.f('M34 26L60 8L92 34L80 50L66 40L54 48Z','#e4483a');p.f('M80 50L92 34L98 40L86 56Z','#b52f3a')},
 eye(p){p.eye(50,50,30)},eraser(p){p.f('M12 60L52 16L88 48L48 92Z','#ff8fb0');p.f('M12 60L30 40L66 72L48 92Z','#fff3df')},
 // what the hero does
 jump(p,h,o){p.l('M14 84Q50 -14 88 84',4,'#ffb52e');T_(p,o,52,94,40);T_(p,h,50,46,42,{mood:'up',f:2})},
 dodge(p,h,o){T_(p,o,30,40,34,{a:.4});T_(p,o,76,28,26,{a:-.4});p.l('M30 44v10M76 32v10',3.500,'#8e5fd0');T_(p,h,54,96,44);arrow(p,18,80,Math.PI,.62,'#1fa79a');arrow(p,88,80,0,.62,'#1fa79a')},
 catch(p,h,o){T_(p,h,50,98,46,{mood:'win'});T_(p,o,50,54,28);T_(p,o,78,30,26,{a:.4});T_(p,o,24,26,24,{a:-.3})},
 fly(p,h,o){p.e(22,72,16,9,'#fff');p.e(78,82,18,9,'#fff');T_(p,h,46,66,52,{a:-.24,mood:'up',f:2});T_(p,o,84,38,26);sw(p,16,34,14,'#1fa79a')},
 push(p,h,o){T_(p,h,28,84,48);T_(p,o,70,84,44,{a:.24,mood:'up'});sw(p,14,50,10,'#8e5fd0');p.l('M44 54l6-6M46 66h8',3.500,'#e4483a')},
 race(p,h,o){p.f('M36 18H64L96 98H4Z','#5a5268');p.l('M50 26v8M50 44v12M50 68v18',4,'#ffd34d');T_(p,o,62,46,26);T_(p,h,38,90,46)},
 sit(p,h){T_(p,h,50,92,70)},
 // how: numbers
 n400(p,h,o){for(let i=0;i<16;i++)T_(p,o,14+(i*37)%76,38+Math.floor(i/4)*19,30,{flip:i%2,mood:i%3?'ok':'up'})},
 fewer(p,h,o){for(let i=0;i<9;i++)T_(p,o,18+(i*31)%64,44+Math.floor(i/3)*20,28,{flip:i%2});arrow(p,78,22,Math.PI/2,.8)},
 n1(p,h,o){num(p,1,o)},n3(p,h,o){num(p,3,o)},n7(p,h,o){num(p,7,o)},n12(p,h,o){num(p,12,o)},n0(p,h,o){T_(p,o,50,84,54);ICO.no(p)},
 // sizes
 big(p,h,o,t){T_(p,t,50,86,70,{mood:'up'});for(const a of[-2.360,-.780,.780,2.360])arrow(p,50+Math.cos(a)*47,48+Math.sin(a)*44,a,.62)},
 tiny(p,h,o,t){T_(p,t,50,66,30);for(const a of[-2.360,-.780,.780,2.360])arrow(p,50+Math.cos(a)*42,50+Math.sin(a)*42,a+Math.PI,.68)},
 s2(p,h,o,t){ruler(p,20,94,58);T_(p,t,58,94,36)},s1(p,h,o,t){ruler(p,16,94,40);T_(p,t,60,94,54)},s3(p,h,o,t){ruler(p,12,96,6);T_(p,t,60,96,88)},s4(p,h,o,t){ICO.s3(p,h,o,t)},
 // speed
 fast(p,h,o,t){for(let i=0;i<5;i++)p.l(`M${6+i%2*6} ${20+i*15}Q${26} ${14+i*15+(i%2)*9} ${46} ${20+i*15}`,4.500,i%2?'#ffb52e':'#e4483a');T_(p,t,68,86,56,{a:.25,mood:'up',f:2})},
 slow(p,h,o,t){T_(p,t,46,88,52,{mood:'bl'});p.l('M66 26h12l-12 14h12M84 10h8l-8 10h8',4,'#3f8fd1')},
 v1(p,h,o,t){T_(p,t,60,64,46);p.f('M14 92q-6-14 6-18q12-2 12 8q8 0 8 10z','#e4483a');p.f('M44 92q-6-14 6-18q12-2 12 8q8 0 8 10z','#e4483a')},
 v2(p,h,o,t){T_(p,t,52,62,46);p.l('M24 78a14 14 0 1 0 .1 0M76 78a14 14 0 1 0 .1 0',0.1,'#33214f');for(const x of[24,76]){p.l(`M${x-14} 80a14 14 0 1 0 28 0a14 14 0 1 0 -28 0`,4.500,'#33214f')}p.l('M24 80L40 60H66L76 80M40 60L52 80L66 60M52 80H24M66 60L64 52H72',4.500,'#e4483a')},
 v3(p,h,o,t){p.b(6,30,88,52,10,'#d6d9e6');p.b(6,62,88,8,0,'#ffc53d',{flat:0});for(const x of[14,38,62])p.b(x,38,19,18,4,'#1b3a5a');T_(p,t,48,56,22);p.e(24,86,7,7,'#33214f');p.e(76,86,7,7,'#33214f');p.e(88,74,3.500,3.500,'#fff2b0')},
 // jump
 high(p,h){arrow(p,50,28,-Math.PI/2,1.300);T_(p,h,50,96,48,{mood:'up',f:2})},
 low(p,h){T_(p,h,50,66,46);arrow(p,50,82,Math.PI/2,.8)},
 over(p,h,o){p.l('M10 88Q50 -22 92 88',4,'#ffb52e');T_(p,o==='none'?'door':o,52,92,46);T_(p,h,48,38,36,{mood:'up',f:2})},
 // touching
 ouch(p,h,o){p.f('M50 4L60 26L84 14L76 38L98 48L76 58L84 84L60 72L50 96L40 72L16 84L24 58L2 48L24 38L16 14L40 26Z','#ffc53d');T_(p,h,34,72,40,{mood:'ow',a:-.4});T_(p,o,68,74,38)},
 point(p,h,o){T_(p,h,30,92,42,{mood:'win'});T_(p,o,68,92,38);T_(p,'star',58,46,42)},
 bounce(p,h,o){T_(p,o,60,96,44);p.l('M16 90Q24 40 44 38Q66 38 78 10',4,'#ffb52e');T_(p,h,74,44,40,{mood:'up',f:2,a:.4})},
 join(p,h,o){T_(p,h,76,88,42,{mood:'win'});T_(p,o,44,88,34,{mood:'win'});T_(p,o,18,88,30,{mood:'win'});p.l('M30 34Q50 16 72 34',4,'#1fa79a')},
 bad(p,h,o){T_(p,o,50,92,66,{mood:'ow'});p.f('M50 62C58 50 72 56 80 50C76 68 60 72 50 65C40 72 24 68 20 50C28 56 42 50 50 62Z','#1b1030')},
 roll(p,h,o){T_(p,h,26,88,44);T_(p,o,70,88,42,{a:.5,mood:'up'});arrow(p,74,26,0,.9,'#1fa79a')},
 // place in the game
 lower(p,h,o,t){T_(p,t,50,62,52);arrow(p,50,78,Math.PI/2,1)},closer(p,h,o,t){T_(p,h,30,88,46);T_(p,t,58,88,46);arrow(p,78,26,Math.PI,.9)},
 reach(p,h,o,t){T_(p,h,26,92,44,{mood:'up'});T_(p,t,74,92,48);p.l('M38 60Q50 40 62 56',5,'#2fae66');p.b(4,92,92,6,2,'#a8623a')},
 up(p,h,o,t){p.e(50,64,34,12,'#fff');T_(p,t,50,60,48);arrow(p,86,44,-Math.PI/2,.7)},
 far(p,h,o,t){T_(p,h,14,92,26);p.l('M26 86Q50 60 66 74T90 40',3.500,'#ffb52e');T_(p,t,90,40,16);arrow(p,54,24,0,1)},
 mid(p,h,o,t){T_(p,h,18,92,32);p.l('M34 86H64',4,'#ffb52e');T_(p,t,82,92,36);p.e(50,36,20,20,'#fff6e4');p.l('M50 36V22M50 36H62',4,'#33214f')},
 short(p,h,o,t){T_(p,h,28,92,42);T_(p,t,74,92,46);p.l('M42 40H60',5,'#ffb52e')},
 nice(p,h,o,t){T_(p,t,50,94,60,{mood:'win'});p.f('M50 34C30 18 38 4 50 14C62 4 70 18 50 34Z','#ff5d73')},
 win(p,h,o,t){T_(p,h,28,94,44,{mood:'win'});T_(p,t,72,94,48);for(const[x,y,c]of[[14,20,'#e4483a'],[34,10,'#ffc53d'],[54,22,'#1fa79a'],[74,10,'#d63a7e'],[88,28,'#3f8fd1']])p.b(x,y,9,6,1,c)},
 start(p,h,o){T_(p,h,20,92,36);T_(p,o,82,92,36);p.l('M34 84H66',4,'#ffb52e');arrow(p,82,34,Math.PI/2,.7,'#1fa79a')},
 away(p,h,o){T_(p,o,62,88,48,{a:.4});sw(p,30,40,18)},later(p,h,o){T_(p,o,40,92,46);p.e(74,30,20,20,'#fff6e4');p.l('M74 30V16M74 30H84',4,'#33214f')},
 one(p,h){T_(p,h,34,94,56,{mood:'up'});p.f('M58 30Q66 16 82 18Q96 24 94 40Q92 52 78 52L70 62L70 51Q58 46 58 30Z','#fff');p.l('M68 34h16',4,'#1fa79a')},
 stop(p,h,o){p.f('M34 8H66L92 34V66L66 92H34L8 66V34Z','#e4483a');T_(p,o,50,78,52)},
 // floor, fence, picture
 hold(p,h){T_(p,h,50,70,52);p.b(6,72,88,22,8,'#f06aa8');p.l('M30 74Q32 56 38 66M62 66Q70 58 70 74',6,'#f06aa8')},
 all(p,h,o){T_(p,o,50,68,50);p.b(6,70,88,20,4,'#a8623a')},solid(p,h){T_(p,h,50,68,56,{mood:'win'});p.b(6,70,88,20,4,'#a8623a');p.l('M14 80H86',3,'#ffcf6b')},
 stay(p,h,o){T_(p,o,50,92,54);p.f('M36 40V18q6-6 9 0v-6q6-6 9 0v6q7-5 9 1v24q-4 14-16 12q-14-2-20-18q3-6 9 3z','#ffd2a6')},
 wall(p,h,o){T_(p,o,34,84,42);p.l('M54 50H98M54 72H98',7,'#e4483a');for(const x of[60,76,92])p.b(x-5,34,10,60,4,'#fff3df')},
 look(p,h){p.b(10,14,80,72,10,'#33214f');p.b(16,20,68,60,6,'#8fd0e8');p.g.save();p.g.beginPath();p.g.rect(16,20,68,60);p.g.clip();T_(p,h,50,150,170);p.g.restore()},
 zoom(p,h,o){p.b(10,14,80,72,10,'#33214f');p.b(16,20,68,60,6,'#8fd0e8');p.b(16,66,68,14,0,'#5cb85c');T_(p,h,32,68,12);T_(p,o==='none'?'flag':o,66,68,12)},
 follow(p,h){p.b(8,22,84,62,10,'#33214f');p.b(14,28,72,50,6,'#8fd0e8');p.b(14,66,72,12,0,'#5cb85c');T_(p,h,44,70,36);p.l('M66 46h12M70 54h9',4,'#fff')},
 end(p){p.b(12,24,76,56,8,'#33214f');p.l('M36 40L64 66M64 40L36 66',8,'#fff')},five(p,h,o){T_(p,h,28,96,42,{mood:'win'});num(p,5,o,1)},ten(p,h,o){T_(p,h,28,96,42,{mood:'win'});num(p,10,o,1)},goalwin(p,h,o,t){ICO.win(p,h,o,t==='none'?'flag':t)},
 // extras
 grow(p,h){T_(p,h,18,94,26);T_(p,h,44,94,42);T_(p,h,76,94,66,{mood:'win'})},trail(p,h){['#e4483a','#ff9d2e','#ffd34d','#5cb85c','#3f8fd1'].forEach((c,i)=>p.l(`M4 ${46+i*8}Q34 ${26+i*8} 62 ${46+i*8}`,7,c));T_(p,h,72,86,50,{mood:'win'})},
 snd(p,h){T_(p,h,34,92,52,{mood:'up'});p.l('M72 62V24L92 18V54',5,'#d63a7e');p.e(65,64,8,6.500,'#d63a7e');p.e(85,56,8,6.500,'#d63a7e')},
 chase(p,h,o){T_(p,h,78,88,38,{mood:'ow',f:1});T_(p,o,28,90,48,{mood:'up'});sw(p,20,20,14)},dance(p,h,o){T_(p,o,34,92,46,{a:-.24,mood:'win'});T_(p,o,72,92,42,{a:.24,mood:'win',flip:1});p.l('M50 34V12L64 8V28',4,'#d63a7e');p.e(45,35,6,5,'#d63a7e');p.e(59,29,6,5,'#d63a7e')},
 bouncy(p,h){T_(p,h,50,58,46,{mood:'up',f:2});p.b(8,62,84,9,4,'#e4483a');p.l('M20 72l10 6l-10 6l10 6M50 72l10 6l-10 6l10 6M80 72l10 6l-10 6l10 6',4,'#8f9ab8')},flip(p,h){const g=p.g;g.save();g.translate(0,100);g.scale(1,-1);T_(p,h,50,80,58);p.b(6,82,88,12,3,'#5cb85c');g.restore()},
 sun(p){p.e(50,50,24,24,'#ffc53d');for(let i=0;i<8;i++){const a=i*TAU/8;p.l(`M${50+Math.cos(a)*32} ${50+Math.sin(a)*32}L${50+Math.cos(a)*42} ${50+Math.sin(a)*42}`,7,'#ff9d2e')}},
 rain(p){p.f('M24 56Q6 54 10 38Q16 24 32 28Q40 8 60 16Q72 22 72 32Q92 32 90 46Q88 56 76 56Z','#a9b4cf');p.l('M28 66l-5 14M48 68l-5 16M68 66l-5 14',6,'#3f8fd1')},snow(p){for(let i=0;i<3;i++){const a=i*Math.PI/3;p.l(`M${50-Math.cos(a)*36} ${50-Math.sin(a)*36}L${50+Math.cos(a)*36} ${50+Math.sin(a)*36}`,7,'#bfe4fa')}p.e(50,50,8,8,'#fff')},
 wind(p){p.l('M10 38H58Q74 36 70 24Q62 14 54 24M10 54H78Q94 54 90 70Q82 80 74 70M10 70H48Q60 72 56 82',7,'#8fc4e4')},night(p){p.b(6,6,88,88,18,'#241a52');p.f('M66 66A30 30 0 1 1 48 18A26 26 0 0 0 66 66Z','#ffe39a');p.e(74,28,3,3,'#fff');p.e(80,50,2.500,2.500,'#fff');p.e(62,16,2,2,'#fff')},
 stuff(p,h,o){for(const[x,y,a]of[[24,36,.3],[62,30,-.4],[42,66,.5],[82,70,-.2],[20,90,-.3],[58,98,.2]])T_(p,o==='none'?'pizza':o,x,y,28,{a,mood:'up'})},
 key(p){T_(p,'box',50,96,84)}
};
function num(p,n,o,small){const big=!small;const P={1:[[50,60]],3:[[26,54],[74,54],[50,80]],5:[[60,22],[80,22],[60,44],[80,44],[70,66]],7:[[20,40],[50,40],[80,40],[34,64],[66,64],[34,88],[66,88]],10:[],12:[]}[n];if(n===12)for(let i=0;i<12;i++)P.push([14+(i%4)*24,40+Math.floor(i/4)*24]);if(n===10)for(let i=0;i<10;i++)P.push([54+(i%3)*18,20+Math.floor(i/3)*20]);const s=n===1?60:n===3?38:n===7?28:n===5?22:n===12?24:20;for(const[x,y]of P)T_(p,o==='none'?'star':o,x,y+(n===1?28:n===3?14:6),s);if(big){const g=p.g;g.save();g.font='700 34px Fredoka,sans-serif';g.textAlign='center';g.lineWidth=8;g.lineJoin='round';g.strokeStyle='#fff6e4';g.strokeText(n,84,30);g.fillStyle='#e4483a';g.fillText(n,84,30);g.restore()}}
// which picture stands for which way of saying it
const WAYPIC={more:'n400',fewer:'fewer',n1:'n1',n3:'n3',n7:'n7',n12:'n12',show:'high',v2:'v2',push:'roll',ok:'reach',there:'start',look:'look',end:'end',need5:'five',need10:'ten',stopit:'stop',flip:'flip',wall:'wall'};
const icoBank=new Map();
function icon(id,px=84,o={}){const h=o.h||'pizza',b=o.o||'shark',t=o.t||h,key=[id,px,h,b,t,o.st||'clay',h==='mine'||b==='mine'?MYSTAMP:'',[h,b,t].some(x=>x.startsWith('box'))?[MYWORD,WORDO,WORDG]:''].join('|');let c=icoBank.get(key);if(!c){if(icoBank.size>220)icoBank.delete(icoBank.keys().next().value);const k=px/100;c=mk(px*1.16,px*1.16);const g=c.getContext('2d');g.setTransform(k,0,0,k,px*.08,px*.07);const f=ICO[id]||ICO[WAYPIC[id]];const p=new Pen(g,'clay',k,{});if(f)f(p,h,b,t);else T_(p,DRAW[id]?id:'box',50,94,84);icoBank.set(key,c)}
  const d=mk(c.width,c.height);d.getContext('2d').drawImage(c,0,0);d.className='ic';return d}
let MYSTAMP=0;
// a thing on a card, in the chosen look
function card(id,style,px=84){const c=mk(px,px),g=c.getContext('2d');g.imageSmoothingEnabled=style!=='pixel';put(g,id,style,px/2,px*.9,px*.76,{px:px*.76});c.className='ic';if(style==='pixel')c.style.imageRendering='pixelated';return c}
const placeBank=new Map();
function placeCard(pl,style,w=120,h=90){const key=[pl,style,w,h].join();let c=placeBank.get(key);if(!c){if(placeBank.size>40)placeBank.delete(placeBank.keys().next().value);const k=style==='pixel'?.34:1;c=mk(w*k,h*k);const g=c.getContext('2d');g.scale(k,k);g.drawImage(skyPic(pl,style,Math.ceil(w*k),Math.ceil(h*k),'sun'),0,0,w,h);const f=(kind,z,y)=>{const s=strip(pl,style,kind,kind==='ground'?64:72);const sh=z,sw=z*s.width/s.height;for(let x=-sw*.04;x<w;x+=sw)g.drawImage(s,x,y-(kind==='ground'?0:sh),sw+.5,sh)};g.imageSmoothingEnabled=style!=='pixel';f('far',h*.8,h*.79);if(PLACE[pl].mid)f('mid',h*.62,h*.79);if(PLACE[pl].props[0])putProp(g,pl,0,style,w*.78,h*.8,h*.34);f('ground',h*.4,h*.77);placeBank.set(key,c)}const d=mk(c.width,c.height);d.getContext('2d').drawImage(c,0,0);d.className='ic pl';if(style==='pixel')d.style.imageRendering='pixelated';return d}
