package com.ecomarket.api.service;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.MenuPlatoRequest;
import com.ecomarket.api.dto.MenuRequest;
import com.ecomarket.api.dto.PublicacionRequest;
import com.ecomarket.api.dto.PublicacionResponse;
import com.ecomarket.api.entity.Categoria;
import com.ecomarket.api.entity.Establecimiento;
import com.ecomarket.api.entity.Menu;
import com.ecomarket.api.entity.MenuPlato;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.CategoriaRepository;
import com.ecomarket.api.repository.EstablecimientoRepository;
import com.ecomarket.api.repository.MenuPlatoRepository;
import com.ecomarket.api.repository.MenuRepository;
import com.ecomarket.api.repository.PublicacionRepository;
import com.ecomarket.api.repository.UsuarioRepository;

@Service
public class CatalogoService {

    private final PublicacionRepository publicacionRepository;
    private final MenuRepository menuRepository;
    private final MenuPlatoRepository menuPlatoRepository;
    private final EstablecimientoRepository establecimientoRepository;
    private final CategoriaRepository categoriaRepository;
    private final UsuarioRepository usuarioRepository;
    private final PublicacionMapper publicacionMapper;

    public CatalogoService(
            PublicacionRepository publicacionRepository,
            MenuRepository menuRepository,
            MenuPlatoRepository menuPlatoRepository,
            EstablecimientoRepository establecimientoRepository,
            CategoriaRepository categoriaRepository,
            UsuarioRepository usuarioRepository,
            PublicacionMapper publicacionMapper
    ) {
        this.publicacionRepository = publicacionRepository;
        this.menuRepository = menuRepository;
        this.menuPlatoRepository = menuPlatoRepository;
        this.establecimientoRepository = establecimientoRepository;
        this.categoriaRepository = categoriaRepository;
        this.usuarioRepository = usuarioRepository;
        this.publicacionMapper = publicacionMapper;
    }

    @Transactional(readOnly = true)
    public List<PublicacionResponse> publicadas() {
        return publicacionMapper.respuestas(publicacionRepository
                .findByEstadoAndDisponibleTrueOrderByNombreAsc("publicada"));
    }

    @Transactional
    public PublicacionResponse registrar(PublicacionRequest request) {
        Usuario usuario = usuarioAutenticado();
        Establecimiento establecimiento = establecimientoRepository.findById(request.establecimientoId())
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
        validarPropietario(usuario, establecimiento);

        Categoria categoria = categoriaRepository.findById(request.categoriaId())
                .orElseThrow(() -> new IllegalArgumentException("Categoria no encontrada"));
        validarAmbitoCategoria(establecimiento, categoria);

        validarNutricion(request);
        Publicacion publicacion = new Publicacion();
        establecerDatos(publicacion, establecimiento, categoria, request);
        publicacion = publicacionRepository.save(publicacion);
        return publicacionMapper.respuesta(publicacion);
    }

    @Transactional
    public PublicacionResponse actualizar(Integer id, PublicacionRequest request) {
        Publicacion publicacion = publicacionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
        Usuario usuario = usuarioAutenticado();
        validarPropietario(usuario, publicacion.getEstablecimiento());

        Establecimiento establecimiento = establecimientoRepository.findById(request.establecimientoId())
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
        validarPropietario(usuario, establecimiento);

        Categoria categoria = categoriaRepository.findById(request.categoriaId())
                .orElseThrow(() -> new IllegalArgumentException("Categoria no encontrada"));
        validarAmbitoCategoria(establecimiento, categoria);
        validarNutricion(request);
        establecerDatos(publicacion, establecimiento, categoria, request);
        publicacion = publicacionRepository.save(publicacion);
        return publicacionMapper.respuesta(publicacion);
    }

    @Transactional
    public void ocultar(Integer id) {
        Publicacion publicacion = publicacionRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
        validarPropietario(usuarioAutenticado(), publicacion.getEstablecimiento());
        publicacion.setEstado("oculta");
    }

