package com.ecomarket.api.entity;

import java.io.Serializable;
import java.util.Objects;

public class PublicacionEtiquetaId implements Serializable {
    private Integer publicacion;
    private Integer etiqueta;

    public PublicacionEtiquetaId() {}

    @Override
    public boolean equals(Object objeto) {
        if (this == objeto) return true;
        if (!(objeto instanceof PublicacionEtiquetaId otro)) return false;
        return Objects.equals(publicacion, otro.publicacion)
                && Objects.equals(etiqueta, otro.etiqueta);
    }

    @Override
    public int hashCode() {
        return Objects.hash(publicacion, etiqueta);
    }
}
