// The chunk `DevtoolsBarLazy` loads: the bar and its stylesheet together, so
// a page that never shows the bar never downloads either.
import '../styles.css';

export { DevtoolsBar } from './components/devtools-bar';
