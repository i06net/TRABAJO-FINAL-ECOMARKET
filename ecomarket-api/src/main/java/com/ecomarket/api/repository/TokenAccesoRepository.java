package com.ecomarket.api.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.ecomarket.api.entity.TokenAcceso;

@Repository
public interface TokenAccesoRepository extends JpaRepository<TokenAcceso, Integer> {

    Optional<TokenAcceso> findByTokenHashAndTipoAndUsadoFalse(
            String tokenHash,
            String tipo
    );


    java.util.List<TokenAcceso> findByUsuario_IdAndTipoAndUsadoFalse(Integer usuarioId, String tipo);
}
