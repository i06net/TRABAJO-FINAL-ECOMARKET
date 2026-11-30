package com.ecomarket.api.service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.stereotype.Component;

import com.ecomarket.api.dto.AlergenoDeclarado;
import com.ecomarket.api.dto.PublicacionResponse;
import com.ecomarket.api.dto.ResumenResenas;
import com.ecomarket.api.entity.Imagen;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.repository.ImagenRepository;
import com.ecomarket.api.repository.PublicacionAlergenoRepository;
import com.ecomarket.api.repository.PublicacionEtiquetaRepository;
import com.ecomarket.api.repository.ResenaRepository;

/** Convierte publicaciones en respuestas con imagenes, etiquetas, alergenos y calificaciones en lote. */
@Component
public class PublicacionMapper {

    private final ImagenRepository imagenRepository;
    private final PublicacionEtiquetaRepository publicacionEtiquetaRepository;
    private final PublicacionAlergenoRepository publicacionAlergenoRepository;
    private final ResenaRepository resenaRepository;

    public PublicacionMapper(
            ImagenRepository imagenRepository,
            PublicacionEtiquetaRepository publicacionEtiquetaRepository,
            PublicacionAlergenoRepository publicacionAlergenoRepository,
            ResenaRepository resenaRepository
    ) {
        this.imagenRepository = imagenRepository;
        this.publicacionEtiquetaRepository = publicacionEtiquetaRepository;
        this.publicacionAlergenoRepository = publicacionAlergenoRepository;
        this.resenaRepository = resenaRepository;
    }

    public List<PublicacionResponse> respuestas(List<Publicacion> publicaciones) {
        if (publicaciones.isEmpty()) {
            return List.of();
        }
        List<Integer> ids = publicaciones.stream().map(Publicacion::getId).toList();
        Map<Integer, List<String>> imagenes = imagenRepository
                .findByPublicacion_IdInAndPrincipalTrue(ids)
                .stream()
                .collect(Collectors.groupingBy(
                        imagen -> imagen.getPublicacion().getId(),
                        Collectors.mapping(Imagen::getUrl, Collectors.toList())
                ));
        return construir(publicaciones, ids, imagenes);
    }

    public PublicacionResponse respuesta(Publicacion publicacion) {
        List<Integer> ids = List.of(publicacion.getId());
        Map<Integer, List<String>> imagenes = Map.of(
                publicacion.getId(),
                imagenRepository.findByPublicacion_IdOrderByIdAsc(publicacion.getId())
                        .stream().map(Imagen::getUrl).toList());
        return construir(List.of(publicacion), ids, imagenes).get(0);
    }

    private List<PublicacionResponse> construir(
            List<Publicacion> publicaciones,
            List<Integer> ids,
            Map<Integer, List<String>> imagenes
    ) {
        Map<Integer, List<String>> etiquetas = publicacionEtiquetaRepository
                .findByPublicacion_IdInAndEstado(ids, "confirmada")
                .stream()
                .collect(Collectors.groupingBy(
                        asociacion -> asociacion.getPublicacion().getId(),
                        Collectors.mapping(asociacion -> asociacion.getEtiqueta().getNombre(), Collectors.toList())
                ));
        Map<Integer, List<AlergenoDeclarado>> alergenos = publicacionAlergenoRepository
                .conAlergenoPorPublicaciones(ids)
                .stream()
                .collect(Collectors.groupingBy(
                        declaracion -> declaracion.getPublicacion().getId(),
                        Collectors.mapping(declaracion -> new AlergenoDeclarado(
                                declaracion.getAlergeno().getId(),
                                declaracion.getAlergeno().getNombre(),
                                declaracion.getRelacion()), Collectors.toList())
                ));
        Map<Integer, ResumenResenas> resenas =
                EstablecimientoMapper.resumenes(resenaRepository.resumenPorPublicacion(ids));
        return publicaciones.stream().map(publicacion -> {
            ResumenResenas resumen = resenas.getOrDefault(publicacion.getId(), ResumenResenas.VACIO);
            return new PublicacionResponse(
                    publicacion.getId(),
                    publicacion.getEstablecimiento().getId(),
                    publicacion.getCategoria().getId(),
                    publicacion.getCategoria().getNombre(),
                    publicacion.getNombre(),
                    publicacion.getDescripcion(),
                    publicacion.getIngredientes(),
                    publicacion.getPresentacion(),
                    publicacion.getPrecio(),
                    publicacion.isDisponible(),
                    publicacion.getEstado(),
                    publicacion.getBaseNutricional(),
                    publicacion.getCalorias(),
                    publicacion.getProteinas(),
                    publicacion.getCarbohidratos(),
                    publicacion.getAzucares(),
                    publicacion.getGrasas(),
                    publicacion.getFibra(),
                    publicacion.getSodio(),
                    imagenes.getOrDefault(publicacion.getId(), List.of()),
                    etiquetas.getOrDefault(publicacion.getId(), List.of()),
                    alergenos.getOrDefault(publicacion.getId(), List.of()),
                    resumen.promedio(),
                    resumen.total());
        }).toList();
    }
}
