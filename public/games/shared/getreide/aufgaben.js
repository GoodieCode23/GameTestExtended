/* Die 10 Getreide-Stationen aus den Sachunterrichtsheften und ihr Aufgabenfenster – gemeinsam für
   „Getreide-Abenteuer“ (sachunterricht-getreide) und „Bauer Franz und die Getreideernte“ (sachunterricht-getreideernte).

     import { STATIONEN, createAufgaben } from '../shared/getreide/aufgaben.js';
     const aufgaben = createAufgaben({
       kit,                      // für die Klänge (kit.sound.richtig/falsch); darf später gesetzt werden: aufgaben.kit = kit
       weiterText: 'Weiterfahren', // Text auf „✕ …“ und „… ➜“
       onRichtig(index) {},      // Station vollständig gelöst
       onFalsch(index) {},       // mindestens ein Feld falsch (ein Fehlversuch)
       onSchliessen() {},        // Fenster zu (Weiter oder ✕)
     });
     aufgaben.open(index)  /  aufgaben.close()  /  aufgaben.isOpen

   Eingabe: auf Tablet/Handy Wörter antippen, am Computer schreiben – im Fenster umschaltbar.
   Der Vergleich verzeiht Groß-/Kleinschreibung, doppelte Leerzeichen und ae/ä, oe/ö, ue/ü, ss/ß.
   Das Fenster ist ein Kit-Fenster (gt-screen, gt-card, gt-btn); Aussehen der Aufgaben: aufgaben.css.
   IDs (für die Durchspiel-Tests): #quiz-modal, #q-title, #q-body, #tip-box, #feedback,
   #mode-btn, #tip-btn, #check-btn, #next-btn, #close-btn; Antwortfelder: .ans-field mit data-answer. */

