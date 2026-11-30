package com.ecomarket.api.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.RecomendacionResponse;
import com.ecomarket.api.dto.RevisionEtiquetaRequest;
import com.ecomarket.api.entity.PreferenciaUsuario;
import com.ecomarket.api.entity.PreferenciaUsuarioRepository;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.PublicacionAlergeno;
import com.ecomarket.api.entity.PublicacionEtiqueta;
import com.ecomarket.api.entity.RecomendacionIa;
import com.ecomarket.api.entity.RestriccionUsuario;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.EtiquetaActivaRepository;
import com.ecomarket.api.repository.PublicacionAlergenoRepository;
import com.ecomarket.api.repository.PublicacionEtiquetaRepository;
import com.ecomarket.api.repository.PublicacionRepository;
import com.ecomarket.api.repository.RecomendacionIaRepository;
import com.ecomarket.api.repository.RestriccionUsuarioRepository;
import com.ecomarket.api.repository.UsuarioRepository;

@Service
public class IaService {

    private final PublicacionRepository publicacionRepository;
    private final EtiquetaActivaRepository etiquetaRepository;
    private final PublicacionEtiquetaRepository publicacionEtiquetaRepository;
    private final RestriccionUsuarioRepository restriccionRepository;
    private final PublicacionAlergenoRepository publicacionAlergenoRepository;
    private final PreferenciaUsuarioRepository preferenciaRepository;
    private final RecomendacionIaRepository recomendacionRepository;
    private final UsuarioRepository usuarioRepository;
    private final ProveedorIa proveedorIa;

    public IaService(
            PublicacionRepository publicacionRepository,
            EtiquetaActivaRepository etiquetaRepository,
            PublicacionEtiquetaRepository publicacionEtiquetaRepository,
            RestriccionUsuarioRepository restriccionRepository,
            PublicacionAlergenoRepository publicacionAlergenoRepository,
            PreferenciaUsuarioRepository preferenciaRepository,
            RecomendacionIaRepository recomendacionRepository,
            UsuarioRepository usuarioRepository,
            ProveedorIa proveedorIa
    ) {
        this.publicacionRepository = publicacionRepository;
        this.etiquetaRepository = etiquetaRepository;
        this.publicacionEtiquetaRepository = publicacionEtiquetaRepository;
        this.restriccionRepository = restriccionRepository;
        this.publicacionAlergenoRepository = publicacionAlergenoRepository;
        this.preferenciaRepository = preferenciaRepository;
        this.recomendacionRepository = recomendacionRepository;
        this.usuarioRepository = usuarioRepository;
        this.proveedorIa = proveedorIa;
    }

    @Transactional
    public void generarSugerencias(Integer publicacionId) {
        Usuario usuario = usuarioAutenticado();
        Publicacion publicacion = publicacionRepository.findById(publicacionId)
                .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
        if (!publicacion.getEstablecimiento().getPropietario().getId().equals(usuario.getId())
                && !"administrador".equals(usuario.getRol())) {
            throw new IllegalArgumentException("No tiene permisos sobre esta publicacion");
        }

        String texto = (
                (publicacion.getNombre() == null ? "" : publicacion.getNombre()) + " "
                        + (publicacion.getDescripcion() == null ? "" : publicacion.getDescripcion()) + " "
                        + (publicacion.getIngredientes() == null ? "" : publicacion.getIngredientes())
        ).toLowerCase(Locale.ROOT);

        etiquetaRepository.findByActivaTrue().forEach(etiqueta -> {
            if (texto.contains(etiqueta.getNombre().toLowerCase(Locale.ROOT))) {
                PublicacionEtiqueta propuesta = new PublicacionEtiqueta();
                propuesta.setPublicacion(publicacion);
                propuesta.setEtiqueta(etiqueta);
                propuesta.setEstado("sugerida");
                propuesta.setOrigen("ia");
                publicacionEtiquetaRepository.save(propuesta);
            }
        });
    }

    @Transactional
    public void revisarSugerencia(
            Integer publicacionId,
            RevisionEtiquetaRequest request
    ) {
        Usuario usuario = usuarioAutenticado();
        Publicacion publicacion = publicacionRepository.findById(publicacionId)
                .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
        if (!publicacion.getEstablecimiento().getPropietario().getId().equals(usuario.getId())
                && !"administrador".equals(usuario.getRol())) {
            throw new IllegalArgumentException("No tiene permisos sobre esta publicacion");
        }

        var id = new com.ecomarket.api.entity.PublicacionEtiquetaId();
        // La entidad usa los objetos de relacion; se busca por clave compuesta mediante save actualizada.
        PublicacionEtiqueta propuesta = publicacionEtiquetaRepository.findAll().stream()
                .filter(relacion ->
                        relacion.getPublicacion().getId().equals(publicacionId)
                                && relacion.getEtiqueta().getId().equals(request.etiquetaId())
                                && "sugerida".equals(relacion.getEstado()))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Sugerencia no encontrada"));
        propuesta.setEstado(request.estado());
        publicacionEtiquetaRepository.save(propuesta);
    }

