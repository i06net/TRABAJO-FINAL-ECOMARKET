package com.ecomarket.api.dto;

import java.math.BigDecimal;
import java.util.List;

public record PublicacionResponse(
        Integer id,
        Integer establecimientoId,
        Integer categoriaId,
        String categoria,
        String nombre,
        String descripcion,
        String ingredientes,
        String presentacion,
        BigDecimal precio,
        boolean disponible,
        String estado,
        String baseNutricional,
        BigDecimal calorias,
        BigDecimal proteinas,
        BigDecimal carbohidratos,
        BigDecimal azucares,
        BigDecimal grasas,
        BigDecimal fibra,
        BigDecimal sodio,
        List<String> imagenes,
        List<String> etiquetas,
        List<AlergenoDeclarado> alergenos,
        BigDecimal calificacionPromedio,
        long totalResenas
) {
}
