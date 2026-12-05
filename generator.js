const API = 'https://koledownik-generator.armand-studio.workers.dev';

const byId = (id) => document.getElementById(id);
const form = byId('composer');
const field = byId('message');
const label = byId('message-label');
const messages = byId('messages');
const formStatus = byId('form-status');
const send = byId('send');
const fillExample = byId('fill-example');
const reset = byId('reset');
const result = byId('result');
const audio = byId('result-audio');

const examples = [
  'Dla całej rodziny, która pierwszy raz od dawna spotyka się przy jednym stole. Wspomnij ubieranie choinki i życz nam częstszych spotkań. Styl: ciepły folk z gitarą i skrzypcami.',
  'Dla przyjaciółki Nel, która zimą jeździ na łyżwach i organizuje sąsiedzkie spotkania. Życzymy jej odwagi i czasu na odpoczynek. Styl: lekki retro swing z pianinem i kontrabasem.',
  'Dla zespołu Klubu Świetlików. Podziękuj za zbiórkę książek i życz radosnych świąt. Styl: żywy rock akustyczny z zespołowym refrenem.',
];
const ready = await connectGenerator();
let history = [];
let textRequest = null;
let song = null;
let mediaRequests = [];
let mediaUrls = [];

async function connectGenerator() {
  const mode = byId('mode');
  try {
    const response = await fetch(API + '/api/config', { signal: AbortSignal.timeout(10_000) });
    if (!response.ok || !(await response.json()).ready) throw new Error();
    mode.textContent = 'Generowanie AI';
    mode.dataset.mode = 'live';
    mode.hidden = false;
    send.disabled = false;
    fillExample.disabled = false;
    document.querySelectorAll('[data-example]').forEach((button) => { button.disabled = false; });
    formStatus.textContent = 'Tekst pojawi się pierwszy. Okładka i nagranie mogą potrwać dłużej.';
    return true;
  } catch {
    mode.textContent = 'Generator niedostępny';
    mode.hidden = false;
    formStatus.textContent = 'Nie udało się połączyć z generatorem. Odśwież stronę i spróbuj ponownie.';
    return false;
  }
}

function fill(index) {
  field.value = examples[index];
  field.focus();
}

fillExample.addEventListener('click', () => fill(0));
document.querySelectorAll('[data-example]').forEach((button) => {
  button.addEventListener('click', () => fill(Number(button.dataset.example)));
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const message = field.value.trim();
  if (!message || textRequest || !ready) return;
  if (history.length >= 8) {
    formStatus.textContent = 'Rozmowa ma już osiem wiadomości. Wybierz „Zacznij od nowa”.';
    return;
  }

  const request = new AbortController();
  textRequest = request;
  send.disabled = true;
  reset.hidden = false;
  formStatus.textContent = 'Chwila, układam kolędę…';
  field.value = '';
  const pendingMessage = appendMessage(message, 'user');

  try {
    const response = await fetch(API + '/api/song', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [...history, message] }),
      signal: request.signal,
    });
    const output = await response.json();
    if (!response.ok) throw new Error(output.error || 'Spróbuj ponownie.');
    if (textRequest !== request) return;

    if (output.status !== 'off_topic') history.push(message);
    if (output.status === 'ready') {
      formStatus.textContent = '';
      label.textContent = 'Co chcesz poprawić w kolędzie?';
      setSendLabel('Zmień kolędę');
      showSong(output);
    } else {
      appendMessage(output.question, 'assistant');
      formStatus.textContent = '';
      label.textContent = 'Twoja odpowiedź';
      setSendLabel('Wyślij');
      field.focus();
    }
  } catch (error) {
    if (textRequest !== request) return;
    pendingMessage.remove();
    messages.hidden = messages.childElementCount === 0;
    field.value ||= message;
    formStatus.textContent = error.message || 'Nie udało się wysłać wiadomości. Spróbuj ponownie.';
    field.focus();
  } finally {
    if (textRequest === request) {
      textRequest = null;
      send.disabled = false;
    }
  }
});

reset.addEventListener('click', () => {
  textRequest?.abort();
  textRequest = null;
  history = [];
  song = null;
  clearMedia();
  result.hidden = true;
  messages.replaceChildren();
  messages.hidden = true;
  field.value = '';
  label.textContent = 'Dla kogo i w jakim stylu?';
  setSendLabel('Stwórz kolędę');
  formStatus.textContent = 'Tekst pojawi się pierwszy. Okładka i nagranie mogą potrwać dłużej.';
  send.disabled = false;
  reset.hidden = true;
  field.focus();
});

function setSendLabel(text) {
  send.firstChild.nodeValue = `${text} `;
}

