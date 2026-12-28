import re,subprocess,urllib.parse,os,sys
V=open('dl/VCSL.txt').read().split('\n');O=open('dl/VSCO-2-CE.txt').read().split('\n')
sel=[]
def pick(inst,src,pat):
    r=re.compile(pat);L=V if src=='VCSL' else O
    m=[l for l in L if r.search(l)]
    if not m: print('none',inst,pat)
    for l in m: sel.append((inst,src,l))
pick('piano','VCSL',r'Upright Piano, Knight/.*Player_vl2_rr1_(A|C#|F)\d\.wav')
pick('flute','VSCO',r'Flute/susvib/LDFlute_susvib_\w+_v1_1')
pick('clar','VSCO',r'Clarinet/susLong/.*_v2_rr1')
pick('clarst','VSCO',r'Clarinet/stac/.*(F3|A#3|D4|F4|D3)_v2_rr1')
pick('trump','VSCO',r'harmonM-sus/.*_v1_rr1')
pick('sax','VCSL',r'BrettTenor_NV_Main_.*_vl2_rr1')
pick('bass','VSCO',r'Solo Contrabass/Pizz/.*_v1_rr1')
pick('harp','VCSL',r'KSHarp_[A-G]\d_mf\d')
pick('vibes','VCSL',r'Vibes_soft_.*_v2_rr1')
pick('glock','VCSL',r'Glockenspiel/.*glock_medium_')
pick('pizz','VSCO',r'Viola Section/pizz/.*_v2_rr1')
pick('vpizz','VSCO',r'Violin Section/Pizz/.*(B4|D5|G4)_v2_rr1')
pick('vln','VSCO',r'Violin Section/susVib/.*_v1')
pick('celli','VSCO',r'Cello Section/susvib/.*_v1_1')
pick('marimba','VCSL',r'Marimba_hit_Outrigger_\w+_med_01')
pick('kalimba','VCSL',r'Kalimba, Kenya/')
pick('drum','VCSL',r'HiHat_(HitC_v[23]_rr[12]|HitO_rr1|Close_rr1|HitLoose_rr1)')
pick('drum','VCSL',r'susCymb1_hit_(stick_pp1|stick_mp1|bell_pp1|mp1)|susCymb1_cresc_2s')
pick('drum','VCSL',r'Shaker, Small/.*Mid_Shaker(HighFaster|LowFaster)_(Down|Up)_rr[12]')
pick('drum','VCSL',r'/Clap_rr[123]\.wav|SoloClap_vl2')
pick('drum','VCSL',r'Woodblock/wood_click(_mp|_f_rr1|2_mp|3_vl1)')
pick('drum','VCSL',r'Cajon_hit[123]_(mp|p)_rr1')
pick('drum','VCSL',r'Triangle1_Hit(M)?_v1_rr[12]|triangle1_hit_mp\.wav')
pick('drum','VCSL',r'Snare2_(taps_v4_rr[12]|HitNS_v2_rr1|HitSN_v3_rr1|rollSN_v2)|Snare3M_Xstick_v2_rr1|Snare4_Xstick_v2_rr1')
pick('drum','VCSL',r'Bass Drum 1/')
pick('drum','VCSL',r'Tambourine 1/')
pick('drum','VCSL',r'Finger Cymbals|Mark Trees/|Vibraslap/|Flexatone/|Hand Bells')
pick('bell','VCSL',r'chimes_\S+_(p|pp|f|ff)_rr')
pick('bone','VSCO',r'OldTrombone/Fall/')
pick('bsn','VSCO',r'Bassoon/stac/.*_v2_rr1')
pick('ocean','VCSL',r'Ocean Drum/')
pick('tail','VCSL',r'Ball Whistle')
print(len(sel))
os.makedirs('raw',exist_ok=True)
with open('urls.txt','w') as f:
    for inst,src,l in sel:
        repo='VCSL' if src=='VCSL' else 'VSCO-2-CE'
        u=f'https://raw.githubusercontent.com/sgossner/{repo}/master/'+urllib.parse.quote(l)
        o=f"raw/{inst}__{os.path.basename(l).replace(' ','_')}"
        if not os.path.exists(o): f.write(f'{u} {o}\n')
