package com.ecomarket.api.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.Alergeno;

@Repository
public interface AlergenoRepository extends JpaRepository<Alergeno, Integer> {
}
