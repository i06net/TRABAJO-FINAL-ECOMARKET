package com.ecomarket.api.dto;

import java.time.LocalDateTime;

public record ReporteResponse(
        Integer id,
        Integer publicacionId,
        String publicacionNombre,
        String establecimientoNombre,
        String motivo,
        String descripcion,
        String estado,
        String accion,
        String comentarioAdministrador,
        LocalDateTime fechaReporte
) {}
