/* Dino Vulcano – Laden im Nest: Bernstein ausgeben für den Flugsaurier (Farbe, Hut) und das Nest (Deko).
   Reine Belohnung fürs Sammeln – nichts davon hilft beim Quiz oder bei Punkten.

   Spielstand (album): bernstein (gesamt gesammelt), ausgegeben, gekauft: [id], stil: { farbe, hut, deko: [id] }
   guthaben(album) = bernstein − ausgegeben
   ARTIKEL: id, art ('farbe' | 'hut' | 'deko'), name, emoji, preis; Farben mit haut/fluegel/kamm (modelle.js) */

export const ARTIKEL = [
  { id: 'orange', art: 'farbe', name: 'Sonnenorange', emoji: '🟧', preis: 0, haut: 0xf08a3c, fluegel: 0xffb36b, kamm: 0xd9483b },
  { id: 'tuerkis', art: 'farbe', name: 'Lagunentürkis', emoji: '🟦', preis: 8, haut: 0x2fb3a8, fluegel: 0x8fe3d6, kamm: 0x1f6f9a },
  { id: 'lila', art: 'farbe', name: 'Abendlila', emoji: '🟪', preis: 10, haut: 0x8a5cc7, fluegel: 0xc9a8ff, kamm: 0xff7ab8 },
  { id: 'gruen', art: 'farbe', name: 'Farngrün', emoji: '🟩', preis: 10, haut: 0x4f9e3c, fluegel: 0xb4e27a, kamm: 0xffc23d },
  { id: 'gold', art: 'farbe', name: 'Bernsteingold', emoji: '🟨', preis: 15, haut: 0xd99a1e, fluegel: 0xffd66b, kamm: 0xb3471d },
  { id: 'kappe', art: 'hut', name: 'Forscherkappe', emoji: '🧢', preis: 12 },
  { id: 'blumen', art: 'hut', name: 'Blumenkranz', emoji: '🌼', preis: 14 },
  { id: 'zylinder', art: 'hut', name: 'Zauberhut', emoji: '🎩', preis: 16 },
  { id: 'krone', art: 'hut', name: 'Dino-Krone', emoji: '👑', preis: 20 },
  { id: 'nestblumen', art: 'deko', name: 'Blumen ums Nest', emoji: '🌷', preis: 10 },
  { id: 'kristalle', art: 'deko', name: 'Leuchtkristalle', emoji: '💎', preis: 14 },
  { id: 'wimpel', art: 'deko', name: 'Wimpelkette', emoji: '🎏', preis: 18 },
  { id: 'schatz', art: 'deko', name: 'Bernstein-Schatz', emoji: '🟠', preis: 25 },
];

export const guthaben = (album) => Math.max(0, (album.bernstein || 0) - (album.ausgegeben || 0));
export const stilVon = (album) => ({ farbe: 'orange', hut: null, deko: [], ...(album.stil || {}) });
export const farbeVon = (stil) => ARTIKEL.find((a) => a.art === 'farbe' && a.id === stil.farbe) || ARTIKEL[0];
export const hat = (album, id) => id === 'orange' || (album.gekauft || []).includes(id);

/** kaufen oder an-/ablegen; gibt { ok, text } zurück und ändert album */
export function waehle(album, id) {
  const a = ARTIKEL.find((x) => x.id === id);
  if (!a) return { ok: false, text: '' };
  album.gekauft = album.gekauft || [];
  album.stil = stilVon(album);
  if (!hat(album, id)) {
    if (guthaben(album) < a.preis) return { ok: false, text: `Dafür brauchst du ${a.preis} Bernstein – sammle noch ${a.preis - guthaben(album)}!` };
    album.ausgegeben = (album.ausgegeben || 0) + a.preis;
    album.gekauft.push(id);
  }
  if (a.art === 'farbe') album.stil.farbe = id;
  else if (a.art === 'hut') album.stil.hut = album.stil.hut === id ? null : id;
  else album.stil.deko = album.stil.deko.includes(id) ? album.stil.deko.filter((x) => x !== id) : [...album.stil.deko, id];
  return { ok: true, text: `${a.emoji} ${a.name}` };
}
