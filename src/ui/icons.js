// Our own two-tone tab icons. Colors come from CSS so the active one lights up.
export const TAB={
meals:'<g class="lid"><path class="a" d="M5 12C6 6 22 6 23 12Z"/><path class="b" d="M12.5 4h3v3h-3z"/></g><path class="a" d="M4 14h20v6c0 3-2 5-5 5H9c-3 0-5-2-5-5z"/><path class="b" d="M1 15h3v4H3c-1 0-2-1-2-2zM24 15h3v2c0 1-1 2-2 2h-1z"/>',
shop:'<path class="a" d="M5 13h18v12H5z"/><path class="b" d="M3 4h22l2 7c0 5-6 5-6.500 1C20 16 14.500 16 14 12C13.500 16 8 16 7.500 12C7 16 1 16 1 11z"/><path class="c" d="M12 18h5v7h-5z"/>',
basket:'<path class="b" d="M8 12C7 0 21 0 20 12h-3C18 4 10 4 11 12z"/><path class="a" d="M3 11h22l-2.500 14h-17z"/><path class="c" d="M5 15h18l-.4 2H5.400zM6 20h16l-.4 2H6.400z"/>',
ask:'<path class="a" d="M14 3C22 3 27 8 27 13.500S22 24 14 24c-2 0-3.500-.3-5-.8L3 26l1.500-5.500C2.300 18.500 1 16 1 13.500C1 8 6 3 14 3z"/><path class="c" d="M14 19C9 15 9 10 14 7C19 10 19 15 14 19z"/>',
you:'<circle class="b" cx="14" cy="9" r="6"/><path class="a" d="M3 26C3 19 8 16 14 16s11 3 11 10z"/>'};

export const icon=(d,w=22)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const I={left:'M19 12H5M11 6l-6 6 6 6',right:'M5 12h14M13 6l6 6-6 6',plus:'M12 5v14M5 12h14',minus:'M5 12h14',x:'M6 6l12 12M18 6L6 18',check:'M5 13l5 5L20 7'};
export const tabIcon = (k) => `<svg class="ti" viewBox="0 0 28 28" aria-hidden="true">${TAB[k]}</svg>`;
