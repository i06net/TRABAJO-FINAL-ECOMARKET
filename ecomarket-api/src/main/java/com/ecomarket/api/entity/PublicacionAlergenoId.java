package com.ecomarket.api.entity;

import java.io.Serializable;
import java.util.Objects;

public class PublicacionAlergenoId implements Serializable {
    private Integer publicacion;
    private Integer alergeno;

    public PublicacionAlergenoId() {}

    @Override
    public boolean equals(Object objeto) {
        if (this == objeto) return true;
        if (!(objeto instanceof PublicacionAlergenoId otro)) return false;
        return Objects.equals(publicacion, otro.publicacion)
                && Objects.equals(alergeno, otro.alergeno);
    }

    @Override
    public int hashCode() {
        return Objects.hash(publicacion, alergeno);
    }
}
