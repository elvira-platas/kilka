/* Reading settings live only in this document; no storage or network calls. */
(function () {
  'use strict';
  // Conservative Russian syllable breaks. Keep a vowel on either side,
  // split doubled consonants and keep й, ь and ъ with the preceding letters.
  function breakPoints(word) {
    var lower = word.toLowerCase(), previous = -1, points = [];
    var prefix = /^(пере|предо|при|про|вы|за|на|по(?!д)|не|до|со)/.exec(lower);
    for (var i = 0; i < lower.length; i++) {
      if (!/[аеёиоуыэюя]/.test(lower[i])) continue;
      if (previous >= 0) {
        var cluster = lower.slice(previous + 1, i);
        var cut = previous + 1;
        if (cluster.length > 1) {
          var pair = cluster.search(/(.)\1/);
          // Prefer a common prefix boundary to splitting the next syllable.
          if (pair >= 0) cut += pair + 1;
          else if (!prefix || prefix[0].length !== cut) cut++;
        }
        while (cut < i && /[йьъ]/.test(lower[cut])) cut++;
        if (cut >= 3 && word.length - cut >= 3 && lower[cut] !== 'ы') points.push(cut);
      }
      previous = i;
    }
    return points;
  }
  function setCopyBreaks(text, part, show, selection) {
    if (selection.rangeCount === 1 && text !== selection.anchorNode && text !== selection.focusNode) {
      text.data = show ? part.marked : part.source;
      return;
    }
    // Replacing an entire boundary node would collapse the selection.
    // Remove marks from the end and reinsert them in their original order.
    if (show) {
      for (var i = 0; i < part.marked.length; i++) {
        if (part.marked[i] === '\u00ad') text.insertData(i, '\u00ad');
      }
    } else {
      for (var j = part.marked.length - 1; j >= 0; j--) {
        if (part.marked[j] === '\u00ad') text.deleteData(j, 1);
      }
    }
  }
  // Keep the source and the screen version of each changed text node. Formatting
  // and the nodes themselves stay in place, including references from pagination.
  function prepareProse(body) {
    var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
    var parts = new Map(), words = new Map(), node;
    function markWord(token) {
      // Skip URLs, addresses, abbreviations and compound words.
      var match = token.match(/^([«„“"'(\[—–]*)([А-ЯЁа-яё][а-яё]{5,})([»”"'.,;:!?…)\]—–]*)$/);
      if (!match) return token;
      var word = match[2];
      if (!words.has(word)) {
        var pieces = [], start = 0;
        breakPoints(word).forEach(function (cut) {
          pieces.push(word.slice(start, cut));
          start = cut;
        });
        pieces.push(word.slice(start));
        words.set(word, pieces.join('\u00ad'));
      }
      return match[1] + words.get(word) + match[3];
    }
    while ((node = walker.nextNode())) {
      var parent = node.parentElement;
      if (!/[А-ЯЁа-яё]{6}/.test(node.data) || !parent.matches(':lang(ru)') || !parent.closest('p,li')) continue;
      if (parent.closest('a,code,pre,kbd,samp,script,style,textarea,button,svg,math,figcaption,h1,h2,h3,h4,h5,h6,[contenteditable],.is-style-kilka-reading-byline,.is-style-kilka-reading-note,.wp-block-footnotes')) continue;
      if (node.data.includes('\u00ad')) continue;
      var marked = node.data.replace(/\S+/g, markWord);
      if (marked !== node.data) parts.set(node, {source: node.data, marked: marked});
    }
    words.clear();
    var justified = false;
    if (parts.size) document.addEventListener('copy', function (event) {
      if (!justified || event.defaultPrevented) return;
      var selection = window.getSelection();
      if (!selection || selection.isCollapsed || !selection.containsNode(body, true)) return;
      var selected = [];
      parts.forEach(function (part, text) {
        if (text.data === part.marked && selection.containsNode(text, true)) selected.push(text);
      });
      if (!selected.length) return;
      // Let the browser copy the original text with its formatting, even when
      // the selection extends outside the story. Restore breaks before paint.
      selected.forEach(function (text) { setCopyBreaks(text, parts.get(text), false, selection); });
      requestAnimationFrame(function () {
        if (!justified) return;
        selected.forEach(function (text) {
          var part = parts.get(text);
          if (text.data === part.source) setCopyBreaks(text, part, true, selection);
        });
      });
    });
    return function (active, place) {
      justified = active;
      parts.forEach(function (part, text) {
        var next = active ? part.marked : part.source;
        if (text.data === next) return;
        if (place && place.node === text) {
          if (active) {
            for (var i = 0; i <= place.offset && i < next.length; i++) {
              if (next[i] === '\u00ad') place.offset++;
            }
          } else place.offset = text.data.slice(0, place.offset).replace(/\u00ad/g, '').length;
        }
        text.data = next;
      });
    };
  }
  document.querySelectorAll('[data-kilka-reader]').forEach(function (reader) {
    var controls = reader.querySelector('.kilka-reader-size');
    var body = reader.querySelector('.kilka-reader-body');
    if (!controls || !body) return;
    var blocks = Array.from(body.querySelectorAll('p, li, h2, h3, h4, h5, h6, figcaption, blockquote, pre'));
    var originals = blocks.map(function (element) {
      return {element: element, value: element.style.getPropertyValue('font-size'), priority: element.style.getPropertyPriority('font-size'), pixels: 0};
    });
    var scale = 100;
    function restore() {
      originals.forEach(function (item) {
        if (item.value) item.element.style.setProperty('font-size', item.value, item.priority);
        else item.element.style.removeProperty('font-size');
      });
    }
    function render() {
      restore();
      // Read every baseline before changing parents, so nested lists do not compound.
      originals.forEach(function (item) { item.pixels = parseFloat(getComputedStyle(item.element).fontSize); });
      if (scale !== 100) originals.forEach(function (item) {
        item.element.style.setProperty('font-size', (item.pixels * scale / 100) + 'px', 'important');
      });
      controls.querySelector('[data-reader-size="reset"]').textContent = scale + '%';
      controls.querySelector('[data-reader-size="decrease"]').disabled = scale === 80;
      controls.querySelector('[data-reader-size="increase"]').disabled = scale === 160;
    }
    controls.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-reader-size]');
      if (!button) return;
      var action = button.dataset.readerSize;
      scale = action === 'reset' ? 100 : Math.max(80, Math.min(160, scale + (action === 'increase' ? 10 : -10)));
      var place = pagination && pagination.capture();
      render();
      if (pagination) pagination.reflow(place);
      var status = controls.querySelector('.kilka-reader-status');
      status.textContent = status.dataset.label + ': ' + scale + '%';
    });
    var frame;
    window.addEventListener('resize', function () {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(function () { render(); if (pagination) pagination.reflow(); });
    });
    var alignment = reader.querySelector('.kilka-reader-alignment');
    if (alignment) {
      var hyphenate = prepareProse(body);
      window.addEventListener('beforeprint', function () { hyphenate(false); });
      window.addEventListener('afterprint', function () { hyphenate(reader.dataset.readerAlign === 'justify'); });
      function align(value, place) {
        hyphenate(value === 'justify', place);
        reader.dataset.readerAlign = value;
        alignment.querySelectorAll('button').forEach(function (item) {
          item.setAttribute('aria-pressed', String(item.dataset.readerAlignment === value));
        });
      }
      align(body.matches(':lang(ru)') ? 'justify' : 'left');
      alignment.addEventListener('click', function (event) {
        var button = event.target.closest('button[data-reader-alignment]');
        if (!button) return;
        var place = pagination && pagination.capture();
        align(button.dataset.readerAlignment, place);
        if (pagination) pagination.reflow(place);
      });
      alignment.hidden = false;
    }
    var colors = reader.querySelector('.kilka-reader-colors');
    var surface = reader.closest('.kilka-reading') || reader;
    var pagination = window.kilkaReaderPagination ? window.kilkaReaderPagination(reader, surface, body) : null;
    if (colors) {
      surface.dataset.readerColor = 'light';
      colors.addEventListener('click', function (event) {
        var button = event.target.closest('button[data-reader-color-option]');
        if (!button) return;
        surface.dataset.readerColor = button.dataset.readerColorOption;
        colors.querySelectorAll('button').forEach(function (item) {
          item.setAttribute('aria-pressed', String(item === button));
        });
      });
      colors.hidden = false;
    }
    var toggle = reader.querySelector('.kilka-reader-settings-toggle');
    var panel = reader.querySelector('#kilka-reader-settings');
    if (toggle && panel) {
      function closeSettings(restoreFocus) {
        panel.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        if (restoreFocus) toggle.focus({preventScroll: true});
      }
      // Keep references to the original headings, independent of page numbers.
      var contents = panel.querySelector('.kilka-reader-contents');
      if (contents) {
        var list = contents.querySelector('ol');
        var chapters = [];
        var contentsFrame, chosenChapter;
        body.querySelectorAll('h2, h3').forEach(function (heading) {
          var label = heading.textContent.replace(/\s+/g, ' ').trim();
          if (!label) return;
          var item = document.createElement('li');
          var button = document.createElement('button');
          if (heading.tagName === 'H3') item.className = 'kilka-reader-contents-subchapter';
          button.type = 'button';
          button.textContent = label;
          button.addEventListener('click', function () {
            // Reveal the chapter and remember it before moving focus.
            if (pagination && !pagination.goToElement(heading)) return;
            closeSettings(false);
            if (!heading.hasAttribute('tabindex')) {
              heading.setAttribute('tabindex', '-1');
              heading.addEventListener('blur', function () { heading.removeAttribute('tabindex'); }, {once: true});
            }
            heading.focus({preventScroll: true});
            if (!pagination) surface.scrollTop += heading.getBoundingClientRect().top - surface.getBoundingClientRect().top - 24;
            // Several short chapters can share the same final scroll position.
            chosenChapter = button;
            scheduleChapter();
          });
          item.append(button);
          list.append(item);
          chapters.push({heading: heading, button: button});
        });
        contents.hidden = !list.children.length;
        function updateChapter() {
          var current = null;
          var paged = pagination && pagination.active();
          var viewport = paged ? body.parentElement : surface;
          var box = viewport.getBoundingClientRect();
          var atEnd = !paged && surface.scrollHeight - surface.clientHeight - surface.scrollTop <= 1;
          if (paged || (!pagination && !atEnd)) chosenChapter = null;
          if (!surface.hasAttribute('data-reader-intro-active')) {
            for (var i = 0; i < chapters.length; i++) {
              var rect = chapters[i].heading.getClientRects()[0];
              if (!rect) continue;
              if (paged) {
                if (rect.left >= box.right - 1) break;
                current = chapters[i];
                // Name the first chapter starting on this page, if there is one.
                if (rect.left >= box.left - 1) break;
              } else if (atEnd && (surface.scrollTop > 0 || chosenChapter)) {
                // The last heading cannot always be scrolled up to the top.
                if (rect.top >= box.bottom) break;
                current = chapters[i];
                if (current.button === chosenChapter && rect.bottom > box.top) break;
              } else {
                if (rect.top > box.top + 32) break;
                current = chapters[i];
              }
            }
          }
          chapters.forEach(function (chapter) {
            if (chapter === current) chapter.button.setAttribute('aria-current', 'location');
            else chapter.button.removeAttribute('aria-current');
          });
        }
        function scheduleChapter() {
          cancelAnimationFrame(contentsFrame);
          contentsFrame = requestAnimationFrame(updateChapter);
        }
        surface.addEventListener('scroll', function () {
          // Reflow can move the selected heading away from the bottom.
          // Clear the choice only when scrolling away from the saved position.
          if (chosenChapter && pagination && !pagination.atMarkedPlace()) chosenChapter = null;
          scheduleChapter();
        }, {passive: true});
        reader.addEventListener('kilka-reader-location', scheduleChapter);
        toggle.addEventListener('click', updateChapter);
        window.addEventListener('resize', scheduleChapter);
        if (window.ResizeObserver) new ResizeObserver(scheduleChapter).observe(body);
        scheduleChapter();
      }
      var selectSection = null;
      if (contents && !contents.hidden) {
        var settings = document.createElement('div');
        settings.className = 'kilka-reader-options';
        Array.from(panel.children).forEach(function (child) {
          if (child !== contents) settings.append(child);
        });
        panel.append(settings);
        var tabs = document.createElement('div');
        tabs.className = 'kilka-reader-tabs';
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', panel.getAttribute('aria-label'));
        var sections = [contents, settings];
        var labels = [contents.getAttribute('aria-label'), panel.getAttribute('aria-label')];
        var tabButtons = sections.map(function (section, index) {
          var tab = document.createElement('button');
          tab.type = 'button';
          tab.id = panel.id + '-tab-' + index;
          section.id = panel.id + '-section-' + index;
          section.setAttribute('role', 'tabpanel');
          section.setAttribute('aria-labelledby', tab.id);
          tab.setAttribute('role', 'tab');
          tab.setAttribute('aria-controls', section.id);
          tab.setAttribute('aria-label', labels[index]);
          tab.title = labels[index];
          var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('width', '24');
          svg.setAttribute('height', '24');
          svg.setAttribute('viewBox', '0 0 24 24');
          svg.setAttribute('aria-hidden', 'true');
          svg.setAttribute('focusable', 'false');
          svg.setAttribute('fill', 'none');
          svg.setAttribute('stroke', 'currentColor');
          svg.setAttribute('stroke-width', '1.8');
          svg.setAttribute('stroke-linecap', 'round');
          var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          path.setAttribute('d', index === 0
            ? 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11'
            : 'M4 6h16M4 12h16M4 18h16M9 3v6M15 9v6M8 15v6');
          svg.append(path);
          tab.append(svg);
          tab.addEventListener('click', function () { selectSection(index); });
          tabs.append(tab);
          return tab;
        });
        selectSection = function (index) {
          sections.forEach(function (section, i) {
            section.hidden = i !== index;
            tabButtons[i].setAttribute('aria-selected', String(i === index));
            tabButtons[i].tabIndex = i === index ? 0 : -1;
          });
          panel.scrollTop = 0;
        };
        tabs.addEventListener('keydown', function (event) {
          var index = tabButtons.indexOf(event.target);
          if (index < 0) return;
          var next = {ArrowRight: (index + 1) % 2, ArrowLeft: (index + 1) % 2, Home: 0, End: 1}[event.key];
          if (next === undefined) return;
          event.preventDefault();
          selectSection(next);
          tabButtons[next].focus();
        });
        panel.prepend(tabs);
        var title = contents.querySelector('h2');
        if (title) title.hidden = true;
        var icon = toggle.querySelector('path');
        if (icon) icon.setAttribute('d', 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11');
        toggle.setAttribute('aria-label', labels.join(' / '));
        selectSection(0);
      }
      toggle.addEventListener('click', function () {
        var opening = panel.hidden;
        if (opening && selectSection) selectSection(0);
        panel.hidden = !opening;
        toggle.setAttribute('aria-expanded', String(opening));
        if (opening) panel.querySelector('button:not(:disabled)').focus({preventScroll: true});
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && !panel.hidden) {
          if (!document.fullscreenElement) event.preventDefault();
          closeSettings(true);
        }
      });
      document.addEventListener('pointerdown', function (event) {
        if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) {
          closeSettings(panel.contains(document.activeElement));
        }
      });
      document.addEventListener('focusin', function (event) {
        if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) closeSettings(false);
      });
      toggle.hidden = false;
    }
    var fullscreen = reader.querySelector('.kilka-reader-fullscreen');
    var fullscreenStatus = reader.querySelector('.kilka-reader-fullscreen-status');
    var root = document.documentElement;
    if (fullscreen && document.fullscreenEnabled && root.requestFullscreen && document.exitFullscreen) {
      var dock = reader.querySelector('.kilka-reader-dock');
      var hint = reader.querySelector('.kilka-reader-hint');
      var coverFullscreen = null;
      var phone = window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
      if (phone && reader.querySelector('.kilka-reader-intro')) {
        coverFullscreen = document.createElement('button');
        coverFullscreen.type = 'button';
        coverFullscreen.className = 'kilka-reader-cover-fullscreen';
        coverFullscreen.textContent = fullscreen.dataset.enterLabel;
        coverFullscreen.lang = panel.lang || document.documentElement.lang;
        coverFullscreen.addEventListener('click', function () { fullscreen.click(); });
        dock.insertBefore(coverFullscreen, toggle);
      }
      var hintTimer;
      var hintShown = false;
      var wasFullscreen = false;
      var anchorFrame;
      function dismissHint() {
        clearTimeout(hintTimer);
        if (hint) hint.textContent = '';
      }
      function setChrome(hidden) {
        // Preserve the visible fragment relative to the reading viewport.
        var top = surface.getBoundingClientRect().top;
        var anchor = blocks.find(function (item) { return item.getBoundingClientRect().bottom > top + 1; });
        var offset = anchor ? anchor.getBoundingClientRect().top - top : 0;
        cancelAnimationFrame(anchorFrame);
        root.dataset.readerChrome = hidden ? 'hidden' : 'shown';
        dock.hidden = hidden;
        if (hidden) {
          panel.hidden = true;
          toggle.setAttribute('aria-expanded', 'false');
          if (dock.contains(document.activeElement) || panel.contains(document.activeElement)) surface.focus({preventScroll: true});
        } else dismissHint();
        anchorFrame = requestAnimationFrame(function () {
          if (pagination && pagination.active()) { pagination.reflow(); return; }
          if (anchor) surface.scrollTop += anchor.getBoundingClientRect().top - surface.getBoundingClientRect().top - offset;
        });
      }
      var pointer = null;
      var tapTimer;
      function hasSelection() {
        var selection = window.getSelection();
        return selection && !selection.isCollapsed;
      }
      reader.addEventListener('pointerdown', function (event) {
        clearTimeout(tapTimer);
        pointer = {x: event.clientX, y: event.clientY, scroll: surface.scrollTop, time: Date.now(), moved: false, selected: hasSelection()};
      });
      reader.addEventListener('pointermove', function (event) {
        if (pointer && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 8) pointer.moved = true;
      });
      reader.addEventListener('pointercancel', function () { if (pointer) pointer.moved = true; });
      reader.addEventListener('dblclick', function () { clearTimeout(tapTimer); });
      surface.addEventListener('scroll', function () { clearTimeout(tapTimer); }, {passive: true});
      reader.addEventListener('click', function (event) {
        if (document.fullscreenElement !== root || event.detail > 1 || hasSelection()) return;
        if (event.target.closest('a, button, input, textarea, select, summary, [role="button"], [contenteditable="true"]')) return;
        var gesture = pointer;
        pointer = null;
        if (gesture && (gesture.moved || gesture.selected || Date.now() - gesture.time > 600 || Math.abs(surface.scrollTop - gesture.scroll) > 4)) return;
        clearTimeout(tapTimer);
        tapTimer = setTimeout(function () {
          if (document.fullscreenElement === root && !hasSelection()) setChrome(root.dataset.readerChrome !== 'hidden');
        }, 280);
      });
      document.addEventListener('keydown', function (event) {
        if (event.key === 'Tab' && document.fullscreenElement === root && root.dataset.readerChrome === 'hidden') {
          event.preventDefault();
          setChrome(false);
          toggle.focus({preventScroll: true});
        }
      });
      function syncFullscreen() {
        var active = document.fullscreenElement === root;
        if (active !== wasFullscreen) {
          wasFullscreen = active;
          clearTimeout(tapTimer);
          setChrome(active);
          if (active && !hintShown && hint) {
            hintShown = true;
            hint.textContent = hint.dataset.message;
            hintTimer = setTimeout(dismissHint, 6000);
          }
          if (!active) { dismissHint(); delete root.dataset.readerChrome; }
        }
        fullscreen.setAttribute('aria-pressed', String(active));
        fullscreen.setAttribute('aria-label', active ? fullscreen.dataset.exitLabel : fullscreen.dataset.enterLabel);
        fullscreen.querySelector('path').setAttribute('d', active
          ? 'M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5'
          : 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
      }
      fullscreen.addEventListener('click', async function () {
        fullscreen.disabled = true;
        if (coverFullscreen) coverFullscreen.disabled = true;
        fullscreenStatus.textContent = '';
        try {
          if (document.fullscreenElement === root) await document.exitFullscreen();
          else await root.requestFullscreen();
        } catch (error) {
          fullscreenStatus.textContent = fullscreen.dataset.error;
          if (coverFullscreen && hint) hint.textContent = fullscreen.dataset.error;
        } finally {
          fullscreen.disabled = false;
          if (coverFullscreen) coverFullscreen.disabled = false;
          syncFullscreen();
        }
      });
      document.addEventListener('fullscreenchange', syncFullscreen);
      syncFullscreen();
      fullscreen.hidden = false;
    }
    render();
    controls.hidden = false;
  });
}());
