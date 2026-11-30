package com.ecomarket.api.service;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.AlergenoRequest;
import com.ecomarket.api.dto.AplicarSugerenciasRequest;
import com.ecomarket.api.dto.LecturaEtiquetaRequest;
import com.ecomarket.api.dto.LecturaEtiquetaResponse;
import com.ecomarket.api.dto.OpcionResponse;
import com.ecomarket.api.entity.Alergeno;
import com.ecomarket.api.entity.Etiqueta;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.PublicacionAlergeno;
import com.ecomarket.api.entity.PublicacionEtiqueta;
import com.ecomarket.api.entity.Usuario;
import com.ecomarket.api.repository.AlergenoRepository;
import com.ecomarket.api.repository.EtiquetaActivaRepository;
import com.ecomarket.api.repository.PublicacionAlergenoRepository;
import com.ecomarket.api.repository.PublicacionEtiquetaRepository;
import com.ecomarket.api.repository.PublicacionRepository;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

/**
 * Lee la foto de la etiqueta de un producto con IA (vision) y sugiere ingredientes,
 * etiquetas y alergenos. Las sugerencias solo se guardan cuando el comerciante las acepta.
 */
@Service
public class LecturaEtiquetaService {

    static final Pattern IMAGEN_VALIDA =
            Pattern.compile("^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$");

    /** Palabras clave por alergeno (normalizadas, sin tildes). */
    static final Map<String, List<String>> PALABRAS_ALERGENO = Map.of(
            "gluten", List.of("gluten", "trigo", "cebada", "centeno", "avena", "harina", "espelta", "seitan"),
            "leche", List.of("leche", "lactosa", "queso", "yogur", "mantequilla", "crema de leche", "suero lacteo", "caseina", "lacteo"),
            "frutos secos", List.of("nuez", "nueces", "almendra", "avellana", "pecana", "castana", "pistacho", "anacardo", "mani", "cacahuate"),
            "sesamo", List.of("sesamo", "ajonjoli", "tahini"),
            "huevo", List.of("huevo", "clara de huevo", "albumina"),
            "soya", List.of("soya", "soja", "lecitina de soya"),
            "pescado", List.of("pescado", "anchoa", "atun"),
            "mariscos", List.of("camaron", "langostino", "mariscos", "conchas", "pulpo", "calamar")
    );

    /** Palabras que sugieren etiquetas comunes (si existen en el catalogo). */
    static final Map<String, List<String>> PALABRAS_ETIQUETA = Map.of(
            "integral", List.of("integral", "avena integral", "trigo integral"),
            "sin gluten", List.of("sin gluten", "libre de gluten"),
            "bajo en azucar", List.of("sin azucar", "bajo en azucar", "sin azucares anadidos", "0% azucar"),
            "vegano", List.of("vegano", "100% vegetal", "plant based"),
            "alto en proteinas", List.of("alto en proteina", "alto en proteinas", "proteina vegetal"),
            "local", List.of("producto peruano", "hecho en peru", "productor local")
    );

    private static final String SISTEMA = "Eres un asistente que lee etiquetas de alimentos envasados. "
            + "Respondes solo con JSON valido. No inventes datos que no se vean en la foto. "
            + "No certificas seguridad alimentaria.";

    private final ProveedorIa proveedorIa;
    private final EtiquetaActivaRepository etiquetaRepository;
    private final AlergenoRepository alergenoRepository;
    private final PublicacionRepository publicacionRepository;
    private final PublicacionEtiquetaRepository publicacionEtiquetaRepository;
    private final PublicacionAlergenoRepository publicacionAlergenoRepository;
    private final UsuarioActual usuarioActual;
    private final ObjectMapper objectMapper;