    @Transactional
    public Integer registrarMenu(MenuRequest request) {
        Usuario usuario = usuarioAutenticado();
        Establecimiento establecimiento = establecimientoRepository.findById(request.establecimientoId())
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
        validarPropietario(usuario, establecimiento);
        if (!"restaurante".equals(establecimiento.getTipo())) {
            throw new IllegalArgumentException("Solo los restaurantes pueden registrar menus");
        }

        Menu menu = new Menu();
        menu.setEstablecimiento(establecimiento);
        menu.setNombre(request.nombre().trim());
        menu.setDescripcion(request.descripcion());
        menu.setEstado(request.estado() == null ? "activo" : request.estado());
        return menuRepository.save(menu).getId();
    }

    @Transactional
    public void asociarPlato(MenuPlatoRequest request) {
        Usuario usuario = usuarioAutenticado();
        Menu menu = menuRepository.findById(request.menuId())
                .orElseThrow(() -> new IllegalArgumentException("Menu no encontrado"));
        Publicacion publicacion = publicacionRepository.findById(request.publicacionId())
                .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));

        validarPropietario(usuario, menu.getEstablecimiento());
        if (!menu.getEstablecimiento().getId()
                .equals(publicacion.getEstablecimiento().getId())) {
            throw new IllegalArgumentException(
                    "El plato debe pertenecer al mismo restaurante del menu"
            );
        }

        MenuPlato relacion = new MenuPlato();
        relacion.setMenu(menu);
        relacion.setPublicacion(publicacion);
        menuPlatoRepository.save(relacion);
    }

    private void establecerDatos(
            Publicacion publicacion,
            Establecimiento establecimiento,
            Categoria categoria,
            PublicacionRequest request
    ) {
        publicacion.setEstablecimiento(establecimiento);
        publicacion.setCategoria(categoria);
        publicacion.setNombre(request.nombre().trim());
        publicacion.setDescripcion(request.descripcion());
        publicacion.setIngredientes(request.ingredientes());
        publicacion.setPresentacion(request.presentacion());
        publicacion.setPrecio(request.precio());
        publicacion.setDisponible(request.disponible());
        publicacion.setEstado(request.estado() == null ? "borrador" : request.estado());
        publicacion.setBaseNutricional(request.baseNutricional());
        publicacion.setCalorias(request.calorias());
        publicacion.setProteinas(request.proteinas());
        publicacion.setCarbohidratos(request.carbohidratos());
        publicacion.setAzucares(request.azucares());
        publicacion.setGrasas(request.grasas());
        publicacion.setFibra(request.fibra());
        publicacion.setSodio(request.sodio());
    }

    private void validarAmbitoCategoria(Establecimiento establecimiento, Categoria categoria) {
        String ambitoEsperado = "restaurante".equals(establecimiento.getTipo()) ? "plato" : "producto";
        if (!ambitoEsperado.equals(categoria.getAmbito())) {
            throw new IllegalArgumentException(
                    "La categoria no corresponde a " + ambitoEsperado
            );
        }
    }

    private void validarNutricion(PublicacionRequest request) {
        if (request.baseNutricional() != null
                && request.calorias() == null
                && request.proteinas() == null
                && request.carbohidratos() == null
                && request.azucares() == null
                && request.grasas() == null
                && request.fibra() == null
                && request.sodio() == null) {
            throw new IllegalArgumentException(
                    "Debe registrar al menos un valor nutricional"
            );
        }
    }

    private Usuario usuarioAutenticado() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalArgumentException("Se requiere autenticacion");
        }
        Integer id = Integer.valueOf(authentication.getPrincipal().toString());
        return usuarioRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));
    }

    private void validarPropietario(Usuario usuario, Establecimiento establecimiento) {
        if (!establecimiento.getPropietario().getId().equals(usuario.getId())
                && !"administrador".equals(usuario.getRol())) {
            throw new IllegalArgumentException("No tiene permisos sobre este establecimiento");
        }
    }
}
