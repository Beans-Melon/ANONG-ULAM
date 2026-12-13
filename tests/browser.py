from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',args=['--no-sandbox'])
 for width in [390,1280]:
  ctx=b.new_context(viewport={'width':width,'height':840},timezone_id='Asia/Qatar',geolocation={'latitude':14.6,'longitude':121},permissions=['geolocation'])
  t=ctx.new_page();t.set_default_timeout(8000);errs=[]
  t.on('pageerror',lambda e:errs.append(str(e)));t.on('dialog',lambda d:d.accept())
  t.goto('http://127.0.0.1:8766/');print(errs,t.locator('body').inner_text()[:190],t.evaluate('document.documentElement.scrollWidth'))
  assert t.locator('meta[property="og:image"]').get_attribute("content")=="https://beans-melon.github.io/ANONG-ULAM/share.jpg"
  assert t.evaluate("document.documentElement.scrollWidth") <= width
  sel=t.locator('.country select')
  assert sel.input_value()=='QA'
  sel.select_option('detect');t.wait_for_function("document.querySelector('.country select').value==='PH'")
  t.locator('input[type=search],input[placeholder*=Search]').first.fill('Chicken Adobo')
  t.get_by_role('button',name='View Chicken Adobo',exact=True).click()
  t.get_by_role('button',name='Add to meal plan',exact=True).click()
  cart=t.locator('.basket');cart.click()
  print(t.locator('.grocery-modal').inner_text()[-420:])
  price=t.get_by_label('Chicken price per kg',exact=True)
  assert price.input_value()=='199.61'
  price.fill('205')
  with t.expect_download() as event:
   t.get_by_role("button", name="Download PDF",exact=True).click()
  file=event.value
  assert file.suggested_filename=="ANONG-ULAM-groceries.pdf"
  pdf=file.path().read_bytes()
  assert pdf.startswith(b"%PDF-1.4") and pdf.rstrip().endswith(b"%%EOF")
  assert b"/Subtype /Image" in pdf
  t.evaluate("Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})")
  t.get_by_role("button",name="Copy list",exact=True).click()
  fallback=t.get_by_role("dialog",name="Copy grocery list")
  data=fallback.locator("textarea").input_value()
  assert all(part in data for part in ["Chicken Adobo","servings","Philippines","₱","[ ] Chicken","Remaining known-price subtotal"]),data
  assert t.locator(".grocery-total strong").inner_text() in data

  fallback.get_by_role("button",name="Close",exact=True).click()
  t.route("https://anong-ulam-mail.vlmilan24.workers.dev/**",lambda route:route.fulfill(json={"sitekey":None},headers={"Access-Control-Allow-Origin":"*"}))
  t.get_by_role("button",name="Email list",exact=True).click()
  mail=t.get_by_role("dialog",name="Email grocery list")
  assert mail.get_by_label("Grocery list preview").input_value()==data
  mail.get_by_label("Recipient email").fill("wrong")
  mail.locator(".send").click()
  assert not mail.locator("input").evaluate("(input)=>input.checkValidity()")
  mail.get_by_role("button",name="Copy list").click()
  assert mail.locator("textarea").is_visible()
  mail.get_by_role("button",name="Close",exact=True).click()
  t.evaluate("Object.defineProperty(navigator,'share',{value:undefined,configurable:true})")
  t.get_by_role("button",name="Share list",exact=True).click()
  assert fallback.locator("textarea").input_value()==data
  fallback.get_by_role("button",name="Close",exact=True).click()
  t.get_by_label('Close grocery list').click()
  sel.select_option('QA');cart.click();assert price.input_value()=='27'
  t.get_by_label('Close grocery list').click();sel.select_option('PH');t.reload();cart.click();assert price.input_value()=='205'
  t.get_by_label('Close grocery list').click();t.locator('input[placeholder*=Search]').first.fill('Chicken Adobo');t.get_by_role('button',name='View Chicken Adobo',exact=True).wait_for();visible=set(t.locator('article.card .card-title').all_inner_texts())
  assert 'Chicken Adobo' in visible
  tools=t.locator('.au-tools')
  assert not t.locator('#au-toolkit').is_visible()
  tools.locator('summary').click()
  assert t.locator('#au-toolkit').evaluate("el=>getComputedStyle(el).position")=='static'
  t.get_by_text('Weekly Plan',exact=True).click()
  t.get_by_text('Auto-fill Week').click()
  planned=t.locator('#au-toolkit-dialog .au-slot em').all_inner_texts()
  assert len(planned)==21 and set(planned)<=visible, (visible,planned)
  t.keyboard.press('Escape');t.wait_for_function("!!navigator.serviceWorker.controller");ctx.set_offline(True);t.reload();t.wait_for_selector('article.card');assert not errs,errs
  print(width,'PASS')
