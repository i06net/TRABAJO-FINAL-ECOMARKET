package com.ecomarket.api.dto;

import jakarta.validation.constraints.Pattern;

public record EventoVistaRequest(
        Integer establecimientoId,
        Integer publicacionId,
        @Pattern(regexp = "busqueda|mapa|recomendado|directo") String origen
) {}
