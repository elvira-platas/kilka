/* Local DOM/browser checks; no WordPress data or network requests. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = path.resolve(__dirname, '../plugins/kilka-reader/assets');
const results = path.resolve(__dirname, '../test-results/reader');
fs.mkdirSync(results, {recursive:true});
const css = ['controls.css', 'pagination.css', 'colors.css', 'intro.css'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
const prose = '<p>' + 'Текст для проверки перехода к главе. '.repeat(60) + '</p>';
function fixture(headings, cover) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}
    h2,h3 {text-transform:capitalize}
    .kilka-reader {max-width:700px;margin:auto} .kilka-reader-body {font:20px/1.7 serif}
    .kilka-reader-body h2,.kilka-reader-body h3 {margin:24px 0}
  </style></head><body class="kilka-reader-active"><main id="content" class="kilka-reading" tabindex="-1"><article>
  <div class="kilka-reader" data-kilka-reader><div class="kilka-reader-dock"><a class="kilka-reader-return" href="/">Close</a><button class="kilka-reader-settings-toggle" aria-expanded="false" hidden>Settings</button></div>
  <div id="kilka-reader-settings" class="kilka-reader-toolbar" aria-label="Reading settings" hidden>
    <div class="kilka-reader-size" hidden><button data-reader-size="decrease">−</button><button data-reader-size="reset">100%</button><button data-reader-size="increase">+</button><span class="kilka-reader-status" data-label="Size"></span></div>
    <div class="kilka-reader-alignment" hidden><button data-reader-alignment="left">Left</button><button data-reader-alignment="justify">Justify</button></div>
    <div class="kilka-reader-mode"><button data-reader-mode="scroll">Scroll</button><button data-reader-mode="pages">Pages</button></div>
    <button class="kilka-reader-fullscreen" data-enter-label="Fullscreen" data-exit-label="Exit" hidden><svg width="24" height="24"><path></path></svg></button><p class="kilka-reader-fullscreen-status"></p><nav class="kilka-reader-contents" aria-label="Contents" hidden><h2>Contents</h2><ol></ol></nav>
  </div><nav class="kilka-reader-pages" hidden><button data-reader-turn="previous">Previous</button><span class="kilka-reader-page-number" data-label="Page %1$s of %2$s"></span><button data-reader-turn="next">Next</button></nav>
  ${cover ? '<section class="kilka-reader-intro">Cover</section>' : ''}<div class="kilka-reader-body">${headings ? '<h2 id="author-anchor">Одинаковая глава</h2>'+prose+'<h3>Часть <em>вторая</em></h3>'+prose+'<h2>Одинаковая глава</h2>'+prose+'<h2> &nbsp; </h2><h4>Не глава</h4><h2>&lt;script&gt; &amp; Текст</h2>'+prose : prose}</div></div></article></main></body></html>`;
}
async function checkScrollRotation(page) {
  const portrait = page.viewportSize();
  const landscape = {width:portrait.height, height:portrait.width};
  const surface = page.locator('main.kilka-reading');
  const paragraphs = page.locator('.kilka-reader-body > p');
  async function rotateAt(paragraph, size) {
    await paragraph.evaluate(p => {
      const surface = p.closest('main');
      surface.scrollTop += p.getBoundingClientRect().top - surface.getBoundingClientRect().top - 24;
    });
    // Let the scroll settle, including the fallback for engines without scrollend.
    await page.waitForTimeout(160);
    await page.setViewportSize(size);
    await page.waitForTimeout(160);
    const visible = await paragraph.evaluate(p => {
      const view = p.closest('main').getBoundingClientRect();
      const first = document.createRange();
      first.setStart(p.firstChild, 0);
      first.setEnd(p.firstChild, 1);
      const letter = first.getBoundingClientRect();
      return letter.top >= view.top && letter.bottom <= view.bottom;
    });
    assert(visible, 'the same passage stays visible after rotating in scroll mode');
  }
  // The old scroll offset exceeds the new maximum in landscape. Scroll
  // elsewhere before rotating back to check that the reader can move on.
  await rotateAt(paragraphs.nth(-16), landscape);
  await rotateAt(paragraphs.nth(30), portrait);
  await surface.evaluate(s => { s.scrollTop = 0; });
  await page.waitForTimeout(160);
  await page.setViewportSize(landscape);
  await page.waitForTimeout(160);
  assert.equal(await surface.evaluate(s => s.scrollTop), 0, 'keep the title in view at the start');
  await page.setViewportSize(portrait);
  await page.waitForTimeout(160);
  assert.equal(await surface.evaluate(s => s.scrollTop), 0);
  console.log('PASS scroll rotation: near end, new reading position, return to the title');
}
async function checkProse(page) {
  const sample = '<p id="passage">Вечер. <em>Зимний</em> — железнодорожный вагон-ресторан.<br>Путешествие.</p>';
  const protectedText = '<h2>Путешествие</h2><p class="is-style-kilka-reading-byline">Путешествие</p>' +
    '<div class="is-style-kilka-reading-note"><p>Путешествие</p></div><figure><figcaption>Путешествие</figcaption></figure>' +
    '<ol class="wp-block-footnotes" style="text-align:right"><li>Примечание о путешествии. <a href="#ref">↩</a></li>' +
    '<li><p><em>Путешествие</em></p></li></ol>' +
    '<p><a href="/">Путешествие</a> <code>Путешествие</code> <span lang="de">Путешествие</span> пример.рф/путешествие</p>';
  const html = fixture(false, false)
    .replace('<body class="kilka-reader-active">', '<body class="kilka-reader-active kilka-reader-fallback"><a href="#content">Skip to content</a>')
    .replace('<div class="kilka-reader-body">', '<h1>Рассказ</h1>$&')
    .replace(prose, sample + '<p id="author">Пе&shy;реход.</p><div id="preserve">' + protectedText + '</div>' +
      '<ul><li>Путешествие</li></ul>' + '<p>Пассажиры поезда смотрели в окно. Заканчивался декабрь.</p>'.repeat(120));
  async function load(site, lang) {
    await page.goto('about:blank');
    await page.setContent(html.replace('<html>', '<html lang="' + site + '">')
      .replace('class="kilka-reader-body"', 'class="kilka-reader-body"' + (lang ? ' lang="' + lang + '"' : '')));
    await page.addScriptTag({path:path.join(root,'pagination.js')});
    await page.addScriptTag({path:path.join(root,'reader.js')});
    return page.locator('[data-reader-alignment][aria-pressed=true]').getAttribute('data-reader-alignment');
  }
  assert.equal(await load('ru-RU', 'en'), 'left');
  assert.equal(await load('ru-RU', ''), 'justify');
  assert.equal(await load('en', 'ru-RU'), 'justify');
  const original = sample.replace(/<[^>]*>/g, '');
  const passage = page.locator('#passage');
  const marked = await passage.textContent();
  assert.match(marked, /^Вечер\. Зим\u00adний/);
  assert.match(marked, /Путе\u00adшес/);
  assert.equal(marked.replaceAll('\u00ad', ''), original);
  assert.equal((await page.locator('#preserve').textContent()).includes('\u00ad'), false,
    'footnotes and other protected text keep their original spelling');
  const footnoteAlignment = () => page.locator('.wp-block-footnotes :is(li,p)').evaluateAll(
    items => items.map(item => getComputedStyle(item).textAlign));
  assert.deepEqual(await footnoteAlignment(), ['right','right','right']);
  assert.match(await page.locator('.kilka-reader-body ul li').textContent(), /\u00ad/);
  // Exercise the browser's native plain and formatted paste in this isolated page.
  async function copyAndPaste(rich = false) {
    const before = await page.evaluate(() => getSelection().toString());
    assert(before);
    await page.keyboard.press('ControlOrMeta+c');
    await page.evaluate(() => new Promise(requestAnimationFrame));
    assert.equal(await page.evaluate(() => getSelection().toString()), before);
    await page.evaluate(rich => {
      const target = document.createElement(rich ? 'div' : 'textarea');
      if (rich) target.contentEditable = 'true';
      target.id = 'paste';
      target.style.position = 'fixed';
      document.body.append(target);
      target.focus();
    }, rich);
    await page.keyboard.press('ControlOrMeta+v');
    return page.locator('#paste').evaluate(target => {
      let result = target.value;
      if (target.isContentEditable) {
        const word = document.createTreeWalker(target, NodeFilter.SHOW_TEXT).nextNode();
        result = [target.innerText, getComputedStyle(word.parentElement).fontStyle];
      }
      target.remove();
      getSelection().removeAllRanges();
      return result;
    });
  }
  await passage.evaluate(p => {
    document.querySelector('button[data-reader-mode="scroll"]').click();
    getSelection().selectAllChildren(p);
  });
  assert.equal((await copyAndPaste()).replace(/\r?\n/g, ''), original);
  await passage.evaluate(p => {
    const word = p.querySelector('em').firstChild;
    getSelection().setBaseAndExtent(word, word.length, word, 0);
  });
  assert.deepEqual(await copyAndPaste(true), ['Зимний', 'italic']);
  await passage.evaluate(p => getSelection().setBaseAndExtent(document.querySelector('h1'), 0, p, p.childNodes.length));
  assert.equal((await copyAndPaste()).replace(/\r?\n/g, ''), 'Рассказ' + original);
  await page.keyboard.press('ControlOrMeta+a');
  const all = await copyAndPaste();
  assert(all.replace(/\r?\n/g, '').includes('Рассказ' + original + 'Пе\u00adреход.'));
  assert.equal(all.split('\u00ad').length - 1, 1);
  assert.equal(await passage.textContent(), marked);
  await page.locator('#author').evaluate(p => {
    document.querySelector('button[data-reader-alignment="left"]').click();
    getSelection().selectAllChildren(p);
  });
  assert.equal(await copyAndPaste(), 'Пе\u00adреход.');
  assert.deepEqual(await footnoteAlignment(), ['right','right','right']);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.evaluate(() => {
    document.querySelector('button[data-reader-mode="pages"]').click();
    document.querySelector('[data-reader-turn="next"]').click();
  });
  const counter = page.locator('.kilka-reader-page-number');
  assert.match(await counter.getAttribute('aria-label'), /^Page 2 of /);
  await page.keyboard.press('ControlOrMeta+a');
  const paged = await copyAndPaste();
  assert(paged.trimStart().startsWith('Рассказ'), 'Select All starts with the title, without navigation');
  assert(!paged.includes(await counter.textContent()), 'Select All must omit the page counter');
  assert(paged.includes('Пе\u00adреход.'));
  await page.evaluate(() => {
    document.querySelector('button[data-reader-mode="scroll"]').click();
    document.querySelector('main').scrollTop = 0;
  });
  console.log('PASS WordPress footnotes keep their text and alignment in both modes');
  console.log('PASS native copy and paste: paragraph, italic word, title, select all, author soft hyphens');
  await page.evaluate(() => document.querySelector('button[data-reader-alignment="justify"]').click());
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  assert.equal(await passage.textContent(), original);
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  assert.equal(await passage.textContent(), marked);
  await checkScrollRotation(page);
  const pages = await page.evaluate(() => {
    const choose = (control, value) => document.querySelector('button[data-reader-' + control + '="' + value + '"]').click();
    const current = () => parseInt(document.querySelector('.kilka-reader-page-number').textContent, 10);
    choose('mode', 'pages');
    const results = [];
    for (let i = 2; i <= 7; i++) {
      choose('turn', 'next');
      choose('mode', 'scroll');
      choose('mode', 'pages');
      results.push(current());
    }
    choose('alignment', 'left');
    choose('size', 'increase');
    choose('size', 'reset');
    choose('alignment', 'justify');
    results.push(current());
    choose('alignment', 'left');
    return results;
  });
  assert.deepEqual(pages, [2,3,4,5,6,7,7]);
  assert.equal(await passage.textContent(), original);
  await page.emulateMedia({reducedMotion:'no-preference'});
  const layer = await page.evaluate(() => {
    document.querySelector('[data-reader-turn="next"]').click();
    const stage = document.querySelector('.kilka-reader-turn-stage');
    return [stage.inert, stage.querySelectorAll('[id]').length, stage.querySelectorAll('.kilka-reader-body').length,
      stage.querySelectorAll('p').length < document.querySelector('.kilka-reader-body').querySelectorAll('p').length];
  });
  assert.deepEqual(layer, [true, 0, 1, true]);
  // Hold the sheet halfway across a light page on a dark site. Sample the
  // exposed strip above the text, clear of controls and the moving shadow.
  await page.waitForSelector('.kilka-reader-turn-stage', {state:'detached'});
  await page.evaluate(() => {
    document.documentElement.style.backgroundColor = '#18191d';
    document.querySelector('.kilka-reading').dataset.readerColor = 'light';
  });
  const strip = {clip:{x:270, y:4, width:16, height:8}};
  const resting = await page.screenshot(strip);
  await page.mouse.move(360, 220);
  await page.mouse.down();
  await page.mouse.move(190, 220, {steps:4});
  await page.waitForFunction(() => document.querySelector('.kilka-reader-turn-sheet')?.getBoundingClientRect().right < 240);
  const turning = await page.screenshot(strip);
  await page.mouse.up();
  assert(resting.equals(turning), 'the exposed page keeps its background behind the transparent controls');
}
async function checkGroupSlide(page) {
  await page.goto('about:blank');
  await page.setViewportSize({width:390,height:664});
  const sentence = 'Пассажиры поезда смотрели в окно. Заканчивался декабрь. ';
  const paragraphs = Array.from({length:45}, (_,i) =>
    '<p>' + (i+1) + '. ' + sentence.repeat(i%2 ? 6 : 3) + '</p>').join('');
  const group = '<div class="wp-block-group" style="margin-top:23px;border-top:1px solid">' +
    '<div class="wp-block-group" style="padding-block:32px">' + paragraphs + '</div></div>';
  await page.setContent(fixture(false, false).replace(prose, group));
  await page.addScriptTag({path:path.join(root,'pagination.js')});
  await page.addScriptTag({path:path.join(root,'reader.js')});
  const clip = await page.locator('.kilka-reader-viewport').boundingBox();
  // Reach a sheet that starts partway through the nested groups.
  await page.evaluate(() => {
    for (let i = 0; i < 4; i++) document.querySelector('[data-reader-turn="next"]').click();
  });
  await page.waitForSelector('.kilka-reader-turn-stage', {state:'detached'});
  assert.match(await page.locator('.kilka-reader-page-number').textContent(), /^5 /);
  await page.mouse.move(360, 220);
  const before = await page.screenshot({clip});
  await page.mouse.down();
  await page.waitForSelector('.kilka-reader-turn-sheet');
  const held = await page.screenshot({clip});
  await page.mouse.up();
  await page.waitForSelector('.kilka-reader-turn-stage', {state:'detached'});
  assert(before.equals(held), 'holding the edge must not move text inside padded groups');
  assert(before.equals(await page.screenshot({clip})), 'cancelling restores the original page');
  console.log('PASS nested groups: text stays in place while holding and cancelling a turn');
}
async function checkPartsAndChapters(page) {
  await page.goto('about:blank');
  const portrait = {width:390, height:664};
  const landscape = {width:portrait.height, height:portrait.width};
  await page.setViewportSize(portrait);
  await page.emulateMedia({reducedMotion:'reduce'});
  const links = '<nav><span class="post-page-numbers current" aria-current="page">1</span> ' +
    '<a href="#part-two" class="post-page-numbers">2</a></nav>';
  await page.setContent(fixture(false, false)
    .replace('data-kilka-reader', 'data-kilka-reader data-parts-label="Parts"')
    .replace(prose, '<h2>First</h2>' + prose + '<h2>Afterword</h2><p>Short.</p><p>One more line.</p><h3>End</h3><p>Last line.</p>')
    .replace('</article>', links + '</article>'));
  await page.addScriptTag({path:path.join(root,'pagination.js')});
  await page.addScriptTag({path:path.join(root,'reader.js')});
  await page.evaluate(() => {
    const next = document.querySelector('[data-reader-turn="next"]');
    for (let i = 0; !next.disabled && i < 100; i++) next.click();
  });
  const link = page.locator('a.post-page-numbers');
  assert(await link.evaluate(a => {
    const r = a.getBoundingClientRect();
    return r.bottom <= document.querySelector('.kilka-reader-pages').getBoundingClientRect().top &&
      document.elementFromPoint(r.x + r.width/2, r.y + r.height/2) === a;
  }), 'part links remain clickable above the fixed controls');
  await page.locator('[data-reader-turn="previous"]').focus();
  await page.keyboard.press('Tab');
  assert(await link.evaluate(a => a === document.activeElement));
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => location.hash), '#part-two');
  await page.evaluate(() => document.querySelector('button[data-reader-mode="scroll"]').click());
  const chapters = page.locator('.kilka-reader-contents button');
  const current = page.locator('.kilka-reader-contents [aria-current="location"]');
  for (const i of [2, 1]) {
    await page.locator('.kilka-reader-settings-toggle').click();
    await chapters.nth(i).click();
    await page.waitForFunction(i => document.querySelectorAll('.kilka-reader-contents button')[i].hasAttribute('aria-current'), i);
    assert.deepEqual(await current.allTextContents(), [i === 2 ? 'End' : 'Afterword']);
  }
  // The headings share the last screen only in portrait. Rotating the
  // device moves the scrollbar without the reader choosing a new chapter.
  const atEnd = () => page.locator('main').evaluate(s => s.scrollHeight - s.clientHeight - s.scrollTop <= 1);
  assert(await atEnd());
  for (const [size, expectEnd] of [[landscape, false], [portrait, true]]) {
    await page.setViewportSize(size);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await atEnd(), expectEnd);
    await page.locator('.kilka-reader-settings-toggle').click();
    assert.deepEqual(await current.allTextContents(), ['Afterword'], 'rotation keeps the selected short chapter');
    await page.keyboard.press('Escape');
  }
  await page.locator('main').evaluate(s => { s.scrollTop = 100; });
  await page.waitForFunction(() => document.querySelector('.kilka-reader-contents [aria-current]')?.textContent === 'First');
  await page.locator('main').evaluate(s => { s.scrollTop = s.scrollHeight; });
  await page.waitForFunction(() => document.querySelector('.kilka-reader-contents [aria-current]')?.textContent === 'End');
  console.log('PASS WordPress part links and short chapters after rotation and manual scrolling');
}
async function checkKeyboardPaging(page) {
  const toggle = page.locator('.kilka-reader-settings-toggle');
  const number = page.locator('.kilka-reader-page-number');
  const current = async () => parseInt(await number.textContent(), 10);
  async function press(key, expected) {
    await page.keyboard.press(key);
    await page.locator('.kilka-reader-turn-stage').waitFor({state:'detached'});
    assert.equal(await current(), expected, key);
  }
  await toggle.click();
  await press('ArrowRight', 1);
  assert.equal(await page.locator('.kilka-reader-tabs button').nth(1).getAttribute('aria-selected'), 'true');
  await page.keyboard.press('Escape');
  assert(await toggle.evaluate(button => document.activeElement === button));
  await press('ArrowRight', 2);
  await press('ArrowLeft', 1);
  await press('PageDown', 2);
  await press('PageUp', 1);
  await page.keyboard.press('Enter');
  assert(await page.locator('#kilka-reader-settings').isVisible());
  await page.keyboard.press('Escape');
  await page.locator('.kilka-reader-return').focus();
  await press('ArrowRight', 1);
}
async function checkTouchReader(page, phone) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => route.abort());
  await page.setContent(fixture(true, false));
  await page.addScriptTag({path:path.join(root,'pagination.js')});
  await page.addScriptTag({path:path.join(root,'reader.js')});

  async function checkSelection(disabled) {
    const state = await page.locator('.kilka-reader-body p').first().evaluate(p => {
      const blocked = type => !p.dispatchEvent(new Event(type, {bubbles:true, cancelable:true}));
      return [getComputedStyle(p).userSelect === 'none', blocked('selectstart'), blocked('contextmenu')];
    });
    assert.deepEqual(state, [disabled, disabled, disabled]);
  }
  await checkSelection(phone);
  const cdp = await page.context().newCDPSession(page);
  const box = await page.locator('.kilka-reader-viewport').boundingBox();
  const touch = (type, fraction) => cdp.send('Input.dispatchTouchEvent', {
    type, touchPoints: fraction === undefined ? [] : [{
      x:box.x + box.width * fraction, y:box.y + box.height / 2, id:1
    }]
  });
  async function swipe(destination, expected, reverse = false) {
    await touch('touchStart', 0.5);
    // Slow down before lifting so Chromium can deliver the following tap.
    for (let step = 1; step <= 12; step++) {
      const progress = 1 - (1 - step / 12) ** 2;
      await touch('touchMove', 0.5 + (destination - 0.5) * progress);
    }
    await page.waitForSelector('.kilka-reader-turn-stage');
    if (reverse) await touch('touchMove', 0.5);
    await touch('touchEnd');
    await page.waitForSelector('.kilka-reader-turn-stage', {state:'detached'});
    const number = await page.locator('.kilka-reader-page-number').textContent();
    assert.equal(parseInt(number, 10), expected);
  }
  await swipe(0.15, 1, true);
  await swipe(0.15, 2);
  await swipe(0.85, 1);
  await page.locator('.kilka-reader-settings-toggle').tap();
  await page.locator('.kilka-reader-tabs button').nth(1).tap();
  await page.locator('button[data-reader-mode="scroll"]').tap();
  await checkSelection(false);
  await page.locator('button[data-reader-mode="pages"]').tap();
  await checkSelection(phone);
  assert.deepEqual(errors, []);
}
(async () => {
  // Match text antialiasing on the stationary page and the composited sheet
  // so the pixel comparison catches movement even on hosts with LCD text.
  const browser = await chromium.launch({
    headless:true, executablePath:process.env.CHROME_PATH || undefined,
    args:['--no-sandbox', '--disable-lcd-text'],
  });
  let page;
  try {
    for (const width of [390,1360]) {
      page = await browser.newPage({viewport:{width,height:900}});
      await page.context().tracing.start({screenshots:true,snapshots:true,sources:true});
      page.setDefaultTimeout(10000);
      const errors=[];
      page.on('pageerror', e=>errors.push(e.message));
      await page.route('**/*', route=>route.abort());
      async function load(headings, paginated=true, cover=false) {
        await page.goto('about:blank');
        await page.setContent(fixture(headings, cover));
        if (paginated) await page.addScriptTag({path:path.join(root,'pagination.js')});
        else await page.evaluate(()=>{ delete window.kilkaReaderPagination; });
        await page.addScriptTag({path:path.join(root,'reader.js')});
      }
      async function section(index) {
        const tab = page.locator('.kilka-reader-tabs button').nth(index);
        if (await tab.count()) await tab.click();
      }
      async function checkChapterType() {
        const stats = await page.locator('.kilka-reader-body').evaluate(body => {
          const size = el => parseFloat(getComputedStyle(el).fontSize);
          const prose = size(body.querySelector('p'));
          return ['h2','h3'].map(tag => {
            const heading = body.querySelector(tag);
            return [heading.innerText, Math.round(100 * size(heading) / prose)];
          });
        });
        assert.deepEqual(stats, [['Одинаковая глава',120],['Часть вторая',110]]);
      }
      await load(true);
      await checkChapterType();
      if (width === 1360) await checkKeyboardPaging(page);
      await page.locator('.kilka-reader-settings-toggle').click();
      assert.equal(await page.locator('.kilka-reader-contents').isVisible(),true,'available in pages');
      await section(1);
      await page.locator('[data-reader-mode="scroll"]').click();
      await section(0);
      assert.equal(await page.locator('.kilka-reader-contents').isVisible(),true);
      assert.deepEqual(await page.locator('.kilka-reader-contents button').allTextContents(),['Одинаковая глава','Часть вторая','Одинаковая глава','<script> & Текст']);
      assert.equal(await page.locator('.kilka-reader-contents script').count(),0);
      await section(0);
      await page.locator('.kilka-reader-contents button').nth(2).click();
      assert.equal(await page.locator('#kilka-reader-settings').isVisible(),false);
      const position=await page.evaluate(()=>{
        const target=document.querySelectorAll('.kilka-reader-body h2')[1];
        return {focused:document.activeElement===target, offset:target.getBoundingClientRect().top-document.querySelector('main').getBoundingClientRect().top};
      });
      assert.equal(position.focused,true,'focus follows duplicate chapter');
      assert.ok(Math.abs(position.offset-24)<2,'target below reading viewport edge');
      assert.equal(await page.locator('#author-anchor').count(),1,'author ID unchanged');
      await page.keyboard.press('Tab');
      assert.equal(await page.locator('.kilka-reader-body h2').nth(1).getAttribute('tabindex'),null,'temporary tabindex cleaned');
      await page.locator('.kilka-reader-settings-toggle').click();
      await section(1);
      await page.locator('[data-reader-size="increase"]').click();
      await checkChapterType();
      await section(0);
      await page.locator('.kilka-reader-contents button').nth(1).focus();
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(()=>document.activeElement.tagName),'H3','keyboard navigation');
      await page.locator('.kilka-reader-settings-toggle').click();
      await section(1);
      await page.locator('[data-reader-mode="pages"]').click();
      await section(0);
      assert.equal(await page.locator('.kilka-reader-contents').isVisible(),true);
      await section(1);
      await page.locator('[data-reader-mode="scroll"]').click();
      await page.screenshot({path:path.join(results, `contents-${width}.png`)});
      // Jump directly from the cover, then reflow and continue normal page turns.
      await load(true,true,true);
      assert.equal(await page.locator('main').getAttribute('data-reader-intro-active'),'');
      // On the cover the visible circle is painted by ::before, not the button background.
      await page.locator('main').focus();
      for (const selector of ['.kilka-reader-return', '.kilka-reader-settings-toggle']) {
        const control = page.locator(selector);
        const colors = () => control.evaluate(el => [getComputedStyle(el).color, getComputedStyle(el, '::before').backgroundColor]);
        const [icon, disc] = await colors();
        await page.keyboard.press('Tab');
        assert(await control.evaluate(el => el.matches(':focus-visible')), selector);
        const [focusedIcon, focusedDisc] = await colors();
        assert.notEqual(focusedIcon, icon, 'cover icon changes on focus');
        assert.notEqual(focusedDisc, disc, 'cover disc changes on focus');
      }
      async function checkChapter(index) {
        await page.waitForFunction(index => {
          const h = Array.from(document.querySelectorAll('.kilka-reader-body h2,.kilka-reader-body h3')).filter(h=>h.textContent.trim())[index];
          const v = document.querySelector('.kilka-reader-viewport');
          const r = document.createRange();
          const w = document.createTreeWalker(h,NodeFilter.SHOW_TEXT);
          let n; while ((n=w.nextNode()) && !n.textContent.trim()) {}
          r.setStart(n,n.textContent.search(/\S/)); r.setEnd(n,r.startOffset+1);
          const b=r.getBoundingClientRect(), box=v.getBoundingClientRect();
          return b.left >= box.left-1 && b.right <= box.right+1 && b.top >= box.top-1 && b.bottom <= box.bottom+1 && !v.inert;
        },index);
      }
      for (const index of [2,0,3,1]) {
        await page.locator('.kilka-reader-settings-toggle').click();
        await section(0);
        await page.locator('.kilka-reader-contents button').nth(index).focus();
        await page.keyboard.press('Enter');
        await checkChapter(index);
        assert.equal(await page.locator('#kilka-reader-settings').isVisible(),false);
        assert.equal(await page.locator('main').getAttribute('data-reader-intro-active'),null);
        assert.equal(await page.locator('.kilka-reader-viewport').getAttribute('aria-hidden'),'false');
      }
      await page.locator('.kilka-reader-settings-toggle').click();
      await section(1);
      await page.locator('[data-reader-size="increase"]').click();
      await checkChapter(1);
      await page.keyboard.press('Escape');
      await page.setViewportSize({width:width===390?460:1000,height:760});
      await checkChapter(1);
      const before=Number((await page.locator('.kilka-reader-page-number').textContent()).split('/')[0]);
      await page.locator('[data-reader-turn="next"]').click();
      await page.waitForFunction(n=>Number(document.querySelector('.kilka-reader-page-number').textContent.split('/')[0])===n+1,before);
      await page.locator('[data-reader-turn="previous"]').click();
      await page.waitForFunction(n=>Number(document.querySelector('.kilka-reader-page-number').textContent.split('/')[0])===n,before);
      // A chapter jump must cancel a running slide, not leave a stale layer.
      await page.evaluate(()=>{
        document.querySelector('[data-reader-turn="next"]').click();
        document.querySelector('.kilka-reader-settings-toggle').click();
        document.querySelector('.kilka-reader-contents button').click();
      });
      await checkChapter(0);
      assert.equal(await page.locator('.kilka-reader-turn-stage').count(),0);
      assert.equal(await page.locator('.kilka-reader-body').evaluate(el=>el.style.visibility),'');
      await page.setViewportSize({width,height:900});
      // Real Fullscreen API, both reading modes, using the existing controls.
      await page.locator('.kilka-reader-settings-toggle').click();
      await section(1);
      await page.locator('.kilka-reader-fullscreen').click();
      await page.waitForFunction(()=>!!document.fullscreenElement);
      await page.keyboard.press('Tab');
      await page.locator('.kilka-reader-settings-toggle').click();
      await section(0);
      await page.locator('.kilka-reader-contents button').nth(2).click();
      await checkChapter(2);
      await page.waitForFunction(()=>document.querySelectorAll('.kilka-reader-contents [aria-current]').length===1);
      await page.locator('.kilka-reader-settings-toggle').click();
      await section(1);
      await page.locator('[data-reader-mode="scroll"]').click();
      await section(0);
      await page.locator('.kilka-reader-contents button').nth(1).click();
      await page.waitForFunction(()=>document.querySelectorAll('.kilka-reader-contents button')[1].getAttribute('aria-current')==='location');
      await page.evaluate(()=>document.exitFullscreen());
      await page.waitForFunction(()=>!document.fullscreenElement);
      await load(false);
      await page.locator('.kilka-reader-settings-toggle').click();
      await section(1);
      await page.locator('[data-reader-mode="scroll"]').click();
      assert.equal(await page.locator('.kilka-reader-contents').isVisible(),false,'no chapters => hidden');
      await load(true,false);
      await page.locator('.kilka-reader-settings-toggle').click();
      assert.equal(await page.locator('.kilka-reader-contents').isVisible(),true,'scroll fallback');
      await section(0);
      await page.locator('.kilka-reader-contents button').nth(1).click();
      assert.equal(await page.evaluate(()=>document.activeElement.tagName),'H3');
      if (width === 390) {
        await checkProse(page);
        await checkGroupSlide(page);
        await checkPartsAndChapters(page);
      }
      assert.deepEqual(errors,[]);
      await page.context().tracing.stop();
      await page.close();
      console.log(`PASS contents ${width}: chapter order, duplicates, text safety, focus, scroll, resize font, paged jumps from cover, reflow, next/previous, empty and fallback`);
    }
    for (const device of ['Pixel 5','iPad (gen 7)']) {
      page = await browser.newPage({...devices[device], deviceScaleFactor:1});
      await page.context().tracing.start({screenshots:true,snapshots:true,sources:true});
      page.setDefaultTimeout(8000);
      await checkTouchReader(page, device === 'Pixel 5');
      await page.context().tracing.stop();
      await page.close();
      console.log(`PASS ${device}: center swipes, cancellation and selection in both reading modes`);
    }
  } catch (error) {
    if (page && !page.isClosed()) {
      await page.screenshot({path:path.join(results, 'failure.png')}).catch(console.error);
      await page.context().tracing.stop({path:path.join(results, 'failure-trace.zip')}).catch(console.error);
    }
    throw error;
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
