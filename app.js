const element = id => document.getElementById(id);
const log = element('log');
const transcript = element('transcript');
const locale = element('locale');
const notice = element('notice');
const mic = element('mic');
const json = element('json');
const sample = 'I need two chicken biryanis and one lime juice. Make the biryani less spicy.';
const empty = {intent: 'review_order', items: [], status: 'empty'};
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let sessionId;
let recognition;
let busy = false;

function render(order) {
  json.textContent = JSON.stringify(order, null, 2);
}

function append(text, user = false) {
  const bubble = document.createElement('p');
  bubble.className = user ? 'bubble user' : 'bubble';
  bubble.textContent = text;
  log.append(bubble);
  log.scrollTop = log.scrollHeight;
}

function speak(text, language) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    notice.textContent = 'Spoken replies are unavailable in this browser.';
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  const voice = window.speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(language.slice(0, 2)));
  if (voice) utterance.voice = voice;
  utterance.onerror = event => {
    if (!['canceled', 'interrupted'].includes(event.error)) notice.textContent = 'Voice playback failed. Read the reply above.';
  };
  window.speechSynthesis.speak(utterance);
}

async function submit(spoken = false) {
  const text = transcript.value.trim();
  if (!text || busy) return;
  busy = true;
  element('send').disabled = true;
  element('reset').disabled = true;
  mic.disabled = true;
  notice.textContent = 'Processing order…';
  try {
    const response = await fetch('/api/order', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({text, locale: locale.value, session_id: sessionId})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    sessionId = data.session_id;
    append(text, true);
    append(data.message);
    render(data.order);
    transcript.value = '';
    notice.textContent = '';
    if (spoken) speak(data.message, data.language);
  } catch (error) {
    notice.textContent = error.message || 'Could not reach the order service.';
  } finally {
    busy = false;
    element('send').disabled = false;
    element('reset').disabled = false;
    mic.disabled = !Recognition;
  }
}

element('form').addEventListener('submit', event => {
  event.preventDefault();
  void submit(true);
});

mic.addEventListener('click', () => {
  if (recognition) {
    recognition.stop();
    return;
  }
  window.speechSynthesis?.cancel();
  recognition = new Recognition();
  recognition.lang = locale.value === 'en-IN' ? 'en-IN' : 'ml-IN';
  recognition.interimResults = true;
  let finalText = '';
  let failure = '';
  recognition.onresult = event => {
    const results = Array.from(event.results);
    finalText = results.filter(result => result.isFinal).map(result => result[0].transcript).join(' ');
    transcript.value = results.map(result => result[0].transcript).join(' ').slice(0, 500);
  };
  recognition.onerror = event => {
    const messages = {
      'not-allowed': 'Allow microphone access, or type your order below.',
      'audio-capture': 'No microphone is available.',
      'no-speech': 'I didn’t hear any speech. Try again.',
      'network': 'The browser speech service could not connect.'
    };
    failure = messages[event.error] ?? 'Speech recognition failed. Try again or type your order.';
    notice.textContent = failure;
  };
  recognition.onend = () => {
    recognition = undefined;
    mic.setAttribute('aria-pressed', 'false');
    mic.querySelector('span').textContent = 'Speak';
    element('send').disabled = false;
    element('reset').disabled = false;
    element('sample').disabled = false;
    notice.textContent = failure;
    if (!failure && finalText.trim()) {
      transcript.value = finalText.slice(0, 500);
      append('Review the transcript below, then send it.');
    }
  };
  try {
    recognition.start();
    mic.setAttribute('aria-pressed', 'true');
    mic.querySelector('span').textContent = 'Stop';
    element('send').disabled = true;
    element('reset').disabled = true;
    element('sample').disabled = true;
    notice.textContent = 'Listening…';
  } catch {
    recognition = undefined;
    notice.textContent = 'Could not start the microphone.';
  }
});

element('sample').addEventListener('click', () => {
  transcript.value = sample;
  transcript.focus();
});
element('reset').addEventListener('click', () => {
  sessionId = undefined;
  window.speechSynthesis?.cancel();
  log.replaceChildren();
  append("Tell me what you'd like to order.");
  transcript.value = '';
  notice.textContent = '';
  render(empty);
});
element('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(json.textContent);
    notice.textContent = 'Order JSON copied.';
  } catch {
    notice.textContent = 'Select the JSON to copy it manually.';
  }
});

render(empty);
if (!Recognition) {
  mic.disabled = true;
  notice.textContent = 'Speech input is unavailable in this browser. You can type your order.';
}
fetch('/api/menu').then(async response => {
  if (!response.ok) throw new Error('Menu unavailable.');
  const {items} = await response.json();
  for (const name of items) {
    const item = document.createElement('li');
    item.textContent = name;
    element('menu').append(item);
  }
}).catch(() => { element('menu').textContent = 'Menu unavailable. Reload to retry.'; });
