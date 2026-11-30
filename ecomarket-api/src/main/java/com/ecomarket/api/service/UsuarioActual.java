package com.ecomarket.api.service;

import java.util.Optional;

import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.UsuarioRepository;

/** Obtiene el usuario de la sesion JWT actual. */
@Component
public class UsuarioActual {

    private final UsuarioRepository usuarioRepository;

    public UsuarioActual(UsuarioRepository usuarioRepository) {
        this.usuarioRepository = usuarioRepository;
    }

    public Usuario obligatorio() {
        return opcional().orElseThrow(() -> new IllegalArgumentException("Se requiere autenticacion"));
    }

    public Optional<Usuario> opcional() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication instanceof AnonymousAuthenticationToken) {
            return Optional.empty();
        }
        try {
            return usuarioRepository.findById(Integer.valueOf(authentication.getPrincipal().toString()));
        } catch (NumberFormatException exception) {
            return Optional.empty();
        }
    }

    public static boolean esAdministrador(Usuario usuario) {
        return "administrador".equals(usuario.getRol());
    }
}
