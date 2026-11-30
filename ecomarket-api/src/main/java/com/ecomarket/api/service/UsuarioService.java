package com.ecomarket.api.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.config.JwtService;
import com.ecomarket.api.dto.LoginRequest;
import com.ecomarket.api.dto.LoginResponse;
import com.ecomarket.api.dto.NuevaContrasenaRequest;
import com.ecomarket.api.dto.RecuperacionRequest;
import com.ecomarket.api.dto.RegistroUsuarioRequest;
import com.ecomarket.api.dto.UsuarioResponse;
import com.ecomarket.api.entity.TokenAcceso;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.TokenAccesoRepository;
import com.ecomarket.api.repository.UsuarioRepository;

@Service
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final TokenAccesoRepository tokenRepository;
    private final JwtService jwtService;
    private final CorreoService correoService;
    private final String frontendUrl;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final SecureRandom secureRandom = new SecureRandom();
    private static final long MINUTOS_RECUPERACION = 30;

    public UsuarioService(
            UsuarioRepository usuarioRepository,
            TokenAccesoRepository tokenRepository,
            JwtService jwtService,
            CorreoService correoService,
            @Value("${app.frontend-url}") String frontendUrl
    ) {
        this.usuarioRepository = usuarioRepository;
        this.tokenRepository = tokenRepository;
        this.jwtService = jwtService;
        this.correoService = correoService;
        this.frontendUrl = frontendUrl.replaceAll("/+$", "");
    }

    @Transactional
    public UsuarioResponse registrar(RegistroUsuarioRequest request) {
        if (usuarioRepository.existsByCorreoIgnoreCase(request.correo().trim())) {
            throw new IllegalArgumentException("Ya existe un usuario con ese correo");
        }

        Usuario usuario = new Usuario();
        usuario.setNombre(request.nombre().trim());
        usuario.setApellidos(request.apellidos() == null ? null : request.apellidos().trim());
        usuario.setCorreo(request.correo().trim().toLowerCase());
        usuario.setContrasenaHash(passwordEncoder.encode(request.contrasena()));
        usuario.setRol(request.rol());
        usuario.setEstado("activo");

        usuario = usuarioRepository.save(usuario);
        crearToken(usuario, "verificacion", 60);

        return aRespuesta(usuario);
    }

    @Transactional(readOnly = true)
    public LoginResponse iniciarSesion(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(request.correo().trim())
                .orElseThrow(() -> new IllegalArgumentException("Correo o contrasena incorrectos"));

        if (!passwordEncoder.matches(request.contrasena(), usuario.getContrasenaHash())) {
            throw new IllegalArgumentException("Correo o contrasena incorrectos");
        }
        if (!"activo".equals(usuario.getEstado()) && !"pendiente".equals(usuario.getEstado())) {
            throw new IllegalArgumentException("La cuenta no esta activa");
        }

        return new LoginResponse(jwtService.generar(usuario), aRespuesta(usuario));
    }

    @Transactional
    public void verificarCorreo(String token) {
        TokenAcceso registro = buscarTokenActivo(token, "verificacion");
        if (registro.getFechaExpiracion().isBefore(LocalDateTime.now())) {
            registro.setUsado(true);
            throw new IllegalArgumentException("El token de verificacion ha expirado");
        }

        Usuario usuario = registro.getUsuario();
        usuario.setEstado("activo");
        registro.setUsado(true);
    }

    @Transactional
    public void solicitarRecuperacion(RecuperacionRequest request) {
        usuarioRepository.findByCorreoIgnoreCase(request.correo().trim())
                .filter(usuario -> !"suspendido".equals(usuario.getEstado()))
                .ifPresent(usuario -> {
                    // Un enlace nuevo invalida los anteriores que no se usaron.
                    tokenRepository.findByUsuario_IdAndTipoAndUsadoFalse(usuario.getId(), "recuperacion")
                            .forEach(anterior -> anterior.setUsado(true));
                    String token = crearToken(usuario, "recuperacion", MINUTOS_RECUPERACION);
                    correoService.enviar(
                            usuario.getCorreo(),
                            "Restablece tu contrasena de EcoMarket",
                            mensajeRecuperacion(usuario, token));
                });
    }

    private String mensajeRecuperacion(Usuario usuario, String token) {
        String enlace = frontendUrl + "/restablecer?token=" + token;
        return "Hola, " + usuario.getNombre() + ".\n\n"
                + "Recibimos una solicitud para restablecer la contrasena de tu cuenta de EcoMarket.\n"
                + "Abre este enlace para elegir una nueva contrasena (vence en "
                + MINUTOS_RECUPERACION + " minutos y solo funciona una vez):\n\n"
                + enlace + "\n\n"
                + "Si no fuiste tu, ignora este correo: tu contrasena actual sigue funcionando.\n\n"
                + "Equipo EcoMarket";
    }

    @Transactional
    public void restablecerContrasena(NuevaContrasenaRequest request) {
        TokenAcceso registro = buscarTokenActivo(request.token(), "recuperacion");
        if (registro.getFechaExpiracion().isBefore(LocalDateTime.now())) {
            registro.setUsado(true);
            throw new IllegalArgumentException("El token de recuperacion ha expirado");
        }

        Usuario usuario = registro.getUsuario();
        usuario.setContrasenaHash(passwordEncoder.encode(request.contrasena()));
        usuario.setEstado("activo");
        registro.setUsado(true);
    }

    private TokenAcceso buscarTokenActivo(String token, String tipo) {
        return tokenRepository.findByTokenHashAndTipoAndUsadoFalse(
                        sha256(token),
                        tipo
                )
                .orElseThrow(() -> new IllegalArgumentException("Token invalido"));
    }

    private String crearToken(Usuario usuario, String tipo, long minutosExpiracion) {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        TokenAcceso registro = new TokenAcceso();
        registro.setUsuario(usuario);
        registro.setTokenHash(sha256(token));
        registro.setTipo(tipo);
        registro.setFechaExpiracion(LocalDateTime.now().plusMinutes(minutosExpiracion));
        registro.setUsado(false);
        tokenRepository.save(registro);

        // Solo se guarda el hash; el token real viaja unicamente en el correo.
        return token;
    }

    private String sha256(String valor) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(valor.getBytes(StandardCharsets.UTF_8));
            StringBuilder resultado = new StringBuilder();
            for (byte b : hash) {
                resultado.append(String.format("%02x", b));
            }
            return resultado.toString();
        } catch (Exception exception) {
            throw new IllegalStateException("No se pudo proteger el token", exception);
        }
    }

    private UsuarioResponse aRespuesta(Usuario usuario) {
        return new UsuarioResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getApellidos(),
                usuario.getCorreo(),
                usuario.getRol(),
                usuario.getEstado()
        );
    }
}
