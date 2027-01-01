import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 t=b.new_page(viewport={'width':370,'height':740})
 t.on('pageerror',lambda e:print(str(e)[:150]))
 t.on('console',lambda e:print(e.text[:155]))
 t.goto(Path('index.html').resolve().as_uri())
 t.evaluate("moving=false;data.sex=1;look=preset(1);data.character=1;$('gallery').hidden=true;refresh();pose=goal();paint(true)")
 t.screenshot(path='/tmp/startfit.jpg')
 t.set_input_files('#dressInput',os.environ['TEST_DRESS'])
 for _ in range(240):
  t.wait_for_timeout(250)
  if t.evaluate("!document.getElementById('tryDress').disabled"):break
 print(t.evaluate("[$('fitStatus').innerText,metrics(),size()]"))
 t.screenshot(path='/tmp/worn3.jpg')
 assert t.evaluate("!$('cloth').hidden && !$('fitBar').hidden")
 t.evaluate("$('fitBar').children[0].click()")
 assert t.evaluate("!$('rail').hidden && $('fitBar').hidden")
 t.evaluate("$('fitBar').children[3].click()")
 assert t.evaluate("$('cloth').hidden && !$('rail').hidden")
 print('PASS')
