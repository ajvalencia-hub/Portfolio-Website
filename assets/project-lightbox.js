/* Full-size viewer for the project pages: PhotoSwipe, opened from the large render or the
   Full size button, at whichever render the thumbnail index is on. The viewer's own code is
   only fetched the first time it opens. When this file changes, bump the ?v= number on its
   <script> tag in all three pages. */
import PhotoSwipeLightbox from 'https://cdn.jsdelivr.net/npm/photoswipe@5.4.4/dist/photoswipe-lightbox.esm.min.js';

const thumbs = [...document.querySelectorAll('#gallery a')];
const lightbox = new PhotoSwipeLightbox({
  dataSource: thumbs.map((a) => ({ src: a.href, srcset: a.dataset.pswpSrcset, width: +a.dataset.pswpWidth, height: +a.dataset.pswpHeight, alt: a.querySelector('img').alt, label: a.dataset.label, element: a })),
  pswpModule: () => import('https://cdn.jsdelivr.net/npm/photoswipe@5.4.4/dist/photoswipe.esm.min.js'),
  bgOpacity: 0.96, wheelToZoom: true, showHideAnimationType: 'fade',
  arrowPrevSVG: '<span class="pswp__chev" aria-hidden="true">&#8249;</span>',
  arrowNextSVG: '<span class="pswp__chev" aria-hidden="true">&#8250;</span>',
  closeTitle: 'Close (Esc)', arrowPrevTitle: 'Previous (arrow left)', arrowNextTitle: 'Next (arrow right)',
});
// the site's own caption: number, total and the view's name
lightbox.on('uiRegister', () => {
  lightbox.pswp.ui.registerElement({
    name: 'cap', appendTo: 'root', order: 9, isButton: false,
    onInit: (el, pswp) => pswp.on('change', () => {
      const n = pswp.getNumItems();
      el.innerHTML = `<b>${String(pswp.currIndex + 1).padStart(2, '0')}</b> / ${String(n).padStart(2, '0')} &nbsp;&middot;&nbsp; ${pswp.currSlide.data.label || ''}`;
    }),
  });
});
// closing the viewer leaves the index on the last render looked at
lightbox.on('close', () => window.__tix && window.__tix.select(lightbox.pswp.currIndex));
lightbox.init();
const open = () => lightbox.loadAndOpen(window.__tix ? window.__tix.cur : 0);
const btn = document.getElementById('tixOpen');
const hero = document.getElementById('sheroSlides');
if (btn) btn.addEventListener('click', open);
if (hero) hero.addEventListener('click', open);
