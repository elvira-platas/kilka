/* Pagination of the original DOM with temporary visual layers during page turns. */
(function () {
  'use strict';
  window.kilkaReaderPagination = function (reader, surface, body) {
    var mode = reader.querySelector('.kilka-reader-mode');
    var nav = reader.querySelector('.kilka-reader-pages');
    if (!mode || !nav || !window.ResizeObserver) return null;
    var settings = reader.querySelector('#kilka-reader-settings');
    var settingsToggle = reader.querySelector('.kilka-reader-settings-toggle');
    var viewport = document.createElement('div');
    viewport.className = 'kilka-reader-viewport';
    body.before(viewport);
    viewport.append(body);
    var article = reader.closest('article');
    var heading = article && (article.querySelector('.kilka-reading__header') || article.querySelector('h1'));
    var headingMarker = document.createComment('Reader heading position');
    // Both templates print wp_link_pages() after the story. Keep its real
    // links in the text flow so the last column can make room for them.
    var part = article && article.querySelector('.kilka-reading__content > nav > .post-page-numbers, :scope > nav > .post-page-numbers');
    if (part) {
      var parts = part.parentElement;
      parts.classList.add('kilka-reader-parts');
      if (reader.dataset.partsLabel) {
        var label = document.createElement('span');
        label.textContent = reader.dataset.partsLabel;
        label.lang = nav.lang;
        parts.prepend(label);
      }
      // Keep a short closing paragraph with the links when the pair fits on one sheet.
      var last = body.lastElementChild;
      if (last && last.matches('p')) {
        var ending = document.createElement('div');
        ending.className = 'kilka-reader-ending';
        last.before(ending);
        while (ending.nextSibling) ending.append(ending.nextSibling);
        ending.append(parts);
      } else {
        body.append(parts);
      }
    }
    var intro = reader.querySelector('.kilka-reader-intro');
    var firstPage = intro ? -1 : 0;
    var enabled = false, page = firstPage, count = 1, stride = 1, place = null, frame, resizePending = false;
    var markedScrollTop = null, markedWidth, scrollTimer;
    var previous = nav.querySelector('[data-reader-turn="previous"]');
    var next = nav.querySelector('[data-reader-turn="next"]');
    var number = nav.querySelector('.kilka-reader-page-number');
    var interactive = 'a, button, input, textarea, select, summary, [role="button"], [contenteditable]';
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    var animated = !!window.requestAnimationFrame, turnFrame = null, turnTarget = null, turnSerial = 0;
    var turnWidth = 0, turnTravel = 0, turnHeight = 0, turnLeft = 0, turnTop = 0, dragFrame = null, clickTimer = null;
    var turnStage = null, turnSheet = null, drag = null, suppressClick = false;
    function cancelDragFrame() {
      if (dragFrame !== null) cancelAnimationFrame(dragFrame);
      dragFrame = null;
    }
    function clearClickSuppression() {
      clearTimeout(clickTimer);
      clickTimer = setTimeout(function () { suppressClick = false; }, 0);
    }
    function removeStage() {
      surface.removeAttribute('data-reader-turning');
      cancelDragFrame();
      clearClickSuppression();
      if (turnStage) viewport.scrollLeft = Math.max(0, page) * stride;
      if (intro) {
        intro.style.removeProperty('visibility');
        intro.removeAttribute('data-reader-dragging');
      }
      surface.toggleAttribute('data-reader-intro-active', enabled && page === -1);
      viewport.removeAttribute('data-reader-dragging');
      if (turnStage) turnStage.remove();
      turnStage = turnSheet = null;
      if (resizePending) {
        resizePending = false;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(function () { frame = null; reflow(); });
      }
    }
    function cancelTurn(commit) {
      var target = drag ? null : turnTarget;
      turnTarget = null;
      turnSerial++;
      cancelAnimationFrame(turnFrame);
      turnFrame = null;
      var pointer = drag && drag.id;
      drag = null;
      if (pointer !== null && surface.hasPointerCapture(pointer)) surface.releasePointerCapture(pointer);
      removeStage();
      if (commit && target !== null) go(target);
    }
    // Keep the lower page in the original viewport. Only the sliding sheet needs a copy.
    // Cut between ordinary paragraphs, never through inline markup or a continued word.
    var paragraphs = body.querySelectorAll(':scope > p, .wp-block-group > p');
    function sheetText(index) {
      var clone = body.cloneNode(false);
      var range = document.createRange();
      range.selectNodeContents(body);
      var left = turnLeft - viewport.scrollLeft;
      function firstInColumn(column) {
        var lo = 0, hi = paragraphs.length;
        while (lo < hi) {
          var mid = (lo + hi) >> 1;
          var rect = paragraphs[mid].getClientRects()[0];
          if (!rect) return -1;
          if (rect.left < left + column * stride - 1) lo = mid + 1;
          else hi = mid;
        }
        return lo;
      }
      // Include the paragraph flowing in from the previous column, and look ahead
      // past the end so the browser makes the same widow and orphan decisions.
      var first = index > 0 ? paragraphs[firstInColumn(index) - 1] : null;
      var end = firstInColumn(index + 1);
      var box = first && first.getClientRects()[0];
      var origin = box ? Math.round((box.left - left) / stride) : 0;
      if (origin > 0) range.setStartBefore(first);
      if (end >= 0 && paragraphs[end]) range.setEndAfter(paragraphs[end]);
      var fragment = range.cloneContents();
      for (var parent = range.commonAncestorContainer; parent !== body; parent = parent.parentNode) {
        var wrapper = parent.cloneNode(false);
        wrapper.append(fragment);
        fragment = wrapper;
      }
      clone.append(fragment);
      if (origin > 0) {
        // The measured offset already includes the top spacing of every
        // enclosing group. Do not add that spacing again on the cut sheet.
        var start = clone.querySelector('p');
        for (var group = start.parentElement; group !== clone; group = group.parentElement) {
          group.style.setProperty('margin-top', '0', 'important');
          group.style.setProperty('padding-top', '0', 'important');
          group.style.setProperty('border-top-width', '0', 'important');
        }
        start.style.setProperty('margin-top', Math.max(0, box.top - turnTop) + 'px', 'important');
      }
      clone.style.left = (origin - index) * stride + 'px';
      clone.style.width = viewport.clientWidth + 'px';
      return clone;
    }
    function pageLayer(index) {
      var layer = document.createElement('div');
      layer.className = 'kilka-reader-turn-page';
      if (index === -1 && intro) {
        var cover = intro.cloneNode(true);
        cover.hidden = false;
        cover.style.removeProperty('visibility');
        cover.style.position = 'absolute';
        layer.append(cover);
      } else {
        var textWindow = document.createElement('div');
        textWindow.className = 'kilka-reader-turn-text';
        textWindow.style.cssText = 'position:absolute;overflow:hidden;left:' + turnLeft + 'px;top:' + turnTop + 'px;width:' + viewport.clientWidth + 'px;height:' + viewport.clientHeight + 'px';
        textWindow.append(sheetText(index));
        layer.append(textWindow);
      }
      layer.querySelectorAll('[id]').forEach(function (item) { item.removeAttribute('id'); });
      layer.querySelectorAll(interactive).forEach(function (item) { item.setAttribute('tabindex', '-1'); });
      return layer;
    }
    function startSlide(delta) {
      var target = Math.max(firstPage, Math.min(count - 1, page + delta));
      if (target === page) return false;
      clearTimeout(clickTimer);
      turnTarget = target;
      surface.toggleAttribute('data-reader-intro-active', enabled && (page === -1 || target === -1));
      var bounds = (page === -1 ? intro : viewport).getBoundingClientRect();
      var textBounds = viewport.getBoundingClientRect();
      turnWidth = document.documentElement.clientWidth;
      turnTravel = page === -1 ? bounds.width : viewport.clientWidth;
      turnHeight = window.innerHeight;
      turnLeft = textBounds.left;
      turnTop = textBounds.top;
      turnStage = document.createElement('div');
      turnStage.className = 'kilka-reader-turn-stage';
      turnStage.setAttribute('aria-hidden', 'true');
      turnStage.inert = true;
      turnStage.dataset.direction = delta > 0 ? 'next' : 'previous';
      turnStage.style.setProperty('--reader-page-height', viewport.clientHeight + 'px');
      turnStage.style.width = turnWidth + 'px';
      turnStage.style.height = turnHeight + 'px';
      // Going back slides the previous page in over the stationary current page.
      var movingPage = delta > 0 ? page : target;
      turnSheet = document.createElement('div');
      turnSheet.className = 'kilka-reader-turn-sheet';
      turnSheet.append(pageLayer(movingPage));
      turnStage.append(turnSheet);
      reader.append(turnStage);
      surface.setAttribute('data-reader-turning', '');
      if (intro) intro.style.visibility = 'hidden';
      viewport.scrollLeft = Math.max(page, target) * stride;
      setSlide(0);
      return true;
    }
    function setSlide(progress) {
      if (!turnStage) return;
      progress = Math.max(0, Math.min(1, progress));
      var width = turnWidth;
      var nextPage = turnStage.dataset.direction === 'next';
      var offset = -width * (nextPage ? progress : 1 - progress);
      turnSheet.style.transform = 'translate3d(' + offset + 'px,0,0)';
      // Fade only the edge shadow; page text and geometry remain unchanged.
      var lift = Math.min(1, progress / 0.14, (1 - progress) / 0.14);
      turnSheet.style.setProperty('--reader-turn-shadow', lift * lift * (3 - 2 * lift));
    }

    function settleSlide(from, destination, commit) {
      if (!commit) turnTarget = null;
      var serial = ++turnSerial;
      var start = null;
      var duration = 110 + Math.abs(destination - from) * 230;
      var startShadow = Number(turnSheet.style.getPropertyValue('--reader-turn-shadow')) || 0;
      function step(now) {
        if (serial !== turnSerial) return;
        // Start the clock when the first frame is actually ready to paint.
        if (start === null) start = now;
        var elapsed = Math.min(1, (now - start) / duration);
        var eased = destination ? 1 - Math.pow(1 - elapsed, 3) : Math.pow(elapsed, 3);
        setSlide(from + (destination - from) * eased);
        if (!commit) {
          // Return motion accelerates near its end; fade independently to avoid a snap.
          var fade = elapsed * elapsed * (3 - 2 * elapsed);
          turnSheet.style.setProperty('--reader-turn-shadow', startShadow * (1 - fade));
        }
        if (elapsed < 1) { turnFrame = requestAnimationFrame(step); return; }
        var target = turnTarget;
        turnTarget = null;
        turnFrame = null;
        removeStage();
        if (commit && target !== null) go(target);
      }
      turnFrame = requestAnimationFrame(step);
    }
    function effectState() {
      viewport.toggleAttribute('data-reader-effect', animated && !reduced.matches);
    }
    reduced.addEventListener('change', function () { cancelTurn(true); effectState(); });
    window.addEventListener('beforeprint', function () { cancelTurn(true); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) cancelTurn(true); });
    function turn(delta) {
      // A rapid second turn completes the first destination before continuing.
      cancelTurn(true);
      var target = Math.max(firstPage, Math.min(count - 1, page + delta));
      if (target === page) return;
      if (!animated || reduced.matches || !startSlide(delta)) { go(target); return; }
      settleSlide(0, 1, true);
    }
    function selected() { var s = getSelection(); return s && !s.isCollapsed; }
    function characterBox(mark) {
      if (!mark || !mark.node.isConnected || !mark.node.length) return null;
      var r = document.createRange();
      r.setStart(mark.node, Math.min(mark.offset, mark.node.length - 1));
      r.setEnd(mark.node, Math.min(mark.offset + 1, mark.node.length));
      // After a soft hyphen some engines include the end of the previous
      // line in this range. The letter itself is in the last rectangle.
      var rects = r.getClientRects();
      return rects[rects.length - 1] || r.getBoundingClientRect();
    }
    // Locate a text character, rather than a paragraph which may span many pages.
    function capture() {
      if (enabled && intro && page === -1) return null;
      var box = enabled ? viewport.getBoundingClientRect() : surface.getBoundingClientRect();
      var walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        if (!node.textContent.trim() || node.parentElement.closest('script, style, [hidden]')) continue;
        var r = document.createRange(); r.selectNodeContents(node);
        var visible = Array.from(r.getClientRects()).some(function (b) {
          return b.bottom > box.top + 1 && b.top < box.bottom && b.right > box.left && b.left < box.right;
        });
        if (!visible) continue;
        // Binary search the first character on this page (linear DOM order).
        var low = 0, high = node.length - 1;
        while (low < high) {
          var mid = Math.floor((low + high) / 2);
          var b = characterBox({node: node, offset: mid});
          var before = enabled ? b.right <= box.left : b.bottom <= box.top + 1;
          if (before) low = mid + 1; else high = mid;
        }
        return {node: node, offset: low};
      }
      return null;
    }
    function markScroll() {
      markedScrollTop = surface.scrollTop;
      markedWidth = surface.clientWidth;
    }
    // A new line width can cause the browser to adjust or clamp scrollTop
    // before reflow runs. Keep the saved character through that adjustment.
    function atMarkedPlace() {
      return markedScrollTop === surface.scrollTop || markedWidth !== surface.clientWidth;
    }
    function currentPlace() {
      if (enabled) return place || capture();
      if (atMarkedPlace()) return place;
      if (surface.scrollTop === 0) return null;
      return capture();
    }
    function positionScroll(mark) {
      clearTimeout(scrollTimer);
      place = mark;
      var r = characterBox(mark);
      if (r) surface.scrollTop += r.top - surface.getBoundingClientRect().top - 24;
      markScroll();
    }
    function rememberScroll() {
      clearTimeout(scrollTimer);
      if (enabled || atMarkedPlace()) return;
      place = currentPlace();
      markScroll();
    }
    // Prefer the end of the gesture. Keep the timer for browsers without
    // scrollend so we never scan a long story on every scroll frame.
    surface.addEventListener('scrollend', rememberScroll);
    surface.addEventListener('scroll', function () {
      clearTimeout(scrollTimer);
      if (enabled || surface.scrollTop === markedScrollTop) return;
      scrollTimer = setTimeout(rememberScroll, 100);
    }, {passive: true});
    function update() {
      previous.disabled = page === firstPage;
      next.disabled = page >= count - 1;
      var onIntroduction = enabled && intro && page === -1;
      number.hidden = !!onIntroduction;
      if (onIntroduction) {
        number.textContent = '';
        number.removeAttribute('aria-label');
        return;
      }
      number.textContent = (page + 1) + ' / ' + count;
      number.setAttribute('aria-label', number.dataset.label.replace('%1$s', page + 1).replace('%2$s', count));
    }
    function go(target, remember) {
      cancelTurn(false);
      page = Math.max(firstPage, Math.min(count - 1, target));
      if (intro) {
        intro.hidden = enabled && page !== -1;
        surface.toggleAttribute('data-reader-intro-active', enabled && page === -1);
        viewport.inert = enabled && page === -1;
        viewport.setAttribute('aria-hidden', String(enabled && page === -1));
      }
      viewport.scrollLeft = Math.max(0, page) * stride;
      viewport.scrollTop = 0;
      surface.scrollTop = 0;
      update();
      reader.dispatchEvent(new Event('kilka-reader-location'));
      if (remember !== false) place = capture();
    }
    function goToElement(element) {
      if (!body.contains(element)) return false;
      cancelTurn(false);
      // The first fragment matters when a heading spans several columns.
      var box = element.getClientRects()[0];
      if (!box) return false;
      if (enabled) go(Math.floor((box.left - viewport.getBoundingClientRect().left + viewport.scrollLeft + 1) / stride));
      else {
        clearTimeout(scrollTimer);
        surface.scrollTop += box.top - surface.getBoundingClientRect().top - 24;
        markScroll();
      }
      // Keep the chapter itself as the reflow anchor, not earlier text on its page.
      var walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) {
        var offset = node.textContent.search(/\S/);
        if (offset !== -1) { place = {node: node, offset: offset}; break; }
      }
      return true;
    }
    function reflow(mark) {
      if (window.matchMedia('print').matches) return;
      if (!enabled) {
        if (mark) positionScroll(mark);
        else if (atMarkedPlace()) positionScroll(place);
        return;
      }
      cancelTurn(true);
      if (mark && page !== -1) place = mark;
      var css = getComputedStyle(surface);
      var height = Math.floor(surface.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom));
      if (height < 100) { setMode(false); return; }
      viewport.style.width = Math.floor(reader.getBoundingClientRect().width) + 'px';
      viewport.style.setProperty('--reader-page-height', height + 'px');
      stride = viewport.clientWidth + 48;
      count = Math.max(1, Math.round((viewport.scrollWidth + 48) / stride));
      var r = page === -1 ? null : characterBox(place);
      var target = r ? Math.floor((r.left - viewport.getBoundingClientRect().left + viewport.scrollLeft + 1) / stride) : page;
      go(target, false);
    }
    function setMode(paged) {
      cancelTurn(true);
      if (paged === enabled) return;
      var mark = currentPlace();
      clearTimeout(scrollTimer);
      enabled = paged;
      if (enabled && heading && !body.contains(heading)) { heading.before(headingMarker); body.prepend(heading); }
      if (!enabled && !intro && headingMarker.isConnected) { headingMarker.replaceWith(heading); }
      surface.dataset.readerMode = enabled ? 'pages' : 'scroll';
      // Use the same phone test as the cover control, including landscape.
      reader.toggleAttribute('data-reader-no-select', enabled &&
        window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600);
      nav.hidden = !enabled;
      effectState();
      mode.querySelectorAll('button[data-reader-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.dataset.readerMode === 'pages') === enabled)); });
      if (enabled) {
        place = mark;
        if (!mark && surface.scrollTop === 0) page = firstPage;
        if (mark && page === -1) page = 0;
        reflow();
      } else {
        if (intro) { intro.hidden = false; viewport.inert = false; viewport.removeAttribute('aria-hidden'); surface.removeAttribute('data-reader-intro-active'); }
        viewport.scrollLeft = 0;
        viewport.style.removeProperty('--reader-page-height');
        viewport.style.removeProperty('width');
        positionScroll(mark);
      }
    }
    mode.addEventListener('click', function (e) {
      var button = e.target.closest('button[data-reader-mode]');
      if (button) {
        setMode(button.dataset.readerMode === 'pages');
        reader.dispatchEvent(new Event('kilka-reader-location'));
      }
    });
    nav.addEventListener('click', function (e) {
      var button = e.target.closest('[data-reader-turn]');
      if (button) turn(button.dataset.readerTurn === 'next' ? 1 : -1);
    });
    document.addEventListener('keydown', function (e) {
      if (!enabled || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || selected()) return;
      var delta = {ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1}[e.key];
      if (!delta || (settings && !settings.hidden)) return;
      // Closing settings returns focus to the toggle. Keep paging available there.
      var control = e.target.closest(interactive);
      if (control && control !== settingsToggle && !nav.contains(control)) return;
      e.preventDefault(); turn(delta);
    });
    function preventTextPress(e) {
      if (!reader.hasAttribute('data-reader-no-select')) return;
      var target = e.target.nodeType === 1 ? e.target : e.target.parentElement;
      if (!target || !target.closest('.kilka-reader-body, .kilka-reader-intro__copy') ||
          target.closest(interactive + ', img, audio, video')) return;
      e.preventDefault();
    }
    reader.addEventListener('selectstart', preventTextPress);
    reader.addEventListener('contextmenu', preventTextPress);
    function swipeArea(target) {
      return surface.contains(target) && !target.closest(interactive) &&
        !target.closest('.kilka-reader-toolbar, .kilka-reader-dock, .kilka-reader-pages') &&
        !selected() && (!window.visualViewport || window.visualViewport.scale <= 1.01);
    }
    function claimDrag(e) {
      clearTimeout(clickTimer);
      suppressClick = true;
      try { surface.setPointerCapture(e.pointerId); } catch (error) {}
      (page === -1 ? intro : viewport).setAttribute('data-reader-dragging', '');
      e.preventDefault();
    }
    document.addEventListener('pointerdown', function (e) {
      if (e.isPrimary === false) { if (drag) cancelTurn(false); return; }
      var turnControl = e.target.closest('[data-reader-turn]');
      if (!enabled || !animated || reduced.matches || (e.target.closest(interactive) && !turnControl)) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var isTouch = e.pointerType === 'touch';
      var finger = isTouch && !turnControl;
      if (finger && !swipeArea(e.target)) return;
      if (turnStage) cancelTurn(true);
      var box = (page === -1 ? intro : viewport).getBoundingClientRect();
      if (!isTouch && (e.clientY < box.top || e.clientY > box.bottom)) return;
      var x = e.clientX - box.left;
      var pending = !turnControl && (finger || page === -1);
      var delta = turnControl
        ? (turnControl.dataset.readerTurn === 'next' ? 1 : -1)
        : (x >= box.width - 64 ? 1 : (x <= 64 ? -1 : 0));
      if (!pending && (!delta || !startSlide(delta))) return;
      drag = {id: e.pointerId, delta: pending ? 0 : delta, pending: pending, finger: finger, startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastTime: performance.now(), velocity: 0, progress: 0, control: !!turnControl, moved: false};
      // A tap or long press still belongs to the browser until intent is clear.
      if (finger) return;
      var selection = getSelection();
      if (selection) selection.removeAllRanges();
      claimDrag(e);
    });
    document.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var now = performance.now();
      if (drag.pending) {
        var dx = e.clientX - drag.startX, dy = e.clientY - drag.startY;
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.3 ||
            (drag.finger && (now - drag.lastTime >= 420 || selected()))) {
          cancelTurn(false);
          return;
        }
        drag.pending = false;
        drag.delta = dx < 0 ? 1 : -1;
        if (!startSlide(drag.delta)) {
          cancelTurn(false);
          return;
        }
        if (drag.finger) claimDrag(e);
      }
      var distance = drag.delta > 0 ? drag.startX - e.clientX : e.clientX - drag.startX;
      var progress = Math.max(0, Math.min(1, distance / Math.max(1, turnTravel * 0.82)));
      drag.velocity = (progress - drag.progress) / Math.max(1, now - drag.lastTime);
      drag.progress = progress;
      drag.moved = drag.moved || Math.abs(e.clientX - drag.startX) > 6;
      drag.lastX = e.clientX;
      drag.lastTime = now;
      // Keep only the latest input; never queue a render for every pointer event.
      // The slide geometry is already known when the drag starts.
      if (dragFrame === null) dragFrame = requestAnimationFrame(function () {
        dragFrame = null;
        if (drag) setSlide(drag.progress);
      });
      e.preventDefault();
    });
    function releaseDrag(e, cancelled) {
      if (!drag || e.pointerId !== drag.id) return;
      var state = drag;
      cancelDragFrame();
      if (state.pending || !turnStage) {
        cancelTurn(false);
        return;
      }
      // Flush the final position before settling; no stale drag frame can follow it.
      setSlide(state.progress);
      drag = null;
      if (surface.hasPointerCapture(e.pointerId)) surface.releasePointerCapture(e.pointerId);
      var freshFlick = performance.now() - state.lastTime < 120 && state.velocity > 0.0012;
      var commit = (state.control && !state.moved) || state.progress >= 0.46 || freshFlick;
      if (state.finger) {
        // A swipe starting in the middle has less runway than an edge drag.
        var room = state.delta > 0 ? state.startX : turnWidth - state.startX;
        var distance = (state.startX - state.lastX) * state.delta;
        var threshold = Math.max(32, Math.min(96, turnTravel * 0.26, room * 0.5));
        commit = distance >= threshold || (distance >= 24 && freshFlick);
      }
      commit = commit && !cancelled;
      settleSlide(state.progress, commit ? 1 : 0, commit);
      clearClickSuppression();
      e.preventDefault();
    }
    document.addEventListener('pointerup', function (e) { releaseDrag(e, false); });
    document.addEventListener('pointercancel', function (e) { releaseDrag(e, true); });
    surface.addEventListener('lostpointercapture', function (e) {
      // Touch capture transfers from the original text node to the surface.
      if (e.target === surface && drag && drag.id === e.pointerId) cancelTurn(false);
    });
    window.addEventListener('blur', function () { if (drag) cancelTurn(false); });
    document.addEventListener('click', function (e) {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    }, true);
    var touch = null;
    surface.addEventListener('touchstart', function (e) {
      touch = (!animated || reduced.matches) && enabled && e.touches.length === 1 && swipeArea(e.target)
        ? {x: e.touches[0].clientX, y: e.touches[0].clientY, time: Date.now()} : null;
    }, {passive: true});
    surface.addEventListener('touchcancel', function () { touch = null; }, {passive: true});
    surface.addEventListener('touchend', function (e) {
      if (!touch || e.touches.length || selected()) { touch = null; return; }
      var dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
      if (Date.now() - touch.time < 800 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        e.preventDefault(); turn(dx < 0 ? 1 : -1);
      }
      touch = null;
    }, {passive: false});
    // Keyboard focus / fragment links may scroll an offscreen column into view.
    viewport.addEventListener('scroll', function () {
      if (!enabled || page === -1 || turnStage) return;
      var target = Math.round(viewport.scrollLeft / stride);
      if (target !== page) go(target);
    }, {passive: true});
    body.addEventListener('focusin', function (e) {
      if (enabled) goToElement(e.target);
    });
    new ResizeObserver(function () {
      if (turnStage || drag) { resizePending = true; return; }
      cancelAnimationFrame(frame); frame = requestAnimationFrame(function () { reflow(); });
    }).observe(surface);
    body.addEventListener('load', function () { reflow(); }, true);
    if (document.fonts) document.fonts.ready.then(function () { reflow(); });
    mode.hidden = false;
    setMode(true);
    if (enabled) go(firstPage);
    return {
      capture: function () { cancelTurn(true); return currentPlace(); },
      reflow: reflow,
      active: function () { return enabled; },
      goToElement: goToElement,
      atMarkedPlace: atMarkedPlace
    };
  };
}());
