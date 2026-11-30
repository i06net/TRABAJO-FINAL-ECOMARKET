package com.ecomarket.api.service;

import java.util.Collection;
import java.util.List;

import com.ecomarket.api.entity.PublicacionAlergeno;

/** Regla comun de compatibilidad entre una publicacion y las restricciones de un usuario. */
public final class Compatibilidad {

    private Compatibilidad() {
    }

    /**
     * Sin restricciones todo es compatible. Con restricciones, una publicacion sin alergenos
     * declarados no se presenta como compatible porque no hay informacion confirmada.
     */
    public static boolean compatible(List<PublicacionAlergeno> declaraciones, Collection<Integer> restringidos) {
        if (restringidos.isEmpty()) {
            return true;
        }
        if (declaraciones.isEmpty()) {
            return false;
        }
        return declaraciones.stream()
                .noneMatch(declaracion -> restringidos.contains(declaracion.getAlergeno().getId()));
    }
}
