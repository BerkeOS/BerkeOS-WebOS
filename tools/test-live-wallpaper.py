#!/usr/bin/env python3
"""Canlı duvar kağıdı + ayar yedeği duman testi (Playwright/Chromium).
Kullanım: python3 tools/test-live-wallpaper.py   (proje kökünden)"""
import threading, http.server, socketserver, os, sys, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(s, *a): pass
socketserver.ThreadingTCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs, fails = [], []
def check(name, cond):
    print(('OK   ' if cond else 'FAIL ') + name)
    if not cond: fails.append(name)
with sync_playwright() as p:
    exe = os.environ.get('CHROMIUM', '/opt/pw-browsers/chromium')
    b = p.chromium.launch(executable_path=exe if os.path.exists(exe) else None, args=['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    ctx = b.new_context(viewport={'width': 1366, 'height': 900}, service_workers='block', permissions=['microphone'])
    ctx.add_init_script("try{localStorage.setItem('berkeos_installed','true');localStorage.setItem('berkeos_lang','en')}catch(e){}")
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'TUNNEL' not in m.text else None)
    pg.goto(f'http://127.0.0.1:{port}/index.html'); pg.wait_for_timeout(7000)
    pg.evaluate("document.getElementById('boot-screen')&&document.getElementById('boot-screen').remove()")
    E = pg.evaluate
    ids = E("LiveWallpaperModes.ids()")
    check('en az 22 kayıtlı 2B mod', len(ids) >= 22)
    for m in ids:
        E(f"LiveWallpaper.setMode('{m}')"); pg.wait_for_timeout(250)
    check('tüm modlar hatasız çiziliyor', not errs)
    E("LiveWallpaper.setMode('particles'); LiveWallpaper.setAutoPause({on:true,saver:true}); LiveWallpaper._pcAt=0")
    E("PowerModes.current='saver'"); pg.wait_for_timeout(700)
    t1 = E("LiveWallpaper.t"); pg.wait_for_timeout(700); t2 = E("LiveWallpaper.t")
    check('güç tasarrufunda durur', abs(t2 - t1) < 1e-6)
    E("PowerModes.current='balanced'"); pg.wait_for_timeout(1200)
    check('koşul bitince devam eder', E("LiveWallpaper.t") > t2)
    E("LiveWallpaper.setPerMode(true); LiveWallpaper.setMode('rain'); LiveWallpaper.setSpeed(2); LiveWallpaper.setMode('snow')")
    check('mod başı ayar ayrı', E("LiveWallpaper.getSpeed()") == 1 and E("(LiveWallpaper.setMode('rain'),LiveWallpaper.getSpeed())") == 2)
    E("LiveWallpaper.setPerMode(false)")
    E("MusicState.analyser={frequencyBinCount:64,getByteFrequencyData(a){a.fill(200)}}; MusicState.audioEl={paused:false}; LiveWallpaper.setMusic(true); LiveWallpaper._audio(0.05)")
    check('müzik düzeyi okunuyor', E("LiveWallpaper.lvl") > 0.1)
    E("LiveWallpaper.setMusic(false)")
    check('mikrofon başlar', E("LiveWallpaper.setMic(true)") is True); E("LiveWallpaper.setMic(false)")
    h = E("new Date().getHours()")
    E(f"LiveWallpaper.setSched({{on:true,day:'sakura',night:'stars',from:{h},to:{(h+1)%24}}})")
    check('gece modu uygulanır', E("LiveWallpaper.mode") == 'stars')
    E("LiveWallpaper.setSched({on:false})")
    E("LiveWallpaper.applyPreset(LiveWallpaper.BUILTIN.focus)")
    check('preset uygulanır', E("[LiveWallpaper.mode,LiveWallpaper.getDensity()]") == ['particles', 40])
    nm = E("LiveWallpaper.savePreset('Test')"); check('preset kaydedilir', nm == 'Test' and 'Test' in E("LiveWallpaper.getPresets()"))
    E("LiveWallpaper.deletePreset('Test')")
    check('kötü ad reddedilir', E("LiveWallpaper.savePreset('   ')") == '')
    E("LiveWallpaper.setOverlay(true)"); check('bindirme karartmayı kapatır', E("LiveWallpaper.effectiveDim()") == 0); E("LiveWallpaper.setOverlay(false)")
    E("openApp('settings')"); pg.wait_for_timeout(2000); E("switchSettingsTab('personalization')"); pg.wait_for_timeout(2500)
    check('önizleme canvasları çizildi', E("document.querySelectorAll('canvas[data-lw-thumb][data-done]').length") >= 20)
    E("switchSettingsTab('system')"); pg.wait_for_timeout(500)
    E("SettingsBackup.setAuto(true)")
    for i in range(9): E("SettingsBackup.autoRun(true)")
    check('otomatik yedek en çok 7', len(E("SettingsBackup.autoList()")) == 7)
    data = E("SettingsBackup.build().data")
    bad = [k for k in list(data['device']) + list(data['user_scope']) if any(x in k for x in ('_enc', 'vault', 'api_key', 'auto_backup_'))]
    check('yedekte gizli anahtar yok', not bad)
    check('yedek doğrulanır', E("(t)=>SettingsBackup.validate(t).ok", json.dumps(data)) is True)
    check('geçersiz dosya reddedilir', E("SettingsBackup.validate('{\"a\":1}').ok") is False)
    E("settingsSearchInput('overlay')"); pg.wait_for_timeout(300)
    check('ayar araması yeni özelliği bulur', E("(document.getElementById('settings-sidebar')._searchResults||[]).length") > 0)
    n = E("CommandPalette.commands().filter(c=>c.id.indexOf('cmd:lw_')===0).length"); check('palet komutları', n >= 25)
    b.close()
check('JS hatası yok', not errs)
if errs: print('\n'.join(errs[:10]))
print('SONUÇ:', 'BAŞARISIZ %d' % len(fails) if fails else 'HEPSİ GEÇTİ'); sys.exit(1 if fails else 0)
