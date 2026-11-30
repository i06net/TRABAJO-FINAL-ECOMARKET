package com.ecomarket.api.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.SolicitudEstablecimiento;

@Repository
public interface SolicitudEstablecimientoRepository
        extends JpaRepository<SolicitudEstablecimiento, Integer> {

    Optional<SolicitudEstablecimiento> findFirstByEstablecimientoIdOrderByFechaSolicitudDesc(
            Integer establecimientoId
    );
}
