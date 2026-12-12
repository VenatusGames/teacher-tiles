// Add one entry per teacher. Use the HTTPS player URL from the host's embed code.
// { firstName: '...', location: '...', transcript: '...', embedUrl: 'https://...' }
const testimonials = [
];

const previews = [
  'How do you start the day with your class?',
  'Which tile do your students ask for most?',
  'How do you celebrate progress in your classroom?'
].map(transcript => ({ firstName: 'First Name', location: 'Location', transcript }));

const stories = testimonials.length ? testimonials : previews;
const stickers = ['apple', 'tiles', 'thumbs-up'];
const section = document.querySelector('#testimonials');
const deck = section.querySelector('.story-deck');
const card = deck.querySelector('.story-current');
const poster = card.querySelector('.story-poster');
const play = card.querySelector('.story-play');
const copy = section.querySelector('.story-body');
const text = copy.querySelector('.story-text');
const more = copy.querySelector('.story-more');
const controls = section.querySelector('.story-controls');
const pages = controls.querySelector('.story-pages');
const [previous, next] = controls.querySelectorAll('.story-arrow');
let current = 0;

function expandTranscript(open) {
  text.classList.toggle('expanded', open);
  more.setAttribute('aria-expanded', String(open));
  more.textContent = open ? 'Show Less' : 'Read Full Transcript';
}
more.addEventListener('click', () => expandTranscript(!text.classList.contains('expanded')));
new ResizeObserver(() => {
  if (!text.classList.contains('expanded')) more.hidden = text.scrollHeight <= text.clientHeight + 1;
}).observe(text);

function showStory(index) {
  const direction = Math.sign(index - current);
  current = (index + stories.length) % stories.length;
  const story = stories[current];
  // Removing the player also stops playback when the viewer changes stories.
  card.querySelector('iframe')?.remove();
  poster.hidden = false;
  play.hidden = !story.embedUrl;
  poster.querySelector('.handwritten').hidden = !play.hidden;
  poster.querySelector('img').src = 'assets/stickers/default/' + stickers[current % stickers.length] + '.png';
  deck.dataset.color = current % stickers.length;
  copy.querySelector('.story-name').textContent = story.firstName;
  copy.querySelector('.story-location').textContent = story.location;
  expandTranscript(false);
  text.textContent = story.transcript;
  more.hidden = text.scrollHeight <= text.clientHeight + 1;
  Array.from(pages.children).forEach((page, i) => page.setAttribute('aria-current', String(i === current)));
  if (direction && !document.body.classList.contains('motion-paused')) {
    card.animate([{transform: 'translateX(' + direction * 24 + '%) rotate(' + direction * 8 + 'deg)', opacity: .3},
      {transform: 'none', opacity: 1}], {duration: 400, easing: 'cubic-bezier(.2,.8,.2,1)'});
    copy.animate([{opacity: 0, transform: 'translateY(8px)'}, {opacity: 1, transform: 'none'}], {duration: 300});
  }
}

play.addEventListener('click', () => {
  const {firstName, embedUrl} = stories[current];
  const player = document.createElement('iframe');
  player.title = firstName + '’s TeacherTiles testimonial';
  player.src = embedUrl;
  player.allow = 'autoplay; fullscreen; picture-in-picture';
  player.referrerPolicy = 'strict-origin-when-cross-origin';
  poster.hidden = true;
  card.append(player);
  player.focus();
});

controls.hidden = stories.length < 2;
const backCard = deck.querySelector('.story-behind');
const nextCard = deck.querySelector('.story-ahead');
backCard.hidden = nextCard.hidden = controls.hidden;
backCard.addEventListener('click', () => showStory(current - 1));
nextCard.addEventListener('click', () => showStory(current + 1));
stories.forEach((_, i) => {
  const page = document.createElement('button');
  page.type = 'button';
  page.setAttribute('aria-label', 'Testimonial ' + (i + 1) + ' of ' + stories.length);
  page.addEventListener('click', () => { if (i !== current) showStory(i); });
  pages.append(page);
});
previous.addEventListener('click', () => showStory(current - 1));
next.addEventListener('click', () => showStory(current + 1));
controls.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showStory(current + (event.key === 'ArrowRight' ? 1 : -1));
  if (pages.contains(event.target)) pages.children[current].focus();
});

let swipe;
deck.addEventListener('pointerdown', event => {
  if (event.isPrimary && event.button === 0 && stories.length > 1) swipe = event;
});
deck.addEventListener('pointercancel', () => { swipe = null; });
deck.addEventListener('pointerleave', () => { swipe = null; });
deck.addEventListener('pointerup', event => {
  if (event.pointerId !== swipe?.pointerId) return;
  const dx = event.clientX - swipe.clientX;
  const dy = event.clientY - swipe.clientY;
  swipe = null;
  if (Math.abs(dx) > Math.max(40, Math.abs(dy))) {
    showStory(current + (dx < 0 ? 1 : -1));
    // A swipe beginning over Play must not also open the next video.
    const ignoreClick = e => e.stopPropagation();
    deck.addEventListener('click', ignoreClick, {capture: true, once: true});
    setTimeout(() => deck.removeEventListener('click', ignoreClick, true), 350);
  }
});
showStory(0);
