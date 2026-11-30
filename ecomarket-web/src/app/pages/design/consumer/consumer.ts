import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { combineLatest } from 'rxjs';
import { EcoShell } from '../../../shared/eco-shell/eco-shell';
import { Estrellas } from '../../../shared/estrellas/estrellas';
import { Resenas } from '../../../shared/resenas/resenas';
import { HorarioSemana } from '../../../shared/horario-semana/horario-semana';
import { AlertaAlergenos } from '../../../shared/alerta-alergenos/alerta-alergenos';
import { EstadoCarga } from '../../../shared/estado-carga/estado-carga';
import { EstadoError } from '../../../shared/estado-error/estado-error';
import { CatalogoService } from '../../../services/catalogo.service';
import { EstablecimientoService } from '../../../services/establecimiento.service';
import { MapaService } from '../../../services/mapa.service';
import { UsuarioPreferenciasService } from '../../../services/usuario-preferencias.service';
import { AuthService } from '../../../services/auth.service';
import { AvisosService } from '../../../services/avisos.service';
import { ComparadorService } from '../../../services/comparador.service';
import { ReferenciasService } from '../../../services/referencias.service';
import { RestriccionesUsuarioService } from '../../../services/restricciones-usuario.service';
import { PerfilService } from '../../../services/perfil.service';
import { Publicacion } from '../../../models/publicacion';
import { Establecimiento } from '../../../models/establecimiento';
import { FavoritoResponse } from '../../../models/favoritos';
import { Opcion } from '../../../models/perfil';
import { Conflicto, conflictosAlergenos } from '../../../utils/alergenos';
import { Orden, distanciaA, ordenarEstablecimientos, ordenarPublicaciones } from '../../../utils/catalogo-filtros';
import { Coordenadas, formatearDistancia } from '../../../utils/distancia';
import { diaIso, horaCorta, resumenHorario } from '../../../utils/horarios';
import { FILAS_NUTRICION } from '../../../utils/comparar';

type ConsumerMode = 'home' | 'search' | 'detail' | 'product' | 'favorites';
type ResultType = 'all' | 'product' | 'restaurant' | 'shop';
type NivelPrecio = 1 | 2 | 3;

/** Centro de Lima: punto de partida de las distancias mientras el usuario no comparta su ubicación. */
const CENTRO: Coordenadas = { latitud: -12.0464, longitud: -77.0428 };

/** Niveles de precio en soles para productos y platos ($ económico, $$ medio, $$$ alto). */
function nivelDePrecio(precio: number | null): NivelPrecio | null {
  if (precio === null) return null;
  return precio < 15 ? 1 : precio <= 40 ? 2 : 3;
}

