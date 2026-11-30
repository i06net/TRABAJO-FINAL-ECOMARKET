package com.ecomarket.api.service;

import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.AlergenoRequest;
import com.ecomarket.api.dto.FavoritoRequest;
import com.ecomarket.api.dto.FavoritoResponse;
import com.ecomarket.api.dto.RestriccionRequest;
import com.ecomarket.api.entity.Alergeno;
import com.ecomarket.api.entity.Establecimiento;
import com.ecomarket.api.entity.Favorito;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.PublicacionAlergeno;
import com.ecomarket.api.entity.RestriccionUsuario;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.AlergenoRepository;
import com.ecomarket.api.repository.EstablecimientoRepository;
import com.ecomarket.api.repository.FavoritoRepository;
import com.ecomarket.api.repository.PublicacionAlergenoRepository;
import com.ecomarket.api.repository.PublicacionRepository;
import com.ecomarket.api.repository.RestriccionUsuarioRepository;
import com.ecomarket.api.repository.UsuarioRepository;

@Service
public class FavoritosRestriccionesService {

    private final FavoritoRepository favoritoRepository;
    private final RestriccionUsuarioRepository restriccionRepository;
    private final PublicacionAlergenoRepository publicacionAlergenoRepository;
    private final AlergenoRepository alergenoRepository;
    private final UsuarioRepository usuarioRepository;
    private final PublicacionRepository publicacionRepository;
    private final EstablecimientoRepository establecimientoRepository;

    public FavoritosRestriccionesService(
            FavoritoRepository favoritoRepository,
            RestriccionUsuarioRepository restriccionRepository,
            PublicacionAlergenoRepository publicacionAlergenoRepository,
            AlergenoRepository alergenoRepository,
            UsuarioRepository usuarioRepository,
            PublicacionRepository publicacionRepository,
            EstablecimientoRepository establecimientoRepository
    ) {
        this.favoritoRepository = favoritoRepository;
        this.restriccionRepository = restriccionRepository;
        this.publicacionAlergenoRepository = publicacionAlergenoRepository;
        this.alergenoRepository = alergenoRepository;
        this.usuarioRepository = usuarioRepository;
        this.publicacionRepository = publicacionRepository;
        this.establecimientoRepository = establecimientoRepository;
    }

    @Transactional(readOnly = true)
    public List<FavoritoResponse> listarFavoritos() {
        Usuario usuario = usuarioAutenticado();
        return favoritoRepository.findByUsuarioIdOrderByFechaGuardadoDesc(usuario.getId())
                .stream()
                .map(favorito -> {
                    Publicacion publicacion = favorito.getPublicacion();
                    Establecimiento establecimiento = favorito.getEstablecimiento();
                    return new FavoritoResponse(
                            favorito.getId(),
                            favorito.getFechaGuardado(),
                            publicacion == null ? null : publicacion.getId(),
                            publicacion == null ? null : publicacion.getNombre(),
                            publicacion == null ? null : publicacion.getCategoria().getNombre(),
                            publicacion == null ? null : publicacion.getPrecio(),
                            establecimiento == null ? null : establecimiento.getId(),
                            establecimiento == null ? null : establecimiento.getNombre(),
                            establecimiento == null ? null : establecimiento.getTipo(),
                            establecimiento == null ? null : establecimiento.getCategoria().getNombre(),
                            establecimiento == null ? null : establecimiento.getDireccion()
                    );
                })
                .toList();
    }

