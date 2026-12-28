export const shared = {
  rawProgress: 0,
  progress: 0,
  flashes: {},
};

export const tunnelShared = {
  raw: 0,
  progress: 0,
};

// dusuk guculu cihaz tespiti (eski telefonlar icin kalite dusurme)
export const LOW = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || window.innerWidth < 820;
