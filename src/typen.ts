export type Katzensicher = 'ungiftig' | 'giftig' | 'unklar';
export type Lichtstufe = 'hell' | 'halbschattig' | 'schattig';
export type Pflegeaufwand = 'gering' | 'mittel' | 'hoch';
export type Pruefstatus = 'geprueft' | 'ungeprueft';

export interface Quelle {
  name: string;
  url: string;
  /** ISO-Datum der Prüfung */
  geprueft: string;
}

export interface Pflanze {
  id: string;
  name: string;
  botanisch: string;
  katzensicher: Katzensicher;
  quelle: Quelle | null;
  status: Pruefstatus;
  licht: Lichtstufe[];
  giessintervallTage: { min: number; max: number };
  pflege: Pflegeaufwand;
  tipp?: string;
  warnung?: string;
  /** nur bei eigenen Pflanzen: Foto als Data-URL */
  foto?: string;
  eigene?: boolean;
}

export interface Katzenprofil {
  anzahl: number;
  jungeKatze: boolean;
  kletterfreudig: boolean;
  knabbertGern: boolean;
  seniorOderEingeschraenkt: boolean;
}
