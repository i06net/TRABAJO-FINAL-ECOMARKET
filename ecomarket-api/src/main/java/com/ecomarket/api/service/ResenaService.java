package com.ecomarket.api.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.ResenaRequest;
import com.ecomarket.api.dto.ResenaResponse;
import com.ecomarket.api.entity.Establecimiento;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.Resena;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.EstablecimientoRepository;
import com.ecomarket.api.repository.PublicacionRepository;
import com.ecomarket.api.repository.ResenaRepository;

@Service
public class ResenaService {

    private final ResenaRepository resenaRepository;
    private final EstablecimientoRepository establecimientoRepository;
    private final PublicacionRepository publicacionRepository;
    private final UsuarioActual usuarioActual;

    public ResenaService(
            ResenaRepository resenaRepository,
            EstablecimientoRepository establecimientoRepository,
            PublicacionRepository publicacionRepository,
            UsuarioActual usuarioActual
    ) {
        this.resenaRepository = resenaRepository;
        this.establecimientoRepository = establecimientoRepository;
        this.publicacionRepository = publicacionRepository;
        this.usuarioActual = usuarioActual;
    }

    @Transactional(readOnly = true)
    public List<ResenaResponse> listar(Integer establecimientoId, Integer publicacionId) {
        validarObjetivo(establecimientoId, publicacionId);
        Integer usuarioId = usuarioActual.opcional().map(Usuario::getId).orElse(null);
        List<Resena> resenas = establecimientoId != null
                ? resenaRepository.findByEstablecimiento_IdOrderByFechaDesc(establecimientoId)
                : resenaRepository.findByPublicacion_IdOrderByFechaDesc(publicacionId);
        return resenas.stream().map(resena -> aRespuesta(resena, usuarioId)).toList();
    }

    /** Crea la resena del usuario o actualiza la que ya tenia sobre el mismo elemento. */
    @Transactional
    public ResenaResponse guardar(ResenaRequest request) {
        validarObjetivo(request.establecimientoId(), request.publicacionId());
        Usuario usuario = usuarioActual.obligatorio();
        if (!"consumidor".equals(usuario.getRol())) {
            throw new IllegalArgumentException("Solo las cuentas de consumidor pueden publicar resenas");
        }

        Resena resena;
        if (request.establecimientoId() != null) {
            Establecimiento establecimiento = establecimientoRepository.findById(request.establecimientoId())
                    .filter(item -> "activo".equals(item.getEstado()))
                    .orElseThrow(() -> new IllegalArgumentException("Establecimiento no disponible"));
            resena = resenaRepository
                    .findByUsuario_IdAndEstablecimiento_Id(usuario.getId(), establecimiento.getId())
                    .orElseGet(Resena::new);
            resena.setEstablecimiento(establecimiento);
        } else {
            Publicacion publicacion = publicacionRepository.findById(request.publicacionId())
                    .filter(item -> "publicada".equals(item.getEstado()))
                    .orElseThrow(() -> new IllegalArgumentException("Publicacion no disponible"));
            resena = resenaRepository
                    .findByUsuario_IdAndPublicacion_Id(usuario.getId(), publicacion.getId())
                    .orElseGet(Resena::new);
            resena.setPublicacion(publicacion);
        }
        resena.setUsuario(usuario);
        resena.setCalificacion(request.calificacion());
        String comentario = request.comentario() == null ? "" : request.comentario().trim();
        resena.setComentario(comentario.isEmpty() ? null : comentario);
        resena.setFecha(LocalDateTime.now());
        return aRespuesta(resenaRepository.save(resena), usuario.getId());
    }

    @Transactional
    public void eliminar(Integer resenaId) {
        Usuario usuario = usuarioActual.obligatorio();
        Resena resena = resenaRepository.findById(resenaId)
                .orElseThrow(() -> new IllegalArgumentException("Resena no encontrada"));
        if (!resena.getUsuario().getId().equals(usuario.getId()) && !UsuarioActual.esAdministrador(usuario)) {
            throw new IllegalArgumentException("No puede eliminar esta resena");
        }
        resenaRepository.delete(resena);
    }

    private void validarObjetivo(Integer establecimientoId, Integer publicacionId) {
        if ((establecimientoId == null) == (publicacionId == null)) {
            throw new IllegalArgumentException(
                    "La resena debe referirse a un establecimiento o a una publicacion");
        }
    }

    /** Solo se muestra el nombre y la inicial del apellido del autor. */
    static String autorVisible(Usuario usuario) {
        String apellidos = usuario.getApellidos();
        if (apellidos == null || apellidos.isBlank()) {
            return usuario.getNombre();
        }
        return usuario.getNombre() + " " + Character.toUpperCase(apellidos.trim().charAt(0)) + ".";
    }

    private ResenaResponse aRespuesta(Resena resena, Integer usuarioId) {
        return new ResenaResponse(
                resena.getId(),
                autorVisible(resena.getUsuario()),
                resena.getCalificacion(),
                resena.getComentario(),
                resena.getFecha(),
                resena.getUsuario().getId().equals(usuarioId));
    }
}