@Component({
  selector: 'app-consumer-design',
  standalone: true,
  imports: [EcoShell, RouterLink, FormsModule, NgTemplateOutlet, Estrellas, Resenas, HorarioSemana, AlertaAlergenos, EstadoCarga, EstadoError],
  templateUrl: './consumer.html',
  styleUrl: './consumer.css'
})
export class ConsumerDesign implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly establecimientosService = inject(EstablecimientoService);
  private readonly mapa = inject(MapaService);
  private readonly preferencias = inject(UsuarioPreferenciasService);
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(AvisosService);
  private readonly referencias = inject(ReferenciasService);
  private readonly restriccionesUsuario = inject(RestriccionesUsuarioService);
  private readonly perfil = inject(PerfilService);
  protected readonly comparador = inject(ComparadorService);

  readonly filasNutricion = FILAS_NUTRICION;
  readonly nivelesPrecio: NivelPrecio[] = [1, 2, 3];
  readonly distancias = [1, 3, 5, 10];

  mode: ConsumerMode = 'home';
  query = '';
  detailId: number | null = null;
  resultType: ResultType = 'all';
  availableOnly = true;
  etiquetasElegidas = new Set<string>();
  alergenosExcluidos = new Set<number>();
  precios = new Set<NivelPrecio>();
  distanciaMax: number | null = null;
  soloAbiertos = false;
  orden: Orden = 'nombre';
  origen: Coordenadas = CENTRO;
  ubicacionPropia = false;
  ubicando = false;
  categoriaMenu = 'todo';
  etiquetas: Opcion[] = [];
  alergenos: Opcion[] = [];
  misPreferencias: Opcion[] = [];
  publications: Publicacion[] = [];
  establishments: Establecimiento[] = [];
  favorites: FavoritoResponse[] = [];
  savedPublications = new Set<number>();
  savedEstablishments = new Set<number>();
  compatiblePublications = new Set<number>();
  loadingPublications = false;
  loadingEstablishments = false;
  loadingFavorites = false;
  error = '';
  status = '';
  private vistaRegistrada: string | null = null;

  ngOnInit(): void {
    combineLatest([this.route.data, this.route.paramMap]).subscribe(([data, params]) => {
      const mode = data['mode'];
      this.mode =
        mode === 'search' || mode === 'detail' || mode === 'product' || mode === 'favorites'
          ? mode
          : 'home';
      const resultType = data['resultType'];
      this.resultType =
        resultType === 'product' || resultType === 'restaurant' || resultType === 'shop'
          ? resultType
          : 'all';
      const id = Number(params.get('id'));
      this.detailId = Number.isInteger(id) && id > 0 ? id : null;
      this.categoriaMenu = 'todo';
      this.cargar();
    });
    this.route.queryParamMap.subscribe(params => {
      this.query = params.get('q') ?? '';
      const etiqueta = params.get('etiqueta');
      if (etiqueta) this.etiquetasElegidas = new Set([etiqueta]);
    });
    this.restriccionesUsuario.asegurarCargadas();
    this.referencias.etiquetas$.subscribe({ next: etiquetas => (this.etiquetas = etiquetas), error: () => (this.etiquetas = []) });
    this.referencias.alergenos$.subscribe({ next: alergenos => (this.alergenos = alergenos), error: () => (this.alergenos = []) });
    if (this.esConsumidorAutenticado()) {
      this.perfil.preferencias().subscribe({ next: preferidas => (this.misPreferencias = preferidas), error: () => undefined });
    }
  }

  // ---------- Filtros ----------

  private get mapaEstablecimientos(): Map<number, Establecimiento> {
    return new Map(this.establishments.map(item => [item.id, item]));
  }

  private coincideTexto(publicacion: Publicacion): boolean {
    const query = this.query.trim().toLocaleLowerCase();
    return !query || [
      publicacion.nombre, publicacion.descripcion ?? '', publicacion.categoria,
      publicacion.ingredientes ?? '', publicacion.etiquetas?.join(' ') ?? ''
    ].join(' ').toLocaleLowerCase().includes(query);
  }

  /** Filtros que dependen del producto: etiquetas, alérgenos y precio. */
  private cumpleProducto(publicacion: Publicacion): boolean {
    if (this.availableOnly && !publicacion.disponible) return false;
    const propias = publicacion.etiquetas ?? [];
    if ([...this.etiquetasElegidas].some(etiqueta => !propias.includes(etiqueta))) return false;
    if ((publicacion.alergenos ?? []).some(alergeno => this.alergenosExcluidos.has(alergeno.id))) return false;
    if (this.precios.size) {
      const nivel = nivelDePrecio(publicacion.precio);
      if (nivel === null || !this.precios.has(nivel)) return false;
    }
    return true;
  }

  /** Filtros que dependen del lugar: abierto ahora y distancia máxima. */
  private cumpleLugar(establecimiento: Establecimiento | undefined): boolean {
    if (!establecimiento) return !this.soloAbiertos && this.distanciaMax === null;
    if (this.soloAbiertos && establecimiento.abiertoAhora !== true) return false;
    if (this.distanciaMax !== null && distanciaA(establecimiento, this.origen) > this.distanciaMax) return false;
    return true;
  }

  private get hayFiltrosDeProducto(): boolean {
    return Boolean(this.etiquetasElegidas.size || this.alergenosExcluidos.size || this.precios.size);
  }

  private productosFiltrados(): Publicacion[] {
    const establecimientos = this.mapaEstablecimientos;
    return this.publications.filter(publicacion =>
      this.coincideTexto(publicacion) &&
      this.cumpleProducto(publicacion) &&
      this.cumpleLugar(establecimientos.get(publicacion.establecimientoId)));
  }

  private lugaresFiltrados(): Establecimiento[] {
    const query = this.query.trim().toLocaleLowerCase();
    // Con filtros de producto, solo quedan los lugares que tienen al menos un producto que los cumple.
    const conProductos = this.hayFiltrosDeProducto
      ? new Set(this.publications.filter(item => this.cumpleProducto(item)).map(item => item.establecimientoId))
      : null;
    return this.establishments.filter(establecimiento => {
      if (establecimiento.estado !== 'activo') return false;
      if (!this.cumpleLugar(establecimiento)) return false;
      if (conProductos && !conProductos.has(establecimiento.id)) return false;
      if (this.precios.size && !this.hayFiltrosDeProducto) {
        const rango = establecimiento.rangoPrecio === null ? null : Math.min(3, Math.max(1, establecimiento.rangoPrecio)) as NivelPrecio;
        if (rango === null || !this.precios.has(rango)) return false;
      }
      return !query || [
        establecimiento.nombre, establecimiento.descripcion ?? '', establecimiento.categoria,
        establecimiento.direccion, establecimiento.distrito ?? ''
      ].join(' ').toLocaleLowerCase().includes(query);
    });
  }

  get publicacionesFiltradas(): Publicacion[] {
    if (this.resultType === 'restaurant' || this.resultType === 'shop') return [];
    return ordenarPublicaciones(this.productosFiltrados(), this.orden, this.mapaEstablecimientos, this.origen);
  }

  get establecimientosFiltrados(): Establecimiento[] {
    if (this.resultType === 'product') return [];
    const lugares = this.lugaresFiltrados().filter(item =>
      this.resultType === 'all' ||
      (this.resultType === 'restaurant' ? item.tipo === 'restaurante' : item.tipo === 'comercio'));
    return ordenarEstablecimientos(lugares, this.orden, this.origen);
  }

  /** Cantidad de resultados por pestaña, con los demás filtros aplicados. */
  get conteos(): Record<ResultType, number> {
    const productos = this.productosFiltrados().length;
    const lugares = this.lugaresFiltrados();
    const restaurantes = lugares.filter(item => item.tipo === 'restaurante').length;
    const comercios = lugares.length - restaurantes;
    return { all: productos + lugares.length, product: productos, restaurant: restaurantes, shop: comercios };
  }

  get totalResultados(): number {
    return this.publicacionesFiltradas.length + this.establecimientosFiltrados.length;
  }

  get filtrosActivos(): number {
    return this.etiquetasElegidas.size + this.alergenosExcluidos.size + this.precios.size +
      (this.soloAbiertos ? 1 : 0) + (this.distanciaMax !== null ? 1 : 0);
  }

  get textoUbicacion(): string {
    return this.ubicacionPropia ? 'Tu ubicación' : 'Centro';
  }

  get subtituloResultados(): string {
    const partes = [`Cerca de ${this.ubicacionPropia ? 'tu ubicación' : 'Centro'}`];
    if (this.distanciaMax !== null) partes.push(`Hasta ${this.distanciaMax} km`);
    if (this.soloAbiertos) partes.push('Abiertos ahora');
    return partes.join(' · ');
  }

  alternar<T>(conjunto: Set<T>, valor: T): void {
    if (conjunto.has(valor)) conjunto.delete(valor);
    else conjunto.add(valor);
  }

  simbolos(nivel: number): string {
    return '$'.repeat(nivel);
  }

  limpiarFiltros(): void {
    this.query = '';
    this.resultType = 'all';
    this.availableOnly = true;
    this.etiquetasElegidas = new Set();
    this.alergenosExcluidos = new Set();
    this.precios = new Set();
    this.distanciaMax = null;
    this.soloAbiertos = false;
    this.orden = 'nombre';
  }

  cambiarOrden(orden: Orden): void {
    this.orden = orden;
    if (orden === 'distancia' && !this.ubicacionPropia) this.usarUbicacion();
  }

  usarUbicacion(): void {
    if (!('geolocation' in navigator)) {
      this.avisos.error('Tu navegador no permite consultar la ubicación; medimos desde el centro de Lima.');
      return;
    }
    this.ubicando = true;
    navigator.geolocation.getCurrentPosition(
      posicion => {
        this.origen = { latitud: posicion.coords.latitude, longitud: posicion.coords.longitude };
        this.ubicacionPropia = true;
        this.ubicando = false;
        this.avisos.exito('Usamos tu ubicación para calcular las distancias.');
      },
      () => {
        this.ubicando = false;
        this.avisos.error('No pudimos usar tu ubicación; seguimos midiendo desde el centro de Lima.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  }

  // ---------- Detalle ----------

  get establecimientoActual(): Establecimiento | undefined {
    if (this.detailId !== null) {
      return this.establishments.find(item => item.id === this.detailId);
    }
    return this.establishments.find(item => item.nombre.toLocaleLowerCase() === 'restaurante raíz');
  }

  get publicacionActual(): Publicacion | undefined {
    return this.detailId === null ? undefined : this.publications.find(item => item.id === this.detailId);
  }

  get publicacionesDelEstablecimiento(): Publicacion[] {
    const establecimiento = this.establecimientoActual;
    return establecimiento
      ? this.publications.filter(item => item.establecimientoId === establecimiento.id)
      : [];
  }

  get categoriasMenu(): string[] {
    return [...new Set(this.publicacionesDelEstablecimiento.map(item => item.categoria))].sort((a, b) => a.localeCompare(b));
  }

  get menuVisible(): Publicacion[] {
    const todas = this.publicacionesDelEstablecimiento;
    return this.categoriaMenu === 'todo' ? todas : todas.filter(item => item.categoria === this.categoriaMenu);
  }

  /** Etiquetas más frecuentes entre los productos del establecimiento. */
  etiquetasDe(establecimiento: Establecimiento, maximo = 3): string[] {
    const cuenta = new Map<string, number>();
    this.publications
      .filter(item => item.establecimientoId === establecimiento.id)
      .forEach(item => (item.etiquetas ?? []).forEach(etiqueta => cuenta.set(etiqueta, (cuenta.get(etiqueta) ?? 0) + 1)));
    return [...cuenta].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, maximo).map(([nombre]) => nombre);
  }

  desdePrecio(establecimiento: Establecimiento): number | null {
    const precios = this.publications
      .filter(item => item.establecimientoId === establecimiento.id && item.precio !== null)
      .map(item => item.precio as number);
    return precios.length ? Math.min(...precios) : null;
  }

  galeria(establecimiento: Establecimiento): string[] {
    const propias = establecimiento.imagenes?.length ? establecimiento.imagenes : [this.imagenEstablecimiento(establecimiento)];
    const deProductos = this.publications
      .filter(item => item.establecimientoId === establecimiento.id)
      .map(item => this.imagenPublicacion(item));
    return [...new Set([...propias, ...deProductos])].slice(0, 3);
  }

  /** "Lunes a sábado · 12:00–23:00" a partir de los horarios registrados. */
  resumenSemana(establecimiento: Establecimiento): string {
    const horarios = [...(establecimiento.horarios ?? [])].sort((a, b) => a.diaSemana - b.diaSemana);
    if (!horarios.length) return 'Horario no informado';
    const dias = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
    const grupos: { desde: number; hasta: number; texto: string }[] = [];
    for (const horario of horarios) {
      const texto = `${horaCorta(horario.horaApertura)}–${horaCorta(horario.horaCierre)}`;
      const ultimo = grupos.at(-1);
      if (ultimo && ultimo.texto === texto && ultimo.hasta === horario.diaSemana - 1) ultimo.hasta = horario.diaSemana;
      else grupos.push({ desde: horario.diaSemana, hasta: horario.diaSemana, texto });
    }
    return grupos.map(grupo => {
      const desde = dias[grupo.desde - 1];
      const nombre = grupo.desde === grupo.hasta ? desde : `${desde} a ${dias[grupo.hasta - 1]}`;
      return `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)} · ${grupo.texto}`;
    }).join(' / ');
  }

  // ---------- Presentación ----------

  get categoriasDisponibles(): string[] {
    return [...new Set(this.publications.map(item => item.categoria))].sort((a, b) => a.localeCompare(b));
  }

  get cargandoCatalogo(): boolean {
    return this.loadingPublications || this.loadingEstablishments;
  }

  get tieneRestricciones(): boolean {
    return this.restriccionesUsuario.restricciones().length > 0;
  }

  get etiquetasRapidas(): string[] {
    const preferidas = this.misPreferencias.map(item => item.nombre);
    const base = preferidas.length ? preferidas : ['Vegetariano', 'Bajo en azucar'];
    return base.slice(0, 2);
  }

  conflictos(publicacion: Publicacion): Conflicto[] {
    return conflictosAlergenos(publicacion, this.restriccionesUsuario.restricciones());
  }

  horario(establecimiento: Establecimiento): string {
    return resumenHorario(establecimiento);
  }

  /** "Abierto hasta las 21:00" o el resumen de cuándo abre. */
  horarioCorto(establecimiento: Establecimiento): string {
    if (establecimiento.abiertoAhora) {
      const hoy = establecimiento.horarios?.find(item => item.diaSemana === diaIso(new Date()));
      if (hoy) return `Abierto hasta las ${horaCorta(hoy.horaCierre)}`;
    }
    return resumenHorario(establecimiento);
  }

  distancia(establecimiento: Establecimiento | undefined): string | null {
    const km = distanciaA(establecimiento, this.origen);
    return Number.isFinite(km) ? formatearDistancia(km).replace('.', ',') : null;
  }

  metaPublicacion(publicacion: Publicacion): string {
    const establecimiento = this.mapaEstablecimientos.get(publicacion.establecimientoId);
    const km = this.distancia(establecimiento);
    return [establecimiento?.nombre ?? 'Establecimiento', km].filter(Boolean).join(' · ');
  }

  metaEstablecimiento(establecimiento: Establecimiento): string {
    return [establecimiento.categoria, this.distancia(establecimiento)].filter(Boolean).join(' · ');
  }

  precio(valor: number | null): string {
    return valor === null ? 'Consultar precio' : `S/ ${valor.toFixed(2).replace('.', ',')}`;
  }

  simboloPrecio(rango: number | null): string {
    if (rango === null) return '';
    const nivel = Math.min(4, Math.max(1, Math.round(rango)));
    return `Precio ${'$'.repeat(nivel)}`;
  }

  valorNutricional(publicacion: Publicacion, clave: keyof Publicacion): string {
    const valor = publicacion[clave];
    return typeof valor === 'number' ? String(valor) : '—';
  }

  get tieneNutricion(): boolean {
    const publicacion = this.publicacionActual;
    return Boolean(publicacion && this.filasNutricion.some(fila => typeof publicacion[fila.clave] === 'number'));
  }

  baseNutricional(base: Publicacion['baseNutricional']): string {
    return base === 'porcion' ? 'por porción' : base === '100g' ? 'por 100 g' : base === '100ml' ? 'por 100 ml' : '';
  }

  tipoPublicacion(publicacion: Publicacion): string {
    return this.establishments.find(item => item.id === publicacion.establecimientoId)?.tipo === 'restaurante'
      ? 'PLATO'
      : 'PRODUCTO';
  }

  nombreEstablecimiento(establecimientoId: number): string {
    return this.establishments.find(item => item.id === establecimientoId)?.nombre ?? 'Establecimiento';
  }

  imagenPublicacion(publicacion: Publicacion): string {
    if (publicacion.imagenes?.length) return publicacion.imagenes[0];
    const nombre = publicacion.nombre.toLocaleLowerCase();
    if (nombre.includes('granola')) return '/assets/9e565.png';
    if (nombre.includes('yogur') || nombre.includes('yogurt')) return '/assets/d78d3.png';
    if (nombre.includes('garbanzo')) return '/assets/d3772.png';
    return '/assets/84c7d.png';
  }

  imagenEstablecimiento(establecimiento: Establecimiento): string {
    if (establecimiento.imagenes?.length) return establecimiento.imagenes[0];
    return establecimiento.tipo === 'restaurante' ? '/assets/6ccb4.png' : '/assets/1b4c4.png';
  }

  imagenFavorito(favorito: FavoritoResponse): string {
    if (favorito.publicacionId !== null) {
      const publicacion = this.publications.find(item => item.id === favorito.publicacionId);
      return publicacion ? this.imagenPublicacion(publicacion) : '/assets/84c7d.png';
    }
    const establecimiento = this.establishments.find(item => item.id === favorito.establecimientoId);
    return establecimiento
      ? this.imagenEstablecimiento(establecimiento)
      : favorito.establecimientoTipo === 'restaurante' ? '/assets/6ccb4.png' : '/assets/1b4c4.png';
  }

  // ---------- Acciones ----------

  buscar(): void {
    const ruta =
      this.resultType === 'product' ? '/productos'
        : this.resultType === 'restaurant' ? '/restaurantes'
          : this.resultType === 'shop' ? '/establecimientos'
            : '/buscar';
    void this.router.navigate([ruta], { queryParams: { q: this.query.trim() || null } });
  }

  guardarPublicacion(publicacion: Publicacion): void {
    if (!this.requiereSesion()) return;
    if (this.savedPublications.has(publicacion.id)) return;
    this.savedPublications.add(publicacion.id); // respuesta inmediata; se revierte si falla
    this.preferencias.guardarFavorito({ publicacionId: publicacion.id, establecimientoId: null }).subscribe({
      next: () => {
        this.avisos.exito(`Guardaste «${publicacion.nombre}» en tus favoritos.`, { texto: 'Ver mis guardados', ruta: '/mis-guardados' });
        this.cargarFavoritos();
      },
      error: error => {
        this.savedPublications.delete(publicacion.id);
        this.avisos.error(this.mensaje(error, 'No se pudo guardar la publicación.'));
      }
    });
  }

  guardarEstablecimiento(establecimiento: Establecimiento): void {
    if (!this.requiereSesion()) return;
    if (this.savedEstablishments.has(establecimiento.id)) return;
    this.savedEstablishments.add(establecimiento.id);
    this.preferencias.guardarFavorito({ publicacionId: null, establecimientoId: establecimiento.id }).subscribe({
      next: () => {
        this.avisos.exito(`Guardaste «${establecimiento.nombre}» en tus favoritos.`, { texto: 'Ver mis guardados', ruta: '/mis-guardados' });
        this.cargarFavoritos();
      },
      error: error => {
        this.savedEstablishments.delete(establecimiento.id);
        this.avisos.error(this.mensaje(error, 'No se pudo guardar el establecimiento.'));
      }
    });
  }

  alternarComparar(publicacion: Publicacion): void {
    const estaba = this.comparador.contiene(publicacion.id);
    this.comparador.alternar(publicacion.id);
    if (estaba) {
      this.avisos.exito(`Quitaste «${publicacion.nombre}» del comparador.`);
    } else if (this.comparador.seleccion().length === 2) {
      this.avisos.exito('Ya tienes dos productos para comparar.', { texto: 'Comparar ahora', ruta: '/comparar' });
    } else {
      this.avisos.exito(`Agregaste «${publicacion.nombre}». Elige otro para comparar.`);
    }
  }

  comprobarCompatibilidad(publicacion: Publicacion): void {
    if (!this.requiereSesion()) return;
    this.preferencias.verificarCompatibilidad(publicacion.id).subscribe({
      next: resultado => {
        if (resultado.compatible) {
          this.compatiblePublications.add(publicacion.id);
          this.avisos.exito('Esta opción es compatible con tus restricciones.');
        } else {
          this.compatiblePublications.delete(publicacion.id);
          this.avisos.error('Esta opción no es compatible con tus restricciones registradas.');
        }
      },
      error: error => this.avisos.error(this.mensaje(error, 'No se pudo comprobar la compatibilidad.'))
    });
  }

  irAlMapa(establecimiento?: Establecimiento, ruta = false): void {
    void this.router.navigate(['/mapa'], {
      queryParams: establecimiento
        ? { establecimientoId: establecimiento.id, ruta: ruta ? 1 : null }
        : undefined
    });
  }

  rutaEstablecimiento(establecimiento: Establecimiento): string {
    return establecimiento.tipo === 'restaurante'
      ? `/restaurantes/${establecimiento.id}`
      : `/establecimientos/${establecimiento.id}`;
  }

  rutaPublicacion(publicacion: Publicacion): string {
    return `/productos/${publicacion.id}`;
  }

  rutaFavorito(favorito: FavoritoResponse): string {
    if (favorito.publicacionId !== null) return `/productos/${favorito.publicacionId}`;
    if (favorito.establecimientoId !== null) {
      return favorito.establecimientoTipo === 'restaurante'
        ? `/restaurantes/${favorito.establecimientoId}`
        : `/establecimientos/${favorito.establecimientoId}`;
    }
    return '/app';
  }

  quitarFavorito(favorito: FavoritoResponse): void {
    this.preferencias.quitarFavorito(favorito.id).subscribe({
      next: () => {
        this.favorites = this.favorites.filter(item => item.id !== favorito.id);
        if (favorito.publicacionId !== null) this.savedPublications.delete(favorito.publicacionId);
        if (favorito.establecimientoId !== null) this.savedEstablishments.delete(favorito.establecimientoId);
        this.avisos.exito('Se quitó de tus guardados.');
      },
      error: error => this.avisos.error(this.mensaje(error, 'No se pudo quitar el elemento de tus guardados.'))
    });
  }

  /** Refresca el promedio mostrado cuando el usuario publica o borra una reseña. */
  actualizarResumen(tipo: 'establecimiento' | 'publicacion', id: number, resumen: { promedio: number | null; total: number }): void {
    if (tipo === 'establecimiento') {
      this.establishments = this.establishments.map(item =>
        item.id === id ? { ...item, calificacionPromedio: resumen.promedio, totalResenas: resumen.total } : item);
    } else {
      this.publications = this.publications.map(item =>
        item.id === id ? { ...item, calificacionPromedio: resumen.promedio, totalResenas: resumen.total } : item);
    }
  }

  reintentar(): void {
    this.cargar();
  }

  // ---------- Carga ----------

  private cargar(): void {
    this.error = '';
    this.status = '';
    if (this.mode === 'favorites') {
      this.cargarFavoritos();
      this.cargarCatalogo();
      return;
    }
    if (this.esConsumidorAutenticado()) this.cargarFavoritos();
    this.cargarCatalogo();
  }

  private cargarCatalogo(): void {
    this.loadingPublications = true;
    this.loadingEstablishments = true;
    this.catalogo.listarPublicadas().subscribe({
      next: publicaciones => {
        this.publications = publicaciones;
        this.loadingPublications = false;
        this.registrarVistaPublicacion();
      },
      error: error => {
        this.loadingPublications = false;
        this.mostrarError(error, 'No se pudieron cargar las publicaciones.');
      }
    });
    this.establecimientosService.listar().subscribe({
      next: establecimientos => {
        this.establishments = establecimientos;
        this.loadingEstablishments = false;
        const establecimiento = this.establecimientoActual;
        if (this.mode === 'detail' && establecimiento && this.vistaRegistrada !== `e${establecimiento.id}`) {
          this.vistaRegistrada = `e${establecimiento.id}`;
          const origen = this.route.snapshot.queryParamMap.get('origen') === 'mapa' ? 'mapa' : 'directo';
          this.mapa.registrarVista(establecimiento.id, origen).subscribe({ error: () => undefined });
        }
      },
      error: error => {
        this.loadingEstablishments = false;
        this.mostrarError(error, 'No se pudieron cargar los establecimientos.');
      }
    });
  }

  private registrarVistaPublicacion(): void {
    const publicacion = this.publicacionActual;
    if (this.mode !== 'product' || !publicacion || this.vistaRegistrada === `p${publicacion.id}`) return;
    this.vistaRegistrada = `p${publicacion.id}`;
    this.mapa.registrarVistaPublicacion(publicacion.id, 'directo').subscribe({ error: () => undefined });
  }

  private cargarFavoritos(): void {
    this.loadingFavorites = true;
    this.preferencias.listarFavoritos().subscribe({
      next: favoritos => {
        this.favorites = favoritos;
        this.savedPublications = new Set(favoritos.flatMap(item => item.publicacionId === null ? [] : [item.publicacionId]));
        this.savedEstablishments = new Set(favoritos.flatMap(item => item.establecimientoId === null ? [] : [item.establecimientoId]));
        this.loadingFavorites = false;
      },
      error: error => {
        this.loadingFavorites = false;
        this.mostrarError(error, 'No se pudieron cargar tus guardados.');
      }
    });
  }

  private requiereSesion(): boolean {
    if (this.esConsumidorAutenticado()) return true;
    if (this.auth.obtenerToken() && this.auth.obtenerUsuario()) {
      this.avisos.error('Esta función está disponible para cuentas de consumidor.');
      return false;
    }
    this.avisos.error('Inicia sesión para guardar tus favoritos.');
    void this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
    return false;
  }

  private esConsumidorAutenticado(): boolean {
    return Boolean(this.auth.obtenerToken() && this.auth.obtenerUsuario()?.rol === 'consumidor');
  }

  private mostrarError(error: unknown, fallback: string): void {
    this.error = this.mensaje(error, fallback);
  }

  private mensaje(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) return 'No hay conexión con la API de EcoMarket.';
      if (typeof error.error === 'string' && error.error.trim()) return error.error;
      if (error.error && typeof error.error === 'object') {
        const body = error.error as Record<string, unknown>;
        if (typeof body['mensaje'] === 'string') return body['mensaje'];
        if (typeof body['message'] === 'string') return body['message'];
      }
    }
    return fallback;
  }
}
