import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Opcion, Perfil } from '../../models/perfil';
import { AuthService } from '../../services/auth.service';
import { AvisosService } from '../../services/avisos.service';
import { PerfilService } from '../../services/perfil.service';
import { ReferenciasService } from '../../services/referencias.service';
import { RestriccionesUsuarioService } from '../../services/restricciones-usuario.service';
import { EcoShell } from '../../shared/eco-shell/eco-shell';
import { EstadoCarga } from '../../shared/estado-carga/estado-carga';
import { EstadoError } from '../../shared/estado-error/estado-error';
import { mensajeDe } from '../../shared/resenas/resenas';
import { obtenerFotoPerfil, quitarFotoPerfil, reducirImagen } from '../../utils/foto-perfil';

type TipoRestriccion = 'ninguna' | 'alergia' | 'intolerancia';

/** Perfil editable para todos los roles; restricciones y preferencias solo para consumidores. */
@Component({
  selector: 'app-cuenta',
  standalone: true,
  imports: [EcoShell, FormsModule, RouterLink, EstadoCarga, EstadoError],
  templateUrl: './cuenta.html',
  styleUrl: './cuenta.css'
})
export class Cuenta implements OnInit {
  private readonly perfilService = inject(PerfilService);
  private readonly auth = inject(AuthService);
  private readonly avisos = inject(AvisosService);
  private readonly referencias = inject(ReferenciasService);
  private readonly restriccionesUsuario = inject(RestriccionesUsuarioService);

  perfil: Perfil | null = null;
  cargando = true;
  error = '';
  nombre = '';
  apellidos = '';
  guardandoDatos = false;
  errorDatos = '';
  actual = '';
  nueva = '';
  confirmacion = '';
  guardandoClave = false;
  errorClave = '';
  subiendoFoto = false;
  errorFoto = '';
  alergenos: Opcion[] = [];
  etiquetas: Opcion[] = [];
  restricciones: Record<number, TipoRestriccion> = {};
  preferidas = new Set<number>();
  guardandoDieta = false;
  errorDieta = '';

  get area(): 'consumer' | 'business' | 'admin' {
    const rol = this.auth.obtenerUsuario()?.rol;
    return rol === 'administrador' ? 'admin' : rol === 'comerciante' || rol === 'restaurante' ? 'business' : 'consumer';
  }

  get rolNegocio(): string {
    return this.auth.obtenerUsuario()?.rol === 'restaurante' ? 'restaurant' : 'merchant';
  }

  get esConsumidor(): boolean {
    return this.perfil?.rol === 'consumidor';
  }

  get nombreRol(): string {
    return { consumidor: 'Consumidor', comerciante: 'Comercio', restaurante: 'Restaurante', administrador: 'Administrador' }[
      this.perfil?.rol ?? 'consumidor'
    ];
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.perfilService.obtener().subscribe({
      next: perfil => {
        this.perfil = perfil;
        this.nombre = perfil.nombre;
        this.apellidos = perfil.apellidos ?? '';
        this.cargando = false;
        this.migrarFotoLocal(perfil);
        if (perfil.rol === 'consumidor') this.cargarDieta();
      },
      error: error => {
        this.cargando = false;
        this.error = mensajeDe(error, 'No se pudo cargar tu perfil.');
      }
    });
  }

  guardarDatos(): void {
    this.errorDatos = '';
    if (!this.nombre.trim()) {
      this.errorDatos = 'Escribe tu nombre.';
      return;
    }
    this.guardandoDatos = true;
    this.perfilService.actualizar(this.nombre.trim(), this.apellidos.trim()).subscribe({
      next: perfil => {
        this.perfil = perfil;
        this.guardandoDatos = false;
        this.avisos.exito('Guardamos tus datos.');
      },
      error: error => {
        this.guardandoDatos = false;
        this.errorDatos = mensajeDe(error, 'No se pudieron guardar tus datos.');
      }
    });
  }

