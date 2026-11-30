package com.ecomarket.api.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.EstablecimientoResponse;
import com.ecomarket.api.dto.EventoVistaRequest;
import com.ecomarket.api.entity.Establecimiento;
import com.ecomarket.api.entity.EventoVista;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.EstablecimientoRepository;
import com.ecomarket.api.repository.EventoVistaRepository;
import com.ecomarket.api.repository.PublicacionRepository;
import com.ecomarket.api.repository.UsuarioRepository;

@Service
public class MapaEstadisticasService {

    private final EstablecimientoRepository establecimientoRepository;
    private final PublicacionRepository publicacionRepository;
    private final EventoVistaRepository eventoVistaRepository;
    private final UsuarioRepository usuarioRepository;
    private final EstablecimientoMapper mapper;

    public MapaEstadisticasService(
            EstablecimientoRepository establecimientoRepository,
            PublicacionRepository publicacionRepository,
            EventoVistaRepository eventoVistaRepository,
            UsuarioRepository usuarioRepository,
            EstablecimientoMapper mapper
    ) {
        this.establecimientoRepository = establecimientoRepository;
        this.publicacionRepository = publicacionRepository;
        this.eventoVistaRepository = eventoVistaRepository;
        this.usuarioRepository = usuarioRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<EstablecimientoResponse> cercanos(
            BigDecimal latitud,
            BigDecimal longitud,
            double radioKm,
            String distrito
    ) {
        if (latitud == null && longitud == null) {
            if (distrito == null || distrito.isBlank()) {
                throw new IllegalArgumentException("Proporcione coordenadas o distrito");
            }
            return mapper.respuestas(establecimientoRepository
                    .findByEstadoAndDistritoIgnoreCaseOrderByNombreAsc("activo", distrito));
        }
        if (latitud == null || longitud == null) {
            throw new IllegalArgumentException("La latitud y longitud deben proporcionarse juntas");
        }
        if (radioKm <= 0) {
            throw new IllegalArgumentException("El radio debe ser mayor que cero");
        }

        List<Establecimiento> resultados = establecimientoRepository.findByEstadoOrderByNombreAsc("activo")
                .stream()
                .filter(establecimiento ->
                        establecimiento.getLatitud() != null
                                && establecimiento.getLongitud() != null
                                && distanciaKm(
                                        latitud.doubleValue(),
                                        longitud.doubleValue(),
                                        establecimiento.getLatitud().doubleValue(),
                                        establecimiento.getLongitud().doubleValue()
                                ) <= radioKm)
                .toList();
        return mapper.respuestas(resultados);
    }

    @Transactional
    public void registrarVista(EventoVistaRequest request) {
        if ((request.establecimientoId() == null) == (request.publicacionId() == null)) {
            throw new IllegalArgumentException(
                    "La vista debe pertenecer a un establecimiento o a una publicacion"
            );
        }

        EventoVista evento = new EventoVista();
        Usuario usuario = usuarioOpcional();
        evento.setUsuario(usuario);
        evento.setOrigen(request.origen());

        if (request.establecimientoId() != null) {
            Establecimiento establecimiento =
                    establecimientoRepository.findById(request.establecimientoId())
                            .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
            evento.setEstablecimiento(establecimiento);
        } else {
            Publicacion publicacion =
                    publicacionRepository.findById(request.publicacionId())
                            .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
            evento.setPublicacion(publicacion);
        }
        eventoVistaRepository.save(evento);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> estadisticas(Integer establecimientoId, Integer publicacionId) {
        Map<String, Object> resultado = new LinkedHashMap<>();
        resultado.put(
                "visitasUltimos30Dias",
                eventoVistaRepository.countByFechaGreaterThanEqual(
                        LocalDateTime.now().minusDays(30)
                )
        );
        if (establecimientoId != null) {
            resultado.put(
                    "visitasEstablecimiento",
                    eventoVistaRepository.countByEstablecimientoId(establecimientoId)
            );
        }
        if (publicacionId != null) {
            resultado.put(
                    "visitasPublicacion",
                    eventoVistaRepository.countByPublicacionId(publicacionId)
            );
        }
        resultado.put("visitasPorOrigen", eventoVistaRepository.contarPorOrigen()
                .stream()
                .collect(LinkedHashMap::new,
                        (mapa, fila) -> mapa.put(
                                fila[0] == null ? "sin_origen" : fila[0].toString(),
                                fila[1]
                        ),
                        LinkedHashMap::putAll));
        return resultado;
    }

    private Usuario usuarioOpcional() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            return null;
        }
        return usuarioRepository.findById(Integer.valueOf(authentication.getPrincipal().toString()))
                .orElse(null);
    }

    private double distanciaKm(
            double latitud1,
            double longitud1,
            double latitud2,
            double longitud2
    ) {
        double radioTierraKm = 6371.0;
        double dLat = Math.toRadians(latitud2 - latitud1);
        double dLon = Math.toRadians(longitud2 - longitud1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(latitud1))
                * Math.cos(Math.toRadians(latitud2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return radioTierraKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
