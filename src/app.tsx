import { useEffect, useState } from 'preact/hooks';
import type { Katzenprofil } from './typen';
import { lese, schreibe, dauerhaftAnfragen } from './lib/speicher';
import { useAllePflanzen } from './lib/pflanzenquelle';
import { KatzenprofilDialog } from './komponenten/KatzenprofilDialog';
import { DatenDialog } from './komponenten/DatenDialog';
import { Beratung } from './reiter/Beratung';
import { EigenePflanzen } from './reiter/EigenePflanzen';
import { Anpflanzen } from './reiter/Anpflanzen';
import { Fehlerschutz } from './komponenten/Fehlerschutz';
import { Diy } from './reiter/Diy';
import { Makeover } from './reiter/makeover/Makeover';

const REITER = [
  { id: 'beratung', titel: '🌿 Pflanzenberatung' },
  { id: 'eigene', titel: '➕ Eigene Pflanzen' },
  { id: 'anpflanzen', titel: '🌱 Selbst anpflanzen' },
  { id: 'makeover', titel: '🛋️ Makeover' },
  { id: 'diy', titel: '🔨 DIY & Budget' },
] as const;
type ReiterId = (typeof REITER)[number]['id'];

export function App() {
  const [reiter, setReiter] = useState<ReiterId>('beratung');
  const [profil, setProfil] = useState<Katzenprofil | null | undefined>(undefined);
  const [profilOffen, setProfilOffen] = useState(false);
  const [datenOffen, setDatenOffen] = useState(false);
  const { pflanzen, eigene, neuLaden } = useAllePflanzen();

  function profilLaden() {
    lese<Katzenprofil>('einstellungen', 'katzenprofil')
      .then((p) => setProfil(p ?? null))
      .catch(() => setProfil(null));
  }
  useEffect(profilLaden, []);

  async function profilSpeichern(p: Katzenprofil) {
    await schreibe('einstellungen', 'katzenprofil', p);
    setProfil(p);
    setProfilOffen(false);
    dauerhaftAnfragen();
  }

  return (
    <>
      <header class="kopf">
        <h1>
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" /> Katzengrün
        </h1>
        <button class="klein" onClick={() => setProfilOffen(true)}>🐈 Katzenprofil</button>
        <button class="klein" onClick={() => setDatenOffen(true)}>💾 Daten sichern</button>
      </header>
      <nav class="reiter" role="tablist">
        {REITER.map((r) => (
          <button role="tab" aria-selected={reiter === r.id} onClick={() => setReiter(r.id)}>
            {r.titel}
          </button>
        ))}
      </nav>
      <main>
        <Fehlerschutz key={reiter}>
        {reiter === 'beratung' && <Beratung pflanzen={pflanzen} />}
        {reiter === 'eigene' && <EigenePflanzen eigene={eigene} neuLaden={neuLaden} />}
        {reiter === 'anpflanzen' && <Anpflanzen />}
        {reiter === 'makeover' && <Makeover pflanzen={pflanzen} profil={profil ?? undefined} />}
        {reiter === 'diy' && <Diy pflanzen={pflanzen} />}
        </Fehlerschutz>
      </main>
      <footer class="fuss">
        <p>
          <strong>Wichtig:</strong> Diese App ersetzt keinen Tierarzt. Wenn deine Katze an einer Pflanze geknabbert hat
          und du unsicher bist, ruf sofort deine Tierarztpraxis oder einen tierärztlichen Notdienst an.
        </p>
        <p>
          Giftigkeits-Einstufungen:{' '}
          <a href="https://www.aspca.org/pet-care/animal-poison-control/cats-plant-list" target="_blank" rel="noopener noreferrer">
            ASPCA Toxic and Non-Toxic Plant List – Cats
          </a>{' '}
          (Stand 15.12.2026), ergänzt um anerkannte tiermedizinische Zweitquellen. Bilder: Wikimedia Commons (Lizenzen bei jedem Bild). Alle Daten bleiben auf diesem Gerät.
        </p>
      </footer>
      {(profil === null || profilOffen) && (
        <KatzenprofilDialog
          start={profil ?? undefined}
          speichern={profilSpeichern}
          abbrechen={profil ? () => setProfilOffen(false) : undefined}
        />
      )}
      {datenOffen && (
        <DatenDialog
          schliessen={() => setDatenOffen(false)}
          nachImport={() => {
            neuLaden();
            profilLaden();
          }}
        />
      )}
    </>
  );
}
