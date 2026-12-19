/* ChooseMyTutor student photo — Pexels free-license photo 8199255 by Yan Krukau.
   Homepage hero + student portal/dashboard banner. */
(function () {
  var SRC = 'https://images.pexels.com/photos/8199255/pexels-photo-8199255.jpeg?auto=compress&cs=tinysrgb&w=1200';
  function fig(cls, caption) {
    var f = document.createElement('figure');
    f.className = cls; f.setAttribute('data-cmt-student-pic', '1');
    f.style.cssText = 'margin:18px auto;max-width:880px;border-radius:22px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.35);line-height:0';
    var img = document.createElement('img');
    img.src = SRC; img.alt = 'Student learning online with a laptop and book';
    img.loading = 'eager'; img.decoding = 'async';
    img.style.cssText = 'width:100%;height:auto;display:block;aspect-ratio:3/2;object-fit:cover';
    f.appendChild(img);
    if (caption) {
      var c = document.createElement('figcaption');
      c.textContent = caption;
      c.style.cssText = 'line-height:1.4;padding:10px 16px;font-size:14px;text-align:center;background:rgba(10,18,40,.85);color:#e8f4ff';
      f.appendChild(c);
    }
    return f;
  }
  function place() {
    if (document.querySelector('[data-cmt-student-pic]')) return;
    var path = location.pathname.replace(/\/$/, '') || '/';
    if (path === '/') {
      var hero = document.querySelector('.hero-in') || document.querySelector('.hero');
      if (hero) { hero.appendChild(fig('cmt-hero-pic')); return; }
    }
    if (/dashboard|learner|student|my-learning|my-enrollments/.test(path)) {
      var main = document.querySelector('main') || document.body;
      var h1 = main.querySelector('h1');
      var node = fig('cmt-dash-pic', 'Learn live, one-to-one, with a tutor you choose.');
      node.style.maxWidth = '760px';
      if (h1 && h1.parentNode) h1.parentNode.insertBefore(node, h1.nextSibling);
      else main.insertBefore(node, main.firstChild);
    }
  }
  var tries = 0;
  var iv = setInterval(function () { place(); if (++tries > 40 || document.querySelector('[data-cmt-student-pic]')) clearInterval(iv); }, 500);
  document.addEventListener('DOMContentLoaded', place);
  window.addEventListener('popstate', function () { setTimeout(place, 600); });
})();
