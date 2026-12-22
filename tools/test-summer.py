"""Drive the new campaign with actual Chrome inputs. No teleports or save injection.

Usage: python tools/test-summer.py <file.html | http://127.0.0.1:8787/index.html> [--touch] [--screens DIR]
"""
import argparse
from pathlib import Path
import json
import runpy
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
CLOCK = runpy.run_path(str(ROOT / "tools/test-gameplay.py"))["FRAME_CLOCK"]
TAPES = json.loads(subprocess.check_output(["node", "-e",
    """const script=require('./tools/test-summer-routes.js');
    console.log(JSON.stringify([0,1,2].map(i=>[script(i,false),script(i,true)])));"""], cwd=ROOT))


def test(source, touch, screens):
    local = not source.startswith(("https:", "http:"))
    base = Path(source).resolve().as_uri() if local else source
    url = base + ("&" if "?" in base else "?") + "campaign=1&debug=1"
    size = dict(width=390, height=844) if touch else dict(width=1280, height=720)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport=size, is_mobile=touch, has_touch=touch, offline=local)
        cdp = page.context.new_cdp_session(page)
        page.add_init_script(CLOCK)
        errors = []
        requests = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text[:300]) if msg.type == "error" else None)
        page.on("request", lambda r: requests.append(r.url[:120]) if r.url.startswith(("https:","http:")) else None)
        page.on("response", lambda r: errors.append(str(r.status)+" "+r.url[:110]) if r.status>=400 else None)

        def load():
            page.goto(url)
            page.wait_for_selector("#loading", state="hidden", timeout=45000)
            assert page.evaluate("""()=>{
              const v=summerDebug.view;
              for(const [actor,driver,head] of [[v.player.actor,'HaogeReviewed','Hao • face'],
                   [v.chaser.actor,'Huaqiang','Qiang • face']]) {
                const rig=actor.userData,base=rig.model.getObjectByName(driver),face=rig.model.getObjectByName(head);
                if(!rig.tailored || !base?.isSkinnedMesh || base.visible || !face?.isSkinnedMesh ||
                   !face.visible || face.skeleton!==base.skeleton ||
                   face.geometry.attributes.position.count<15000 || !face.material.map?.image)return false;
                let surfaces=0;
                rig.model.traverse(m=>{
                  if(!m.isSkinnedMesh || !m.visible || m.skeleton!==base.skeleton)return;
                  surfaces++;
                  const geo=m.geometry,attrs=geo.attributes;
                  for(const [name,attr] of Object.entries(attrs)){
                    if(attr.count!==attrs.position.count || attr.array.some(x=>!Number.isFinite(x)))
                      throw Error(m.name+' invalid attribute '+name);
                  }
                  if(geo.index.array.some(i=>i>=attrs.position.count) ||
                    attrs.skinIndex.array.some(i=>i>=base.skeleton.bones.length))throw Error('Invalid topology '+m.name);
                });
                if(surfaces<8)return false;
              }
              return v.player.actor.userData.isPureGLB && v.chaser.actor.userData.refinedChaser &&
                v.renderer.shadowMap.enabled && !!v.player.holder.getObjectByName('Gold link watch • indices and hands') &&
                !!v.chaser.holder.getObjectByName('Rider • sculpted grip') &&
                !!v.chaser.holder.getObjectByName('ScooterJiaE7168')}""")
            page.evaluate("""()=>{
              const v=summerDebug.view, render=v.renderer.render;
              window.stepUntil=(d)=>{
                let n=0; const s=summerDebug.state;
                // Skip only intermediate WebGL submits. The same RAF, input, game logic,
                // HUD, timing and sound code runs at every tick of the test clock.
                v.renderer.render=()=>{};
                try {
                  while(s.status==='playing' && s.d<d && ++n<2000) advanceGameFrames(1);
                } finally { v.renderer.render=render; }
                if(n>=2000) throw Error('Stalled at '+s.d);
                return s.d;
              };
              window.photo=()=>{v.renderer.render(v.scene,v.camera);};
            }""")

        def click(selector):
            element = page.locator(selector)
            if touch:
                element.tap()
            else:
                element.click()

        def shot(name):
            if not screens:
                return
            if page.evaluate("summerDebug.mode==='run'"):
                page.evaluate("photo()")
            page.wait_for_timeout(260)
            page.screenshot(path=str(screens / (name+".jpg")), quality=93)

        def advance(d):
            return page.evaluate("stepUntil", d)

        def swipe(k):
            dx,dy = dict(L=(-68,0), R=(68,0), U=(0,-68), D=(0,68))[k]
            for action,points in [
                ("touchStart",[dict(x=196,y=510)]), ("touchMove",[dict(x=196+dx,y=510+dy)]), ("touchEnd",[])]:
                cdp.send("Input.dispatchTouchEvent",dict(type=action,touchPoints=points))

        def press(k):
            if touch:
                swipe(k)
            else:
                page.keyboard.press(dict(L="ArrowLeft",R="ArrowRight",U="ArrowUp",D="ArrowDown")[k])

        load()
        shot("home")
        click("#castBtn")
        assert page.locator("#castName").inner_text()=="郝哥"
        click("#spinRight")
        click("#castZoom")
        shot("cast-hao")
        click("#castDetail")
        shot("cast-watch")
        click("#castZoom")
        click("#castOther")
        assert page.locator("#castName").inner_text()=="刘华强"
        click("#castZoom")
        shot("cast-hua")
        click("#castZoom")
        shot("cast-hua-close")
        click("#castDetail")
        shot("cast-scooter")
        click("#spinLeft")
        click("#placesTab")
        for n, title in enumerate(("郝哥瓜摊","修车铺","大碗面馆","手推车","送货车","末班渡轮")):
            assert page.locator("#castName").inner_text()==title, (title,page.locator("#castName").inner_text(),errors)
            assert page.locator("#placeSteps button").nth(n).get_attribute("aria-pressed")=="true"
            assert page.evaluate("""()=>{const r=summerDebug.view.renderer;
              return r.info.render.triangles>1000 && r.getContext().getError()===0}""")
            shot(f"place-{n}")
            click("#castZoom")
            assert page.locator("#castZoom").inner_text()=="全景"
            if n in (0,2,5):
                shot(f"place-{n}-near")
            if touch:
                swipe("L")
            else:
                page.keyboard.press("ArrowRight")
                page.keyboard.press("ArrowUp")
            click("#castOther")
        click("#placeSteps button:nth-child(4)")
        assert page.locator("#castName").inner_text()=="手推车"
        click("#peopleTab")
        assert page.locator("#castName").inner_text()=="刘华强" and page.evaluate("summerDebug.state===null")
        click("#castBack")
        click("#homeTools .sound")
        assert page.evaluate("summerDebug.book.muted")
        click("#homeTools .sound")
        assert not page.evaluate("summerDebug.book.muted")
        click("#helpBtn")
        shot("help")
        click("#close")
        click("#mapBtn")
        assert page.locator(".level:disabled").count() == 2
        shot("map")
        click("#close")
        click("#startBtn")
        advance(4)
        assert page.evaluate("""()=>{ const v=summerDebug.view;
          return !!v.scene.getObjectByName('郝哥瓜摊') && !!v.scene.getObjectByName('行人回头') &&
            !!v.scene.getObjectByName('棚顶捷径') && v.renderer.getContext().getError()===0;}""")
        shot("launch")
        press("U")
        advance(6)
        press("U")
        advance(7)
        assert page.evaluate("summerDebug.state.jumps") == 2
        press("D")
        advance(9)
        assert page.evaluate("summerDebug.state.slide>0")
        press("R")
        advance(12)
        assert page.evaluate("summerDebug.state.lane") == 1
        click("#pauseBtn")
        shot("pause")
        d = page.evaluate("summerDebug.state.d")
        page.evaluate("advanceGameFrames(35)")
        assert page.evaluate("summerDebug.mode==='pause'&&summerDebug.state.d") == d
        click("#actions button:first-child")
        advance(23)
        page.evaluate("window.dispatchEvent(new Event('blur'))")
        assert page.evaluate("summerDebug.mode") == "pause"
        click("#actions button:nth-child(2)")
        advance(540)
        assert page.evaluate("summerDebug.state.status") == "caught"
        shot("caught")
        click("#actions button:first-child")
        assert page.evaluate("summerDebug.state.hearts===3 && summerDebug.state.d===0")
        for i in range(3):
            hard = int(not touch)
            for d,k in TAPES[i][hard]:
                advance(d)
                if page.evaluate("summerDebug.mode") != "run":
                    detail = page.evaluate("[summerDebug.mode,summerDebug.state.index,summerDebug.state.d,document.querySelector('#panelTitle').textContent]")
                    raise AssertionError(f"Run ended before {d} m {detail} {errors}")
                if i==0 and d in (27,65,92,132,208,181):
                    shot(f"street-{d}")
                if touch and d in (132,208):
                    click("#goLeft" if k=="L" else "#goRight")
                else:
                    press(k)
                if i==0 and d in (65,92,132,181,208):
                    advance(d+2.6)
                    shot(f"action-{d}")
                if i==0 and d==132:
                    assert page.evaluate("summerDebug.state.selected===1")
                if d in (238,243,405,397,572):
                    shot(f"stage-{i+1}-{d}")
            if i==0:
                advance(495)
                assert page.evaluate("summerDebug.state.charge===SummerCourse.TANK")
                if touch:
                    click("#skill")
                else:
                    page.keyboard.press("e")
                advance(500)
                assert page.evaluate("summerDebug.state.dash>0")
                shot("dash")
            advance(1000)
            summary = page.evaluate("""()=>{let s=summerDebug.state;
              return [s.status,s.arm,s.gold,s.hits,s.cuts,s.perfect,SummerCourse.rating(s),s.time];}""")
            assert summary[0]=="complete" and summary[6]==3, summary
            assert summary[1]==([-1,1,-1][i] if touch else [1,-1,1][i]), summary
            assert summary[4]>=1 and summary[5]==i+2, summary
            if i:
                assert page.evaluate("""()=>{const v=summerDebug.view;
                  return !!v.scene.getObjectByName('东江 • 水面')?.material.uniforms.clock.value &&
                    !!v.scene.getObjectByName('江面渡轮') && v.renderer.getContext().getError()===0;}""")
            print(i+1, summary, flush=True)
            shot(f"result-{i+1}")
            if i==0:
                load()
                assert page.locator("#startBtn").inner_text()=="继续跑"
                click("#startBtn")
            elif i==1:
                click("#actions button:first-child")
        click("#actions button:nth-child(2)")
        assert page.locator(".level:disabled").count()==0
        assert "9 / 9" in page.locator("#panelTitle").inner_text()
        shot("cleared")
        click("#challenge")
        assert page.evaluate("summerDebug.state.challenge && summerDebug.state.hearts===1")
        advance(60)
        assert page.evaluate("summerDebug.state.status==='caught'")
        click("#actions button:first-child")
        for i in range(3):
            for d,k in TAPES[i][0]:
                advance(d)
                press(k)
            # Transition to the next district without a click or an injected state.
            page.evaluate("""i=>{
              const v=summerDebug.view, render=v.renderer.render;
              v.renderer.render=()=>{};
              try {
                for(let ticks=0;ticks<300&&summerDebug.mode==='run'&&summerDebug.state.index===i;ticks++)
                  advanceGameFrames(1);
              } finally {v.renderer.render=render;}
            }""",i)
        assert page.evaluate("summerDebug.state.status==='complete'&&summerDebug.state.gold===9&&summerDebug.book.challengeBest>0")
        shot("challenge-finish")
        click("#actions button:nth-child(2)")
        assert page.evaluate("summerDebug.book.records.every(r=>r.stars===3&&r.score<summerDebug.book.challengeBest)")
        load()
        assert page.evaluate("summerDebug.book.challengeBest>0&&summerDebug.book.records.every(r=>r.stars===3)")
        click("#mapBtn")
        click(".level:first-child")
        assert page.evaluate("summerDebug.state.index===0")
        assert not errors, errors
        assert not requests if local else all(r.startswith(("http://127.0.0.1:", "http://localhost:")) for r in requests),requests
        browser.close()
        print("PASS", "touch" if touch else "keyboard", "offline" if local else "http",len(requests),"HTTP requests")


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("source")
    parser.add_argument("--touch",action="store_true")
    parser.add_argument("--screens",type=Path)
    args=parser.parse_args()
    if args.screens:
        args.screens.mkdir(parents=True,exist_ok=True)
    test(args.source,args.touch,args.screens)
