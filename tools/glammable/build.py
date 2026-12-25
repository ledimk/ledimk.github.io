#!/usr/bin/env python3
"""Builds the clickable Glammable in play/glammable from the app's own code.

    python3 tools/glammable/build.py ~/Desktop/beauty-booking

The app's folder is only read. The work happens in a temporary copy without its .env,
so no key or address of the back end can end up here. Run tools/stamp.py afterwards.

What differs from the app: sample data only, a picture of London for the map (map.html draws it),
no question about location, a made-up email with the code filled in, and nothing kept after a reload.
"""
import glob, json, os, re, shutil, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
OUT = os.path.join(HERE, '../../play/glammable/')
O = os.path.join(os.path.abspath(os.path.expanduser(sys.argv[1])), '')
R = tempfile.mkdtemp(prefix='glammable-') + '/'
D = R + 'dist/'

for d in ('app', 'src'): shutil.copytree(O + d, R + d)
for n in ('package.json', 'tsconfig.json'): shutil.copy(O + n, R)
subprocess.run(['cp', '-cR', O + 'node_modules', R + 'node_modules'], check=True)   # a clone, so it takes no extra space
conf = json.load(open(O + 'app.json')); conf['expo']['name'] = 'Glammable'; conf['expo'].setdefault('experiments', {})['baseUrl'] = '/play/glammable'
json.dump(conf, open(R + 'app.json', 'w'), indent=2)
shutil.copytree(HERE + 'demo', R + 'demo'); shutil.copy(HERE + 'metro.config.js', R); shutil.copy(HERE + 'MastersMap.web.tsx', R + 'src/components/')
os.mkdir(R + 'public'); shutil.copy(HERE + 'london.webp', R + 'public/')


def edit(f, *subs):
    s = open(O + f).read()
    for a, b in subs:
        assert s.count(a) == 1, (f, a, s.count(a))
        s = s.replace(a, b)
    open(R + f, 'w').write(s)


edit('app/sign-in.tsx',
 ('useState("");\n  const [code, setCode] = useState("");','useState("emma@example.com");\n  const [code, setCode] = useState("");'),
 ('      setStep("code");\n','      setStep("code");\n      setCode("12345678");\n'),
 ('`We\'ll email you a ${OTP_LENGTH}-digit code. No password needed.`','`The app emails you an ${OTP_LENGTH}-digit code, so there’s no password to remember. This demo sends nothing and the address is made up, so just tap Send code.`'),
 ('`Enter the code we sent to ${email.trim()}.`','`The app sends a code to ${email.trim()}. Here it’s filled in for you.`'),
 ('          {api.mode === "mock" && step === "code" ? ` (Demo mode: any ${OTP_LENGTH} digits work.)` : ""}\n',''),
 ('            autoComplete="email"\n            textContentType="emailAddress"\n            autoFocus\n','            autoComplete="off"\n'),
 ('            autoComplete="one-time-code"\n            textContentType="oneTimeCode"\n            autoFocus\n','            autoComplete="off"\n'))
edit('app/(tabs)/profile.tsx',('"Demo mode · data stored on this device"','"Demo · nothing here is saved"'))
edit('app/booking/[id].tsx',('import { Alert, ScrollView, View } from "react-native";','import { ScrollView, View } from "react-native";\nimport { ask } from "../../demo/ask";'),('Alert.alert(','ask('))
edit('src/data/masters.ts',('Russian manicure & nail art','Dry manicure & nail art'),('Russian-style cuticle work + gel.','Dry cuticle work + gel.'))
edit('app/_layout.tsx',('import { SafeAreaProvider } from "react-native-safe-area-context";','import { SafeAreaInsetsContext, SafeAreaProvider } from "react-native-safe-area-context";\nimport { Bridge } from "../demo/Bridge";'),
 ('        <AppProvider>\n','        {/* The drawn phone on the page has round corners, so keep clear of them. */}\n        <SafeAreaInsetsContext.Provider value={{ top: 12, bottom: 14, left: 0, right: 0 }}>\n        <AppProvider>\n          <Bridge />\n'),
 ('        </AppProvider>\n','        </AppProvider>\n        </SafeAreaInsetsContext.Provider>\n'))
s=open(R+'demo/Bridge.tsx').read()
s=s.replace('import { computeDays } from "./slots";\nimport { useApp } from "@/state/AppStore";','import { useApp } from "@/state/AppStore";\nimport { firstSlot } from "./slots";').replace('(await computeDays("lena", 60)).toISOString()','(await firstSlot("lena", 60)).toISOString()')
open(R+'demo/Bridge.tsx','w').write(s)
edit('app/(tabs)/_layout.tsx',('tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border }','tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 74 }'))

subprocess.run(['npx', 'expo', 'export', '--platform', 'web', '--output-dir', 'dist'], cwd=R, check=True, stdout=subprocess.DEVNULL, env={**os.environ, 'EXPO_OFFLINE': '1', 'EXPO_NO_TELEMETRY': '1', 'CI': '1'})

