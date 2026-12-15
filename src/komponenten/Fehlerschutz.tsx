import { Component, type ComponentChildren } from 'preact';

/** Fängt Fehler eines Reiters ab, damit der Rest der App weiter funktioniert. */
export class Fehlerschutz extends Component<{ children: ComponentChildren }, { fehler: string | null }> {
  state = { fehler: null as string | null };
  componentDidCatch(e: unknown) {
    console.error(e);
    this.setState({ fehler: String(e) });
  }
  render() {
    if (this.state.fehler)
      return (
        <div class="hinweis gefahr stapel">
          <div>Hier ist leider ein Fehler aufgetreten. Deine gespeicherten Daten sind nicht betroffen.</div>
          <button onClick={() => this.setState({ fehler: null })}>Nochmal versuchen</button>
        </div>
      );
    return this.props.children;
  }
}
