package com.ecomarket.api.service;

import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.ActualizarPerfilRequest;
import com.ecomarket.api.dto.CambioContrasenaRequest;
import com.ecomarket.api.dto.OpcionResponse;
import com.ecomarket.api.dto.PerfilResponse;
import com.ecomarket.api.dto.PreferenciasRequest;
import com.ecomarket.api.dto.RestriccionRequest;
import com.ecomarket.api.dto.RestriccionResponse;
import com.ecomarket.api.dto.RestriccionesRequest;
import com.ecomarket.api.entity.Alergeno;
import com.ecomarket.api.entity.Etiqueta;
import com.ecomarket.api.entity.PreferenciaUsuario;
import com.ecomarket.api.entity.PreferenciaUsuarioRepository;
import com.ecomarket.api.entity.RestriccionUsuario;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.AlergenoRepository;
import com.ecomarket.api.repository.EtiquetaRepository;
import com.ecomarket.api.repository.RestriccionUsuarioRepository;

/** Perfil del usuario autenticado: datos, contrasena, foto, restricciones y preferencias. */
@Service
public class PerfilService {

    /** Solo imagenes en base64; se rechaza SVG porque puede contener scripts. */
    static final Pattern FOTO_VALIDA =
            Pattern.compile("^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$");

    private final UsuarioActual usuarioActual;
    private final RestriccionUsuarioRepository restriccionRepository;
    private final PreferenciaUsuarioRepository preferenciaRepository;
    private final AlergenoRepository alergenoRepository;
    private final EtiquetaRepository etiquetaRepository;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public PerfilService(
            UsuarioActual usuarioActual,
            RestriccionUsuarioRepository restriccionRepository,
            PreferenciaUsuarioRepository preferenciaRepository,
            AlergenoRepository alergenoRepository,
            EtiquetaRepository etiquetaRepository
    ) {
        this.usuarioActual = usuarioActual;
        this.restriccionRepository = restriccionRepository;
        this.preferenciaRepository = preferenciaRepository;
        this.alergenoRepository = alergenoRepository;
        this.etiquetaRepository = etiquetaRepository;
    }

    @Transactional(readOnly = true)
    public PerfilResponse obtener() {
        return aRespuesta(usuarioActual.obligatorio());
    }

    @Transactional
    public PerfilResponse actualizar(ActualizarPerfilRequest request) {
        Usuario usuario = usuarioActual.obligatorio();
        usuario.setNombre(request.nombre().trim());
        String apellidos = request.apellidos() == null ? "" : request.apellidos().trim();
        usuario.setApellidos(apellidos.isEmpty() ? null : apellidos);
        return aRespuesta(usuario);
    }

    @Transactional
    public void cambiarContrasena(CambioContrasenaRequest request) {
        Usuario usuario = usuarioActual.obligatorio();
        if (!passwordEncoder.matches(request.actual(), usuario.getContrasenaHash())) {
            throw new IllegalArgumentException("La contrasena actual no es correcta");
        }
        if (request.actual().equals(request.nueva())) {
            throw new IllegalArgumentException("La nueva contrasena debe ser distinta de la actual");
        }
        usuario.setContrasenaHash(passwordEncoder.encode(request.nueva()));
    }

    @Transactional
    public PerfilResponse guardarFoto(String foto) {
        if (foto == null || !FOTO_VALIDA.matcher(foto).matches()) {
            throw new IllegalArgumentException("La foto debe ser una imagen JPG, PNG o WebP");
        }
        Usuario usuario = usuarioActual.obligatorio();
        usuario.setFotoPerfil(foto);
        return aRespuesta(usuario);
    }

    @Transactional
    public PerfilResponse quitarFoto() {
        Usuario usuario = usuarioActual.obligatorio();
        usuario.setFotoPerfil(null);
        return aRespuesta(usuario);
    }

    @Transactional(readOnly = true)
    public List<RestriccionResponse> restricciones() {
        return restriccionRepository.findByUsuarioId(usuarioActual.obligatorio().getId())
                .stream()
                .map(r -> new RestriccionResponse(r.getAlergeno().getId(), r.getAlergeno().getNombre(), r.getTipo()))
                .sorted(Comparator.comparing(RestriccionResponse::nombre))
                .toList();
    }

    /** Reemplaza todas las restricciones del usuario por la lista recibida. */
    @Transactional
    public List<RestriccionResponse> guardarRestricciones(RestriccionesRequest request) {
        Usuario usuario = usuarioActual.obligatorio();
        List<RestriccionRequest> nuevas = request.restricciones();
        if (nuevas.stream().map(RestriccionRequest::alergenoId).distinct().count() != nuevas.size()) {
            throw new IllegalArgumentException("Cada alergeno solo puede aparecer una vez");
        }
        restriccionRepository.deleteByUsuarioId(usuario.getId());
        restriccionRepository.flush();
        for (RestriccionRequest item : nuevas) {
            Alergeno alergeno = alergenoRepository.findById(item.alergenoId())
                    .orElseThrow(() -> new IllegalArgumentException("Alergeno no encontrado"));
            RestriccionUsuario restriccion = new RestriccionUsuario();
            restriccion.setUsuario(usuario);
            restriccion.setAlergeno(alergeno);
            restriccion.setTipo(item.tipo() == null ? "alergia" : item.tipo());
            restriccionRepository.save(restriccion);
        }
        return restricciones();
    }

    @Transactional(readOnly = true)
    public List<OpcionResponse> preferencias() {
        return preferenciaRepository.findByUsuarioId(usuarioActual.obligatorio().getId())
                .stream()
                .map(p -> new OpcionResponse(p.getEtiqueta().getId(), p.getEtiqueta().getNombre()))
                .sorted(Comparator.comparing(OpcionResponse::nombre))
                .toList();
    }

    /** Reemplaza las etiquetas preferidas del usuario (por ejemplo Vegano, Alto en proteinas). */
    @Transactional
    public List<OpcionResponse> guardarPreferencias(PreferenciasRequest request) {
        Usuario usuario = usuarioActual.obligatorio();
        List<Integer> ids = request.etiquetaIds().stream().distinct().toList();
        preferenciaRepository.deleteByUsuarioId(usuario.getId());
        preferenciaRepository.flush();
        for (Integer id : ids) {
            Etiqueta etiqueta = etiquetaRepository.findById(id)
                    .filter(Etiqueta::isActiva)
                    .orElseThrow(() -> new IllegalArgumentException("Etiqueta no encontrada"));
            PreferenciaUsuario preferencia = new PreferenciaUsuario();
            preferencia.setUsuario(usuario);
            preferencia.setEtiqueta(etiqueta);
            preferenciaRepository.save(preferencia);
        }
        return preferencias();
    }

    private PerfilResponse aRespuesta(Usuario usuario) {
        return new PerfilResponse(
                usuario.getId(),
                usuario.getNombre(),
                usuario.getApellidos(),
                usuario.getCorreo(),
                usuario.getRol(),
                usuario.getEstado(),
                usuario.getFotoPerfil());
    }
}
