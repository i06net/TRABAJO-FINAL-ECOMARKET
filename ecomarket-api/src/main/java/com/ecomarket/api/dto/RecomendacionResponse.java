package com.ecomarket.api.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RecomendacionResponse(
        Integer id,
        Integer publicacionId,
        Integer establecimientoId,
        String motivo,
        BigDecimal puntuacion,
        String valoracion,
        LocalDateTime fechaGeneracion
) {}
