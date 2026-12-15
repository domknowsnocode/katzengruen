/**
 * Materialprüfung für Anleitungen und DIY-Projekte.
 * Verboten sind Stoffe, die für Katzen giftig sind oder verschluckt werden können.
 * Erweiterbar – Treffer machen ein Projekt/eine Anleitung ungültig (siehe Tests).
 */
export const VERBOTENE_MATERIALIEN: { muster: RegExp; grund: string }[] = [
  { muster: /lösemittel(?!frei)/i, grund: 'Lösemittel-Dämpfe sind für Katzen gesundheitsschädlich' },
  { muster: /kunstharzlack|nitrolack|alkydharz/i, grund: 'lösemittelhaltiger Lack' },
  { muster: /epoxid/i, grund: 'Epoxidharz ist im ungehärteten Zustand giftig' },
  { muster: /sekundenkleber|cyanacrylat/i, grund: 'Sekundenkleber: giftige Dämpfe, verklebt Pfoten/Fell' },
  { muster: /montagekleber|kontaktkleber/i, grund: 'lösemittelhaltiger Kleber' },
  { muster: /holzschutz(mittel|lasur)/i, grund: 'Holzschutzmittel enthalten Biozide' },
  { muster: /ätherische[sn]? öl|duftöl|teebaumöl/i, grund: 'Ätherische Öle sind für Katzen giftig' },
  { muster: /schneckenkorn|insektizid|pestizid|herbizid|pflanzenschutzmittel/i, grund: 'Giftige Pflanzenschutzmittel' },
  { muster: /kakaoschalen/i, grund: 'Kakaoschalen-Mulch enthält Theobromin (giftig)' },
  { muster: /mottenkugel|naphthalin/i, grund: 'Mottenkugeln sind hochgiftig' },
  { muster: /glitzer|pailletten|perlen|murmeln|deko-?steine|knöpfe|reißnägel|pinnnadel/i, grund: 'verschluckbare Kleinteile' },
  { muster: /lametta|gummiband|gummibänder|(?<!baum)wolle(?!decke)|wollknäuel|wollgarn|strickgarn|häkelgarn|lose schnur|nylonfaden|angelschnur/i, grund: 'Fäden/Bänder können verschluckt werden (Darmverschluss)' },
  { muster: /(?<![a-zäöüß])(lilie|efeu|monstera|efeutute|weihnachtsstern|katzenminze)/i, grund: 'giftige Pflanze' },
];

export function pruefeMaterial(texte: readonly string[]): { text: string; grund: string }[] {
  const funde: { text: string; grund: string }[] = [];
  for (const t of texte)
    for (const v of VERBOTENE_MATERIALIEN) if (v.muster.test(t)) funde.push({ text: t, grund: v.grund });
  return funde;
}