function appendMessage(text, role) {
  const bubble = document.createElement('p');
  bubble.className = `message message-${role}`;
  bubble.textContent = text;
  messages.hidden = false;
  messages.append(bubble);
  messages.scrollTop = messages.scrollHeight;
  return bubble;
}

function clearMedia() {
  for (const request of mediaRequests) request.abort();
  for (const url of mediaUrls) URL.revokeObjectURL(url);
  mediaRequests = [];
  mediaUrls = [];
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  audio.hidden = true;
  byId('result-cover').removeAttribute('src');
  byId('result-cover').hidden = true;
  for (const type of ['cover', 'audio']) {
    byId(`${type}-download`).hidden = true;
    byId(`${type}-retry`).hidden = true;
    byId(`${type}-status`).textContent = '';
  }
}

function showSong(output) {
  clearMedia();
  song = output;
  byId('result-kicker').textContent = 'Twoja kolęda';
  byId('result-title').textContent = output.carol.title;
  byId('result-style').textContent = output.carol.style;
  byId('result-cover-description').textContent = output.carol.cover;
  byId('copy-status').textContent = '';
  const lyrics = byId('result-lyrics');
  lyrics.replaceChildren();
  output.carol.verses.forEach((verse, index) => {
    lyrics.append(lyricSection(`Zwrotka ${index + 1}`, verse), lyricSection('Refren', output.carol.chorus));
  });

  result.hidden = false;
  result.focus();

  loadMedia('cover');
  loadMedia('audio');
}

function lyricSection(name, text) {
  const section = document.createElement('section');
  section.className = 'lyric-section';
  const heading = document.createElement('h4');
  const words = document.createElement('p');
  heading.textContent = name;
  words.textContent = text;
  section.append(heading, words);
  return section;
}

async function loadMedia(type) {
  const currentSong = song;
  const controller = new AbortController();
  mediaRequests.push(controller);
  const status = byId(`${type}-status`);
  const retry = byId(`${type}-retry`);
  retry.hidden = true;
  status.textContent = type === 'cover' ? 'Tworzę okładkę…' : 'Tworzę nagranie. To może potrwać kilka minut…';

  try {
    const response = await fetch(API + '/api/media/' + type, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticket: currentSong.ticket }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const body = await response.json();
      throw new Error(body.error);
    }
    const file = mediaFile(await response.json(), type);
    if (song !== currentSong || controller.signal.aborted) return;
    const url = URL.createObjectURL(file);
    mediaUrls.push(url);
    const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mpeg': 'mp3' }[file.type];
    showMedia(type, url, extension);
    status.textContent = '';
  } catch (error) {
    if (song !== currentSong || controller.signal.aborted) return;
    status.textContent = error.message || 'Plik nie jest dostępny. Spróbuj ponownie.';
    retry.hidden = false;
  } finally {
    mediaRequests = mediaRequests.filter((request) => request !== controller);
  }
}

function mediaFile(result, type) {
  const kind = type === 'cover' ? 'image' : 'audio';
  const allowed = kind === 'image' ? ['image/png', 'image/jpeg', 'image/webp'] : ['audio/mpeg', 'audio/mp3'];
  if (result.status !== 'completed') throw new Error('Generowanie nie zakończyło się poprawnie. Spróbuj ponownie.');

  const part = result.steps?.flatMap((step) => step.type === 'model_output' ? step.content || [] : [])
    .findLast((item) => item.type === kind && typeof item.data === 'string' && item.data.length > 0);
  const mime = part?.mime_type || allowed[0];
  if (!part || !allowed.includes(mime) || part.data.length > 20_000_000) {
    throw new Error('Generator nie zwrócił gotowego pliku. Spróbuj ponownie.');
  }

  const bytes = typeof Uint8Array.fromBase64 === 'function'
    ? Uint8Array.fromBase64(part.data)
    : Uint8Array.from(atob(part.data), (character) => character.charCodeAt(0));
  return new Blob([bytes], { type: mime === 'audio/mp3' ? 'audio/mpeg' : mime });
}

function showMedia(type, url, extension) {
  const media = byId(`result-${type}`);
  const download = byId(`${type}-download`);
  media.src = url;
  if (type === 'cover') media.alt = `Okładka kolędy „${song.carol.title}”`;
  media.hidden = false;
  download.href = url;
  download.download = `koleda-${type === 'cover' ? 'okladka' : 'nagranie'}.${extension}`;
  download.hidden = false;
}

for (const type of ['cover', 'audio']) {
  byId(`${type}-retry`).addEventListener('click', () => loadMedia(type));
}

byId('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(song.exportText);
    byId('copy-status').textContent = 'Skopiowano tekst z czterema nagłówkami.';
  } catch {
    byId('copy-status').textContent = 'Przeglądarka zablokowała dostęp do schowka.';
  }
});

