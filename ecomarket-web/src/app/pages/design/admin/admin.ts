import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { EcoShell } from '../../../shared/eco-shell/eco-shell';
import { Establecimiento } from '../../../models/establecimiento';
import { Publicacion } from '../../../models/publicacion';
import { Reporte, RevisionReporteRequest } from '../../../models/reporte';
import { CatalogoService } from '../../../services/catalogo.service';
import { EstablecimientoService } from '../../../services/establecimiento.service';
import { MapaService } from '../../../services/mapa.service';
import { ReportesService } from '../../../services/reportes.service';
import { EstadisticasService } from '../../../services/estadisticas.service';
import { PanelEstadisticasComponente } from '../../../shared/panel-estadisticas/panel-estadisticas';
import { EstadoCarga } from '../../../shared/estado-carga/estado-carga';

const adminTitles = {
  home: '¡Hola, administrador!',
  users: 'Usuarios',
  businesses: 'Establecimientos',
  moderation: 'Moderación',
  stats: 'Estadísticas'
} as const;

type AdminMode = keyof typeof adminTitles;
type EstadoFiltro = 'todos' | 'pendiente' | 'activo' | 'rechazado';

function isAdminMode(value: unknown): value is AdminMode {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(adminTitles, value);
}

@Component({
  selector: 'app-admin-design',
  standalone: true,
  imports: [EcoShell, FormsModule, RouterLink, DatePipe, PanelEstadisticasComponente, EstadoCarga],
  templateUrl: './admin.html',
  styleUrl: './admin.css'
})
export class AdminDesign implements OnInit {
  readonly estadosFiltro: EstadoFiltro[] = ['todos', 'pendiente', 'activo', 'rechazado'];
  mode: AdminMode = 'home';
  establecimientos: Establecimiento[] = [];
  publicaciones: Publicacion[] = [];
  reportes: Reporte[] = [];
  reporteSeleccionadoId: number | null = null;
  estadoReporte: Reporte['estado'] = 'en_revision';
  accionReporte: RevisionReporteRequest['accion'] = null;
  comentarioReporte = '';
  filtro = '';
  estadoFiltro: EstadoFiltro = 'todos';
  observaciones = '';
  establecimientoSeleccionadoId: number | null = null;
  loading = false;
  loadingPublications = false;
  loadingReports = false;
  saving = false;
  error = '';
  status = '';
  visitasUltimos30Dias: number | null = null;
  usuariosPorRol: { rol: string; total: number }[] = [];
  readonly nombresRol: Record<string, string> = {
    consumidor: 'Consumidores', comerciante: 'Comercios', restaurante: 'Restaurantes', administrador: 'Administradores'
  };

  nombreRol(rol: string): string {
    return this.nombresRol[rol] || rol;
  }

  get totalUsuarios(): number {
    return this.usuariosPorRol.reduce((suma, item) => suma + item.total, 0);
  }
  loadingStats = false;

  constructor(
    private readonly route: ActivatedRoute,
    private readonly establecimientosService: EstablecimientoService,
    private readonly catalogo: CatalogoService,
    private readonly mapa: MapaService,
    private readonly reportesService: ReportesService,
    private readonly estadisticas: EstadisticasService
  ) {}

  ngOnInit(): void {
    const mode: unknown = this.route.snapshot.data['mode'];
    if (isAdminMode(mode)) this.mode = mode;
    this.cargar();
  }

  get title(): string {
    return adminTitles[this.mode];
  }

  get establecimientosActivos(): number {
    return this.establecimientos.filter(item => item.estado === 'activo').length;
  }

  get establecimientosPendientes(): number {
    return this.establecimientos.filter(item => item.estado === 'pendiente').length;
  }

  get establecimientosRechazados(): number {
    return this.establecimientos.filter(item => item.estado === 'rechazado').length;
  }

  get reportesAbiertos(): number {
    return this.reportes.filter(item => item.estado === 'abierto' || item.estado === 'en_revision').length;
  }

  get reportesEnRevision(): number {
    return this.reportes.filter(item => item.estado === 'en_revision').length;
  }

  get reportesResueltos(): number {
    return this.reportes.filter(item => item.estado === 'resuelto' || item.estado === 'descartado').length;
  }

  get reporteSeleccionado(): Reporte | undefined {
    return this.reportes.find(item => item.id === this.reporteSeleccionadoId);
  }

  get establecimientoSeleccionado(): Establecimiento | undefined {
    return this.establecimientos.find(item => item.id === this.establecimientoSeleccionadoId);
  }

  seleccionarEstablecimiento(establecimiento: Establecimiento): void {
    this.establecimientoSeleccionadoId = establecimiento.id;
  }

  get establecimientosFiltrados(): Establecimiento[] {
    const query = this.filtro.trim().toLocaleLowerCase();
    return this.establecimientos.filter(item => {
      if (this.estadoFiltro === 'pendiente' && item.estado !== 'pendiente') return false;
      if (this.estadoFiltro === 'activo' && item.estado !== 'activo') return false;
      if (this.estadoFiltro === 'rechazado' && item.estado !== 'rechazado') return false;
      return !query || `${item.nombre} ${item.correoContacto ?? ''} ${item.distrito ?? ''}`
        .toLocaleLowerCase().includes(query);
    });
  }

