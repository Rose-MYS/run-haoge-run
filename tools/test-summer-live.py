"""A normal-speed playthrough. Chrome owns the clock and draws every animation frame.
There is no save injection or state mutation. Durations and frame rates are observational.
"""
import argparse
from pathlib import Path
import runpy
import time

from playwright.sync_api import sync_playwright

TAPES = runpy.run_path(str(Path(__file__).with_name('test-summer.py')))['TAPES']


def play(path, safe):
    errors = []
    url = path if path.startswith(('https://','http://')) else Path(path).resolve(strict=True).as_uri()
    keys = {'L':'ArrowLeft','R':'ArrowRight','U':'ArrowUp','D':'ArrowDown'}
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width':1280,'height':720}, offline=url.startswith('file:'))
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text[:360]) if m.type=='error' else None)
        begin = time.monotonic()
        page.goto(url+('&' if '?' in url else '?')+'debug=1&campaign=1')
        page.wait_for_selector('#castBtn:enabled',timeout=45000)
        print('Ready after',round(time.monotonic()-begin,2),'s',flush=True)
        page.evaluate("""()=>{
          const r=summerDebug.view.renderer,gl=r.getContext(),gpu=gl.getExtension('WEBGL_debug_renderer_info');
          window.system=gpu?gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):'unknown';
          window.samples=[[],[],[]];
          window.entrance=[0,0,0];
          function record(t) {
            if(summerDebug.mode==='run'){
              const s=summerDebug.state;
              if(s.time>0)samples[s.index].push([t,s.d,r.info.render.triangles,r.info.render.calls]);
              else entrance[s.index]=t;
            }
            requestAnimationFrame(record)
          }
          requestAnimationFrame(record);
        }""")
        print(page.evaluate('window.system'),flush=True)
        for i in range(3):
            page.locator('#actions button:first-child' if i else '#startBtn').click()
            for d, action in TAPES[i][0 if safe else 1]:
                page.wait_for_function("d=>summerDebug.state.d>=d||summerDebug.mode!=='run'",arg=d,timeout=25000)
                assert page.evaluate("summerDebug.mode==='run'"), (i, d, errors)
                page.keyboard.press(keys[action])
            page.wait_for_function("summerDebug.mode==='result'",timeout=20000)
            result=page.evaluate("""()=>{
              const s=summerDebug.state, f=samples[s.index],deltas=f.slice(1).map((v,i)=>v[0]-f[i][0]).sort((a,b)=>a-b);
              const seconds=(f.at(-1)[0]-f[0][0])*.001;
              return {stage:s.index+1, status:s.status, gold:s.gold, stars:SummerCourse.rating(s),hits:s.hits,
                turns:s.perfect, arm:s.arm,time:+s.time.toFixed(2),elapsed:+seconds.toFixed(2),
                firstStepMs:Math.round(f[0][0]-entrance[s.index]),
                frames:f.length,fps:+((f.length-1)/seconds).toFixed(1),p95:+deltas[Math.floor(deltas.length*.95)].toFixed(2),
                peakTriangles:Math.max(...f.map(row=>row[2])),peakCalls:Math.max(...f.map(row=>row[3])),
                stalls:f.filter((v,i)=>i&&v[0]-f[i-1][0]>120).map((v,i)=>+v[1].toFixed(2)).slice(0,20),
                gl:summerDebug.view.renderer.getContext().getError()};
            }""")
            print(result,flush=True)
            assert not errors, errors
            assert result['gl']==0 and result['stars']==3 and result['status']=='complete'
            assert result['turns']==i+2 and result['arm']==([-1,1,-1] if safe else [1,-1,1])[i]
        browser.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('path')
    parser.add_argument('--safe',action='store_true')
    args=parser.parse_args()
    play(args.path,args.safe)
