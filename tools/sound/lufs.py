import subprocess,re,sys
def lufs(p):
    e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    s=e[e.rfind('Summary'):];return float(re.search(r'I:\s+(-?[\d.]+|-inf)',s)[1]),float(re.search(r'Peak:\s+(-?[\d.]+|-inf)',s)[1])
if __name__=='__main__':
    for p in sys.argv[1:]:print(p,*lufs(p))
