package com.ecomarket.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Establecimiento;

@Repository
public interface EstablecimientoRepository extends JpaRepository<Establecimiento, Integer> {

    List<Establecimiento> findByEstadoAndDistritoIgnoreCaseOrderByNombreAsc(
            String estado,
            String distrito
    );

    List<Establecimiento> findByEstadoOrderByNombreAsc(String estado);

    List<Establecimiento> findByPropietarioIdOrderByNombreAsc(Integer propietarioId);
}