    @Transactional
    public List<RecomendacionResponse> recomendar() {
        Usuario usuario = usuarioAutenticado();
        List<Integer> idsRestringidos = restriccionRepository.findByUsuarioId(usuario.getId())
                .stream()
                .map(restriccion -> restriccion.getAlergeno().getId())
                .toList();
        List<Integer> preferencias = preferenciaRepository.findByUsuarioId(usuario.getId())
                .stream()
                .map(preferencia -> preferencia.getEtiqueta().getId())
                .toList();

        List<Publicacion> compatibles = publicacionRepository
                .findByEstadoAndDisponibleTrueOrderByNombreAsc("publicada")
                .stream()
                .filter(publicacion -> cumpleRestricciones(publicacion, idsRestringidos))
                .sorted(Comparator.comparing(Publicacion::getNombre))
                .limit(10)
                .toList();

        return compatibles.stream().map(publicacion -> {
            BigDecimal puntuacion = puntuacion(publicacion, preferencias);
            String motivo = explicarConProveedor(publicacion, motivoReglas(publicacion, preferencias));

            RecomendacionIa recomendacion = new RecomendacionIa();
            recomendacion.setUsuario(usuario);
            recomendacion.setPublicacion(publicacion);
            recomendacion.setMotivo(motivo);
            recomendacion.setPuntuacion(puntuacion);
            recomendacion = recomendacionRepository.save(recomendacion);
            return aRespuesta(recomendacion);
        }).toList();
    }

    @Transactional
    public RecomendacionResponse valorar(Integer recomendacionId, String valoracion) {
        if (!List.of("util", "no_util").contains(valoracion)) {
            throw new IllegalArgumentException("Valoracion invalida");
        }
        Usuario usuario = usuarioAutenticado();
        RecomendacionIa recomendacion = recomendacionRepository.findById(recomendacionId)
                .orElseThrow(() -> new IllegalArgumentException("Recomendacion no encontrada"));
        if (!recomendacion.getUsuario().getId().equals(usuario.getId())) {
            throw new IllegalArgumentException("No puede valorar esta recomendacion");
        }
        recomendacion.setValoracion(valoracion);
        return aRespuesta(recomendacionRepository.save(recomendacion));
    }

    private boolean cumpleRestricciones(Publicacion publicacion, List<Integer> idsRestringidos) {
        List<PublicacionAlergeno> declaraciones =
                publicacionAlergenoRepository.findByPublicacionId(publicacion.getId());
        if (idsRestringidos.isEmpty()) {
            return true;
        }
        if (declaraciones.isEmpty()) {
            return false;
        }
        return declaraciones.stream().noneMatch(declaracion ->
                idsRestringidos.contains(declaracion.getAlergeno().getId()));
    }

    private BigDecimal puntuacion(Publicacion publicacion, List<Integer> preferencias) {
        double base = 0.50;
        List<Integer> etiquetas = publicacionEtiquetaRepository.findAll().stream()
                .filter(relacion ->
                        relacion.getPublicacion().getId().equals(publicacion.getId())
                                && "confirmada".equals(relacion.getEstado()))
                .map(relacion -> relacion.getEtiqueta().getId())
                .toList();
        long coincidentes = etiquetas.stream().filter(preferencias::contains).count();
        return BigDecimal.valueOf(base + Math.min(coincidentes * 0.15, 0.49))
                .setScale(3, RoundingMode.HALF_UP);
    }

    private String motivoReglas(Publicacion publicacion, List<Integer> preferencias) {
        if (!preferencias.isEmpty()) {
            return "Coincide con una o varias preferencias registradas y supera el filtro de restricciones.";
        }
        return "Es una publicacion publicada y disponible que supera el filtro de restricciones.";
    }

    private String explicarConProveedor(Publicacion publicacion, String motivoReglas) {
        // Si falla el proveedor, la recomendacion conserva el resultado basado en reglas.
        return proveedorIa.completar(
                        "Explica una recomendacion en una frase breve. No certifices seguridad alimentaria.",
                        "Publicacion: " + publicacion.getNombre() + ". Motivo confirmado por reglas: " + motivoReglas,
                        120)
                .filter(texto -> !texto.isBlank())
                .orElse(motivoReglas);
    }

    private RecomendacionResponse aRespuesta(RecomendacionIa recomendacion) {
        return new RecomendacionResponse(
                recomendacion.getId(),
                recomendacion.getPublicacion() == null ? null : recomendacion.getPublicacion().getId(),
                recomendacion.getEstablecimiento() == null ? null : recomendacion.getEstablecimiento().getId(),
                recomendacion.getMotivo(),
                recomendacion.getPuntuacion(),
                recomendacion.getValoracion(),
                recomendacion.getFechaGeneracion()
        );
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
}
