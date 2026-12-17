"""Exercise current Firefox through a local, separately started GeckoDriver.
Run: python3 scripts/check-firefox.py --session-file /path/to/session.json
The optional session file is a WebDriver create-session response.
"""
import argparse,base64,json,os,time,urllib.request,urllib.error,subprocess
from pathlib import Path

parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=4446);parser.add_argument('--session-file');parser.add_argument('--benchmark',action='store_true');parser.add_argument('--headed',action='store_true');args=parser.parse_args()
endpoint=f'http://127.0.0.1:{args.port}';root=Path(__file__).resolve().parents[1];base=os.environ.get('MINAS_URL','http://127.0.0.1:5173/')
def call(method,path,body=None):
    req=urllib.request.Request(endpoint+path,data=None if body is None else json.dumps(body).encode(),method=method,headers={'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=150) as response:result=json.load(response)['value']
    except urllib.error.HTTPError as error:raise RuntimeError(error.read().decode()) from error
    if isinstance(result,dict) and result.get('error'):raise RuntimeError(str(result))
    return result
if args.session_file:
    session=json.loads(Path(args.session_file).read_text())['value']
else:
    binary=os.environ.get('MINAS_FIREFOX_BINARY','/Applications/Firefox.app/Contents/MacOS/firefox')
    session=call('POST','/session',{'capabilities':{'alwaysMatch':{'browserName':'firefox','moz:firefoxOptions':{'binary':binary,'args':[] if args.headed else ['-headless']}}}})
sid=session['sessionId'];prefix='/session/'+sid
def run(script,*values):return call('POST',prefix+'/execute/sync',{'script':script,'args':list(values)})
def wait(script,seconds=100):
    end=time.monotonic()+seconds
    while time.monotonic()<end:
        if run(script):return
        time.sleep(.2)
    raise AssertionError('Timed out: '+script)
def click(selector):
    element=call('POST',prefix+'/element',{'using':'css selector','value':selector})
    eid=element['element-6066-11e4-a52e-4f735466cecf'];call('POST',prefix+'/element/'+eid+'/click',{})
def keys(value,duration=40):
    call('POST',prefix+'/actions',{'actions':[{'type':'key','id':'keyboard','actions':[{'type':'keyDown','value':value},{'type':'pause','duration':duration},{'type':'keyUp','value':value}]}]})
checks=[]
def check(name,fn):
    try:
        detail=fn();checks.append({'name':name,'passed':True,'detail':detail});print('PASS '+name,flush=True)
    except Exception as error:
        checks.append({'name':name,'passed':False,'error':str(error)});print('FAIL '+name+': '+str(error),flush=True)
def truth(script):
    result=run(script)
    if not result:raise AssertionError(script)
    return result
try:
    call('POST',prefix+'/timeouts',{'script':120000,'pageLoad':120000,'implicit':0})
    call('POST',prefix+'/window/rect',{'width':1680,'height':1100})
    call('POST',prefix+'/url',{'url':base})
    wait('return !!(window.__MINAS__?.ready && window.__MINAS__?.collision.ready)')
    check('WebGL 2, seven levels, textures and local collision index',lambda:truth('const a=window.__MINAS__;return a.renderer.getContext() instanceof WebGL2RenderingContext && a.manifest.levels.length===7 && a.collision.ready && a.materials.cache.get("stone").map.image.width===1024;'))
    def places():
        click('[data-dialog="places-dialog"]');click('[data-view="citadel"]');wait('return !window.__MINAS__.flight.transitioning')
        truth('return window.__MINAS__.currentView.id==="citadel" && document.getElementById("places-dialog").open===false')
        (root/'docs/comparisons/firefox-citadel.png').write_bytes(base64.b64decode(call('GET',prefix+'/screenshot')))
    check('Landmark selection and screenshot',places)
    def overhead():
        keys('o');wait('return !window.__MINAS__.flight.transitioning')
        return truth('const a=window.__MINAS__,v=a.camera.position.clone();a.camera.getWorldDirection(v);return v.y < -.999;')
    check('Directly overhead keyboard view',overhead)
    def lighting():
        for preset in ('evening','night','morning','daylight'):
            click('#light-toggle')
            truth(f'return window.__MINAS__.options.light==="{preset}"')
    check('Time of day presets',lighting)
    def flight():
        run('window.__MINAS__.teleport([445,6,0],[380,6,0]);window.__MINAS__.flight.setSpeed(30);')
        click('#mode-drone');wait('return !!document.pointerLockElement',10);keys('w',1700)
        time.sleep(.45);position=run('return window.__MINAS__.camera.position.toArray()')
        assert 373<position[0]<410,position
        keys('\ue00c');wait('return !document.pointerLockElement',10)
        truth('return window.__MINAS__.flight.velocity.length()===0');return position
    check('Drone flight through the gate and Escape release',flight)
    def blur():
        run('document.exitPointerLock();');click('#capture-button');wait('return !!document.pointerLockElement',10)
        keys('e',180);run('window.dispatchEvent(new Event("blur"));');wait('return !document.pointerLockElement',10)
        truth('return window.__MINAS__.flight.keys.size===0 && window.__MINAS__.flight.velocity.length()===0');keys('1')
    check('Focus loss stops movement and releases capture',blur)
    def motion():
        run('window.__MINAS__.setReducedMotion(true);');click('#reset-button')
        return truth('return !window.__MINAS__.flight.transitioning && window.__MINAS__.currentView.id==="arrival";')
    check('Reset and reduced motion',motion)
    def resize():
        call('POST',prefix+'/window/rect',{'width':1280,'height':840});time.sleep(.3)
        return truth('const a=window.__MINAS__;return a.canvas.width===a.canvas.clientWidth && a.canvas.height===a.canvas.clientHeight && Math.abs(a.camera.aspect-innerWidth/innerHeight)<.001;')
    check('Window resizing',resize)
    if args.benchmark:
        def benchmark():
            call('POST',prefix+'/window/rect',{'width':2560,'height':1560});size=run('return [outerWidth,outerHeight,innerWidth,innerHeight]')
            call('POST',prefix+'/window/rect',{'width':2560+size[0]-size[2],'height':1440+size[1]-size[3]});time.sleep(.5)
            run('window.__MINAS__.setResolution(1);window.__MINAS__.setQuality("balanced");window.__MINAS__.setLight("daylight");window.__MINAS__.flight.orbit.enabled=false;')
            result=call('POST',prefix+'/execute/async',{'script':'''const done=arguments[arguments.length-1];
                const events=['pointerdown','pointerup','click','dblclick','keydown','keyup','wheel','input','change'];
                const isolate=event=>{event.preventDefault();event.stopImmediatePropagation();};
                for(const type of events)window.addEventListener(type,isolate,{capture:true,passive:false});
                const finish=result=>{for(const type of events)window.removeEventListener(type,isolate,true);done(result);};
                window.__MINAS__.runBenchmark(45000).then(finish).catch(error=>finish({error:error.message}));''','args':[]})
            if 'error' in result:raise RuntimeError(result['error'])
            result['metadata'].update({'browserVersion':session['capabilities']['browserVersion'],'headless':session['capabilities'].get('moz:headless'),'driver':'GeckoDriver '+session['capabilities'].get('moz:geckodriverVersion',''),'orbitInputDuringRecording':'disabled; scripted camera path only','controlsDuringRecording':'Native pointer and keyboard events isolated in the harness; visibility and resize cancellation remain active.'})
            try:
                output=lambda *a:subprocess.check_output(a,text=True).strip()
                result['metadata']['hardware']={'chip':output('/usr/sbin/sysctl','-n','machdep.cpu.brand_string'),'memoryBytes':int(output('/usr/sbin/sysctl','-n','hw.memsize')),'macOS':output('/usr/bin/sw_vers','-productVersion')}
            except (OSError,subprocess.SubprocessError):pass
            mode='headless' if session['capabilities'].get('moz:headless') else 'headed'
            (root/f'docs/validation/benchmark-firefox-balanced-{mode}-1.json').write_text(json.dumps(result,indent=2)+'\n')
            return {k:result[k] for k in ['medianFps','meanFps','minimumOneSecondFps','onePercentLowFps']}
        check('1440p performance flight',benchmark)
    check('WebGL unavailability has a visible recovery message',lambda:(call('POST',prefix+'/url',{'url':base+'?webgl=off'}),truth('return !document.getElementById("fatal-error").hidden && document.getElementById("error-title").textContent.includes("WebGL 2")'))[-1])
finally:
    report={'browser':session['capabilities'],'checks':checks,'capturedAt':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime())}
    (root/'docs/validation/firefox-tests.json').write_text(json.dumps(report,indent=2)+'\n')
    call('DELETE',prefix)
if any(not c['passed'] for c in checks):raise SystemExit(1)