  cambiarClave(): void {
    this.errorClave = '';
    if (this.nueva.length < 8) {
      this.errorClave = 'La nueva contraseña debe tener al menos 8 caracteres.';
      return;
    }
    if (this.nueva !== this.confirmacion) {
      this.errorClave = 'La confirmación no coincide con la nueva contraseña.';
      return;
    }
    this.guardandoClave = true;
    this.perfilService.cambiarContrasena(this.actual, this.nueva).subscribe({
      next: () => {
        this.guardandoClave = false;
        this.actual = this.nueva = this.confirmacion = '';
        this.avisos.exito('Cambiamos tu contraseña. Úsala la próxima vez que inicies sesión.');
      },
      error: error => {
        this.guardandoClave = false;
        this.errorClave = mensajeDe(error, 'No se pudo cambiar la contraseña.');
      }
    });
  }

  async cambiarFoto(evento: Event): Promise<void> {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    this.errorFoto = '';
    if (!archivo) return;
    if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) {
      this.errorFoto = 'Elige una imagen JPG, PNG o WebP.';
      return;
    }
    this.subiendoFoto = true;
    try {
      const foto = await reducirImagen(archivo, 256);
      this.perfilService.guardarFoto(foto).subscribe({
        next: perfil => {
          this.perfil = perfil;
          this.subiendoFoto = false;
          this.avisos.exito('Actualizamos tu foto de perfil.');
        },
        error: error => {
          this.subiendoFoto = false;
          this.errorFoto = mensajeDe(error, 'No se pudo guardar la foto.');
        }
      });
    } catch {
      this.subiendoFoto = false;
      this.errorFoto = 'No se pudo leer la imagen seleccionada.';
    }
  }

  quitarFoto(): void {
    this.perfilService.quitarFoto().subscribe({
      next: perfil => {
        this.perfil = perfil;
        this.avisos.exito('Quitamos tu foto de perfil.');
      },
      error: error => (this.errorFoto = mensajeDe(error, 'No se pudo quitar la foto.'))
    });
  }

  alternarPreferencia(id: number): void {
    if (this.preferidas.has(id)) this.preferidas.delete(id);
    else this.preferidas.add(id);
  }

  guardarDieta(): void {
    this.errorDieta = '';
    this.guardandoDieta = true;
    const restricciones = Object.entries(this.restricciones)
      .filter(([, tipo]) => tipo !== 'ninguna')
      .map(([id, tipo]) => ({ alergenoId: Number(id), tipo: tipo as 'alergia' | 'intolerancia' }));
    forkJoin([
      this.perfilService.guardarRestricciones(restricciones),
      this.perfilService.guardarPreferencias([...this.preferidas])
    ]).subscribe({
      next: ([guardadas]) => {
        this.guardandoDieta = false;
        this.restriccionesUsuario.establecer(guardadas);
        this.avisos.exito('Guardamos tus alérgenos y preferencias. Las alertas ya los usan.');
      },
      error: error => {
        this.guardandoDieta = false;
        this.errorDieta = mensajeDe(error, 'No se pudieron guardar tus alérgenos y preferencias.');
      }
    });
  }

  private cargarDieta(): void {
    forkJoin([
      this.referencias.alergenos$,
      this.referencias.etiquetas$,
      this.perfilService.restricciones(),
      this.perfilService.preferencias()
    ]).subscribe({
      next: ([alergenos, etiquetas, restricciones, preferencias]) => {
        this.alergenos = alergenos;
        this.etiquetas = etiquetas;
        this.restricciones = Object.fromEntries(alergenos.map(item => [item.id, 'ninguna' as TipoRestriccion]));
        restricciones.forEach(item => (this.restricciones[item.alergenoId] = item.tipo));
        this.preferidas = new Set(preferencias.map(item => item.id));
        this.restriccionesUsuario.establecer(restricciones);
      },
      error: error => (this.errorDieta = mensajeDe(error, 'No se pudieron cargar tus alérgenos y preferencias.'))
    });
  }

  /** La version anterior guardaba la foto solo en el navegador: se sube una vez y se borra la copia local. */
  private migrarFotoLocal(perfil: Perfil): void {
    const local = obtenerFotoPerfil(perfil.id);
    if (!local) return;
    if (perfil.fotoPerfil) {
      quitarFotoPerfil(perfil.id);
      return;
    }
    this.perfilService.guardarFoto(local).subscribe({
      next: actualizado => {
        this.perfil = actualizado;
        quitarFotoPerfil(perfil.id);
      }
    });
  }
}
