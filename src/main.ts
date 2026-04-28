import './styles.css';

import { installGlobalDropHandlers, renderInitialDropZone } from './components/DropZone';
import { renderDetailPanel } from './components/DetailPanel';
import { renderFilterBar } from './components/FilterBar';
import { renderLogTable } from './components/LogTable';
import { store } from './store';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app not found');

const renderShell = (): void => {
  app.innerHTML = `
    <div class="flex h-screen flex-col">
      <div id="filter-bar"></div>
      <div class="flex min-h-0 flex-1">
        <div id="log-table" class="min-w-0 flex-1"></div>
        <aside
          id="detail-panel"
          class="hidden h-full w-[420px] shrink-0 border-l border-slate-800 bg-slate-950 xl:w-[520px]"
        ></aside>
      </div>
    </div>
  `;

  const filterBar = app.querySelector<HTMLElement>('#filter-bar')!;
  const logTable = app.querySelector<HTMLElement>('#log-table')!;
  const detailPanel = app.querySelector<HTMLElement>('#detail-panel')!;

  renderFilterBar(filterBar);
  renderLogTable(logTable);
  renderDetailPanel(detailPanel);
};

let mode: 'initial' | 'shell' = 'initial';
renderInitialDropZone(app);
installGlobalDropHandlers(document.body);

store.subscribe((s) => {
  if (mode === 'initial' && s.source.kind !== 'none') {
    mode = 'shell';
    renderShell();
  }
});
