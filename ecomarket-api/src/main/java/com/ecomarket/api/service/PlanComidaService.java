package com.ecomarket.api.service;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.PlanComidaItem;
import com.ecomarket.api.dto.PlanDia;
import com.ecomarket.api.dto.PlanSemanalResponse;
import com.ecomarket.api.entity.PlanComida;
import com.ecomarket.api.entity.PreferenciaUsuarioRepository;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.PublicacionAlergeno;
import com.ecomarket.api.entity.PublicacionEtiqueta;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.PlanComidaRepository;
import com.ecomarket.api.repository.PublicacionAlergenoRepository;
import com.ecomarket.api.repository.PublicacionEtiquetaRepository;
import com.ecomarket.api.repository.PublicacionRepository;
import com.ecomarket.api.repository.RestriccionUsuarioRepository;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Plan semanal (lunes a domingo, desayuno/almuerzo/cena) armado solo con publicaciones
 * disponibles que superan el filtro de restricciones del usuario. La IA ordena y explica;
 * los ids que devuelve se validan contra los candidatos y, si algo falla, se usan reglas.
 */
@Service
public class PlanComidaService {

    static final String[] DIAS = {"Lunes", "Martes", "Miercoles", "Jueves", "Viernes", "Sabado", "Domingo"};
    static final List<String> MOMENTOS = List.of("desayuno", "almuerzo", "cena");
    static final String AVISO = "Plan orientativo con opciones de EcoMarket. No reemplaza la indicacion de un "
            + "profesional de la salud ni certifica la seguridad alimentaria: revisa siempre los alergenos.";
    /** Minimo de opciones confirmadas para armar el plan solo con ellas. */
    static final int MINIMO_CONFIRMADAS = 3;
    static final String NOTA_SIN_CONFIRMAR = "Hay pocas opciones que declaren sus alergenos, asi que el plan incluye "
            + "algunas que no los declaran. Confirma con el local antes de pedir.";

    private final PublicacionRepository publicacionRepository;
    private final PublicacionAlergenoRepository publicacionAlergenoRepository;
    private final PublicacionEtiquetaRepository publicacionEtiquetaRepository;
    private final RestriccionUsuarioRepository restriccionRepository;
    private final PreferenciaUsuarioRepository preferenciaRepository;
    private final PlanComidaRepository planRepository;
    private final UsuarioActual usuarioActual;
    private final ProveedorIa proveedorIa;
    private final ObjectMapper objectMapper;
    private final Clock reloj;

    public PlanComidaService(
            PublicacionRepository publicacionRepository,
            PublicacionAlergenoRepository publicacionAlergenoRepository,
            PublicacionEtiquetaRepository publicacionEtiquetaRepository,
            RestriccionUsuarioRepository restriccionRepository,
            PreferenciaUsuarioRepository preferenciaRepository,
            PlanComidaRepository planRepository,
            UsuarioActual usuarioActual,
            ProveedorIa proveedorIa,
            ObjectMapper objectMapper,
            Clock reloj
    ) {
        this.publicacionRepository = publicacionRepository;
        this.publicacionAlergenoRepository = publicacionAlergenoRepository;
        this.publicacionEtiquetaRepository = publicacionEtiquetaRepository;
        this.restriccionRepository = restriccionRepository;
        this.preferenciaRepository = preferenciaRepository;
        this.planRepository = planRepository;
        this.usuarioActual = usuarioActual;
        this.proveedorIa = proveedorIa;
        this.objectMapper = objectMapper;
        this.reloj = reloj;
    }

    /** Candidato con los datos que usan las reglas y la IA. */
    record Candidato(Publicacion publicacion, boolean esPlato, Set<String> etiquetas, int afinidad) {
    }

    @Transactional(readOnly = true)
    public PlanSemanalResponse ultimo() {
        Usuario usuario = usuarioActual.obligatorio();
        return planRepository.findFirstByUsuario_IdOrderByFechaGeneracionDesc(usuario.getId())
                .map(this::aRespuesta)
                .orElse(null);
    }

