import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Publicacion } from '../../../models/publicacion';
import { AuthService } from '../../../services/auth.service';
import { CatalogoService } from '../../../services/catalogo.service';
import { rutaInicialPorRol } from '../../../utils/role-routing';

@Component({
  selector: 'app-landing-design',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './landing.html',
  styleUrl: './landing.css'
})
export class LandingDesign implements OnInit {
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly auth = inject(AuthService);

  searchText = '';
  publications: Publicacion[] = [];
  loadingPublications = false;
  error = '';
  readonly cards = [
    ['/assets/9e565.png', 'Productos saludables'],
    ['/assets/84c7d.png', 'Restaurantes'],
    ['/assets/b5ef7.png', 'Tiendas locales']
  ];

  get brandRoute(): string {
    const usuario = this.auth.obtenerUsuario();
    return this.auth.obtenerToken() && usuario ? rutaInicialPorRol(usuario.rol) : '/';
  }

  ngOnInit(): void {
    this.loadingPublications = true;
    this.catalogo.listarPublicadas().subscribe({
      next: publications => {
        this.publications = publications.slice(0, 4);
        this.loadingPublications = false;
      },
      error: () => {
        this.error = 'No se pudieron cargar las publicaciones. Comprueba que Spring Boot esté activo.';
        this.loadingPublications = false;
      }
    });
  }

  buscar(): void {
    void this.router.navigate(['/buscar'], {
      queryParams: { q: this.searchText.trim() || null }
    });
  }
}