    public LecturaEtiquetaService(
            ProveedorIa proveedorIa,
            EtiquetaActivaRepository etiquetaRepository,
            AlergenoRepository alergenoRepository,
            PublicacionRepository publicacionRepository,
            PublicacionEtiquetaRepository publicacionEtiquetaRepository,
            PublicacionAlergenoRepository publicacionAlergenoRepository,
            UsuarioActual usuarioActual,
            ObjectMapper objectMapper
    ) {
        this.proveedorIa = proveedorIa;
        this.etiquetaRepository = etiquetaRepository;
        this.alergenoRepository = alergenoRepository;
        this.publicacionRepository = publicacionRepository;
        this.publicacionEtiquetaRepository = publicacionEtiquetaRepository;
        this.publicacionAlergenoRepository = publicacionAlergenoRepository;
        this.usuarioActual = usuarioActual;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public LecturaEtiquetaResponse leer(LecturaEtiquetaRequest request) {
        Usuario usuario = usuarioActual.obligatorio();
        if (!List.of("comerciante", "restaurante", "administrador").contains(usuario.getRol())) {
            throw new IllegalArgumentException("Solo los negocios pueden leer etiquetas de productos");
        }
        String imagen = request.imagen() == null ? "" : request.imagen().trim();
        String texto = request.texto() == null ? "" : request.texto().trim();
        if (imagen.isEmpty() && texto.isEmpty()) {
            throw new IllegalArgumentException("Sube una foto de la etiqueta o escribe los ingredientes");
        }
        if (!imagen.isEmpty() && !IMAGEN_VALIDA.matcher(imagen).matches()) {
            throw new IllegalArgumentException("La foto debe ser una imagen JPG, PNG o WebP");
        }

        List<Etiqueta> etiquetas = etiquetaRepository.findByActivaTrue();
        List<Alergeno> alergenos = alergenoRepository.findAll();
        Map<Integer, OpcionResponse> etiquetasSugeridas = new LinkedHashMap<>();
        Map<Integer, OpcionResponse> alergenosDetectados = new LinkedHashMap<>();
        String ingredientes = texto;
        String origen = "reglas";
        String aviso = null;

        if (!imagen.isEmpty()) {
            if (!proveedorIa.configurado()) {
                aviso = "La lectura de fotos necesita una clave de IA (IA_API_KEY). "
                        + "Escribe los ingredientes y te sugerimos etiquetas y alergenos.";
                origen = texto.isEmpty() ? "sin_ia" : "reglas";
            } else {
                JsonNode json = leerConIa(imagen, etiquetas, alergenos);
                if (json == null) {
                    aviso = "No pudimos leer la foto. Prueba con una imagen mas nitida o escribe los ingredientes.";
                    origen = texto.isEmpty() ? "sin_ia" : "reglas";
                } else {
                    origen = "ia";
                    String leidos = json.path("ingredientes").asText("").trim();
                    if (!leidos.isEmpty()) {
                        ingredientes = texto.isEmpty() ? leidos : texto + ", " + leidos;
                    }
                    agregarPorNombre(json.path("etiquetas"), etiquetas, etiquetasSugeridas);
                    agregarPorNombreAlergeno(json.path("alergenos"), alergenos, alergenosDetectados);
                }
            }
        }

        // Las reglas locales siempre complementan la lectura (y son la unica fuente sin IA).
        String normalizado = normalizar(ingredientes);
        for (Alergeno alergeno : alergenos) {
            List<String> claves = PALABRAS_ALERGENO.getOrDefault(normalizar(alergeno.getNombre()),
                    List.of(normalizar(alergeno.getNombre())));
            if (contieneAlguna(normalizado, claves)) {
                alergenosDetectados.putIfAbsent(alergeno.getId(), new OpcionResponse(alergeno.getId(), alergeno.getNombre()));
            }
        }
        for (Etiqueta etiqueta : etiquetas) {
            List<String> claves = PALABRAS_ETIQUETA.getOrDefault(normalizar(etiqueta.getNombre()), List.of());
            if (contieneAlguna(normalizado, claves)) {
                etiquetasSugeridas.putIfAbsent(etiqueta.getId(), new OpcionResponse(etiqueta.getId(), etiqueta.getNombre()));
            }
        }

        return new LecturaEtiquetaResponse(
                ingredientes,
                new ArrayList<>(etiquetasSugeridas.values()),
                new ArrayList<>(alergenosDetectados.values()),
                origen,
                aviso);
    }

    /** Guarda las etiquetas (confirmadas, origen ia) y alergenos que el comerciante acepto. */
    @Transactional
    public void aplicar(Integer publicacionId, AplicarSugerenciasRequest request) {
        Usuario usuario = usuarioActual.obligatorio();
        Publicacion publicacion = publicacionRepository.findById(publicacionId)
                .orElseThrow(() -> new IllegalArgumentException("Publicacion no encontrada"));
        if (!publicacion.getEstablecimiento().getPropietario().getId().equals(usuario.getId())
                && !UsuarioActual.esAdministrador(usuario)) {
            throw new IllegalArgumentException("No tiene permisos sobre esta publicacion");
        }
        for (Integer etiquetaId : request.etiquetaIds().stream().distinct().toList()) {
            Etiqueta etiqueta = etiquetaRepository.findById(etiquetaId)
                    .filter(Etiqueta::isActiva)
                    .orElseThrow(() -> new IllegalArgumentException("Etiqueta no encontrada"));
            PublicacionEtiqueta relacion = new PublicacionEtiqueta();
            relacion.setPublicacion(publicacion);
            relacion.setEtiqueta(etiqueta);
            relacion.setEstado("confirmada");
            relacion.setOrigen("ia");
            publicacionEtiquetaRepository.save(relacion);
        }
        for (AlergenoRequest item : request.alergenos()) {
            Alergeno alergeno = alergenoRepository.findById(item.alergenoId())
                    .orElseThrow(() -> new IllegalArgumentException("Alergeno no encontrado"));
            String relacion = item.relacion() == null ? "contiene" : item.relacion();
            if (!List.of("contiene", "puede_contener").contains(relacion)) {
                throw new IllegalArgumentException("Relacion de alergeno invalida");
            }
            PublicacionAlergeno declaracion = new PublicacionAlergeno();
            declaracion.setPublicacion(publicacion);
            declaracion.setAlergeno(alergeno);
            declaracion.setRelacion(relacion);
            publicacionAlergenoRepository.save(declaracion);
        }
    }

    private JsonNode leerConIa(String imagen, List<Etiqueta> etiquetas, List<Alergeno> alergenos) {
        String instruccion = "Lee la lista de ingredientes de esta etiqueta. Devuelve JSON con la forma "
                + "{\"ingredientes\": \"texto separado por comas\", \"etiquetas\": [nombres], \"alergenos\": [nombres]}. "
                + "Usa solo estas etiquetas: " + etiquetas.stream().map(Etiqueta::getNombre).toList()
                + ". Usa solo estos alergenos: " + alergenos.stream().map(Alergeno::getNombre).toList()
                + ". Si no ves ingredientes, deja la lista vacia.";
        return proveedorIa.completarConImagen(SISTEMA, instruccion, imagen, 600)
                .map(ProveedorIa::extraerJson)
                .map(json -> {
                    try {
                        return objectMapper.readTree(json);
                    } catch (Exception exception) {
                        return null;
                    }
                })
                .orElse(null);
    }

    private void agregarPorNombre(JsonNode nombres, List<Etiqueta> etiquetas, Map<Integer, OpcionResponse> destino) {
        if (!nombres.isArray()) return;
        for (JsonNode nombre : nombres) {
            String buscado = normalizar(nombre.asText(""));
            etiquetas.stream()
                    .filter(etiqueta -> normalizar(etiqueta.getNombre()).equals(buscado))
                    .findFirst()
                    .ifPresent(etiqueta -> destino.putIfAbsent(etiqueta.getId(),
                            new OpcionResponse(etiqueta.getId(), etiqueta.getNombre())));
        }
    }

    private void agregarPorNombreAlergeno(JsonNode nombres, List<Alergeno> alergenos, Map<Integer, OpcionResponse> destino) {
        if (!nombres.isArray()) return;
        for (JsonNode nombre : nombres) {
            String buscado = normalizar(nombre.asText(""));
            alergenos.stream()
                    .filter(alergeno -> normalizar(alergeno.getNombre()).equals(buscado))
                    .findFirst()
                    .ifPresent(alergeno -> destino.putIfAbsent(alergeno.getId(),
                            new OpcionResponse(alergeno.getId(), alergeno.getNombre())));
        }
    }

    static String normalizar(String texto) {
        String sinTildes = Normalizer.normalize(texto == null ? "" : texto, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return sinTildes.toLowerCase(Locale.ROOT).replace('ñ', 'n').trim();
    }

    /** Coincidencia por palabra completa para evitar falsos positivos ("mani" en "manifiesto"). */
    static boolean contieneAlguna(String texto, List<String> claves) {
        for (String clave : claves) {
            if (Pattern.compile("(^|[^a-z])" + Pattern.quote(clave) + "s?($|[^a-z])").matcher(texto).find()) {
                return true;
            }
        }
        return false;
    }
}
