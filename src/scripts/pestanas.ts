const tabCrear = document.getElementById('tab-crear');
const tabSeguimiento = document.getElementById('tab-seguimiento');
const panelCrear = document.getElementById('panel-crear');
const panelSeguimiento = document.getElementById('panel-seguimiento');

export function cambiarPestana(pestana: 'crear' | 'seguimiento') {
  const esCrear = pestana === 'crear';

  tabCrear?.classList.toggle('bg-[#1f5c4a]', esCrear);
  tabCrear?.classList.toggle('text-white', esCrear);
  tabCrear?.classList.toggle('text-[#1b2420]', !esCrear);

  tabSeguimiento?.classList.toggle('bg-[#1f5c4a]', !esCrear);
  tabSeguimiento?.classList.toggle('text-white', !esCrear);
  tabSeguimiento?.classList.toggle('text-[#1b2420]', esCrear);

  tabCrear?.setAttribute('aria-selected', String(esCrear));
  tabSeguimiento?.setAttribute('aria-selected', String(!esCrear));

  panelCrear?.classList.toggle('hidden', !esCrear);
  panelSeguimiento?.classList.toggle('hidden', esCrear);
}

export function initPestanas() {
  tabCrear?.addEventListener('click', () => cambiarPestana('crear'));
  tabSeguimiento?.addEventListener('click', () => cambiarPestana('seguimiento'));
}
