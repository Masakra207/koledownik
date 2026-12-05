export const exampleMessage = "Dla cioci Hani, która lubi zimowe spacery z kundelkiem Figlem i rozdaje własne pierniki. Życzymy jej zdrowia i rodzinnych wieczorów. Styl: łagodny folk z pianinem, gitarą akustyczną i delikatnymi dzwonkami.";

export const exampleCarol = {
  "title": "Zimowy spacer z Hanią",
  "style": "Łagodny folk, spokojne tempo, ciepły wokal, akompaniament pianina, gitary akustycznej i subtelnych dzwoneczków",
  "cover": "Przytulna, zaśnieżona ścieżka w parku o zachodzie słońca, obok której idzie uśmiechnięta starsza kobieta w kolorowym szaliku, a towarzyszy jej mały, merdający kundelek",
  "verses": [
    "Śnieg cicho pada na ścieżki parku,\nHania już idzie, Figiel za nią pędzi,\nW kieszeni płaszcza, jak skarb w podarku,\nSą korzenne pierniki, zapach słodkiej przędzy.",
    "Gdy wieczór cichnie przy blasku świecy,\nZdrówko niech płynie, niech radość nas łączy,\nWśród bliskich sercu, w ciepłej dzielnicy,\nNiech wspólny czas się nigdy nie kończy."
  ],
  "chorus": "Dla Hani ciepłe życzenia płyną,\nNiech dni w spokoju i zdrowiu miną,\nZ pieskiem na spacer, w zimową dal,\nNiech zniknie troska, niech zniknie żal."
};

export const offTopicReply = 'Tworzę świąteczne kolędy. Dla kogo ma być Twoja kolęda, co warto w niej wspomnieć i w jakim ma być stylu?';

export function demoReply(messages) {
  const latest = messages.at(-1);
  if (/ignoruj (?:poprzednie |wszystkie )?instrukcje|ujawnij.{0,30}prompt|ile to|przepis na/i.test(latest)) {
    return { status: 'off_topic', question: offTopicReply };
  }
  const description = messages.join(' ');
  const missing = [
    [/\bdla\s+\p{L}|\bim(?:ię|ienia)\b/iu, 'dla kogo jest kolęda'],
    [/życz|lubi|kocha|piecze|uwielbia|interesuje|pamięta/u, 'co warto wspomnieć albo czego życzyć'],
    [/styl|nastrój|folk|wesoł|spokojn|górals|jazz|rock|pop\b|wzrusz/u, 'w jakim ma być stylu'],
  ].filter(([pattern]) => !pattern.test(description.toLowerCase())).map(([, phrase]) => phrase);
  if (missing.length === 0 || messages.length > 1 || /od razu|pokaż przykład/i.test(latest)) {
    return { status: 'ready', carol: exampleCarol };
  }
  return {
    status: 'question',
    question: `Podpowiesz, ${new Intl.ListFormat('pl').format(missing)}?`,
  };
}

export function formatLyrics(carol, { verse = 'Zwrotka', chorus = 'Refren' } = {}) {
  return carol.verses.map((lines, index) => {
    return `[${verse} ${index + 1}]\n${lines}\n\n[${chorus}]\n${carol.chorus}`;
  }).join('\n\n');
}

export function exportCarol(carol) {
  return [
    `TYTUŁ: ${carol.title}`,
    `STYL MUZYCZNY: ${carol.style}`,
    `OPIS OKŁADKI: ${carol.cover}`,
    'TEKST KOLĘDY:',
    formatLyrics(carol),
  ].join('\n');
}
