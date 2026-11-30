package com.ecomarket.api.entity;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PreferenciaUsuarioRepository
        extends JpaRepository<PreferenciaUsuario, PreferenciaUsuarioId> {
    List<PreferenciaUsuario> findByUsuarioId(Integer usuarioId);


    void deleteByUsuarioId(Integer usuarioId);
}
