import { demoReply, exampleMessage, exportCarol } from './demo.js';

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
const preview = byId('preview');
const previewAudio = byId('preview-audio');
const previewPlay = byId('preview-play');
const audio = byId('result-audio');

let history = [];
let song = null;

const mode = byId('mode');
mode.textContent = 'Wersja demonstracyjna';
mode.hidden = false;
send.disabled = false;
fillExample.disabled = false;
formStatus.textContent = 'Demo przedstawia gotową kolędę ze śpiewem.';

fillExample.addEventListener('click', () => {
  field.value = exampleMessage;
  field.focus();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const message = field.value.trim();
  if (!message) return;
  if (history.length >= 10) {
    formStatus.textContent = 'Rozmowa ma już dziesięć wiadomości. Wybierz „Zacznij od nowa”.';
    return;
  }

  field.value = '';
  reset.hidden = false;
  appendMessage(message, 'user');
  const output = demoReply([...history, message]);
  if (output.status !== 'off_topic') history.push(message);

  if (output.status === 'ready') {
    formStatus.textContent = '';
    label.textContent = 'Dodaj wiadomość';
    setSendLabel('Wyślij');
    showSong(output);
  } else {
    appendMessage(output.question, 'assistant');
    formStatus.textContent = '';
    label.textContent = 'Twoja odpowiedź';
    setSendLabel('Wyślij');
    field.focus();
  }
});

reset.addEventListener('click', () => {
  history = [];
  song = null;
  clearMedia();
  result.hidden = true;
  preview.hidden = false;
  previewAudio.pause();
  messages.replaceChildren();
  messages.hidden = true;
  field.value = '';
  label.textContent = 'Dla kogo tworzymy?';
  setSendLabel('Stwórz kolędę');
  formStatus.textContent = 'Demo przedstawia gotową kolędę ze śpiewem.';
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
  previewAudio.pause();
  clearMedia();
  song = { carol: output.carol, exportText: exportCarol(output.carol) };
  byId('result-kicker').textContent = 'Przykładowa kolęda';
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

  showMedia('cover', './okladka-demo.jpg', 'jpg');
  showMedia('audio', './nagranie-demo.mp3', 'mp3');
  byId('audio-status').textContent = 'Przykładowa kolęda ze śpiewem.';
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

byId('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(song.exportText);
    byId('copy-status').textContent = 'Skopiowano tekst z czterema nagłówkami.';
  } catch {
    byId('copy-status').textContent = 'Przeglądarka zablokowała dostęp do schowka.';
  }
});

previewPlay.addEventListener('click', async () => {
  if (!previewAudio.paused) return previewAudio.pause();
  try {
    await previewAudio.play();
  } catch {
    byId('preview-caption').textContent = 'Nagranie chwilowo niedostępne';
  }
});

function setPlaying(playing) {
  previewPlay.setAttribute('aria-pressed', String(playing));
  previewPlay.setAttribute('aria-label', playing ? 'Wstrzymaj przykładową kolędę' : 'Odtwórz przykładową kolędę');
}

previewAudio.addEventListener('play', () => {
  audio.pause();
  setPlaying(true);
});
previewAudio.addEventListener('pause', () => setPlaying(false));
previewAudio.addEventListener('ended', () => setPlaying(false));
audio.addEventListener('play', () => previewAudio.pause());