  get publicacionesFiltradas(): Publicacion[] {
    const query = this.filtro.trim().toLocaleLowerCase();
    return this.publicaciones.filter(item =>
      !query || `${item.nombre} ${item.categoria}`.toLocaleLowerCase().includes(query)
    );
  }

  revisar(establecimiento: Establecimiento, decision: 'aprobada' | 'cambios' | 'rechazada'): void {
    this.saving = true;
    this.error = '';
    this.status = '';
    this.establecimientosService.revisar(establecimiento.id, decision, this.observaciones.trim())
      .subscribe({
        next: actualizado => {
          this.establecimientos = this.establecimientos.map(item =>
            item.id === actualizado.id ? actualizado : item
          );
          this.saving = false;
          this.status = `Se guardó la revisión de “${actualizado.nombre}”.`;
        },
        error: error => {
          this.saving = false;
          this.mostrarError(error, 'No se pudo guardar la revisión.');
        }
      });
  }

  ocultar(publicacion: Publicacion): void {
    this.error = '';
    this.status = '';
    this.catalogo.ocultar(publicacion.id).subscribe({
      next: () => {
        this.publicaciones = this.publicaciones.filter(item => item.id !== publicacion.id);
        this.status = `La publicación “${publicacion.nombre}” se ocultó.`;
      },
      error: error => this.mostrarError(error, 'No se pudo ocultar la publicación.')
    });
  }

  seleccionarReporte(reporte: Reporte): void {
    this.reporteSeleccionadoId = reporte.id;
    this.estadoReporte = reporte.estado;
    this.accionReporte = reporte.accion;
    this.comentarioReporte = reporte.comentarioAdministrador ?? '';
  }

  revisarReporte(reporte: Reporte): void {
    const request: RevisionReporteRequest = {
      estado: this.estadoReporte,
      accion: this.accionReporte,
      comentario: this.comentarioReporte.trim()
    };
    this.saving = true;
    this.error = '';
    this.status = '';
    this.reportesService.revisar(reporte.id, request).subscribe({
      next: actualizado => {
        this.reportes = this.reportes.map(item => item.id === actualizado.id ? actualizado : item);
        this.saving = false;
        this.status = `Se guardó la revisión del reporte de “${actualizado.publicacionNombre}”.`;
      },
      error: error => {
        this.saving = false;
        this.mostrarError(error, 'No se pudo guardar la revisión del reporte.');
      }
    });
  }

  exportar(): void {
    const headers = this.mode === 'moderation'
      ? ['Nombre', 'Categoría', 'Precio', 'Estado']
      : ['Nombre', 'Tipo', 'Distrito', 'Estado'];
    const rows = this.mode === 'moderation'
      ? this.publicacionesFiltradas.map(item => [item.nombre, item.categoria, item.precio ?? '', item.estado])
      : this.establecimientosFiltrados.map(item => [item.nombre, item.tipo, item.distrito ?? '', item.estado]);
    const csv = [headers, ...rows]
      .map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(','))
      .join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecomarket-${this.mode}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  private cargar(): void {
    this.loading = true;
    this.error = '';
    this.establecimientosService.listar().subscribe({
      next: establecimientos => {
        this.establecimientos = establecimientos;
        this.establecimientoSeleccionadoId =
          establecimientos.find(item => item.estado === 'pendiente')?.id ??
          establecimientos[0]?.id ??
          null;
        this.loading = false;
      },
      error: error => {
        this.loading = false;
        this.mostrarError(error, 'No se pudieron cargar los establecimientos.');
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
    if (this.mode === 'moderation') {
      this.loadingReports = true;
      this.reportesService.listar().subscribe({
        next: reportes => {
          this.reportes = reportes;
          this.loadingReports = false;
          if (!this.reporteSeleccionadoId && reportes.length) {
            this.seleccionarReporte(reportes[0]);
          }
        },
        error: error => {
          this.loadingReports = false;
          this.mostrarError(error, 'No se pudieron cargar los reportes.');
        }
      });
    }
    if (this.mode === 'users') {
      this.loading = true;
      this.estadisticas.plataforma(30).subscribe({
        next: datos => {
          this.usuariosPorRol = Object.entries(datos.usuariosPorRol).map(([rol, total]) => ({ rol, total }));
          this.loading = false;
        },
        error: error => {
          this.loading = false;
          this.mostrarError(error, 'No se pudieron cargar los usuarios.');
        }
      });
    }
    if (this.mode === 'home' || this.mode === 'stats') {
      this.loadingStats = true;
      this.mapa.estadisticas().subscribe({
        next: estadisticas => {
          this.visitasUltimos30Dias = estadisticas.visitasUltimos30Dias;
          this.loadingStats = false;
        },
        error: error => {
          this.loadingStats = false;
          this.mostrarError(error, 'No se pudieron cargar las estadísticas.');
        }
      });
    }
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
