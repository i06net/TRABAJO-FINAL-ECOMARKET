export interface Coordenadas {
  latitud: number;
  longitud: number;
}

/** Distancia en kilometros (formula de haversine). */
export function distanciaKm(origen: Coordenadas, destino: Coordenadas): number {
  const rad = (grados: number) => (grados * Math.PI) / 180;
  const a =
    Math.sin(rad(destino.latitud - origen.latitud) / 2) ** 2 +
    Math.cos(rad(origen.latitud)) * Math.cos(rad(destino.latitud)) *
      Math.sin(rad(destino.longitud - origen.longitud) / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatearDistancia(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(km < 10 ? 1 : 0)} km`;
}
