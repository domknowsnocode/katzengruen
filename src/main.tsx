import { render } from 'preact';
import { App } from './app';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';

// Neue Version sofort übernehmen und Seite neu laden (registerType: autoUpdate)
registerSW({ immediate: true });

render(<App />, document.getElementById('app')!);