/* ---------- Die 10 Stationen (Inhalt aus den Sachunterrichtsheften) ---------- */
export const STATIONEN = [
  {
    title: "Station 1: Das Getreidekorn beschriften",
    type: "diagram_korn",
    desc: "Beschrifte die drei Bestandteile des Getreidekorns auf der Zeichnung.",
    words: ["Schale", "Mehlkörper", "Keimling"],
    tip: "Außen schützt die Schale das Korn. Innen liegt der große helle Mehlkörper, und unten in der Ecke sitzt der kleine Keimling."
  },
  {
    title: "Station 2: Der Mähdrescher beschriften",
    type: "diagram_maehdrescher",
    desc: "Beschrifte die 5 Bauteile des Mähdreschers auf dem Bild.",
    words: ["Kabine", "Korntank", "Schneidewerk", "Dreschtrommel", "Schüttler"],
    tip: "1: Hier sitzt der Fahrer (Kabine). 2: Oben werden die Körner gesammelt (Korntank). 3: Vorne wird gemäht (Schneidewerk). 4: Innen wird gedroschen (Dreschtrommel). 5: Hinten wird gesiebt (Schüttler)."
  },
  {
    title: "Station 3: Die Getreidepflanze (Ähre & Rispe)",
    type: "diagram_pflanze",
    desc: "Beschrifte alle 7 Teile der beiden Getreidepflanzen.",
    words: ["Grannen", "Ähre", "Rispe", "Halm", "Blätter", "Stängelknoten", "Wurzeln"],
    tip: "Oben an der Ähre sind die feinen Grannen (1). Links ist die Ähre (2), rechts die verzweigte Rispe (3). Der Stängel heißt Halm (4), daran sind Blätter (5) und Verdickungen (Stängelknoten, 6). Unten sind die Wurzeln (7)."
  },
  {
    title: "Station 4: Lückentext – Vom Korn zum Mehl",
    type: "cloze_text",
    desc: "Setze die passenden Wörter in den Text aus deinem Arbeitsblatt ein.",
    words: ["Getreide", "Arbeit", "Sense", "Rechen", "Garben", "Wagen", "Säcke", "Mühle", "Mehl"],
    tip: "Im Spätsommer ist das Getreide reif. Früher war diese Arbeit mühsam: Man schnitt mit der Sense, harkte mit dem Rechen zu Garben, lud sie auf einen Wagen, füllte die Körner in Säcke und fuhr zur Mühle für das Mehl."
  },
  {
    title: "Station 5: Das große Getreide-Rätsel (Teil 1)",
    type: "fill_list",
    desc: "Beantworte die ersten vier Fragen aus deinem Rätselblatt!",
    words: ["Roggen", "Weizen", "Gerste", "Hafer"],
    items: [
      { q: "1. Welches Getreide hat graue Körner?", a: "Roggen" },
      { q: "2. Welches Getreide hat keine Grannen?", a: "Weizen" },
      { q: "3. Welches Getreide braucht man zur Bierherstellung?", a: "Gerste" },
      { q: "4. Welches Getreide ist ein sehr gutes Tierfutter?", a: "Hafer" }
    ],
    tip: "Graue Körner = Roggen; keine Grannen = Weizen; Bier = Gerste; Pferde-/Tierfutter = Hafer."
  },
  {
    title: "Station 6: Das große Getreide-Rätsel (Teil 2)",
    type: "fill_list",
    desc: "Beantworte die nächsten vier Fragen aus deinem Heft!",
    words: ["Hirse", "Mais", "Feld", "Tiere"],
    items: [
      { q: "5. Aus welchem Getreide besteht Fladenbrot?", a: "Hirse" },
      { q: "6. Welches Getreide wächst an Kolben?", a: "Mais" },
      { q: "7. Wo werden Getreidekörner ausgesät?", a: "Feld" },
      { q: "8. Nicht nur für Menschen ist Getreide wichtig, sondern auch für...?", a: "Tiere" }
    ],
    tip: "Fladenbrot = Hirse; Kolben = Mais; ausgesät auf dem Feld; wichtig für Menschen und Tiere."
  },
  {
    title: "Station 7: Wie das Getreide wächst (1 bis 5)",
    type: "order_list",
    desc: "Bringe die 5 Schritte im Jahresverlauf in die richtige Reihenfolge (1 bis 5).",
    steps: [
      { text: "Im Frühling wird es wärmer: Die Pflanze entwickelt Wurzeln, Stängel, Blätter und oben entsteht die Ähre.", order: 3 },
      { text: "Im Oktober und November wird das Getreide gesät. Durch Wärme und Wasser quellen die Körner auf.", order: 1 },
      { text: "Im Juli oder August sind die Pflanzen reif und gelb. Der Mähdrescher erntet das Getreide.", order: 4 },
      { text: "Nach 2–3 Wochen durchbricht der Keimling die obere Erdschicht. Danach muss die Pflanze überwintern.", order: 2 },
      { text: "Nachdem das Feld abgeerntet wurde, wird es nun wieder umgepflügt.", order: 5 }
    ],
    tip: "1: Aussaat im Oktober/November → 2: Keimling überwintert → 3: Wachstum im Frühling → 4: Ernte im Juli/August → 5: Umpflügen."
  },
  {
    title: "Station 8: Arbeit des Bauern früher und heute",
    type: "work_table",
    desc: "Ergänze die fehlenden Werkzeuge von früher und heute.",
    words: ["Pferd mit Egge", "Sense", "Dreschflegel", "Mähdrescher", "Getreidemühle"],
    rows: [
      { step: "eggen", early: "Pferd mit Egge", late: "Traktor mit Egge", missing: "early" },
      { step: "ernten / mähen", early: "Sense", late: "Mähdrescher", missing: "early" },
      { step: "dreschen", early: "Dreschflegel", late: "Mähdrescher", missing: "late" },
      { step: "mahlen", early: "Wind-/Wassermühle", late: "Getreidemühle", missing: "late" }
    ],
    tip: "Früher eggte man mit dem Pferd mit Egge und mähte mit der Sense. Heute übernimmt der Mähdrescher das Dreschen und die große Getreidemühle das Mahlen."
  },
  {
    title: "Station 9: Inhaltsstoffe des Getreidekorns",
    type: "fill_list",
    desc: "Ordne den drei Korn-Teilen ihre Aufgabe oder Inhaltsstoffe zu.",
    words: ["Vitamine", "Stärke", "Keimling", "Kleie"],
    items: [
      { q: "1. In der Schale stecken viele Mineralstoffe und ...?", a: "Vitamine" },
      { q: "2. Im Mehlkörper steckt sehr viel ... (für unser Mehl)?", a: "Stärke" },
      { q: "3. Aus welchem Teil wächst eine neue Pflanze?", a: "Keimling" },
      { q: "4. Wie nennt man die abgetrennte Schale (als Tierfutter)?", a: "Kleie" }
    ],
    tip: "Schale = Vitamine & Mineralstoffe; abgetrennte Schale = Kleie; Mehlkörper = Stärke; neue Pflanze = Keimling."
  },
  {
    title: "Station 10: Expertenwissen (Spelze & Zahlungsmittel)",
    type: "fill_list",
    desc: "Löse die letzten drei Profi-Fragen aus deinen Arbeitsblättern!",
    words: ["Spelze", "Hirten", "Schmiede", "Hefe"],
    items: [
      { q: "1. Worin sind die Körner an der Ähre von März bis Juni versteckt?", a: "Spelze" },
      { q: "2. Wen bezahlte man früher oft mit Getreide? Schmiede und ...?", a: "Hirten" },
      { q: "3. Was mischt der Bäcker in den Teig, damit das Brot luftig aufgeht?", a: "Hefe" }
    ],
    tip: "An der Ähre stecken die Körner in einer Spelze. Früher bezahlte man Hirten und Schmiede mit Korn. Beim Backen hilft Hefe (oder Sauerteig)."
  }
];


