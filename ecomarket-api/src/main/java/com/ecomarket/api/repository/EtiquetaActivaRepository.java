package com.ecomarket.api.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ecomarket.api.entity.Etiqueta;

public interface EtiquetaActivaRepository extends JpaRepository<Etiqueta, Integer> {
    List<Etiqueta> findByActivaTrue();
}