    @Transactional
    public PlanSemanalResponse generar() {
        Usuario usuario = usuarioActual.obligatorio();
        if (!"consumidor".equals(usuario.getRol())) {
            throw new IllegalArgumentException("El plan semanal esta disponible para cuentas de consumidor");
        }
        List<Candidato> candidatos = candidatos(usuario, true);
        boolean incluyeSinConfirmar = false;
        if (candidatos.size() < MINIMO_CONFIRMADAS) {
            // Sin suficientes opciones con alergenos declarados, se suman las que no declaran ninguno,
            // pero nunca las que declaran un alergeno restringido.
            List<Candidato> ampliados = candidatos(usuario, false);
            if (ampliados.size() > candidatos.size()) {
                candidatos = ampliados;
                incluyeSinConfirmar = true;
            }
        }
        if (candidatos.isEmpty()) {
            throw new IllegalArgumentException("No hay publicaciones compatibles con tus restricciones para armar un plan. "
                    + "Revisa tus alergenos en Mi cuenta o vuelve cuando haya mas opciones.");
        }

        List<PlanDia> dias = proveedorIa.configurado() ? planConIa(candidatos) : null;
        String origen = dias == null ? "reglas" : "ia";
        if (dias == null) {
            dias = planPorReglas(candidatos);
        }
        if (incluyeSinConfirmar) {
            dias = dias.stream()
                    .map(dia -> new PlanDia(dia.dia(), dia.nombreDia(), dia.comidas(),
                            dia.nota() == null ? NOTA_SIN_CONFIRMAR : dia.nota() + " " + NOTA_SIN_CONFIRMAR))
                    .toList();
        }

        PlanComida plan = new PlanComida();
        plan.setUsuario(usuario);
        plan.setSemanaInicio(LocalDate.now(reloj).with(TemporalAdjusters.nextOrSame(DayOfWeek.MONDAY)));
        plan.setOrigen(origen);
        try {
            plan.setContenido(objectMapper.writeValueAsString(dias));
        } catch (Exception exception) {
            throw new IllegalStateException("No se pudo guardar el plan", exception);
        }
        return aRespuesta(planRepository.save(plan));
    }

    /**
     * estricto = true: solo publicaciones que declaran sus alergenos y ninguno esta restringido.
     * estricto = false: tambien las que no declaran alergenos (sin informacion confirmada).
     */
    List<Candidato> candidatos(Usuario usuario, boolean estricto) {
        Set<Integer> restringidos = restriccionRepository.findByUsuarioId(usuario.getId()).stream()
                .map(restriccion -> restriccion.getAlergeno().getId())
                .collect(Collectors.toSet());
        Set<Integer> preferidas = preferenciaRepository.findByUsuarioId(usuario.getId()).stream()
                .map(preferencia -> preferencia.getEtiqueta().getId())
                .collect(Collectors.toSet());

        List<Publicacion> publicadas = publicacionRepository
                .findByEstadoAndDisponibleTrueOrderByNombreAsc("publicada").stream()
                .filter(publicacion -> "activo".equals(publicacion.getEstablecimiento().getEstado()))
                .toList();
        if (publicadas.isEmpty()) {
            return List.of();
        }
        List<Integer> ids = publicadas.stream().map(Publicacion::getId).toList();
        Map<Integer, List<PublicacionAlergeno>> alergenos = publicacionAlergenoRepository
                .conAlergenoPorPublicaciones(ids).stream()
                .collect(Collectors.groupingBy(declaracion -> declaracion.getPublicacion().getId()));
        Map<Integer, List<PublicacionEtiqueta>> etiquetas = publicacionEtiquetaRepository
                .findByPublicacion_IdInAndEstado(ids, "confirmada").stream()
                .collect(Collectors.groupingBy(relacion -> relacion.getPublicacion().getId()));

        return publicadas.stream()
                .filter(publicacion -> {
                    List<PublicacionAlergeno> declarados = alergenos.getOrDefault(publicacion.getId(), List.of());
                    return estricto
                            ? Compatibilidad.compatible(declarados, restringidos)
                            : declarados.stream().noneMatch(d -> restringidos.contains(d.getAlergeno().getId()));
                })
                .map(publicacion -> {
                    List<PublicacionEtiqueta> propias = etiquetas.getOrDefault(publicacion.getId(), List.of());
                    int afinidad = (int) propias.stream()
                            .filter(relacion -> preferidas.contains(relacion.getEtiqueta().getId()))
                            .count();
                    return new Candidato(
                            publicacion,
                            "restaurante".equals(publicacion.getEstablecimiento().getTipo()),
                            propias.stream().map(relacion -> relacion.getEtiqueta().getNombre()).collect(Collectors.toSet()),
                            afinidad);
                })
                .toList();
    }

    /** Reparte los candidatos evitando repetir la misma opcion en dias seguidos. */
    static List<PlanDia> planPorReglas(List<Candidato> candidatos) {
        Comparator<Candidato> orden = Comparator.comparingInt(Candidato::afinidad).reversed()
                .thenComparing(candidato -> candidato.publicacion().getNombre());
        List<Candidato> desayunos = poolDesayuno(candidatos).stream().sorted(orden).toList();
        List<Candidato> principales = poolPrincipal(candidatos).stream().sorted(orden).toList();

        List<PlanDia> dias = new ArrayList<>();
        for (int dia = 0; dia < 7; dia++) {
            Candidato desayuno = desayunos.get(dia % desayunos.size());
            Candidato almuerzo = principales.get((dia * 2) % principales.size());
            Candidato cena = principales.get((dia * 2 + 1) % principales.size());
            dias.add(new PlanDia(dia + 1, DIAS[dia], List.of(
                    item("desayuno", desayuno), item("almuerzo", almuerzo), item("cena", cena)), null));
        }
        return dias;
    }

