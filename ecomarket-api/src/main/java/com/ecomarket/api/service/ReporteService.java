package com.ecomarket.api.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.ReporteRequest;
import com.ecomarket.api.dto.ReporteResponse;
import com.ecomarket.api.dto.RevisionReporteRequest;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.Reporte;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.PublicacionRepository;
import com.ecomarket.api.repository.ReporteRepository;
import com.ecomarket.api.repository.UsuarioRepository;

@Service
public class ReporteService {

    private final ReporteRepository reporteRepository;
    private final PublicacionRepository publicacionRepository;
    private final UsuarioRepository usuarioRepository;

    public ReporteService(
            ReporteRepository reporteRepository,
            PublicacionRepository publicacionRepository,
            UsuarioRepository usuarioRepository
    ) {
        this.reporteRepository = reporteRepository;
        this.publicacionRepository = publicacionRepository;
        this.usuarioRepository = usuarioRepository;
    }

    @Transactional
    public void registrar(ReporteRequest request) {
        Publicacion publicacion = publicacionRepository.findById(request.publicacionId())
                .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
        if (!List.of(
                "alergenos",
                "ingredientes",
                "etiqueta",
                "imagen",
                "descripcion",
                "otro"
        ).contains(request.motivo())) {
            throw new IllegalArgumentException("Motivo de reporte invalido");
        }

        Reporte reporte = new Reporte();
        reporte.setPublicacion(publicacion);
        reporte.setUsuario(usuarioAutenticadoOpcional());
        reporte.setMotivo(request.motivo());
        reporte.setDescripcion(request.descripcion());
        reporte.setEstado("abierto");
        reporteRepository.save(reporte);
    }

    @Transactional(readOnly = true)
    public List<ReporteResponse> listar() {
        validarAdministrador();
        return reporteRepository.findAllByOrderByFechaReporteDesc()
                .stream().map(this::aRespuesta).toList();
    }

    @Transactional
    public ReporteResponse revisar(Integer id, RevisionReporteRequest request) {
        Usuario administrador = validarAdministrador();
        Reporte reporte = reporteRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Reporte no encontrado"));

        reporte.setAdministrador(administrador);
        reporte.setEstado(request.estado());
        reporte.setAccion(request.accion());
        reporte.setComentarioAdministrador(request.comentario());
        reporte.setFechaRevision(LocalDateTime.now());

        if ("ocultar".equals(request.accion())) {
            reporte.getPublicacion().setEstado("oculta");
        }
        return aRespuesta(reporteRepository.save(reporte));
    }

    private ReporteResponse aRespuesta(Reporte reporte) {
        return new ReporteResponse(
                reporte.getId(),
                reporte.getPublicacion().getId(),
                reporte.getPublicacion().getNombre(),
                reporte.getPublicacion().getEstablecimiento().getNombre(),
                reporte.getMotivo(),
                reporte.getDescripcion(),
                reporte.getEstado(),
                reporte.getAccion(),
                reporte.getComentarioAdministrador(),
                reporte.getFechaReporte()
        );
    }

    private Usuario usuarioAutenticadoOpcional() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            return null;
        }
        return usuarioRepository.findById(
                Integer.valueOf(authentication.getPrincipal().toString())
        ).orElse(null);
    }

    private Usuario validarAdministrador() {
        Usuario usuario = usuarioAutenticadoOpcional();
        if (usuario == null || !"administrador".equals(usuario.getRol())) {
            throw new IllegalArgumentException("Solo un administrador puede administrar reportes");
        }
        return usuario;
    }
}
