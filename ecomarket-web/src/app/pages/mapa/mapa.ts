import { AfterViewInit, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import * as L from 'leaflet';
import { EcoShell } from '../../shared/eco-shell/eco-shell';
import { Establecimiento } from '../../models/establecimiento';
import { EstablecimientoService } from '../../services/establecimiento.service';
import { MapaService } from '../../services/mapa.service';
import { diaIso, horaCorta, resumenHorario } from '../../utils/horarios';
import { distanciaKm, formatearDistancia } from '../../utils/distancia';

interface InfoRuta {
  distanciaKm: number;
  minutos: number | null;
  aproximada: boolean;
}

/** Centro de Lima: se usa si el usuario no comparte su ubicación. */
const CENTRO_LIMA = { latitud: -12.0464, longitud: -77.0428 };

@Component({
  selector: 'app-mapa',
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    EcoShell
  ],
  templateUrl: './mapa.html',
  styleUrl: './mapa.css'
})
export class Mapa implements AfterViewInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly service = inject(MapaService);
  private readonly establecimientosService = inject(EstablecimientoService);
  private mapa!: L.Map;
  private marcadores: L.Marker[] = [];
  private capaRuta: L.Layer | null = null;
  private marcadorOrigen: L.CircleMarker | null = null;

  establecimientos: Establecimiento[] = [];
  soloAbiertos = false;
  tipo: 'todos' | 'comercio' | 'restaurante' = 'todos';
  ruta: InfoRuta | null = null;
  calculandoRuta = false;
  origenUsuario: { latitud: number; longitud: number } | null = null;
  seleccionado: Establecimiento | null = null;
  distrito = '';
  radioKm = 5;
  cargando = false;
  error = '';
  aviso = '';

  ngAfterViewInit(): void {
    this.mapa = L.map('ecomarket-mapa', { zoomControl: false }).setView([-12.0464, -77.0428], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(this.mapa);
    // El alto del mapa lo fija el CSS: se recalcula cuando el contenedor cambia de tamaño.
    new ResizeObserver(() => this.mapa.invalidateSize()).observe(this.mapa.getContainer());
    this.cargarEstablecimientos();
  }

  usarUbicacion(): void {
    if (!navigator.geolocation) {
      this.error = 'La geolocalización no está disponible en este navegador.';
      return;
    }

    this.cargando = true;
    this.error = '';
    navigator.geolocation.getCurrentPosition(
      posicion => this.buscar(posicion.coords.latitude, posicion.coords.longitude),
      () => {
        this.cargando = false;
        this.error = 'No se concedió permiso para consultar tu ubicación.';
      }
    );
  }

  buscarPorDistrito(): void {
    if (!this.distrito.trim()) {
      this.error = 'Ingresa un distrito para buscar establecimientos.';
      return;
    }
    this.buscar(undefined, undefined, this.radioKm, this.distrito.trim());
  }

  horario(establecimiento: Establecimiento): string {
    return resumenHorario(establecimiento);
  }

  /** Abiertos y tipo aplicados, ordenados por distancia al punto de partida. */
  get visibles(): Establecimiento[] {
    return this.establecimientos
      .filter(item => !this.soloAbiertos || item.abiertoAhora === true)
      .filter(item => this.tipo === 'todos' || item.tipo === this.tipo)
      .map(item => ({ item, km: this.km(item) }))
      .sort((a, b) => a.km - b.km || a.item.nombre.localeCompare(b.item.nombre))
      .map(entrada => entrada.item);
  }

  get conteoTipos(): Record<'todos' | 'comercio' | 'restaurante', number> {
    const base = this.establecimientos.filter(item => !this.soloAbiertos || item.abiertoAhora === true);
    const restaurantes = base.filter(item => item.tipo === 'restaurante').length;
    return { todos: base.length, comercio: base.length - restaurantes, restaurante: restaurantes };
  }

  get puntoPartida(): { latitud: number; longitud: number } {
    return this.origenUsuario ?? CENTRO_LIMA;
  }

  get textoPartida(): string {
    return this.origenUsuario ? 'Tu ubicación' : 'Centro';
  }

  private km(establecimiento: Establecimiento): number {
    if (establecimiento.latitud === null || establecimiento.longitud === null) return Number.POSITIVE_INFINITY;
    return distanciaKm(this.puntoPartida, { latitud: establecimiento.latitud, longitud: establecimiento.longitud });
  }

  distancia(establecimiento: Establecimiento): string {
    const km = this.km(establecimiento);
    return Number.isFinite(km) ? formatearDistancia(km).replace('.', ',') : 'Sin ubicación';
  }

  horarioCorto(establecimiento: Establecimiento): string {
    if (establecimiento.abiertoAhora) {
      const hoy = establecimiento.horarios?.find(item => item.diaSemana === diaIso(new Date()));
      if (hoy) return `Abierto hasta las ${horaCorta(hoy.horaCierre)}`;
    }
    return resumenHorario(establecimiento);
  }

  imagen(establecimiento: Establecimiento): string {
    if (establecimiento.imagenes?.length) return establecimiento.imagenes[0];
    return establecimiento.tipo === 'restaurante' ? '/assets/6ccb4.png' : '/assets/1b4c4.png';
  }

  cambiarTipo(tipo: 'todos' | 'comercio' | 'restaurante'): void {
    this.tipo = tipo;
    this.cambiarSoloAbiertos();
  }

  alternarAbiertos(): void {
    this.soloAbiertos = !this.soloAbiertos;
    this.cambiarSoloAbiertos();
  }

  /** Busca alrededor del centro visible del mapa. */
  buscarEnZona(): void {
    const centro = this.mapa.getCenter();
    const limites = this.mapa.getBounds();
    const radio = Math.max(1, Math.min(20, Math.round(centro.distanceTo(limites.getNorthEast()) / 1000)));
    this.buscar(centro.lat, centro.lng, radio);
  }

  zoom(delta: number): void {
    this.mapa.setZoom(this.mapa.getZoom() + delta);
  }

  cambiarSoloAbiertos(): void {
    this.actualizarMarcadores(this.visibles);
    if (this.seleccionado && !this.visibles.includes(this.seleccionado)) {
      this.seleccionado = null;
      this.quitarRuta();
    }
  }

  get enlaceGoogleMaps(): string | null {
    const destino = this.seleccionado;
    if (!destino || destino.latitud === null || destino.longitud === null) return null;
    const params = new URLSearchParams({ api: '1', destination: `${destino.latitud},${destino.longitud}`, travelmode: 'walking' });
    if (this.origenUsuario) params.set('origin', `${this.origenUsuario.latitud},${this.origenUsuario.longitud}`);
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }

  get textoRuta(): string {
    if (!this.ruta) return '';
    const distancia = formatearDistancia(this.ruta.distanciaKm);
    const minutos = this.ruta.minutos ?? Math.max(1, Math.round((this.ruta.distanciaKm / 4.5) * 60));
    return `${distancia} · unos ${minutos} min a pie${this.ruta.aproximada ? ' (línea recta aproximada)' : ''}`;
  }

  /** Traza la ruta a pie desde la ubicación del usuario hasta el establecimiento seleccionado. */
  comoLlegar(): void {
    const destino = this.seleccionado;
    if (!destino || destino.latitud === null || destino.longitud === null) {
      this.error = 'Este establecimiento no tiene coordenadas registradas.';
      return;
    }
    this.calculandoRuta = true;
    this.error = '';
    const fin = { latitud: destino.latitud, longitud: destino.longitud };
    const trazar = (origen: { latitud: number; longitud: number }, aviso = '') => {
      this.origenUsuario = origen;
      this.aviso = aviso;
      void this.trazarRuta(origen, fin);
    };
    if (!('geolocation' in navigator)) {
      trazar(CENTRO_LIMA, 'Tu navegador no comparte la ubicación: la ruta sale del centro de Lima.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      posicion => trazar({ latitud: posicion.coords.latitude, longitud: posicion.coords.longitude }),
      () => trazar(CENTRO_LIMA, 'No se concedió la ubicación: la ruta sale del centro de Lima.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  private async trazarRuta(
    origen: { latitud: number; longitud: number },
    destino: { latitud: number; longitud: number }
  ): Promise<void> {
    this.quitarRuta();
    this.marcadorOrigen = L.circleMarker([origen.latitud, origen.longitud], {
      radius: 8, color: '#ffffff', weight: 3, fillColor: '#2563eb', fillOpacity: 1
    }).addTo(this.mapa).bindTooltip('Tu punto de partida');
    try {
      // OSRM (OpenStreetMap) devuelve la ruta real por calles; si falla se dibuja una línea recta.
      const url = `https://router.project-osrm.org/route/v1/foot/${origen.longitud},${origen.latitud};${destino.longitud},${destino.latitud}?overview=full&geometries=geojson`;
      const respuesta = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!respuesta.ok) throw new Error(String(respuesta.status));
      const datos = await respuesta.json() as { routes?: { distance: number; geometry: { type: 'LineString'; coordinates: number[][] } }[] };
      const ruta = datos.routes?.[0];
      if (!ruta) throw new Error('sin ruta');
      const puntos = ruta.geometry.coordinates.map(([lon, lat]) => L.latLng(lat, lon));
      const linea = L.polyline(puntos, { color: '#237347', weight: 6, opacity: 0.85 }).addTo(this.mapa);
      this.capaRuta = linea;
      const km = ruta.distance / 1000;
      this.ruta = { distanciaKm: km, minutos: Math.max(1, Math.round((km / 4.5) * 60)), aproximada: false };
      this.mapa.fitBounds(linea.getBounds(), { padding: [40, 40] });
    } catch {
      const linea = L.polyline([[origen.latitud, origen.longitud], [destino.latitud, destino.longitud]], {
        color: '#237347', weight: 4, dashArray: '8 8'
      }).addTo(this.mapa);
      this.capaRuta = linea;
      this.ruta = { distanciaKm: distanciaKm(origen, destino), minutos: null, aproximada: true };
      this.mapa.fitBounds(linea.getBounds(), { padding: [40, 40] });
    } finally {
      this.calculandoRuta = false;
    }
  }

  quitarRuta(): void {
    this.capaRuta?.remove();
    this.marcadorOrigen?.remove();
    this.capaRuta = null;
    this.marcadorOrigen = null;
    this.ruta = null;
  }

  seleccionar(establecimiento: Establecimiento): void {
    if (this.seleccionado?.id !== establecimiento.id) this.quitarRuta();
    this.seleccionado = establecimiento;
    this.actualizarMarcadores(this.visibles);
    if (establecimiento.latitud !== null && establecimiento.longitud !== null) {
      this.mapa.setView([establecimiento.latitud, establecimiento.longitud], 15);
    }
  }

  verEstablecimiento(): void {
    if (!this.seleccionado) return;
    const ruta = this.seleccionado.tipo === 'restaurante'
      ? `/restaurantes/${this.seleccionado.id}`
      : `/establecimientos/${this.seleccionado.id}`;
    void this.router.navigate([ruta], { queryParams: { origen: 'mapa' } });
  }

  private cargarEstablecimientos(): void {
    this.cargando = true;
    this.establecimientosService.listar().subscribe({
      next: establecimientos => {
        this.establecimientos = establecimientos.filter(item => item.estado === 'activo');
        this.actualizarMarcadores(this.visibles);
        const id = Number(this.route.snapshot.queryParamMap.get('establecimientoId'));
        const inicial = this.establecimientos.find(item => item.id === id);
        if (inicial) {
          this.seleccionar(inicial);
          if (this.route.snapshot.queryParamMap.get('ruta') === '1') this.comoLlegar();
        }
        this.cargando = false;
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudieron cargar los establecimientos.';
        this.cargando = false;
      }
    });
  }

  private buscar(
    latitud?: number,
    longitud?: number,
    radioKm = this.radioKm,
    distrito?: string
  ): void {
    this.cargando = true;
    this.error = '';
    if (latitud !== undefined && longitud !== undefined) this.origenUsuario = { latitud, longitud };
    this.service.buscar(latitud, longitud, radioKm, distrito).subscribe({
      next: establecimientos => {
        this.aviso = '';
        const activos = establecimientos.filter(item => item.estado === 'activo');
        if (activos.length === 0 && latitud !== undefined && longitud !== undefined) {
          this.mostrarMasCercanos(latitud, longitud, radioKm);
          return;
        }
        this.establecimientos = activos;
        this.actualizarMarcadores(this.visibles);
        this.seleccionado = null;
        this.quitarRuta();
        if (latitud !== undefined && longitud !== undefined) {
          this.mapa.setView([latitud, longitud], 13);
        } else {
          const primeroConUbicacion = this.establecimientos.find(
            item => item.latitud !== null && item.longitud !== null
          );
          if (primeroConUbicacion
            && primeroConUbicacion.latitud !== null
            && primeroConUbicacion.longitud !== null) {
            this.mapa.setView([primeroConUbicacion.latitud, primeroConUbicacion.longitud], 13);
          }
        }
        this.cargando = false;
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudo consultar el mapa.';
        this.cargando = false;
      }
    });
  }

  private mostrarMasCercanos(latitud: number, longitud: number, radioKm: number): void {
    this.establecimientosService.listar().subscribe({
      next: todos => {
        const cercanos = todos
          .filter(item => item.estado === 'activo' && item.latitud !== null && item.longitud !== null)
          .map(item => ({
            item,
            distancia: this.distanciaKm(latitud, longitud, item.latitud as number, item.longitud as number)
          }))
          .sort((a, b) => a.distancia - b.distancia)
          .slice(0, 10);
        this.establecimientos = cercanos.map(entrada => entrada.item);
        this.seleccionado = null;
        this.quitarRuta();
        this.actualizarMarcadores(this.visibles);
        if (cercanos.length > 0) {
          this.aviso = `No hay establecimientos a ${radioKm} km de tu ubicación. Te mostramos los más cercanos.`;
          const limites = L.latLngBounds([[latitud, longitud]]);
          cercanos.forEach(entrada =>
            limites.extend([entrada.item.latitud as number, entrada.item.longitud as number])
          );
          this.mapa.fitBounds(limites, { padding: [40, 40], maxZoom: 14 });
        } else {
          this.mapa.setView([latitud, longitud], 13);
        }
        this.cargando = false;
      },
      error: error => {
        this.error = error.error?.mensaje ?? 'No se pudo consultar el mapa.';
        this.cargando = false;
      }
    });
  }

  private distanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const rad = (grados: number) => grados * Math.PI / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2
      + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  /** Marcadores numerados en el orden de la lista; el seleccionado se resalta y muestra su nombre. */
  private actualizarMarcadores(establecimientos: Establecimiento[]): void {
    this.marcadores.forEach(marcador => marcador.remove());
    this.marcadores = [];
    establecimientos.forEach((establecimiento, indice) => {
      if (establecimiento.latitud === null || establecimiento.longitud === null) return;
      const elegido = this.seleccionado?.id === establecimiento.id;
      const icono = L.divIcon({
        className: 'eco-num' + (elegido ? ' elegido' : ''),
        html: `<span>${indice + 1}</span>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
        tooltipAnchor: [18, 0]
      });
      const marcador = L.marker([establecimiento.latitud, establecimiento.longitud], {
        icon: icono, title: establecimiento.nombre, zIndexOffset: elegido ? 1000 : 0
      }).addTo(this.mapa);
      marcador.bindTooltip(establecimiento.nombre, { direction: 'right', permanent: elegido, className: 'eco-etiqueta' });
      marcador.on('click', () => this.seleccionar(establecimiento));
      this.marcadores.push(marcador);
    });
  }
}