    private List<PlanDia> planConIa(List<Candidato> candidatos) {
        Map<Integer, Candidato> porId = new HashMap<>();
        candidatos.forEach(candidato -> porId.put(candidato.publicacion().getId(), candidato));
        StringBuilder lista = new StringBuilder();
        for (Candidato candidato : candidatos) {
            Publicacion publicacion = candidato.publicacion();
            lista.append("- id ").append(publicacion.getId()).append(": ").append(publicacion.getNombre())
                    .append(candidato.esPlato() ? " (plato)" : " (producto)")
                    .append(publicacion.getCalorias() == null ? "" : ", " + publicacion.getCalorias() + " kcal")
                    .append(candidato.etiquetas().isEmpty() ? "" : ", etiquetas " + candidato.etiquetas())
                    .append(candidato.afinidad() > 0 ? ", coincide con preferencias" : "")
                    .append('\n');
        }
        String instruccion = "Arma un plan de lunes a domingo con desayuno, almuerzo y cena usando SOLO los ids de "
                + "esta lista. Prioriza las opciones que coinciden con preferencias y varia los platos. "
                + "Responde solo JSON: {\"dias\": [{\"dia\": 1, \"desayuno\": id, \"almuerzo\": id, "
                + "\"cena\": id, \"nota\": \"consejo breve\"}]}\n" + lista;
        JsonNode json = proveedorIa.completar(
                        "Eres un asistente de alimentacion saludable. No certificas seguridad alimentaria.",
                        instruccion, 1200)
                .map(ProveedorIa::extraerJson)
                .map(texto -> {
                    try {
                        return objectMapper.readTree(texto);
                    } catch (Exception exception) {
                        return null;
                    }
                })
                .orElse(null);
        if (json == null || !json.path("dias").isArray()) {
            return null;
        }

        List<PlanDia> reglas = planPorReglas(candidatos);
        List<PlanDia> dias = new ArrayList<>();
        Set<Integer> diasVistos = new HashSet<>();
        for (JsonNode nodo : json.path("dias")) {
            int dia = nodo.path("dia").asInt(0);
            if (dia < 1 || dia > 7 || !diasVistos.add(dia)) continue;
            List<PlanComidaItem> comidas = new ArrayList<>();
            for (int i = 0; i < MOMENTOS.size(); i++) {
                String momento = MOMENTOS.get(i);
                Candidato elegido = porId.get(nodo.path(momento).asInt(-1));
                // Un id inventado o fuera de la lista se reemplaza por la opcion de reglas.
                comidas.add(elegido != null ? item(momento, elegido) : reglas.get(dia - 1).comidas().get(i));
            }
            String nota = nodo.path("nota").asText("").trim();
            dias.add(new PlanDia(dia, DIAS[dia - 1], comidas, nota.isEmpty() ? null : recortar(nota, 200)));
        }
        for (PlanDia dia : reglas) {
            if (!diasVistos.contains(dia.dia())) dias.add(dia);
        }
        dias.sort(Comparator.comparingInt(PlanDia::dia));
        return dias;
    }

    private static List<Candidato> poolDesayuno(List<Candidato> candidatos) {
        List<Candidato> productos = candidatos.stream()
                .filter(candidato -> !candidato.esPlato()
                        || "postres".equalsIgnoreCase(candidato.publicacion().getCategoria().getNombre()))
                .toList();
        return productos.isEmpty() ? candidatos : productos;
    }

    private static List<Candidato> poolPrincipal(List<Candidato> candidatos) {
        List<Candidato> platos = candidatos.stream()
                .filter(candidato -> candidato.esPlato()
                        && !"postres".equalsIgnoreCase(candidato.publicacion().getCategoria().getNombre()))
                .toList();
        return platos.isEmpty() ? candidatos : platos;
    }

    private static PlanComidaItem item(String momento, Candidato candidato) {
        Publicacion publicacion = candidato.publicacion();
        return new PlanComidaItem(
                momento,
                publicacion.getId(),
                publicacion.getNombre(),
                publicacion.getEstablecimiento().getNombre(),
                publicacion.getPrecio(),
                publicacion.getCalorias());
    }

    private static String recortar(String texto, int maximo) {
        return texto.length() <= maximo ? texto : texto.substring(0, maximo - 1) + "…";
    }

    private PlanSemanalResponse aRespuesta(PlanComida plan) {
        List<PlanDia> dias;
        try {
            dias = objectMapper.readValue(plan.getContenido(), new TypeReference<List<PlanDia>>() { });
        } catch (Exception exception) {
            dias = List.of();
        }
        return new PlanSemanalResponse(
                plan.getId(), plan.getSemanaInicio(), plan.getOrigen(), plan.getFechaGeneracion(), dias, AVISO);
    }
}
