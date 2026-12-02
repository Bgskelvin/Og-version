/* =====================================================================
   language.js — guest screen language (set in Admin → Display).
   Admin pages are always English (the guest screens default to English too).
   Text typed by Admin (welcome, quiz questions, template text) shows as is.

   How to use:
   - Fixed text in index.html: add data-t="key". The Indonesian text stays in
     the HTML; its translation goes in DICTIONARY.en['@key'].
   - Text from JavaScript: t('key', { n: 3 }) → reads DICTIONARY[language].
   Adding a language: add DICTIONARY.xx, LOCALES.xx, and its choice in Admin.
   Dictionary keys ('name.hi', 'kb.space', …) are used by data-t attributes.
   ===================================================================== */

export let language = 'en';
const LOCALES = { id: 'id-ID', en: 'en-GB' }; // date format

const DICTIONARY = {
  id: {
    'quiz.empty': 'Belum ada pertanyaan untuk couple ini. Tambahkan lewat halaman Admin.',
    'quiz.info': '{n} pertanyaan acak · {s} detik per pertanyaan',
    'quiz.next': 'Lanjut',
    'quiz.done': 'Selesai',
    'quiz.timeLeft': 'Sisa waktu {t}',
    'quiz.round': 'Pertanyaan {i} dari {n}',
    'pb.intro': '{n} foto · hitung mundur {s} detik sebelum setiap foto',
    'pb.photoOf': 'Foto {i} dari {n}',
    'pb.retakeNth': 'Ulangi foto {i}',
    'pb.label': 'Foto {i}',
    'pb.retake': 'Ulangi',
    'pb.back': 'Kembali',
    'pb.cancel': 'Batal',
    'pb.confirmCancel': 'Yakin batal?',
    // Instructions after Start (session-guide.js)
    'guide.back': 'Kembali',
    'guide.ready': 'Saya siap',
    'dur.seconds': '{n} detik',
    'dur.minute': '1 menit',
    'dur.minutes': '{n} menit',
    'guide.message.eyebrow': 'Pesan video',
    'guide.message.title': 'Rekam pesan untuk pengantin',
    'guide.message.look': 'Lihat ke kamera',
    'guide.message.lookText': 'Usahakan wajah di tengah layar',
    'guide.message.wait': 'Tunggu hitungan mundur',
    'guide.message.now': 'Rekaman langsung mulai',
    'guide.message.wait.limit': 'Lalu rekam, maksimal {t}',
    'guide.message.wait.free': 'Lalu rekam sepuasnya',
    'guide.message.now.limit': 'Maksimal {t}',
    'guide.message.now.free': 'Rekam sepuasnya',
    'guide.message.heart': 'Bicara dari hati',
    'guide.message.heartText': 'Ucapan, doa, atau kenangan favoritmu',
    'guide.quiz.eyebrow': 'Quiz',
    'guide.quiz.title': 'Seberapa kenal kamu dengan pengantin?',
    'guide.quiz.read': 'Baca pertanyaannya',
    'guide.quiz.read.one': '1 pertanyaan',
    'guide.quiz.read.other': '{n} pertanyaan, satu per satu',
    'guide.quiz.answer': 'Jawab ke kamera',
    'guide.quiz.answer.one': '{s} detik untuk menjawab',
    'guide.quiz.answer.other': '{s} detik tiap pertanyaan',
    'guide.quiz.fun': 'Tidak ada jawaban salah',
    'guide.quiz.funText': 'Makin lucu, makin seru',
    'guide.photo.eyebrow': 'Photo booth',
    'guide.photo.title.one': 'Siap untuk fotomu',
    'guide.photo.title.other': 'Siap-siap bergaya',
    'guide.photo.shots.one': '1 foto',
    'guide.photo.shots.other': '{n} kali jepret',
    'guide.photo.count.one': 'Hitungan mundur {s} detik',
    'guide.photo.count.other': 'Hitungan mundur {s} detik tiap foto',
    'guide.photo.pose.one': 'Tampilkan gaya terbaik',
    'guide.photo.poseText.one': 'Merapat supaya semua masuk',
    'guide.photo.pose.other': 'Ganti gaya tiap foto',
    'guide.photo.poseText.other': 'Senyum, lucu, lalu heboh sekalian',
    'guide.photo.print': 'Edit dan cetak',
    'guide.photo.finish': 'Edit dan selesai',
    'guide.photo.qr': 'Lalu ambil fotomu lewat QR',
    'saving.photo': 'Menyimpan fotomu',
    'saving.recording': 'Menyimpan rekamanmu',
    'thanks.photoOk': 'Fotomu sudah tersimpan.',
    'thanks.photoFailed': 'Fotomu belum berhasil tersimpan. Silakan hubungi petugas.',
    'thanks.photoPrinting': 'Fotomu sudah tersimpan dan sedang dicetak.',
    'thanks.printFailed': 'Fotomu sudah tersimpan, tapi belum bisa dicetak. Silakan hubungi petugas.',
    'pc.unit.one': 'lembar',
    'pc.unit.other': 'lembar',
    'pc.strip.one': 'strip',
    'pc.strip.other': 'strip',
    'thanks.ok': 'Rekamanmu sudah tersimpan.',
    'thanks.slow': 'Rekamanmu sedang diselesaikan dan akan tersimpan otomatis.',
    'thanks.failed': 'Rekamanmu belum berhasil tersimpan. Silakan hubungi petugas.',
    'home.finishQr': 'Selesai & ambil QR',
    'home.done': 'Selesai',
    'gq.message.one': '1 pesan video',
    'gq.message.other': '{n} pesan video',
    'gq.quiz.one': '1 video quiz',
    'gq.quiz.other': '{n} video quiz',
    'gq.photo.one': '1 sesi foto',
    'gq.photo.other': '{n} sesi foto',
    'layout.grid': 'Kisi 2×2',
    'layout.strip': 'Strip',
    'layout.big': '1 besar + 3',
    'filter.none': 'Normal',
    'name.hi': 'Hai, {name}!',
    'kb.space': 'spasi',
    'kb.continue': 'Lanjut',
    'kb.delete': 'Hapus',
    'frame.0': 'Putih',
    'frame.1': 'Krem',
    'frame.2': 'Blush',
    'frame.3': 'Sage',
    'frame.4': 'Hitam',
    'frame.5': 'Aksen',
  },
  en: {
    // fixed text in index.html (data-t)
    '@start.touch': 'Touch to start',
    '@name.title': "What's your name?",
    '@name.info': 'Your name will be saved with your video and photos for the couple.',
    '@home.message': 'Leave a message',
    '@home.quiz': 'Quick quiz',
    '@home.photo': 'Photo booth',
    '@home.messageInfo': 'Record a message for the couple',
    '@home.quizInfo': 'Answer a few fun questions',
    '@home.photoInfo': 'Take 4 photos, then edit them',
    '@back': 'Back',
    '@start': 'Start',
    '@done': 'Done',
    '@stop': 'Stop',
    '@delete': 'Delete',
    '@message.title': 'Leave a message',
    '@message.hint': 'Press Start, share your message, then press Stop.',
    '@quiz.start': 'Start quiz',
    '@saving.wait': 'Please wait a moment',
    '@thanks.title': 'Thank you',
    '@pc.eyebrow': 'Print your photos',
    '@pc.title': 'How many prints would you like?',
    '@pc.print': 'Print',
    '@pc.skip': 'No prints, thanks',
    '@pb.finishEdit': 'Finish & edit',
    '@gq.title': 'All your moments, one QR',
    '@gq.step1': 'Open your phone camera',
    '@gq.step2': 'Point it at the QR code',
    '@gq.step3': 'Save your photos & videos',
    '@gq.days': 'Available for 7 days',
    '@pe.photos': 'Photos',
    '@pe.title': 'Edit photo',
    '@pe.tab.frame': 'Frame',
    '@pe.layout': 'Photo layout',
    '@pe.filter': 'Filter for all photos',
    '@pe.frameColor': 'Frame color',
    '@pe.nameDate': 'Couple name & date',
    '@pe.hintTemplate': 'This design already has its own frame and text.',
    // text from JavaScript
    'quiz.empty': 'There are no questions yet.',
    'quiz.info': '{n} random questions · {s} seconds each',
    'quiz.next': 'Next',
    'quiz.done': 'Done',
    'quiz.timeLeft': 'Time left {t}',
    'quiz.round': 'Question {i} of {n}',
    'pb.intro': '{n} photos · {s}-second countdown before each',
    'pb.photoOf': 'Photo {i} of {n}',
    'pb.retakeNth': 'Retake photo {i}',
    'pb.label': 'Photo {i}',
    'pb.retake': 'Retake',
    'pb.back': 'Back',
    'pb.cancel': 'Cancel',
    'pb.confirmCancel': 'Cancel for sure?',
    'guide.back': 'Back',
    'guide.ready': "I'm ready",
    'dur.seconds': '{n} seconds',
    'dur.minute': '1 minute',
    'dur.minutes': '{n} minutes',
    'guide.message.eyebrow': 'Video message',
    'guide.message.title': 'Record a message for the couple',
    'guide.message.look': 'Face the camera',
    'guide.message.lookText': 'Stay in the middle of the screen',
    'guide.message.wait': 'Wait for the countdown',
    'guide.message.now': 'Recording starts right away',
    'guide.message.wait.limit': 'Then you have up to {t}',
    'guide.message.wait.free': 'Then take as long as you like',
    'guide.message.now.limit': 'You have up to {t}',
    'guide.message.now.free': 'Take as long as you like',
    'guide.message.heart': 'Speak from the heart',
    'guide.message.heartText': 'Share a wish, a prayer, or a favourite memory',
    'guide.quiz.eyebrow': 'Quiz',
    'guide.quiz.title': 'How well do you know the couple?',
    'guide.quiz.read': 'Read each question',
    'guide.quiz.read.one': '1 question',
    'guide.quiz.read.other': '{n} questions, one at a time',
    'guide.quiz.answer': 'Answer out loud',
    'guide.quiz.answer.one': '{s} seconds to answer',
    'guide.quiz.answer.other': '{s} seconds per question',
    'guide.quiz.fun': 'No wrong answers',
    'guide.quiz.funText': 'The funnier, the better',
    'guide.photo.eyebrow': 'Photo booth',
    'guide.photo.title.one': 'Get ready for your photo',
    'guide.photo.title.other': 'Get ready to pose',
    'guide.photo.shots.one': '1 photo',
    'guide.photo.shots.other': '{n} photos',
    'guide.photo.count.one': '{s}-second countdown',
    'guide.photo.count.other': '{s}-second countdown before each',
    'guide.photo.pose.one': 'Show your best pose',
    'guide.photo.poseText.one': 'Gather close so everyone fits',
    'guide.photo.pose.other': 'New pose every shot',
    'guide.photo.poseText.other': 'Smile, get silly, then go all out',
    'guide.photo.print': 'Edit and print',
    'guide.photo.finish': 'Edit and finish',
    'guide.photo.qr': 'Then get your copy by QR code',
    'saving.photo': 'Saving your photos',
    'saving.recording': 'Saving your recording',
    'thanks.photoOk': 'Your photos have been saved.',
    'thanks.photoFailed': 'Your photos could not be saved. Please ask our staff for help.',
    'thanks.photoPrinting': 'Your photos have been saved and are being printed.',
    'thanks.printFailed': 'Your photos have been saved, but they could not be printed. Please ask our staff for help.',
    'pc.unit.one': 'print',
    'pc.unit.other': 'prints',
    'pc.strip.one': 'strip',
    'pc.strip.other': 'strips',
    'thanks.ok': 'Your recording has been saved.',
    'thanks.slow': 'Your recording is being finished and will be saved automatically.',
    'thanks.failed': 'Your recording could not be saved. Please ask our staff for help.',
    'home.finishQr': 'Finish & get QR',
    'home.done': 'Done',
    'gq.message.one': '1 video message',
    'gq.message.other': '{n} video messages',
    'gq.quiz.one': '1 quiz video',
    'gq.quiz.other': '{n} quiz videos',
    'gq.photo.one': '1 photo session',
    'gq.photo.other': '{n} photo sessions',
    'layout.grid': 'Grid 2×2',
    'layout.strip': 'Strip',
    'layout.big': '1 large + 3',
    'filter.none': 'Normal',
    'name.hi': 'Hi, {name}!',
    'kb.space': 'space',
    'kb.continue': 'Continue',
    'kb.delete': 'Delete',
    'frame.0': 'White',
    'frame.1': 'Cream',
    'frame.2': 'Blush',
    'frame.3': 'Sage',
    'frame.4': 'Black',
    'frame.5': 'Accent',
  },
};

