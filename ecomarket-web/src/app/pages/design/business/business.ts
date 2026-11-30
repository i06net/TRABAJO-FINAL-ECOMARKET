import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { EcoShell } from '../../../shared/eco-shell/eco-shell';
import { Categoria } from '../../../models/categoria';
import { Establecimiento, EstablecimientoRequest } from '../../../models/establecimiento';
import { MenuRequest, Publicacion, PublicacionRequest } from '../../../models/publicacion';
import { CatalogoService } from '../../../services/catalogo.service';
import { CategoriaService } from '../../../services/categoria.service';
import { EstablecimientoService } from '../../../services/establecimiento.service';
import { MapaService } from '../../../services/mapa.service';
import { IaService } from '../../../services/ia.service';
import { AvisosService } from '../../../services/avisos.service';
import { LecturaEtiqueta } from '../../../models/lectura-etiqueta';
import { reducirFotoEtiqueta } from '../../../utils/lectura-etiqueta';
import { DIAS_SEMANA, horaCorta } from '../../../utils/horarios';
import { PanelEstadisticasComponente } from '../../../shared/panel-estadisticas/panel-estadisticas';
import { EstadoCarga } from '../../../shared/estado-carga/estado-carga';
import { Estrellas } from '../../../shared/estrellas/estrellas';
import { mensajeDe } from '../../../shared/resenas/resenas';

type BusinessMode = 'home' | 'list' | 'profile' | 'stats';

