import { useEffect, useState, useCallback } from 'preact/hooks';
import daten from '../daten/pflanzen.json';
import type { Pflanze } from '../typen';
import { alle } from './speicher';

export const DATENBANK = daten.pflanzen as Pflanze[];

/** Datenbank + eigene Pflanzen des Nutzers. Vorschläge IMMER über sichereVorschlaege() filtern. */
export function useAllePflanzen(): { pflanzen: Pflanze[]; eigene: Pflanze[]; neuLaden: () => void } {
  const [eigene, setEigene] = useState<Pflanze[]>([]);
  const neuLaden = useCallback(() => {
    alle<Pflanze>('pflanzen')
      .then((r) => setEigene(Object.values(r)))
      .catch(() => setEigene([]));
  }, []);
  useEffect(neuLaden, [neuLaden]);
  return { pflanzen: [...DATENBANK, ...eigene], eigene, neuLaden };
}
