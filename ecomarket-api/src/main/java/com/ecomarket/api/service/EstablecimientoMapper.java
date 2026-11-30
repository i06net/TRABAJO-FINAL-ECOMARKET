package com.ecomarket.api.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.ecomarket.api.dto.EstablecimientoResponse;
import com.ecomarket.api.dto.HorarioResponse;
import com.ecomarket.api.dto.ResumenResenas;
import com.ecomarket.api.entity.Establecimiento;
import com.ecomarket.api.entity.Horario;
import com.ecomarket.api.entity.Imagen;
import com.ecomarket.api.repository.HorarioRepository;
import com.ecomarket.api.repository.ImagenRepository;
import com.ecomarket.api.repository.ResenaRepository;

/** Convierte establecimientos en respuestas con imagenes, horarios y calificaciones en lote. */
@Component
public class EstablecimientoMapper {

    private final ImagenRepository imagenRepository;
    private final HorarioRepository horarioRepository;
    private final ResenaRepository resenaRepository;
    private final Clock reloj;

    public EstablecimientoMapper(
            ImagenRepository imagenRepository,
            HorarioRepository horarioRepository,
            ResenaRepository resenaRepository,
            Clock reloj
    ) {
        this.imagenRepository = imagenRepository;
        this.horarioRepository = horarioRepository;
        this.resenaRepository = resenaRepository;
        this.reloj = reloj;
    }

    /** Listados: solo la imagen principal de cada establecimiento. */
    public List<EstablecimientoResponse> respuestas(List<Establecimiento> establecimientos) {
        if (establecimientos.isEmpty()) {
            return List.of();
        }
        List<Integer> ids = establecimientos.stream().map(Establecimiento::getId).toList();
        Map<Integer, List<String>> imagenes = imagenRepository
                .findByEstablecimiento_IdInAndPrincipalTrue(ids)
                .stream()
                .collect(Collectors.groupingBy(
                        imagen -> imagen.getEstablecimiento().getId(),
                        Collectors.mapping(Imagen::getUrl, Collectors.toList())
                ));
        Map<Integer, List<Horario>> horarios = horariosPorEstablecimiento(ids);
        Map<Integer, ResumenResenas> resenas = resumenes(resenaRepository.resumenPorEstablecimiento(ids));
        return establecimientos.stream()
                .map(item -> aRespuesta(
                        item,
                        imagenes.getOrDefault(item.getId(), List.of()),
                        horarios.getOrDefault(item.getId(), List.of()),
                        resenas.getOrDefault(item.getId(), ResumenResenas.VACIO)))
                .toList();
    }

    /** Detalle: todas las imagenes en orden. */
    public EstablecimientoResponse respuesta(Establecimiento establecimiento) {
        List<Integer> ids = List.of(establecimiento.getId());
        List<String> imagenes = imagenRepository.findByEstablecimiento_IdOrderByIdAsc(establecimiento.getId())
                .stream().map(Imagen::getUrl).toList();
        return aRespuesta(
                establecimiento,
                imagenes,
                horariosPorEstablecimiento(ids).getOrDefault(establecimiento.getId(), List.of()),
                resumenes(resenaRepository.resumenPorEstablecimiento(ids))
                        .getOrDefault(establecimiento.getId(), ResumenResenas.VACIO));
    }

    public static Map<Integer, ResumenResenas> resumenes(List<Object[]> filas) {
        Map<Integer, ResumenResenas> resultado = new HashMap<>();
        for (Object[] fila : filas) {
            BigDecimal promedio = BigDecimal.valueOf(((Number) fila[1]).doubleValue())
                    .setScale(1, RoundingMode.HALF_UP);
            resultado.put((Integer) fila[0], new ResumenResenas(promedio, ((Number) fila[2]).longValue()));
        }
        return resultado;
    }

    private Map<Integer, List<Horario>> horariosPorEstablecimiento(List<Integer> ids) {
        return horarioRepository.findByEstablecimiento_IdInOrderByDiaSemanaAsc(ids)
                .stream()
                .collect(Collectors.groupingBy(horario -> horario.getEstablecimiento().getId()));
    }

    private EstablecimientoResponse aRespuesta(
            Establecimiento establecimiento,
            List<String> imagenes,
            List<Horario> horarios,
            ResumenResenas resenas
    ) {
        return new EstablecimientoResponse(
                establecimiento.getId(),
                establecimiento.getPropietario().getId(),
                establecimiento.getCategoria().getId(),
                establecimiento.getCategoria().getNombre(),
                establecimiento.getTipo(),
                establecimiento.getNombre(),
                establecimiento.getDescripcion(),
                establecimiento.getDireccion(),
                establecimiento.getDistrito(),
                establecimiento.getLatitud(),
                establecimiento.getLongitud(),
                establecimiento.getTelefono(),
                establecimiento.getCorreoContacto(),
                establecimiento.getRangoPrecio(),
                establecimiento.getEstado(),
                establecimiento.getFechaRegistro(),
                imagenes,
                horarios.stream()
                        .map(horario -> new HorarioResponse(
                                horario.getDiaSemana(),
                                horario.getHoraApertura(),
                                horario.getHoraCierre()))
                        .toList(),
                HorarioReglas.abiertoAhora(horarios, LocalDateTime.now(reloj)),
                resenas.promedio(),
                resenas.total()
        );
    }
}
