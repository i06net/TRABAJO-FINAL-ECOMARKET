package com.ecomarket.api.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecomarket.api.dto.LoginRequest;
import com.ecomarket.api.dto.LoginResponse;
import com.ecomarket.api.dto.NuevaContrasenaRequest;
import com.ecomarket.api.dto.RecuperacionRequest;
import com.ecomarket.api.dto.RegistroUsuarioRequest;
import com.ecomarket.api.dto.UsuarioResponse;
import com.ecomarket.api.service.UsuarioService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class UsuarioController {

    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @PostMapping("/registro")
    public ResponseEntity<UsuarioResponse> registrar(
            @Valid @RequestBody RegistroUsuarioRequest request
    ) {
        UsuarioResponse usuario = usuarioService.registrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(usuario);
    }

    @PostMapping("/login")
    public LoginResponse iniciarSesion(@Valid @RequestBody LoginRequest request) {
        return usuarioService.iniciarSesion(request);
    }

    @GetMapping("/verificar/{token}")
    public Map<String, String> verificar(@PathVariable String token) {
        usuarioService.verificarCorreo(token);
        return Map.of("mensaje", "Correo verificado correctamente");
    }

    @PostMapping("/recuperacion")
    public Map<String, String> solicitarRecuperacion(
            @Valid @RequestBody RecuperacionRequest request
    ) {
        usuarioService.solicitarRecuperacion(request);
        return Map.of(
                "mensaje",
                "Si el correo existe, se enviaran instrucciones de recuperacion"
        );
    }

    @PostMapping("/restablecer")
    public Map<String, String> restablecer(
            @Valid @RequestBody NuevaContrasenaRequest request
    ) {
        usuarioService.restablecerContrasena(request);
        return Map.of("mensaje", "Contrasena restablecida correctamente");
    }
}
