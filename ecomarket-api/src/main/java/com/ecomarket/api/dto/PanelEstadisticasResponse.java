package com.ecomarket.api.dto;

import java.util.List;
import java.util.Map;

/** Datos para los graficos de negocio y administracion. */
public record PanelEstadisticasResponse(
        int dias,
        long totalVisitas,
        List<SerieDia> visitasPorDia,
        List<RankingItem> publicacionesMasVistas,
        List<RankingItem> establecimientosMasVistos,
        Map<String, Long> visitasPorOrigen,
        Map<String, Long> usuariosPorRol
) {
}
