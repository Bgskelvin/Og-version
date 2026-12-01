/* =====================================================================
   session-guide.js — short instructions when the guest opens the message,
   quiz or photo page, shown over the camera in place of the page's Start button.
   Three steps with an icon each, then "Back" or "I'm ready".
   The numbers come from Admin settings, so the text always matches what happens:
   message time limit & countdown, quiz questions & answer time, photos & countdown.
   Turned off in Admin → Display ("Show instructions before each …").
   ===================================================================== */
import { $, state } from './state.js';
import { t } from './language.js';
import { printOn } from './print-choice.js';
import { quizRounds } from './quiz.js';
import { photoCount } from './photobooth.js';
import { resetIdle, show } from './app.js';

let onReady = null; // what "I'm ready" does while the guide is open

// "30 seconds", "1 minute", "5 minutes"
export function duration(seconds) {
  if (seconds % 60) return t('dur.seconds', { n: seconds });
  return seconds === 60 ? t('dur.minute') : t('dur.minutes', { n: seconds / 60 });
}
const plural = (key, n, values) => t(`${key}.${n === 1 ? 'one' : 'other'}`, values);

// Text & icons for one session kind ('message' | 'quiz' | 'photo'), in the guest language
export function guideContent(kind) {
  const cfg = state.cfg;
  if (kind === 'message') {
    const wait = cfg.messageCountdown > 0,
      limit = cfg.messageMaxSeconds;
    const when = `guide.message.${wait ? 'wait' : 'now'}`;
    return {
      eyebrow: t('guide.message.eyebrow'),
      title: t('guide.message.title'),
      steps: [
        ['focus', t('guide.message.look'), t('guide.message.lookText')],
        [wait ? 'hourglass' : 'record', t(when), t(`${when}.${limit > 0 ? 'limit' : 'free'}`, { t: duration(limit) })],
        ['heart', t('guide.message.heart'), t('guide.message.heartText')],
      ],
    };
  }
  if (kind === 'quiz') {
    const n = quizRounds(),
      s = cfg.quizSeconds;
    return {
      eyebrow: t('guide.quiz.eyebrow'),
      title: t('guide.quiz.title'),
      steps: [
        ['ask', t('guide.quiz.read'), plural('guide.quiz.read', n, { n })],
        ['mic', t('guide.quiz.answer'), plural('guide.quiz.answer', n, { s })],
        ['smile', t('guide.quiz.fun'), t('guide.quiz.funText')],
      ],
    };
  }
  const n = photoCount(),
    s = cfg.photoCountdown;
  return {
    eyebrow: t('guide.photo.eyebrow'),
    title: plural('guide.photo.title', n),
    steps: [
      ['camera', plural('guide.photo.shots', n, { n }), plural('guide.photo.count', n, { s })],
      [n === 1 ? 'spark' : 'laugh', plural('guide.photo.pose', n), plural('guide.photo.poseText', n)],
      printOn()
        ? ['print', t('guide.photo.print'), t('guide.photo.qr')]
        : ['wand', t('guide.photo.finish'), t('guide.photo.qr')],
    ],
  };
}

function render(kind) {
  const c = guideContent(kind);
  $('guideEyebrow').textContent = c.eyebrow;
  $('guideTitle').textContent = c.title;
  $('guideBack').textContent = t('guide.back');
  $('guideReady').textContent = t('guide.ready');
  const list = $('guideSteps');
  list.replaceChildren(
    ...c.steps.map(([icon, title, text], i) => {
      const li = document.createElement('li');
      li.style.setProperty('--i', i); // steps appear one after another (styles/base.css)
      li.innerHTML = `<span class="guide-icon"><svg class="i"><use href="#i-${icon}" /></svg><b>${i + 1}</b></span>
        <strong></strong><span class="guide-text"></span>`;
      li.querySelector('strong').textContent = title; // textContent: no HTML from settings or translations
      li.querySelector('.guide-text').textContent = text;
      return li;
    }),
  );
}

/* Show the instructions for 'message' | 'quiz' | 'photo' right after its page opens, in place of
   the page's Start button. "I'm ready" calls ready() (the session starts with its countdown),
   Back goes to the main menu. Returns false when instructions are off in Admin: the page keeps its
   own Start button. Leaving the page another way (idle, Admin) closes it: show() calls closeGuide(). */
export function showGuide(kind, ready) {
  if (!state.cfg.sessionGuide) return false;
  render(kind);
  $('guide').dataset.kind = kind;
  onReady = ready;
  document.body.classList.add('guideOn');
  resetIdle();
  return true;
}
export function closeGuide() {
  if (!onReady) return;
  document.body.classList.remove('guideOn');
  onReady = null;
}

// Wire up the buttons (called once from start.js)
export function setupGuide() {
  $('guideBack').onclick = () => {
    closeGuide();
    show('home');
  };
  $('guideReady').onclick = () => {
    const ready = onReady;
    closeGuide();
    if (ready) ready();
  };
}
