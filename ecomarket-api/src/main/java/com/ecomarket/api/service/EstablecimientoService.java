package com.ecomarket.api.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.EstablecimientoRequest;
import com.ecomarket.api.dto.EstablecimientoResponse;
import com.ecomarket.api.dto.HorarioRequest;
import com.ecomarket.api.dto.HorarioResponse;
import com.ecomarket.api.dto.RevisionEstablecimientoRequest;
import com.ecomarket.api.entity.Categoria;
import com.ecomarket.api.entity.Establecimiento;
import com.ecomarket.api.entity.Horario;
import com.ecomarket.api.entity.SolicitudEstablecimiento;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.CategoriaRepository;
import com.ecomarket.api.repository.EstablecimientoRepository;
import com.ecomarket.api.repository.HorarioRepository;
import com.ecomarket.api.repository.SolicitudEstablecimientoRepository;
import com.ecomarket.api.repository.UsuarioRepository;

@Service
public class EstablecimientoService {

    private final EstablecimientoRepository establecimientoRepository;
    private final CategoriaRepository categoriaRepository;
    private final UsuarioRepository usuarioRepository;
    private final SolicitudEstablecimientoRepository solicitudRepository;
    private final HorarioRepository horarioRepository;
    private final EstablecimientoMapper mapper;

    public EstablecimientoService(
            EstablecimientoRepository establecimientoRepository,
            CategoriaRepository categoriaRepository,
            UsuarioRepository usuarioRepository,
            SolicitudEstablecimientoRepository solicitudRepository,
            HorarioRepository horarioRepository,
            EstablecimientoMapper mapper
    ) {
        this.establecimientoRepository = establecimientoRepository;
        this.categoriaRepository = categoriaRepository;
        this.usuarioRepository = usuarioRepository;
        this.solicitudRepository = solicitudRepository;
        this.horarioRepository = horarioRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public List<EstablecimientoResponse> publicos(String distrito) {
        List<Establecimiento> establecimientos = distrito == null
                ? establecimientoRepository.findByEstadoOrderByNombreAsc("activo")
                : establecimientoRepository.findByEstadoAndDistritoIgnoreCaseOrderByNombreAsc(
                        "activo",
                        distrito
                );
        return mapper.respuestas(establecimientos);
    }

    @Transactional(readOnly = true)
    public List<EstablecimientoResponse> propios() {
        Usuario usuario = usuarioAutenticado();
        return mapper.respuestas(establecimientoRepository
                .findByPropietarioIdOrderByNombreAsc(usuario.getId()));
    }

    @Transactional(readOnly = true)
    public EstablecimientoResponse buscarPublico(Integer id) {
        Establecimiento establecimiento = establecimientoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
        if (!"activo".equals(establecimiento.getEstado())) {
            throw new IllegalArgumentException("Establecimiento no disponible");
        }
        return mapper.respuesta(establecimiento);
    }

    @Transactional
    public EstablecimientoResponse registrar(EstablecimientoRequest request) {
        Usuario propietario = usuarioAutenticado();
        validarPropietarioYTipo(propietario, request.tipo());
        validarCoordenadas(request.latitud(), request.longitud());
        validarRangoPrecio(request.rangoPrecio());

        Categoria categoria = categoriaRepository.findById(request.categoriaId())
                .orElseThrow(() -> new IllegalArgumentException("Categoria no encontrada"));
        if (!"establecimiento".equals(categoria.getAmbito())) {
            throw new IllegalArgumentException("La categoria debe corresponder a establecimiento");
        }

        Establecimiento establecimiento = new Establecimiento();
        establecerDatos(establecimiento, propietario, categoria, request);
        establecimiento.setEstado("pendiente");
        establecimiento = establecimientoRepository.save(establecimiento);

        SolicitudEstablecimiento solicitud = new SolicitudEstablecimiento();
        solicitud.setEstablecimiento(establecimiento);
        solicitud.setEstado("pendiente");
        solicitudRepository.save(solicitud);

        return mapper.respuesta(establecimiento);
    }

    @Transactional
    public EstablecimientoResponse actualizar(Integer id, EstablecimientoRequest request) {
        Usuario usuario = usuarioAutenticado();
        Establecimiento establecimiento = establecimientoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
        validarPropietario(usuario, establecimiento);
        validarPropietarioYTipo(usuario, request.tipo());
        validarCoordenadas(request.latitud(), request.longitud());
        validarRangoPrecio(request.rangoPrecio());

        Categoria categoria = categoriaRepository.findById(request.categoriaId())
                .orElseThrow(() -> new IllegalArgumentException("Categoria no encontrada"));
        if (!"establecimiento".equals(categoria.getAmbito())) {
            throw new IllegalArgumentException("La categoria debe corresponder a establecimiento");
        }

        establecerDatos(establecimiento, establecimiento.getPropietario(), categoria, request);
        establecimiento = establecimientoRepository.save(establecimiento);
        return mapper.respuesta(establecimiento);
    }

    @Transactional
    public EstablecimientoResponse revisar(
            Integer id,
            RevisionEstablecimientoRequest request
    ) {
        Usuario administrador = usuarioAutenticado();
        if (!"administrador".equals(administrador.getRol())) {
            throw new IllegalArgumentException("Solo un administrador puede revisar solicitudes");
        }

        Establecimiento establecimiento = establecimientoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));

