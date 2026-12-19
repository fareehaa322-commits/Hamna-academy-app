/* ChooseMyTutor subject photos — original Pexels free-license photos, one per subject.
   Quran 20558475, Math 6238050, English 6929167, Science 3735769, Physics 714698,
   Chemistry 2280549, Biology 5726696, Computer Science 546819, Urdu 14292517,
   Arabic 30834813, IELTS 5649423, Programming 1181271. */
(function () {
  var P = {
    quran:   [20558475, 'Reading the Quran'],
    math:    [6238050,  'Mathematics equations on a chalkboard'],
    english: [6929167,  'English learning books and notebook'],
    science: [3735769,  'Science laboratory work'],
    physics: [714698,   'Physics formulas on a chalkboard'],
    chemistry:[2280549, 'Chemistry test tubes in a laboratory'],
    biology: [5726696,  'Biology microscope in a laboratory'],
    cs:      [546819,   'Computer science code on a laptop'],
    urdu:    [14292517, 'Urdu book with Nastaliq script'],
    arabic:  [30834813, 'Arabic calligraphy'],
    ielts:   [5649423,  'IELTS English study desk'],
    programming:[1181271,'Programming code on a laptop']
  };
  function url(id, w) { return 'https://images.pexels.com/photos/' + id + '/pexels-photo-' + id + '.jpeg?auto=compress&cs=tinysrgb&w=' + w; }
  function subjectFor(path) {
    if (/quran/.test(path)) return 'quran';
    if (/math/.test(path)) return 'math';
    if (/ielts/.test(path)) return 'ielts';
    if (/english/.test(path)) return 'english';
    if (/physics/.test(path)) return 'physics';
    if (/chemistry/.test(path)) return 'chemistry';
    if (/biology/.test(path)) return 'biology';
    if (/computer-science/.test(path)) return 'cs';
    if (/programming/.test(path)) return 'programming';
    if (/urdu/.test(path)) return 'urdu';
    if (/arabic/.test(path)) return 'arabic';
    if (/science/.test(path)) return 'science';
    return null;
  }
  function hero() {
    var key = subjectFor(location.pathname);
    if (!key || document.querySelector('.cmt-subject-pic')) return;
    var h1 = document.querySelector('h1');
    if (!h1) return;
    var fig = document.createElement('figure');
    fig.className = 'cmt-subject-pic';
    fig.style.cssText = 'margin:18px 0 8px;max-width:880px';
    var img = document.createElement('img');
    img.src = url(P[key][0], 1000);
    img.alt = P[key][1];
    img.loading = 'eager';
    img.style.cssText = 'width:100%;height:auto;max-height:420px;object-fit:cover;border-radius:18px;display:block';
    fig.appendChild(img);
    h1.parentNode.insertBefore(fig, h1.nextSibling);
  }
  function cards() {
    document.querySelectorAll('a[href*="/online-"],a[href*="tutor-online"],a[href*="for-kids-online"],a[href*="beginners-online"]').forEach(function (a) {
      if (a.querySelector('.cmt-subject-thumb')) return;
      var key = subjectFor(a.getAttribute('href') || '');
      if (!key) return;
      if (a.closest('header,footer,nav')) return;
      var img = document.createElement('img');
      img.className = 'cmt-subject-thumb';
      img.src = url(P[key][0], 600);
      img.alt = P[key][1];
      img.loading = 'lazy';
      img.style.cssText = 'width:100%;height:140px;object-fit:cover;border-radius:12px;display:block;margin:0 0 10px';
      a.insertBefore(img, a.firstChild);
    });
  }
  function run() { hero(); cards(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  var n = 0, t = setInterval(function () { run(); if (++n > 20) clearInterval(t); }, 500);
})();
