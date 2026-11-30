package com.ecomarket.api.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record FavoritoResponse(
        Integer id,
        LocalDateTime fechaGuardado,
        Integer publicacionId,
        String publicacionNombre,
        String publicacionCategoria,
        BigDecimal precio,
        Integer establecimientoId,
        String establecimientoNombre,
        String establecimientoTipo,
        String establecimientoCategoria,
        String establecimientoDireccion
) {}