// Get a text in the guest screen language. {n} etc. are replaced with the values in `values`.
export function t(key, values = {}) {
  const s = (DICTIONARY[language] && DICTIONARY[language][key]) ?? DICTIONARY.id[key] ?? key;
  return String(s).replace(/\{(\w+)\}/g, (_, k) => values[k] ?? '');
}
// The date written on photos: the couple's event date (YYYY-MM-DD) if Admin set one, else today.
// Written in the guest screen language ("1 Desember 2026" / "1 December 2026").
export function eventDateText(eventDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(eventDate || '');
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  return d.toLocaleDateString(LOCALES[language] || 'id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Replace every text marked data-t. Only the text changes; icons inside buttons stay.
function applyLanguage() {
  document.documentElement.lang = language;
  document.querySelectorAll('[data-t]').forEach(el => {
    const node = [...el.childNodes].reverse().find(n => n.nodeType === 3 && n.nodeValue.trim());
    if (!node) return;
    if (el._original == null) el._original = node.nodeValue;
    const translation = DICTIONARY[language] && DICTIONARY[language]['@' + el.dataset.t];
    node.nodeValue = language !== 'id' && translation ? translation : el._original;
  });
}
// Code that shows translated text it built itself (e.g. the on-screen keyboard) redraws on change
const languageListeners = [];
export const onLanguageChange = fn => languageListeners.push(fn);
export function setLanguage(lang) {
  language = DICTIONARY[lang] ? lang : 'en';
  applyLanguage();
  languageListeners.forEach(fn => fn());
}