        SolicitudEstablecimiento solicitud = solicitudRepository
                .findFirstByEstablecimientoIdOrderByFechaSolicitudDesc(id)
                .orElseGet(SolicitudEstablecimiento::new);
        solicitud.setEstablecimiento(establecimiento);
        solicitud.setAdministrador(administrador);
        solicitud.setEstado(request.estado());
        solicitud.setObservaciones(request.observaciones());
        solicitud.setFechaRevision(LocalDateTime.now());
        solicitudRepository.save(solicitud);

        establecimiento.setEstado(
                "aprobada".equals(request.estado()) ? "activo" :
                        "rechazada".equals(request.estado()) ? "rechazado" : "pendiente"
        );
        establecimiento = establecimientoRepository.save(establecimiento);
        return mapper.respuesta(establecimiento);
    }

    @Transactional
    public void guardarHorario(Integer establecimientoId, HorarioRequest request) {
        Usuario usuario = usuarioAutenticado();
        Establecimiento establecimiento = establecimientoRepository.findById(establecimientoId)
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
        validarPropietario(usuario, establecimiento);

        if (request.horaCierre().compareTo(request.horaApertura()) <= 0) {
            throw new IllegalArgumentException("La hora de cierre debe ser posterior a la apertura");
        }

        Horario horario = horarioRepository
                .findByEstablecimientoIdAndDiaSemana(
                        establecimientoId,
                        request.diaSemana()
                )
                .orElseGet(Horario::new);
        horario.setEstablecimiento(establecimiento);
        horario.setDiaSemana(request.diaSemana());
        horario.setHoraApertura(request.horaApertura());
        horario.setHoraCierre(request.horaCierre());
        horarioRepository.save(horario);
    }

    @Transactional(readOnly = true)
    public List<HorarioResponse> horarios(Integer establecimientoId) {
        return horarioRepository.findByEstablecimientoIdOrderByDiaSemanaAsc(establecimientoId)
                .stream()
                .map(horario -> new HorarioResponse(
                        horario.getDiaSemana(),
                        horario.getHoraApertura(),
                        horario.getHoraCierre()))
                .toList();
    }

    @Transactional
    public void quitarHorario(Integer establecimientoId, Short diaSemana) {
        Usuario usuario = usuarioAutenticado();
        Establecimiento establecimiento = establecimientoRepository.findById(establecimientoId)
                .orElseThrow(() -> new IllegalArgumentException("Establecimiento no encontrado"));
        validarPropietario(usuario, establecimiento);
        if (diaSemana == null || diaSemana < 1 || diaSemana > 7) {
            throw new IllegalArgumentException("El dia debe estar entre 1 (lunes) y 7 (domingo)");
        }
        horarioRepository.deleteByEstablecimientoIdAndDiaSemana(establecimientoId, diaSemana);
    }

    private void establecerDatos(
            Establecimiento establecimiento,
            Usuario propietario,
            Categoria categoria,
            EstablecimientoRequest request
    ) {
        establecimiento.setPropietario(propietario);
        establecimiento.setCategoria(categoria);
        establecimiento.setTipo(request.tipo());
        establecimiento.setNombre(request.nombre().trim());
        establecimiento.setDescripcion(request.descripcion());
        establecimiento.setDireccion(request.direccion().trim());
        establecimiento.setDistrito(request.distrito());
        establecimiento.setLatitud(request.latitud());
        establecimiento.setLongitud(request.longitud());
        establecimiento.setTelefono(request.telefono());
        establecimiento.setCorreoContacto(request.correoContacto());
        establecimiento.setRangoPrecio(request.rangoPrecio());
    }

    private Usuario usuarioAutenticado() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalArgumentException("Se requiere autenticacion");
        }
        Integer usuarioId = Integer.valueOf(authentication.getPrincipal().toString());
        return usuarioRepository.findById(usuarioId)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado"));
    }

    private void validarPropietarioYTipo(Usuario usuario, String tipo) {
        if ("comercio".equals(tipo) && !"comerciante".equals(usuario.getRol())) {
            throw new IllegalArgumentException("El tipo comercio requiere una cuenta comerciante");
        }
        if ("restaurante".equals(tipo) && !"restaurante".equals(usuario.getRol())) {
            throw new IllegalArgumentException("El tipo restaurante requiere una cuenta restaurante");
        }
    }

    private void validarPropietario(Usuario usuario, Establecimiento establecimiento) {
        boolean propietario = establecimiento.getPropietario().getId().equals(usuario.getId());
        boolean administrador = "administrador".equals(usuario.getRol());
        if (!propietario && !administrador) {
            throw new IllegalArgumentException("No tiene permisos sobre este establecimiento");
        }
    }

    private void validarCoordenadas(java.math.BigDecimal latitud, java.math.BigDecimal longitud) {
        if ((latitud == null) != (longitud == null)) {
            throw new IllegalArgumentException("La latitud y longitud deben proporcionarse juntas");
        }
    }

    private void validarRangoPrecio(Short rangoPrecio) {
        if (rangoPrecio != null && (rangoPrecio < 1 || rangoPrecio > 3)) {
            throw new IllegalArgumentException("El rango de precio debe estar entre 1 y 3");
        }
    }
}