    @Transactional
    public void guardarFavorito(FavoritoRequest request) {
        Usuario usuario = usuarioAutenticado();
        if ((request.publicacionId() == null) == (request.establecimientoId() == null)) {
            throw new IllegalArgumentException(
                    "Un favorito debe referenciar una publicacion o un establecimiento"
            );
        }

        Favorito favorito = new Favorito();
        favorito.setUsuario(usuario);
        if (request.publicacionId() != null) {
            Publicacion publicacion = publicacionRepository.findById(request.publicacionId())
                    .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
            favoritoRepository.findByUsuarioIdAndPublicacionId(usuario.getId(), publicacion.getId())
                    .ifPresent(existente -> {
                        throw new IllegalArgumentException("La publicacion ya esta guardada");
                    });
            favorito.setPublicacion(publicacion);
        } else {
            Establecimiento establecimiento =
                    establecimientoRepository.findById(request.establecimientoId())
                            .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
            favoritoRepository.findByUsuarioIdAndEstablecimientoId(
                            usuario.getId(),
                            establecimiento.getId()
                    )
                    .ifPresent(existente -> {
                        throw new IllegalArgumentException("El establecimiento ya esta guardado");
                    });
            favorito.setEstablecimiento(establecimiento);
        }
        favoritoRepository.save(favorito);
    }

    @Transactional
    public void quitarFavorito(Integer favoritoId) {
        Usuario usuario = usuarioAutenticado();
        Favorito favorito = favoritoRepository.findById(favoritoId)
                .orElseThrow(() -> new IllegalArgumentException("Favorito no encontrado"));
        if (!favorito.getUsuario().getId().equals(usuario.getId())) {
            throw new IllegalArgumentException("No puede quitar este favorito");
        }
        favoritoRepository.delete(favorito);
    }

    @Transactional
    public void guardarRestriccion(RestriccionRequest request) {
        Usuario usuario = usuarioAutenticado();
        Alergeno alergeno = alergenoRepository.findById(request.alergenoId())
                .orElseThrow(() -> new IllegalArgumentException("Alergeno no encontrado"));
        if (!List.of("alergia", "intolerancia").contains(request.tipo())) {
            throw new IllegalArgumentException("Tipo de restriccion invalido");
        }

        RestriccionUsuario restriccion = new RestriccionUsuario();
        restriccion.setUsuario(usuario);
        restriccion.setAlergeno(alergeno);
        restriccion.setTipo(request.tipo());
        restriccionRepository.save(restriccion);
    }

    @Transactional
    public void declararAlergeno(Integer publicacionId, AlergenoRequest request) {
        Usuario usuario = usuarioAutenticado();
        Publicacion publicacion = publicacionRepository.findById(publicacionId)
                .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
        if (!publicacion.getEstablecimiento().getPropietario().getId().equals(usuario.getId())
                && !"administrador".equals(usuario.getRol())) {
            throw new IllegalArgumentException("No tiene permisos sobre esta publicacion");
        }

        Alergeno alergeno = alergenoRepository.findById(request.alergenoId())
                .orElseThrow(() -> new IllegalArgumentException("Alergeno no encontrado"));
        if (!List.of("contiene", "puede_contener").contains(request.relacion())) {
            throw new IllegalArgumentException("Relacion de alergeno invalida");
        }

        PublicacionAlergeno declaracion = new PublicacionAlergeno();
        declaracion.setPublicacion(publicacion);
        declaracion.setAlergeno(alergeno);
        declaracion.setRelacion(request.relacion());
        publicacionAlergenoRepository.save(declaracion);
    }

    public boolean compatible(Integer publicacionId) {
        Usuario usuario = usuarioAutenticado();
        List<Integer> restricciones = restriccionRepository.findByUsuarioId(usuario.getId())
                .stream()
                .map(restriccion -> restriccion.getAlergeno().getId())
                .toList();
        if (restricciones.isEmpty()) {
            return true;
        }

        List<PublicacionAlergeno> declaraciones =
                publicacionAlergenoRepository.findByPublicacionId(publicacionId);

        // Sin informacion confirmada sobre alergenos no se presenta como compatible.
        if (declaraciones.isEmpty()) {
            return false;
        }
        return declaraciones.stream().noneMatch(declaracion ->
                restricciones.contains(declaracion.getAlergeno().getId()));
    }

    private Usuario usuarioAutenticado() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalArgumentException("Se requiere autenticacion");
        }
        Integer usuarioId = Integer.valueOf(authentication.getPrincipal().toString());
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));
    }
}
