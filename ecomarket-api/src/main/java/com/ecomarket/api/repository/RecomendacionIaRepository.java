package com.ecomarket.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.RecomendacionIa;

@Repository
public interface RecomendacionIaRepository
        extends JpaRepository<RecomendacionIa, Integer> {
    List<RecomendacionIa> findByUsuarioIdOrderByFechaGeneracionDesc(Integer usuarioId);
}