@Component({
  selector: 'app-business-design',
  standalone: true,
  imports: [EcoShell, FormsModule, RouterLink, PanelEstadisticasComponente, EstadoCarga, Estrellas],
  templateUrl: './business.html',
  styleUrl: './business.css'
})
export class BusinessDesign implements OnInit {
  role: 'merchant' | 'restaurant' = 'merchant';
  mode: BusinessMode = 'home';
  establecimientos: Establecimiento[] = [];
  publicaciones: Publicacion[] = [];
  categorias: Categoria[] = [];
  categoriasPublicacion: Categoria[] = [];
  establecimiento: Establecimiento | null = null;
  publicationFormOpen = false;
  menuFormOpen = false;
  editingPublication: Publicacion | null = null;
  publicationCategoryId: number | null = null;
  publicationName = '';
  publicationDescription = '';
  publicationIngredients = '';
  publicationPresentation = '';
  publicationPrice: number | null = null;
  menuName = '';
  menuId: number | null = null;
  menuPublicationId: number | null = null;
  scheduleDay = 1;
  scheduleOpening = '09:00';
  scheduleClosing = '18:00';
  visits: number | null = null;
  // Lectura de etiquetas con IA
  readonly diasSemana = DIAS_SEMANA;
  readonly hora = horaCorta;
  fotoEtiqueta: string | null = null;
  leyendoEtiqueta = false;
  lectura: LecturaEtiqueta | null = null;
  etiquetasAceptadas = new Set<number>();
  alergenosAceptados = new Map<number, 'contiene' | 'puede_contener'>();
  loadingVisits = false;
  categoryId: number | null = null;
  nombre = '';
  descripcion = '';
  direccion = '';
  distrito = '';
  telefono = '';
  correoContacto = '';
  rangoPrecio: number | null = null;
  filtro = '';
  categoriaFiltro = 'todas';
  pagina = 1;
  readonly elementosPorPagina = 6;
  loading = false;
  loadingPublications = false;
  saving = false;
  error = '';
  status = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly establecimientosService: EstablecimientoService,
    private readonly catalogo: CatalogoService,
    private readonly categoriasService: CategoriaService,
    private readonly mapa: MapaService,
    private readonly ia: IaService,
    private readonly avisos: AvisosService
  ) {}

  ngOnInit(): void {
    this.role = this.route.snapshot.data['role'] === 'restaurant' ? 'restaurant' : 'merchant';
    const mode = this.route.snapshot.data['mode'];
    this.mode = mode === 'list' || mode === 'profile' || mode === 'stats' ? mode : 'home';
    this.cargar();
  }

  get restaurant(): boolean {
    return this.role === 'restaurant';
  }

  get homeRoute(): string {
    return this.restaurant ? '/negocio/restaurante' : '/negocio/comerciante';
  }

  get profileRoute(): string {
    return `${this.homeRoute}/perfil`;
  }

  get name(): string {
    return this.establecimiento?.nombre || this.nombre || (this.restaurant ? 'Restaurante' : 'Comercio');
  }

  get item(): string {
    return this.restaurant ? 'plato' : 'producto';
  }

  imagenPerfil(): string {
    return this.establecimiento?.imagenes?.[0]
      ?? (this.restaurant ? '/assets/6ccb4.png' : '/assets/1b4c4.png');
  }

  get categoriaSeleccionada(): string {
    return this.categorias.find(categoria => categoria.id === this.categoryId)?.nombre
      ?? 'Categoría sin seleccionar';
  }

  get publicacionesPropias(): Publicacion[] {
    const establishmentIds = new Set(this.establecimientos.map(item => item.id));
    const query = this.filtro.trim().toLocaleLowerCase();
    return this.publicaciones.filter(publicacion =>
      establishmentIds.has(publicacion.establecimientoId) &&
      (this.categoriaFiltro === 'todas' || publicacion.categoria === this.categoriaFiltro) &&
      (!query || `${publicacion.nombre} ${publicacion.categoria} ${publicacion.etiquetas?.join(' ') ?? ''}`
        .toLocaleLowerCase().includes(query))
    );
  }

  get totalPaginas(): number {
    return Math.max(1, Math.ceil(this.publicacionesPropias.length / this.elementosPorPagina));
  }

  get paginaActual(): number {
    return Math.min(this.pagina, this.totalPaginas);
  }

  get publicacionesVisibles(): Publicacion[] {
    const propias = this.publicacionesPropias;
    if (this.mode === 'home') return propias.slice(0, 5);
    const inicio = (this.paginaActual - 1) * this.elementosPorPagina;
    return propias.slice(inicio, inicio + this.elementosPorPagina);
  }

  /** Publicaciones sin precio o sin etiquetas: conviene completarlas. */
  get porCompletarCount(): number {
    return this.publicacionesPropias.filter(item => item.precio === null || !item.etiquetas?.length).length;
  }

  get publicacionesDisponiblesCount(): number {
    return this.publicacionesPropias.filter(publicacion => publicacion.disponible).length;
  }

  guardarPerfil(): void {
    this.error = '';
    this.status = '';
    if (!this.nombre.trim() || !this.direccion.trim() || this.categoryId === null) {
      this.error = 'Completa el nombre, la categoría y la dirección.';
      return;
    }

    const request: EstablecimientoRequest = {
      categoriaId: this.categoryId,
      tipo: this.restaurant ? 'restaurante' : 'comercio',
      nombre: this.nombre.trim(),
      descripcion: this.descripcion.trim(),
      direccion: this.direccion.trim(),
      distrito: this.distrito.trim(),
      latitud: this.establecimiento?.latitud ?? null,
      longitud: this.establecimiento?.longitud ?? null,
      telefono: this.telefono.trim(),
      correoContacto: this.correoContacto.trim(),
      rangoPrecio: this.rangoPrecio
    };

    this.saving = true;
    const operation = this.establecimiento
      ? this.establecimientosService.actualizar(this.establecimiento.id, request)
      : this.establecimientosService.registrar(request);
    operation.subscribe({
      next: establecimiento => {
        this.establecimiento = establecimiento;
        this.saving = false;
        this.status = 'El perfil del establecimiento se guardó correctamente.';
        this.error = '';
      },
      error: error => {
        this.saving = false;
        this.mostrarError(error, 'No se pudo guardar el perfil del establecimiento.');
      }
    });
  }

  ocultar(publicacion: Publicacion): void {
    this.error = '';
    this.status = '';
    this.catalogo.ocultar(publicacion.id).subscribe({
      next: () => {
        this.publicaciones = this.publicaciones.filter(item => item.id !== publicacion.id);
        this.status = 'La publicación se ocultó correctamente.';
      },
      error: error => this.mostrarError(error, 'No se pudo ocultar la publicación.')
    });
  }

  crearPublicacion(): void {
    this.error = '';
    this.status = '';
    if (!this.establecimiento) {
      this.error = 'Registra primero un establecimiento para publicar productos o platos.';
      return;
    }
    if (!this.publicationName.trim() || this.publicationCategoryId === null) {
      this.error = 'Completa el nombre y la categoría de la publicación.';
      return;
    }

    const request: PublicacionRequest = {
      establecimientoId: this.establecimiento.id,
      categoriaId: this.publicationCategoryId,
      nombre: this.publicationName.trim(),
      descripcion: this.publicationDescription.trim(),
      ingredientes: this.publicationIngredients.trim(),
      presentacion: this.publicationPresentation.trim(),
      precio: this.publicationPrice,
      disponible: true,
      estado: this.editingPublication?.estado ?? 'publicada',
      baseNutricional: this.editingPublication?.baseNutricional ?? null,
      calorias: this.editingPublication?.calorias ?? null,
      proteinas: this.editingPublication?.proteinas ?? null,
      carbohidratos: this.editingPublication?.carbohidratos ?? null,
      azucares: this.editingPublication?.azucares ?? null,
      grasas: this.editingPublication?.grasas ?? null,
      fibra: this.editingPublication?.fibra ?? null,
      sodio: this.editingPublication?.sodio ?? null
    };

    this.saving = true;
    const operation = this.editingPublication
      ? this.catalogo.actualizarPublicacion(this.editingPublication.id, request)
      : this.catalogo.registrarPublicacion(request);
    operation.subscribe({
      next: publicacion => {
        this.publicaciones = this.editingPublication
          ? this.publicaciones.map(item => item.id === publicacion.id ? publicacion : item)
          : [...this.publicaciones, publicacion];
        const estabaEditando = this.editingPublication !== null;
        this.aplicarLectura(publicacion);
        this.publicationFormOpen = false;
        this.editingPublication = null;
        this.publicationName = '';
        this.publicationDescription = '';
        this.publicationIngredients = '';
        this.publicationPresentation = '';
        this.publicationPrice = null;
        this.menuPublicationId = publicacion.id;
        this.saving = false;
        this.status = estabaEditando
          ? 'La publicación se actualizó correctamente.'
          : `${this.restaurant ? 'El plato' : 'El producto'} se publicó correctamente.`;
      },
      error: error => {
        this.saving = false;
        this.mostrarError(error, 'No se pudo crear la publicación.');
      }
    });
  }

  async elegirFotoEtiqueta(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo) return;
    if (!archivo.type.startsWith('image/')) {
      this.avisos.error('Elige una imagen (JPG, PNG o WebP) de la etiqueta.');
      return;
    }
    try {
      this.fotoEtiqueta = await reducirFotoEtiqueta(archivo);
      this.leerEtiqueta();
    } catch {
      this.avisos.error('No se pudo abrir la imagen seleccionada.');
    }
  }

  /** Envía la foto (o los ingredientes escritos) a la IA y muestra las sugerencias para revisarlas. */
  leerEtiqueta(): void {
    if (!this.fotoEtiqueta && !this.publicationIngredients.trim()) {
      this.avisos.error('Sube una foto de la etiqueta o escribe los ingredientes.');
      return;
    }
    this.leyendoEtiqueta = true;
    this.ia.leerEtiqueta(this.fotoEtiqueta, this.publicationIngredients.trim()).subscribe({
      next: lectura => {
        this.leyendoEtiqueta = false;
        this.lectura = lectura;
        if (lectura.ingredientes) this.publicationIngredients = lectura.ingredientes;
        this.etiquetasAceptadas = new Set(lectura.etiquetas.map(item => item.id));
        this.alergenosAceptados = new Map(lectura.alergenos.map(item => [item.id, 'contiene' as const]));
        if (lectura.aviso) this.avisos.error(lectura.aviso);
        else this.avisos.exito('Revisa las sugerencias antes de guardar.');
      },
      error: error => {
        this.leyendoEtiqueta = false;
        this.avisos.error(mensajeDe(error, 'No se pudo leer la etiqueta.'));
      }
    });
  }

  alternarEtiqueta(id: number): void {
    if (this.etiquetasAceptadas.has(id)) this.etiquetasAceptadas.delete(id);
    else this.etiquetasAceptadas.add(id);
  }

  relacionAlergeno(id: number): string {
    return this.alergenosAceptados.get(id) ?? 'no';
  }

  cambiarAlergeno(id: number, valor: string): void {
    if (valor === 'contiene' || valor === 'puede_contener') this.alergenosAceptados.set(id, valor);
    else this.alergenosAceptados.delete(id);
  }

  descartarLectura(): void {
    this.lectura = null;
    this.fotoEtiqueta = null;
    this.etiquetasAceptadas.clear();
    this.alergenosAceptados.clear();
  }

  private aplicarLectura(publicacion: Publicacion): void {
    if (!this.lectura) return;
    const etiquetaIds = [...this.etiquetasAceptadas];
    const alergenos = [...this.alergenosAceptados].map(([alergenoId, relacion]) => ({ alergenoId, relacion }));
    this.ia.aplicarSugerencias(publicacion.id, etiquetaIds, alergenos).subscribe({
      next: () => {
        this.avisos.exito('Guardamos las etiquetas y alérgenos sugeridos.');
        this.descartarLectura();
        this.catalogo.listarPublicadas().subscribe({ next: publicaciones => (this.publicaciones = publicaciones) });
      },
      error: error => this.avisos.error(mensajeDe(error, 'La publicación se guardó, pero no las etiquetas sugeridas.'))
    });
  }

  get horariosGuardados() {
    return [...(this.establecimiento?.horarios ?? [])].sort((a, b) => a.diaSemana - b.diaSemana);
  }

  quitarHorario(dia: number): void {
    if (!this.establecimiento) return;
    const establecimiento = this.establecimiento;
    this.establecimientosService.quitarHorario(establecimiento.id, dia).subscribe({
      next: () => {
        this.establecimiento = { ...establecimiento, horarios: (establecimiento.horarios ?? []).filter(item => item.diaSemana !== dia) };
        this.avisos.exito(`Quitamos el horario del ${DIAS_SEMANA[dia - 1].toLocaleLowerCase()}.`);
      },
      error: error => this.avisos.error(mensajeDe(error, 'No se pudo quitar el horario.'))
    });
  }

  editarPublicacion(publicacion: Publicacion): void {
    this.descartarLectura();
    this.editingPublication = publicacion;
    this.publicationFormOpen = true;
    this.publicationCategoryId = publicacion.categoriaId;
    this.publicationName = publicacion.nombre;
    this.publicationDescription = publicacion.descripcion ?? '';
    this.publicationIngredients = publicacion.ingredientes ?? '';
    this.publicationPresentation = publicacion.presentacion ?? '';
    this.publicationPrice = publicacion.precio;
    this.error = '';
    this.status = '';
  }

  cancelarEdicionPublicacion(): void {
    this.descartarLectura();
    this.publicationFormOpen = false;
    this.editingPublication = null;
  }

  imagenPublicacion(publicacion: Publicacion): string {
    if (publicacion.imagenes?.length) return publicacion.imagenes[0];
    const nombre = publicacion.nombre.toLocaleLowerCase();
    if (nombre.includes('granola')) return '/assets/9e565.png';
    if (nombre.includes('yogur') || nombre.includes('yogurt')) return '/assets/d78d3.png';
    if (nombre.includes('garbanzo')) return '/assets/d3772.png';
    return '/assets/84c7d.png';
  }

  paginaAnterior(): void {
    this.pagina = Math.max(1, this.paginaActual - 1);
  }

  paginaSiguiente(): void {
    this.pagina = Math.min(this.totalPaginas, this.paginaActual + 1);
  }

  crearMenu(): void {
    if (!this.establecimiento || !this.menuName.trim()) {
      this.error = 'Registra el establecimiento y escribe el nombre del menú.';
      return;
    }
    const request: MenuRequest = {
      establecimientoId: this.establecimiento.id,
      nombre: this.menuName.trim(),
      descripcion: '',
      estado: 'activo'
    };
    this.saving = true;
    this.catalogo.registrarMenu(request).subscribe({
      next: response => {
        this.menuId = response.id;
        this.menuName = '';
        this.saving = false;
        this.status = `Menú creado correctamente (ID ${response.id}).`;
        this.error = '';
      },
      error: error => {
        this.saving = false;
        this.mostrarError(error, 'No se pudo crear el menú.');
      }
    });
  }

  asociarPlato(): void {
    if (!this.menuId || !this.menuPublicationId) {
      this.error = 'Indica el ID del menú y selecciona un plato.';
      return;
    }
    this.saving = true;
    this.catalogo.asociarPlato({
      menuId: this.menuId,
      publicacionId: this.menuPublicationId
    }).subscribe({
      next: () => {
        this.saving = false;
        this.status = 'El plato se agregó al menú correctamente.';
        this.error = '';
      },
      error: error => {
        this.saving = false;
        this.mostrarError(error, 'No se pudo agregar el plato al menú.');
      }
    });
  }

  guardarHorario(): void {
    if (!this.establecimiento) {
      this.error = 'Registra primero el establecimiento para guardar sus horarios.';
      return;
    }
    this.saving = true;
    this.establecimientosService.guardarHorario(
      this.establecimiento.id,
      this.scheduleDay,
      this.scheduleOpening,
      this.scheduleClosing
    ).subscribe({
      next: () => {
        this.saving = false;
        const establecimiento = this.establecimiento;
        if (establecimiento) {
          const otros = (establecimiento.horarios ?? []).filter(item => item.diaSemana !== this.scheduleDay);
          this.establecimiento = {
            ...establecimiento,
            horarios: [...otros, { diaSemana: this.scheduleDay, horaApertura: this.scheduleOpening, horaCierre: this.scheduleClosing }]
          };
        }
        this.avisos.exito(`Guardamos el horario del ${DIAS_SEMANA[this.scheduleDay - 1].toLocaleLowerCase()}.`);
        this.error = '';
      },
      error: error => {
        this.saving = false;
        this.mostrarError(error, 'No se pudo guardar el horario.');
      }
    });
  }

  descargarInforme(): void {
    const encabezados = ['Nombre', 'Categoria', 'Precio', 'Disponible', 'Estado'];
    const filas = this.publicacionesPropias.map(item => [
      item.nombre,
      item.categoria,
      item.precio ?? '',
      item.disponible ? 'Sí' : 'No',
      item.estado
    ]);
    const csv = [encabezados, ...filas]
      .map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ecomarket-publicaciones.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  private cargar(): void {
    this.loading = true;
    this.error = '';
    this.establecimientosService.propios().subscribe({
      next: establecimientos => {
        this.establecimientos = establecimientos.filter(item =>
          item.tipo === (this.restaurant ? 'restaurante' : 'comercio')
        );
        this.establecimiento = this.establecimientos[0] ?? null;
        if (this.establecimiento) this.cargarFormulario(this.establecimiento);
        else this.cargarBorradorRegistro();
        this.loading = false;
        if (this.establecimiento) this.cargarVisitas(this.establecimiento.id);
      },
      error: error => {
        this.loading = false;
        this.mostrarError(error, 'No se pudieron cargar tus establecimientos.');
      }
    });
    this.loadingPublications = true;
    this.catalogo.listarPublicadas().subscribe({
      next: publicaciones => {
        this.publicaciones = publicaciones;
        this.loadingPublications = false;
      },
      error: error => {
        this.loadingPublications = false;
        this.mostrarError(error, 'No se pudieron cargar las publicaciones.');
      }
    });
    this.categoriasService.listar('establecimiento').subscribe({
      next: categorias => this.categorias = categorias,
      error: error => this.mostrarError(error, 'No se pudieron cargar las categorías.')
    });
    this.categoriasService.listar(this.restaurant ? 'plato' : 'producto').subscribe({
      next: categorias => this.categoriasPublicacion = categorias,
      error: error => this.mostrarError(error, 'No se pudieron cargar las categorías de publicaciones.')
    });
  }

  private cargarFormulario(establecimiento: Establecimiento): void {
    this.categoryId = establecimiento.categoriaId;
    this.nombre = establecimiento.nombre;
    this.descripcion = establecimiento.descripcion ?? '';
    this.direccion = establecimiento.direccion;
    this.distrito = establecimiento.distrito ?? '';
    this.telefono = establecimiento.telefono ?? '';
    this.correoContacto = establecimiento.correoContacto ?? '';
    this.rangoPrecio = establecimiento.rangoPrecio;
  }

  private cargarVisitas(establecimientoId: number): void {
    this.loadingVisits = true;
    this.mapa.estadisticas(establecimientoId).subscribe({
      next: estadisticas => {
        this.visits = estadisticas.visitasEstablecimiento ?? 0;
        this.loadingVisits = false;
      },
      error: error => {
        this.loadingVisits = false;
        this.mostrarError(error, 'No se pudieron cargar las estadísticas de visitas.');
      }
    });
  }

  private cargarBorradorRegistro(): void {
    const draft: unknown = window.history.state['negocioNuevo'];
    if (!draft || typeof draft !== 'object') return;
    const values = draft as Record<string, unknown>;
    if (typeof values['nombre'] === 'string') this.nombre = values['nombre'];
    if (typeof values['telefono'] === 'string') this.telefono = values['telefono'];
  }

  private mostrarError(error: unknown, fallback: string): void {
    if (error instanceof HttpErrorResponse) {
      if (typeof error.error === 'string' && error.error.trim()) {
        this.error = error.error;
        return;
      }
      if (error.error && typeof error.error === 'object') {
        const body = error.error as Record<string, unknown>;
        if (typeof body['mensaje'] === 'string') {
          this.error = body['mensaje'];
          return;
        }
        if (typeof body['message'] === 'string') {
          this.error = body['message'];
          return;
        }
      }
    }
    this.error = fallback;
  }
}
