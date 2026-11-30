package com.ecomarket.api.service;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import com.ecomarket.api.entity.Horario;

/** Reglas puras sobre horarios (dia_semana 1 = lunes ... 7 = domingo). */
public final class HorarioReglas {

    private HorarioReglas() {
    }

    /**
     * Devuelve null cuando el establecimiento no registro horarios: no se puede afirmar
     * que esta abierto ni cerrado.
     */
    public static Boolean abiertoAhora(List<Horario> horarios, LocalDateTime ahora) {
        if (horarios == null || horarios.isEmpty()) {
            return null;
        }
        int dia = ahora.getDayOfWeek().getValue();
        LocalTime hora = ahora.toLocalTime();
        return horarios.stream().anyMatch(horario ->
                horario.getDiaSemana() == dia
                        && !hora.isBefore(horario.getHoraApertura())
                        && hora.isBefore(horario.getHoraCierre()));
    }
}
