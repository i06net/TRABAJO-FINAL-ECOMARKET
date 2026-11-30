package com.ecomarket.api.service;

import java.sql.Date;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.PanelEstadisticasResponse;
import com.ecomarket.api.dto.RankingItem;
import com.ecomarket.api.dto.SerieDia;
import com.ecomarket.api.entity.Establecimiento;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.EstablecimientoRepository;
import com.ecomarket.api.repository.EventoVistaRepository;
import com.ecomarket.api.repository.UsuarioRepository;

/** Series y rankings de visitas para los graficos de negocios y administracion. */
@Service
public class PanelEstadisticasService {

    static final List<Integer> PERIODOS = List.of(7, 30, 90);
    private static final int TOP = 5;

    private final EventoVistaRepository eventoVistaRepository;
    private final EstablecimientoRepository establecimientoRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioActual usuarioActual;
    private final Clock reloj;

    public PanelEstadisticasService(
            EventoVistaRepository eventoVistaRepository,
            EstablecimientoRepository establecimientoRepository,
            UsuarioRepository usuarioRepository,
            UsuarioActual usuarioActual,
            Clock reloj
    ) {
        this.eventoVistaRepository = eventoVistaRepository;
        this.establecimientoRepository = establecimientoRepository;
        this.usuarioRepository = usuarioRepository;
        this.usuarioActual = usuarioActual;
        this.reloj = reloj;
    }

    @Transactional(readOnly = true)
    public PanelEstadisticasResponse negocio(Integer establecimientoId, int dias) {
        validarPeriodo(dias);
        Usuario usuario = usuarioActual.obligatorio();
        Establecimiento establecimiento = establecimientoRepository.findById(establecimientoId)
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
        if (!establecimiento.getPropietario().getId().equals(usuario.getId()) && !UsuarioActual.esAdministrador(usuario)) {
            throw new IllegalArgumentException("No tiene permisos sobre este establecimiento");
        }
        LocalDate hoy = LocalDate.now(reloj);
        LocalDateTime desde = hoy.minusDays(dias - 1L).atStartOfDay();
        List<SerieDia> serie = completarSerie(
                eventoVistaRepository.visitasPorDiaDeEstablecimiento(establecimientoId, desde), hoy, dias);
        return new PanelEstadisticasResponse(
                dias,
                serie.stream().mapToLong(SerieDia::visitas).sum(),
                serie,
                ranking(eventoVistaRepository.publicacionesMasVistasDe(establecimientoId, desde, TOP)),
                List.of(),
                origenes(eventoVistaRepository.contarPorOrigenDeEstablecimiento(establecimientoId, desde)),
                Map.of());
    }

    @Transactional(readOnly = true)
    public PanelEstadisticasResponse plataforma(int dias) {
        validarPeriodo(dias);
        Usuario usuario = usuarioActual.obligatorio();
        if (!UsuarioActual.esAdministrador(usuario)) {
            throw new IllegalArgumentException("Solo un administrador puede ver estas estadisticas");
        }
        LocalDate hoy = LocalDate.now(reloj);
        LocalDateTime desde = hoy.minusDays(dias - 1L).atStartOfDay();
        List<SerieDia> serie = completarSerie(eventoVistaRepository.visitasPorDia(desde), hoy, dias);
        Map<String, Long> origenes = origenes(eventoVistaRepository.contarPorOrigenDesde(desde));
        Map<String, Long> roles = new LinkedHashMap<>();
        usuarioRepository.contarPorRol().forEach(fila ->
                roles.put(fila[0].toString(), ((Number) fila[1]).longValue()));
        return new PanelEstadisticasResponse(
                dias,
                serie.stream().mapToLong(SerieDia::visitas).sum(),
                serie,
                ranking(eventoVistaRepository.publicacionesMasVistas(desde, TOP)),
                ranking(eventoVistaRepository.establecimientosMasVistos(desde, TOP)),
                origenes,
                roles);
    }

    private static void validarPeriodo(int dias) {
        if (!PERIODOS.contains(dias)) {
            throw new IllegalArgumentException("El periodo debe ser de 7, 30 o 90 dias");
        }
    }

    /** Agrega los dias sin visitas con valor 0 para que la serie sea continua. */
    static List<SerieDia> completarSerie(List<Object[]> filas, LocalDate hoy, int dias) {
        Map<LocalDate, Long> porFecha = new HashMap<>();
        for (Object[] fila : filas) {
            LocalDate fecha = fila[0] instanceof Date fechaSql ? fechaSql.toLocalDate() : (LocalDate) fila[0];
            porFecha.put(fecha, ((Number) fila[1]).longValue());
        }
        List<SerieDia> serie = new ArrayList<>(dias);
        for (int i = dias - 1; i >= 0; i--) {
            LocalDate fecha = hoy.minusDays(i);
            serie.add(new SerieDia(fecha, porFecha.getOrDefault(fecha, 0L)));
        }
        return serie;
    }

    private static List<RankingItem> ranking(List<Object[]> filas) {
        return filas.stream()
                .map(fila -> new RankingItem(((Number) fila[0]).intValue(), fila[1].toString(), ((Number) fila[2]).longValue()))
                .toList();
    }

    /** Filas [origen, total] a un mapa ordenado; las visitas sin origen se agrupan como "sin_origen". */
    private static Map<String, Long> origenes(List<Object[]> filas) {
        Map<String, Long> resultado = new LinkedHashMap<>();
        filas.forEach(fila -> resultado.merge(
                fila[0] == null ? "sin_origen" : fila[0].toString(), ((Number) fila[1]).longValue(), Long::sum));
        return resultado;
    }
}
