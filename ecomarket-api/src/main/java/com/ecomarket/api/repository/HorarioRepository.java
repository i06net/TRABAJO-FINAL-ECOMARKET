package com.ecomarket.api.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Horario;

@Repository
public interface HorarioRepository extends JpaRepository<Horario, Integer> {

    List<Horario> findByEstablecimientoIdOrderByDiaSemanaAsc(Integer establecimientoId);

    Optional<Horario> findByEstablecimientoIdAndDiaSemana(
            Integer establecimientoId,
            Short diaSemana
    );


    List<Horario> findByEstablecimiento_IdInOrderByDiaSemanaAsc(List<Integer> establecimientoIds);

    void deleteByEstablecimientoIdAndDiaSemana(Integer establecimientoId, Short diaSemana);
}
