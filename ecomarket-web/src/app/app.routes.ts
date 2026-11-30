import { Routes } from '@angular/router';
import { roleGuard } from './guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/design/landing/landing').then(module => module.LandingDesign),
    title: 'EcoMarket'
  },
  { path: 'login', loadComponent: () => import('./pages/auth/login/login').then(module => module.Login) },
  {
    path: 'registro',
    loadComponent: () => import('./pages/design/auth/auth').then(module => module.AuthDesign),
    data: { business: false, register: true },
    title: 'Crear cuenta'
  },
  {
    path: 'negocio/login',
    loadComponent: () => import('./pages/design/auth/auth').then(module => module.AuthDesign),
    data: { business: true, register: false }
  },
  {
    path: 'negocio/registro',
    loadComponent: () => import('./pages/design/auth/auth').then(module => module.AuthDesign),
    data: { business: true, register: true }
  },
  {
    path: 'mockups/auth',
    loadComponent: () => import('./pages/design/auth/auth').then(module => module.AuthDesign),
    data: { business: false, register: false }
  },
  {
    path: 'mockups/auth/consumidor/login',
    loadComponent: () => import('./pages/design/auth/auth').then(module => module.AuthDesign),
    data: { business: false, register: false }
  },
  {
    path: 'mockups/auth/consumidor/registro',
    loadComponent: () => import('./pages/design/auth/auth').then(module => module.AuthDesign),
    data: { business: false, register: true }
  },
  {
    path: 'mockups/auth/negocio/login',
    loadComponent: () => import('./pages/design/auth/auth').then(module => module.AuthDesign),
    data: { business: true, register: false }
  },
  {
    path: 'mockups/auth/negocio/registro',
    loadComponent: () => import('./pages/design/auth/auth').then(module => module.AuthDesign),
    data: { business: true, register: true }
  },
  {
    path: 'app',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    canActivate: [roleGuard('consumidor')],
    data: { mode: 'home' },
    title: 'Para ti'
  },
  {
    path: 'buscar',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    data: { mode: 'search' },
    title: 'Buscar opciones'
  },
  {
    path: 'productos',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    data: { mode: 'search', resultType: 'product' },
    title: 'Productos'
  },
  {
    path: 'restaurantes',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    data: { mode: 'search', resultType: 'restaurant' },
    title: 'Restaurantes'
  },
  {
    path: 'establecimientos',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    data: { mode: 'search', resultType: 'shop' },
    title: 'Tiendas'
  },
  {
    path: 'mapa',
    loadComponent: () => import('./pages/mapa/mapa').then(module => module.Mapa),
    title: 'Mapa'
  },
  {
    path: 'mis-guardados',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    canActivate: [roleGuard('consumidor')],
    data: { mode: 'favorites' },
    title: 'Mis guardados'
  },
  {
    path: 'mi-cuenta',
    loadComponent: () => import('./pages/cuenta/cuenta').then(module => module.Cuenta),
    canActivate: [roleGuard('consumidor', 'comerciante', 'restaurante', 'administrador')],
    title: 'Mi perfil'
  },
  {
    path: 'restaurantes/restaurante-raiz',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    data: { mode: 'detail' },
    title: 'Restaurante RaÃ­z'
  },
  {
    path: 'restaurantes/:id',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    data: { mode: 'detail' }
  },
  {
    path: 'establecimientos/:id',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    data: { mode: 'detail' }
  },
  {
    path: 'productos/:id',
    loadComponent: () => import('./pages/design/consumer/consumer').then(module => module.ConsumerDesign),
    data: { mode: 'product' }
  },
  { path: 'mockups/mapa', redirectTo: 'mapa' },
  {
    path: 'negocio/comerciante',
    loadComponent: () => import('./pages/design/business/business').then(module => module.BusinessDesign),
    canActivate: [roleGuard('comerciante')],
    data: { role: 'merchant', mode: 'home' }
  },
  {
    path: 'negocio/comerciante/productos',
    loadComponent: () => import('./pages/design/business/business').then(module => module.BusinessDesign),
    canActivate: [roleGuard('comerciante')],
    data: { role: 'merchant', mode: 'list' }
  },
  {
    path: 'negocio/comerciante/perfil',
    loadComponent: () => import('./pages/design/business/business').then(module => module.BusinessDesign),
    canActivate: [roleGuard('comerciante')],
    data: { role: 'merchant', mode: 'profile' }
  },
  {
    path: 'negocio/comerciante/estadisticas',
    loadComponent: () => import('./pages/design/business/business').then(module => module.BusinessDesign),
    canActivate: [roleGuard('comerciante')],
    data: { role: 'merchant', mode: 'stats' }
  },
  {
    path: 'negocio/restaurante',
    loadComponent: () => import('./pages/design/business/business').then(module => module.BusinessDesign),
    canActivate: [roleGuard('restaurante')],
    data: { role: 'restaurant', mode: 'home' }
  },
  {
    path: 'negocio/restaurante/menus',
    loadComponent: () => import('./pages/design/business/business').then(module => module.BusinessDesign),
    canActivate: [roleGuard('restaurante')],
    data: { role: 'restaurant', mode: 'list' }
  },
  {
    path: 'negocio/restaurante/perfil',
    loadComponent: () => import('./pages/design/business/business').then(module => module.BusinessDesign),
    canActivate: [roleGuard('restaurante')],
    data: { role: 'restaurant', mode: 'profile' }
  },
  {
    path: 'negocio/restaurante/estadisticas',
    loadComponent: () => import('./pages/design/business/business').then(module => module.BusinessDesign),
    canActivate: [roleGuard('restaurante')],
    data: { role: 'restaurant', mode: 'stats' }
  },
  { path: 'admin', loadComponent: () => import('./pages/design/admin/admin').then(module => module.AdminDesign), canActivate: [roleGuard('administrador')], data: { mode: 'home' } },
  { path: 'admin/usuarios', loadComponent: () => import('./pages/design/admin/admin').then(module => module.AdminDesign), canActivate: [roleGuard('administrador')], data: { mode: 'users' } },
  { path: 'admin/establecimientos', loadComponent: () => import('./pages/design/admin/admin').then(module => module.AdminDesign), canActivate: [roleGuard('administrador')], data: { mode: 'businesses' } },
  { path: 'admin/moderacion', loadComponent: () => import('./pages/design/admin/admin').then(module => module.AdminDesign), canActivate: [roleGuard('administrador')], data: { mode: 'moderation' } },
  { path: 'admin/estadisticas', loadComponent: () => import('./pages/design/admin/admin').then(module => module.AdminDesign), canActivate: [roleGuard('administrador')], data: { mode: 'stats' } },
  { path: 'publicaciones', redirectTo: 'productos' },
  { path: 'mapa-interactivo', redirectTo: 'mapa' },
  {
    path: 'recomendaciones',
    loadComponent: () => import('./pages/inicio/recomendaciones').then(module => module.Recomendaciones),
    canActivate: [roleGuard('consumidor')]
  },
  {
    path: 'administracion/categorias',
    loadComponent: () => import('./pages/administracion/categorias/categorias').then(module => module.Categorias),
    canActivate: [roleGuard('administrador')]
  },
  { path: 'restablecer', loadComponent: () => import('./pages/auth/restablecer/restablecer').then(m => m.Restablecer), title: 'Restablecer contraseña' },
  { path: 'comparar', loadComponent: () => import('./pages/comparar/comparar').then(m => m.Comparar), title: 'Comparar productos' },
  { path: 'plan-semanal', loadComponent: () => import('./pages/plan/plan-semanal').then(m => m.PlanSemanalPagina), canActivate: [roleGuard('consumidor')], title: 'Mi plan semanal' },
  { path: '**', redirectTo: '' }
];
