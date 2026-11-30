package com.ecomarket.api.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.PlanComida;

@Repository
public interface PlanComidaRepository extends JpaRepository<PlanComida, Integer> {

    Optional<PlanComida> findFirstByUsuario_IdOrderByFechaGeneracionDesc(Integer usuarioId);
}
