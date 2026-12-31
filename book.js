/* Lớp học Terakoya: đủ mọi câu từ 3 file Word, mỗi dạng một trò chơi */
(() => {
  const B = window.BOOK;
  if (!B) return;
  const $ = () => document.getElementById('studyContent');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = (s) => String(s).normalize('NFKC').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
  const mix = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
  const KEY = 'book_done_v1';
  let done = {};
  try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} };

  let group = 'Bài 1', ex, queue, pos, wrong;
  const groups = [...new Set(B.ex.map((e) => e.group))];

  function open() {
    clearAllTimers();
    currentSection = 'book';
    document.getElementById('homeView').classList.add('hidden');
    document.getElementById('studyView').classList.remove('hidden');
    document.getElementById('sectionTitle').textContent = '🎋 Lớp học Terakoya';
    document.getElementById('modeChips').innerHTML = '';
    const box = document.getElementById('lessonFilterContainer');
    if (box) box.innerHTML = '';
    menu();
  }
  function menu() {
    const list = B.ex.filter((e) => e.group === group);
    const note = !list[0].review && B.notes[list[0].lesson];
    $().innerHTML = `<div class="intro-card" style="text-align:left">
      <select id="bkGroup">${groups.map((g) => `<option ${g === group ? 'selected' : ''}>${g}</option>`).join('')}</select>
      <p class="muted">${list.length} dạng, ${list.reduce((s, e) => s + e.items.length, 0)} câu</p>
      ${note ? `<details><summary>Kiến thức cần nhớ</summary><p>${esc(note)}</p></details>` : ''}
      <div class="options-grid">${list.map((e, i) => {
        const id = e.group + e.id;
        return `<button class="option-btn" data-i="${i}">${e.id} ${esc(e.title)} (${e.items.length})${id in done ? ` ✅ ${done[id]}/${e.items.length}` : ''}</button>`;
      }).join('')}</div></div>`;
    document.getElementById('bkGroup').onchange = (v) => { group = v.target.value; menu(); };
    $().querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => start(list[b.dataset.i])));
  }
  function start(e, items) {
    ex = e; queue = items || e.items.slice(); pos = 0; wrong = [];
    const vocab = e.title.startsWith('Từ') && e.items.length >= 4 && e.items.every((i) => i.a.length < 45);
    if (vocab && !items) {
      $().innerHTML = `<div class="intro-card"><h3>${esc(e.title)}</h3><button class="btn btn-primary" id="bkType">✍️ Gõ đáp án</button> <button class="btn btn-soft" id="bkPair">🃏 Ghép cặp</button></div>`;
      document.getElementById('bkType').onclick = show;
      document.getElementById('bkPair').onclick = () => pairs(e.items, 0);
    } else show();
  }
  function pairs(all, from) {
    const set = all.slice(from, from + 6);
    if (!set.length) {
      $().innerHTML = `<div class="intro-card"><h3>🎉 Ghép xong ${all.length} cặp</h3>${reward(all.length)}<button class="btn btn-soft" id="bkBack">← Danh sách</button></div>`;
      document.getElementById('bkBack').onclick = menu;
      return;
    }
    const tiles = mix(set.flatMap((it, k) => [{ k, t: it.q }, { k, t: it.a }]));
    $().innerHTML = `<div class="intro-card"><h3>🃏 Ghép cặp (${from + 1}–${from + set.length}/${all.length})</h3><div class="options-grid">${tiles.map((x) => `<button class="option-btn" data-k="${x.k}">${esc(x.t)}</button>`).join('')}</div><button class="btn btn-soft" id="bkBack">← Danh sách</button></div>`;
    let first = null, left = set.length;
    document.getElementById('bkBack').onclick = menu;
    $().querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
      if (!first) { first = b; b.style.outline = '3px solid var(--primary-dark)'; return; }
      if (first !== b && first.dataset.k === b.dataset.k) {
        [first, b].forEach((x) => { x.disabled = true; x.style.opacity = 0.3; });
        if (!--left) setTimeout(() => pairs(all, from + 6), 500);
      }
      first.style.outline = ''; first = null;
    }));
  }
  function show() {
    if (pos >= queue.length) return finish();
    const it = queue[pos];
    const passage = ex.passage.replace(/\s+(?=[^\s：。？]{1,10}：)/g, '\n').trim();
    const stem = ex.type === 'order' ? 'Chạm các từ theo đúng thứ tự' : it.stem || it.q;
    $().innerHTML = `<div class="intro-card" style="text-align:left">
      <div class="game-hud"><span>${ex.id} ${esc(ex.title)}: ${pos + 1}/${queue.length}</span></div>
      <p class="muted">${esc(ex.note)}</p>
      ${passage ? `<div class="reading-box" style="white-space:pre-line">${esc(passage)}</div>` : ''}
      <p style="font-size:21px;font-weight:700;white-space:pre-line">${it.n}. ${esc(stem)}</p>
      <div id="bkPlay"></div><div id="bkOut" style="margin-top:12px;font-weight:700"></div>
      <button class="btn btn-soft" id="bkBack">← Danh sách</button></div>`;
    document.getElementById('bkBack').onclick = menu;
    const play = document.getElementById('bkPlay');
    if (ex.type === 'choice' || ex.type === 'tf') {
      play.innerHTML = `<div class="options-grid">${it.opts.map((o) => `<button class="option-btn">${esc(o)}</button>`).join('')}</div>`;
      play.querySelectorAll('button').forEach((b, i) => (b.onclick = () => {
        play.querySelectorAll('button').forEach((x) => (x.disabled = true));
        result(it, it.opts[i] === it.right);
      }));
    } else if (ex.type === 'order' && it.seq) {
      const picked = [];
      play.innerHTML = `<div class="token-row" id="bkPicked"></div>${mix(it.words).map((w) => `<button class="word-token">${esc(w)}</button>`).join(' ')} <button class="btn btn-soft" id="bkRedo">Xếp lại</button>`;
      const tokens = [...play.querySelectorAll('.word-token')];
      tokens.forEach((b) => (b.onclick = () => {
        b.disabled = true; picked.push(b.textContent);
        document.getElementById('bkPicked').textContent = picked.join(' ');
        if (picked.length === it.words.length) {
          document.getElementById('bkRedo').disabled = true;
          result(it, norm(picked.join('')) === norm(it.seq.join('')));
        }
      }));
      document.getElementById('bkRedo').onclick = () => { picked.length = 0; document.getElementById('bkPicked').textContent = ''; tokens.forEach((b) => (b.disabled = false)); };
    } else {
      play.innerHTML = `<textarea id="bkIn" rows="3" style="width:100%;font-size:18px;padding:8px" placeholder="Nhập câu trả lời..."></textarea><button class="btn btn-primary" id="bkCheck">Kiểm tra</button>`;
      document.getElementById('bkCheck').onclick = (ev) => {
        ev.target.disabled = true;
        const v = norm(document.getElementById('bkIn').value);
        const ok = v && [it.a, it.a.replace(/\([^)]*\)|（[^）]*）/g, '')].some((a) => norm(a) === v);
        if (ok) return result(it, true);
        document.getElementById('bkOut').innerHTML = `<div style="white-space:pre-line">Đáp án: ${esc(it.a)}</div><p class="muted">Câu có nhiều cách viết, bạn tự chấm:</p><button class="btn btn-primary" id="bkY">Mình đúng</button> <button class="btn btn-soft" id="bkN">Mình sai</button>`;
        document.getElementById('bkY').onclick = () => next(it, true);
        document.getElementById('bkN').onclick = () => next(it, false);
      };
    }
  }
  function result(it, ok) {
    document.getElementById('bkOut').innerHTML = `<div>${ok ? '✅ Đúng' : '❌ Sai'}. Đáp án: ${esc(it.a)}</div><button class="btn btn-primary" id="bkNext">Câu tiếp →</button>`;
    document.getElementById('bkNext').onclick = () => next(it, ok);
  }
  function next(it, ok) { if (!ok) wrong.push(it); pos++; show(); }
  function reward(correct) {
    if (!correct) return '';
    const g = rewardSessionComplete(10 + correct, 5 + Math.round(correct / 2));
    const users = loadUsers(), u = users[currentUser];
    if (u) { u.bookDone = (u.bookDone || 0) + 1; saveUsers(users); refreshHeaderAndStats(); }
    burstConfetti();
    return `<p><b>Thưởng: +${g.xp} ĐKN, +${g.coins} Xu</b></p>`;
  }
  function finish() {
    const full = queue.length === ex.items.length;
    if (full) { done[ex.group + ex.id] = queue.length - wrong.length; save(); }
    const gift = full ? reward(queue.length - wrong.length) : '';
    $().innerHTML = `<div class="intro-card"><h3>🎉 Đúng ${queue.length - wrong.length}/${queue.length}</h3>${gift}${wrong.length ? '<button class="btn btn-primary" id="bkAgain">Làm lại câu sai</button> ' : ''}<button class="btn btn-soft" id="bkBack">← Danh sách</button></div>`;
    document.getElementById('bkBack').onclick = menu;
    if (wrong.length) { const w = wrong.slice(); document.getElementById('bkAgain').onclick = () => start(ex, w); }
  }

  const openOther = window.openSection;
  window.openSection = (id, ...rest) => (id === 'book' ? open() : openOther(id, ...rest));
  const css = document.createElement('style');
  css.textContent = `#studyContent button, #studyContent select, #studyContent textarea { font-family: inherit; color: inherit; }
    #studyContent .btn-primary { color: #fff; }
    #studyContent select, #studyContent textarea { font-size: 16px; border: 2px solid #d9c8ee; border-radius: 12px; padding: 8px 12px; background: #fff; color: #4a3b5c; }`;
  document.head.appendChild(css);
})();