# one folder, without the fonts the app doesn't use
h=open(D+'index.html').read(); js=re.findall(r'<script src="([^"]+)" defer',h); assert js,h
js_all=''.join(open(p).read() for p in glob.glob(D+'_expo/**/*.js',recursive=True))
assert not re.search(r'supabase\.co|eyJhbGci|EXPO_PUBLIC_SUPABASE',js_all),'a key or address of the back end is in the bundle'
used=[]
for p in glob.glob(D+'assets/**/*.*',recursive=True):
    n=os.path.basename(p)
    if re.match(r'(DMSans_(400Regular|500Medium|700Bold)|Fraunces_600SemiBold|Ionicons)\.',n): used.append(p)
    else: os.remove(p)
assert len(used)==5,used
for r,ds,fs in os.walk(D,topdown=False):
    if not os.listdir(r): os.rmdir(r)
reset=re.search(r'<style id="expo-reset">(.*?)</style>',h,re.S)[1]
page='''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Glammable, the app to try</title>
<link rel="icon" href="../../assets/icon.svg" type="image/svg+xml">
<style>%s
body{background:#fff}
button{font:inherit}
.map{position:absolute;inset:0;overflow:hidden;overflow:clip;background:#F4F1EE;cursor:grab;user-select:none;-webkit-user-select:none}.map:active{cursor:grabbing}
.map__in{position:absolute;left:0;top:0;transform-origin:0 0}.map__in.glide{transition:transform .35s cubic-bezier(.2,.7,.2,1)}
.map__in>img{display:block;pointer-events:none}
.map__by{position:absolute;left:50%%;transform:translateX(-50%%);font:10px/1.2 DMSans_400Regular,sans-serif;color:#525252;background:#ffffffb3;padding:2px 6px;border-radius:6px;white-space:nowrap;pointer-events:none}
.wait{position:absolute;inset:0;margin:0;display:grid;place-items:center;font:600 26px Georgia,serif;color:#0a0a0a}
.pin{position:absolute;width:44px;height:44px;margin:-22px;padding:0;border:0;background:none;display:flex;align-items:center;justify-content:center;cursor:pointer;transform:scale(var(--back));z-index:1}
.pin--on{z-index:10}
.pin__dot{width:16px;height:16px;border-radius:50%%;background:#0a0a0a;border:2.5px solid #fff;box-shadow:0 2px 8px #0004;animation:pop .32s both}
.pin__card{flex:none;display:flex;align-items:center;gap:5px;padding:3px 10px 3px 3px;border-radius:99px;background:#0a0a0a;border:2px solid #fff;color:#fff;font:12px DMSans_700Bold,sans-serif;white-space:nowrap;box-shadow:0 4px 14px #0004;animation:pop .25s both}
.pin__card img{width:30px;height:30px;border-radius:50%%;background:#eee}
.pin:focus-visible{outline:3px solid #1655DA;border-radius:12px}
.me{position:absolute;width:14px;height:14px;margin:-7px;border-radius:50%%;background:#1655DA;box-shadow:0 0 0 3px #fff,0 0 0 14px #1655da2e;transform:scale(var(--back))}
@keyframes pop{from{transform:scale(0)}}
.ask{width:min(300px,86vw);padding:20px;border:0;border-radius:20px;font:15px/1.4 DMSans_400Regular,sans-serif;text-align:center}
.ask::backdrop{background:#0006}
.ask h2{margin:0 0 6px;font:17px DMSans_700Bold,sans-serif}.ask p{margin:0 0 14px;color:#525252}
.ask button{display:block;width:100%%;min-height:46px;margin-top:8px;border:1px solid #e5e5e5;border-radius:99px;background:#fff;font:15px DMSans_700Bold,sans-serif;cursor:pointer}
.ask .destructive{background:#0a0a0a;border-color:#0a0a0a;color:#fff}
@media (prefers-reduced-motion:reduce){.map__in.glide{transition:none}.pin__dot,.pin__card{animation:none}}
/* on its own in a wide window, the app sits in a phone */
.stand{display:grid;place-items:center;height:100vh;background:#F1F1EF}
.stand iframe{width:390px;height:min(calc(100vh - 90px),800px);border:10px solid #14130F;border-radius:52px;background:#fff}
.story{position:fixed;left:20px;top:18px;color:#14130F;font:15px system-ui,sans-serif}
</style>
</head>
<body>
<noscript>The app needs JavaScript.</noscript>
<div id="root"><p class="wait">Glammable</p></div>
<script>
if (parent === window && innerWidth > 500) {
  document.body.className = 'stand';
  document.body.innerHTML = '<a class="story" href="../../work/glammable.html">← Back to the story</a><iframe title="Glammable" src="index.html"></iframe>';
} else {
  history.replaceState(null, '', '/play/glammable/');   // the app reads its first screen from the address
  for (const src of %s) { const s = document.createElement('script'); s.src = src; s.async = false; document.body.append(s); }
}
</script>
</body>
</html>
''' % (reset, js)
open(D+'index.html','w').write(page)
for f in ('metadata.json','favicon.ico'):
    if os.path.exists(D+f): os.remove(D+f)
if os.path.isdir(OUT): shutil.rmtree(OUT)
shutil.copytree(D,OUT)
t=0
for r,_,fs in os.walk(OUT):
    for f in fs: t+=os.path.getsize(os.path.join(r,f))
print('files',sum(len(f) for _,_,f in os.walk(OUT)),'total',round(t/1e6,2),'MB')
shutil.rmtree(R)   # the temporary copy made above
