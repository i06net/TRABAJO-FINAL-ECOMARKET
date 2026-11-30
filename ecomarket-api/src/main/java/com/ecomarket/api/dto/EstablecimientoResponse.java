package com.ecomarket.api.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record EstablecimientoResponse(
        Integer id,
        Integer propietarioId,
        Integer categoriaId,
        String categoria,
        String tipo,
        String nombre,
        String descripcion,
        String direccion,
        String distrito,
        BigDecimal latitud,
        BigDecimal longitud,
        String telefono,
        String correoContacto,
        Short rangoPrecio,
        String estado,
        LocalDateTime fechaRegistro,
        List<String> imagenes,
        List<HorarioResponse> horarios,
        Boolean abiertoAhora,
        BigDecimal calificacionPromedio,
        long totalResenas
) {
}