const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);

/* Vergleich ohne Rücksicht auf Groß-/Kleinschreibung, doppelte Leerzeichen und ae/ä, ss/ß. */
export function norm(s) {
  return String(s).trim().toLowerCase().replace(/\s+/g, ' ')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}

export function createAufgaben({ kit = null, weiterText = 'Weitergehen', onRichtig = () => {}, onFalsch = () => {}, onSchliessen = () => {} } = {}) {
  document.body.insertAdjacentHTML('beforeend', `
<section id="quiz-modal" class="gt-screen getreide-aufgabe hidden" role="dialog" aria-labelledby="q-title">
  <div class="gt-card aufgabe-card">
    <div class="modal-header">
      <h2 id="q-title">Station</h2>
      <button type="button" class="gt-btn gt-alt close-btn" id="close-btn">✕ ${weiterText}</button>
    </div>
    <div id="q-body"></div>
    <div id="tip-box" class="hidden"></div>
    <div class="aufgabe-fuss">
      <div id="feedback" class="gt-feedback" aria-live="polite"></div>
      <div class="gt-row action-bar">
        <button type="button" class="gt-btn gt-alt" id="mode-btn"></button>
        <button type="button" class="gt-btn gt-alt" id="tip-btn">💡 Tipp</button>
        <button type="button" class="gt-btn" id="check-btn">Antworten prüfen</button>
        <button type="button" class="gt-btn hidden" id="next-btn">${weiterText} ➜</button>
      </div>
    </div>
  </div>
</section>`);
  const $ = (id) => document.getElementById(id);
  const show = (id, on) => $(id).classList.toggle('hidden', !on);
  /* Aufgaben: Wörter antippen (Tablet/Handy) oder schreiben (Computer). Lässt sich im Fenster umstellen. */
  let tapMode = isTouch || window.innerWidth <= 820;
  let selectedChip = null, current = -1, solved = false;
  const api = { kit, get isOpen() { return current >= 0; } };

  function field(answer, placeholder, inline) {
    if (!tapMode) {
      return `<input type="text" class="${inline ? 'inline-input' : 'desktop-input'} ans-field" data-answer="${answer}" placeholder="${placeholder || '...'}" autocomplete="off" autocapitalize="off" spellcheck="false">`;
    }
    return `<button type="button" class="touch-slot ans-field" data-answer="${answer}" data-value="">Tippen...</button>`;
  }

  function renderWordBank(words) {
    if (!tapMode) {
      return `<div class="word-bank" style="font-weight:bold; color:#78350f;">Wörter zur Hilfe: ${words.join(" • ")}</div>`;
    }
    const shuffled = [...words].sort(() => Math.random() - 0.5);
    let html = `<div class="note">👇 Tippe zuerst ein Wort an und dann auf das passende Feld:</div><div class="word-bank">`;
    shuffled.forEach(w => { html += `<button type="button" class="chip">${w}</button>`; });
    return html + `</div>`;
  }

  function selectChip(btn) {
    if (btn.classList.contains('used')) return;
    document.querySelectorAll('#q-body .chip').forEach(c => c.classList.remove('selected'));
    if (selectedChip === btn) { selectedChip = null; return; }
    btn.classList.add('selected');
    selectedChip = btn;
  }

  function handleSlotClick(slot) {
    slot.classList.remove('is-correct', 'is-wrong');
    if (slot.dataset.value) {                       /* schon ein Wort im Feld: wieder freigeben */
      const oldWord = slot.dataset.value;
      document.querySelectorAll('#q-body .chip.used').forEach(c => { if (c.textContent === oldWord) c.classList.remove('used'); });
      slot.dataset.value = "";
      slot.textContent = "Tippen...";
      slot.classList.remove('filled');
    }
    if (selectedChip) {
      slot.dataset.value = selectedChip.textContent;
      slot.textContent = selectedChip.textContent;
      slot.classList.add('filled');
      selectedChip.classList.remove('selected');
      selectedChip.classList.add('used');
      selectedChip = null;
    }
  }

  function cycleNumber(btn) {
    btn.classList.remove('is-correct', 'is-wrong');
    const val = (parseInt(btn.dataset.value || "0", 10) % 5) + 1;
    btn.dataset.value = val;
    btn.textContent = val;
  }

  function numberedFields(answers, placeholders) {
    return `<div class="inputs-col">` + answers.map((a, i) =>
      `<div class="field-row"><span class="badge">${i + 1}</span>${field(a, placeholders && placeholders[i])}</div>`).join('') + `</div>`;
  }

  function renderStationContent(st) {
    selectedChip = null;
    $('q-title').textContent = st.title;
    $('feedback').textContent = "";
    $('tip-box').textContent = "💡 " + st.tip;
    show('tip-box', false);
    show('tip-btn', true); show('check-btn', true); show('mode-btn', true); show('next-btn', false);
    $('mode-btn').textContent = tapMode ? '⌨️ Lieber schreiben' : '👆 Lieber antippen';

    let html = `<p class="q-desc">${st.desc}</p>`;

    if (st.type === "diagram_korn") {
      html += renderWordBank(st.words);
      html += `<div class="diagram-layout">
        <svg width="210" height="250" viewBox="0 0 260 320">
          <path d="M110,20 C175,20 210,110 205,210 C200,275 160,300 110,300 C60,300 25,270 25,200 C25,100 55,20 110,20 Z" fill="#d97706" stroke="#78350f" stroke-width="4"/>
          <path d="M110,34 C162,34 190,115 186,205 C182,255 155,275 110,275 C68,275 42,250 42,195 C42,110 68,34 110,34 Z" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
          <path d="M52,215 C75,205 115,225 122,255 C115,272 80,275 58,255 C48,242 46,225 52,215 Z" fill="#65a30d" stroke="#365314" stroke-width="3"/>
          <line x1="196" y1="90" x2="235" y2="90" stroke="#000" stroke-width="2.5"/>
          <circle cx="242" cy="90" r="14" fill="#d97706"/><text x="242" y="95" text-anchor="middle" fill="#fff" font-weight="bold">1</text>
          <line x1="135" y1="150" x2="235" y2="150" stroke="#000" stroke-width="2.5"/>
          <circle cx="242" cy="150" r="14" fill="#d97706"/><text x="242" y="155" text-anchor="middle" fill="#fff" font-weight="bold">2</text>
          <line x1="95" y1="245" x2="235" y2="245" stroke="#000" stroke-width="2.5"/>
          <circle cx="242" cy="245" r="14" fill="#d97706"/><text x="242" y="250" text-anchor="middle" fill="#fff" font-weight="bold">3</text>
        </svg>
        ${numberedFields(["Schale", "Mehlkörper", "Keimling"], ["Äußere Hülle...", "Größter Teil innen...", "Unten in der Ecke..."])}
      </div>`;
    } else if (st.type === "diagram_maehdrescher") {
      html += renderWordBank(st.words);
      html += `<div class="diagram-layout">
        <svg width="310" height="195" viewBox="0 0 380 240">
          <rect x="135" y="75" width="165" height="75" rx="10" fill="#65a30d" stroke="#365314" stroke-width="3"/>
          <polygon points="185,45 275,45 285,75 175,75" fill="#eab308" stroke="#365314" stroke-width="3"/>
          <polygon points="120,45 175,45 175,115 110,115" fill="#bae6fd" stroke="#365314" stroke-width="3"/>
          <polygon points="45,155 125,105 135,125 60,175" fill="#4d7c0f" stroke="#365314" stroke-width="3"/>
          <circle cx="48" cy="168" r="26" fill="#fef08a" stroke="#b45309" stroke-width="3"/>
          <circle cx="165" cy="115" r="20" fill="#fed7aa" stroke="#9a3412" stroke-width="2.5" stroke-dasharray="4,2"/>
          <rect x="200" y="95" width="80" height="22" fill="#fde68a" stroke="#9a3412" stroke-width="2" stroke-dasharray="4,2"/>
          <circle cx="145" cy="165" r="32" fill="#1f2937"/><circle cx="145" cy="165" r="14" fill="#eab308"/>
          <circle cx="265" cy="175" r="22" fill="#1f2937"/><circle cx="265" cy="175" r="9" fill="#eab308"/>
          <circle cx="145" cy="65" r="13" fill="#d97706"/><text x="145" y="70" text-anchor="middle" fill="#fff" font-weight="bold">1</text>
          <circle cx="230" cy="58" r="13" fill="#d97706"/><text x="230" y="63" text-anchor="middle" fill="#fff" font-weight="bold">2</text>
          <circle cx="48" cy="168" r="13" fill="#d97706"/><text x="48" y="173" text-anchor="middle" fill="#fff" font-weight="bold">3</text>
          <circle cx="165" cy="115" r="13" fill="#d97706"/><text x="165" y="120" text-anchor="middle" fill="#fff" font-weight="bold">4</text>
          <circle cx="240" cy="106" r="13" fill="#d97706"/><text x="240" y="111" text-anchor="middle" fill="#fff" font-weight="bold">5</text>
        </svg>
        ${numberedFields(["Kabine", "Korntank", "Schneidewerk", "Dreschtrommel", "Schüttler"])}
      </div>`;
    } else if (st.type === "diagram_pflanze") {
      html += renderWordBank(st.words);
      html += `<div class="diagram-layout">
        <svg width="240" height="270" viewBox="0 0 300 340">
          <path d="M70,300 L40,330 M70,300 L60,335 M70,300 L80,335 M70,300 L100,330" stroke="#78350f" stroke-width="3"/>
          <path d="M220,300 L195,330 M220,300 L220,335 M220,300 L245,330" stroke="#78350f" stroke-width="3"/>
          <line x1="70" y1="300" x2="70" y2="120" stroke="#ca8a04" stroke-width="6"/>
          <line x1="220" y1="300" x2="220" y2="130" stroke="#ca8a04" stroke-width="5"/>
          <rect x="60" y="55" width="20" height="68" rx="8" fill="#eab308" stroke="#854d0e" stroke-width="2"/>
          <line x1="65" y1="55" x2="60" y2="20" stroke="#854d0e" stroke-width="2"/>
          <line x1="70" y1="55" x2="70" y2="15" stroke="#854d0e" stroke-width="2"/>
          <line x1="75" y1="55" x2="80" y2="20" stroke="#854d0e" stroke-width="2"/>
          <rect x="65" y="185" width="10" height="6" fill="#713f12"/>
          <rect x="65" y="245" width="10" height="6" fill="#713f12"/>
          <path d="M70,185 Q30,165 20,195 Q45,180 70,190" fill="#65a30d"/>
          <path d="M70,245 Q110,220 120,250 Q95,235 70,250" fill="#65a30d"/>
          <path d="M220,130 L195,105 M220,130 L245,105 M220,105 L195,80 M220,105 L245,80 M220,80 L220,50" stroke="#854d0e" stroke-width="2"/>
          <ellipse cx="195" cy="108" rx="4" ry="7" fill="#eab308"/><ellipse cx="245" cy="108" rx="4" ry="7" fill="#eab308"/>
          <ellipse cx="195" cy="83" rx="4" ry="7" fill="#eab308"/><ellipse cx="245" cy="83" rx="4" ry="7" fill="#eab308"/>
          <ellipse cx="220" cy="50" rx="4" ry="7" fill="#eab308"/>
          <circle cx="95" cy="30" r="12" fill="#d97706"/><text x="95" y="34" text-anchor="middle" fill="#fff" font-weight="bold">1</text>
          <circle cx="98" cy="88" r="12" fill="#d97706"/><text x="98" y="92" text-anchor="middle" fill="#fff" font-weight="bold">2</text>
          <circle cx="170" cy="95" r="12" fill="#d97706"/><text x="170" y="99" text-anchor="middle" fill="#fff" font-weight="bold">3</text>
          <circle cx="90" cy="150" r="12" fill="#d97706"/><text x="90" y="154" text-anchor="middle" fill="#fff" font-weight="bold">4</text>
          <circle cx="30" cy="175" r="12" fill="#d97706"/><text x="30" y="179" text-anchor="middle" fill="#fff" font-weight="bold">5</text>
          <circle cx="92" cy="248" r="12" fill="#d97706"/><text x="92" y="252" text-anchor="middle" fill="#fff" font-weight="bold">6</text>
          <circle cx="98" cy="315" r="12" fill="#d97706"/><text x="98" y="319" text-anchor="middle" fill="#fff" font-weight="bold">7</text>
        </svg>
        ${numberedFields(["Grannen", "Ähre", "Rispe", "Halm", "Blätter", "Stängelknoten", "Wurzeln"])}
      </div>`;
    } else if (st.type === "cloze_text") {
      const f = a => field(a, "...", true);
      html += renderWordBank(st.words);
      html += `<div class="cloze">
        Im Spätsommer ist das ${f("Getreide")} reif und kann geerntet werden. Früher war diese ${f("Arbeit")} für die Bauern sehr mühsam. Sie schnitten das Getreide mit einer ${f("Sense")} ab. Die Halme wurden mit einem ${f("Rechen")} zusammengeharkt und zu ${f("Garben")} gebunden. Anschließend wurden sie auf einen ${f("Wagen")} geladen und in die Scheune gebracht. Die gedroschenen Körner wurden in ${f("Säcke")} gefüllt. Nun brachte der Bauer sein Korn zur ${f("Mühle")}. Bald konnte der Bauer sein ${f("Mehl")} abholen.
      </div>`;
    } else if (st.type === "fill_list") {
      html += renderWordBank(st.words);
      st.items.forEach(item => { html += `<div class="q-card"><div>${item.q}</div>${field(item.a, "Antwort...")}</div>`; });
    } else if (st.type === "order_list") {
      html += `<p class="note" style="text-align:left;">${tapMode ? "👆 Tippe links auf das Kästchen, um die Zahlen 1 bis 5 durchzuschalten:" : "⌨️ Schreibe die Zahlen 1 bis 5 in die Kästchen:"}</p>`;
      st.steps.forEach(step => {
        const ctrl = tapMode
          ? `<button type="button" class="num-tap-btn ans-field" data-answer="${step.order}" data-value="">?</button>`
          : `<input type="text" inputmode="numeric" maxlength="1" class="num-input ans-field" data-answer="${step.order}" placeholder="?">`;
        html += `<div class="sort-row">${ctrl}<span>${step.text}</span></div>`;
      });
    } else if (st.type === "work_table") {
      html += renderWordBank(st.words);
      html += `<table class="work-table"><tr><th>Arbeitsschritt</th><th>früher</th><th>heute</th></tr>`;
      st.rows.forEach(r => {
        const early = r.missing === "early" ? field(r.early) : r.early;
        const late = r.missing === "late" ? field(r.late) : r.late;
        html += `<tr><td><strong>${r.step}</strong></td><td>${early}</td><td>${late}</td></tr>`;
      });
      html += `</table>`;
    }
    $('q-body').innerHTML = html;
  }


  function check() {
    const fields = document.querySelectorAll('#q-body .ans-field');
    let correctCount = 0;
    fields.forEach(f => {
      const actual = f.tagName === "INPUT" ? f.value : (f.dataset.value || "");
      f.classList.remove('is-correct', 'is-wrong');
      if (norm(actual) === norm(f.dataset.answer)) { f.classList.add('is-correct'); correctCount++; }
      else f.classList.add('is-wrong');
    });
    const fb = $('feedback');
    if (correctCount === fields.length) {
      fb.style.color = "#15803d";
      fb.textContent = "🎉 Super gemacht! Alles richtig!";
      if (api.kit) api.kit.sound.richtig();
      $('tip-box').textContent = "📖 Merke: " + STATIONEN[current].tip;
      show('tip-box', true);
      show('tip-btn', false); show('check-btn', false); show('mode-btn', false); show('next-btn', true);
      fields.forEach(f => { f.disabled = true; });
      document.querySelectorAll('#q-body .chip').forEach(c => { c.disabled = true; });
      if (!solved) { solved = true; onRichtig(current); }
      $('next-btn').focus();
    } else {
      onFalsch(current);
      if (api.kit) api.kit.sound.falsch();
      fb.style.color = "#b91c1c";
      fb.textContent = `Fast! Du hast ${correctCount} von ${fields.length} richtig. Schau dir die roten Felder noch einmal an!`;
    }
  }

  $('q-body').addEventListener('click', e => {
    const chip = e.target.closest('.chip'); if (chip) return selectChip(chip);
    const slot = e.target.closest('.touch-slot'); if (slot) return handleSlotClick(slot);
    const num = e.target.closest('.num-tap-btn'); if (num) return cycleNumber(num);
  });
  $('q-body').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') check(); });
  $('check-btn').addEventListener('click', check);
  $('tip-btn').addEventListener('click', () => show('tip-box', true));
  $('mode-btn').addEventListener('click', () => { tapMode = !tapMode; renderStationContent(STATIONEN[current]); });
  $('close-btn').addEventListener('click', () => api.close());
  $('next-btn').addEventListener('click', () => api.close());

  /* Station öffnen (index 0–9). solvedBefore: schon früher gelöst – dann zählt kein neuer Fehlversuch und kein neues Lösen. */
  api.open = (index, solvedBefore = false) => {
    current = index; solved = solvedBefore;
    renderStationContent(STATIONEN[index]);
    show('quiz-modal', true);
    document.querySelector('#quiz-modal .aufgabe-card').scrollTop = 0;
  };
  api.close = () => {
    if (current < 0) return;
    show('quiz-modal', false);
    current = -1;
    onSchliessen();
  };
  return api;
}
