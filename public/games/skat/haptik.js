/* Skat – kurzes Rütteln (Haptik) für den Daumen-Fächer.
   Android und andere: Vibrations-Schnittstelle (navigator.vibrate), Länge in ms.
   iPhone/iPad: Safari kennt navigator.vibrate nicht. Seit iOS 18 gibt ein eingebauter Schalter (<input type="checkbox" switch>)
   beim Umlegen einen leichten Tick der Taptic Engine. Ein unsichtbarer Schalter wird darum per Klick auf sein Label umgelegt.
   Das ist ein Umweg, keine offizielle Schnittstelle: Es geht nur als Folge einer Berührung, es gibt nur einen festen Tick,
   und eine spätere iOS-Version kann es ändern – dann fehlt einfach der Tick, sonst passiert nichts.

   tick(ms)   kurzer Tick (ms nur für navigator.vibrate) */

let label = null;
function schalter() {
  if (label) return label;
  label = document.createElement('label');
  label.setAttribute('aria-hidden', 'true');
  label.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  input.tabIndex = -1;
  label.appendChild(input);
  document.body.appendChild(label);
  return label;
}

export function tick(ms = 8) {
  try {
    if (typeof navigator.vibrate === 'function') { navigator.vibrate(ms); return; }
    schalter().click();
  } catch { /* ohne Haptik weiterspielen */ }
}
