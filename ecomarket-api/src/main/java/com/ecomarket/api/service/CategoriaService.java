package com.ecomarket.api.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecomarket.api.dto.CategoriaRequest;
import com.ecomarket.api.dto.CategoriaResponse;
import com.ecomarket.api.entity.Categoria;
import com.ecomarket.api.repository.CategoriaRepository;

@Service
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;

    public CategoriaService(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoriaResponse> listar(String ambito) {
        if (ambito != null && !List.of("establecimiento", "producto", "plato").contains(ambito)) {
            throw new IllegalArgumentException("El ambito debe ser establecimiento, producto o plato");
        }

        List<Categoria> categorias = ambito == null
                ? categoriaRepository.findAll()
                : categoriaRepository.findByAmbitoOrderByNombreAsc(ambito);

        return categorias.stream()
                .sorted((primera, segunda) -> primera.getNombre().compareToIgnoreCase(segunda.getNombre()))
                .map(this::aRespuesta)
                .toList();
    }

    @Transactional(readOnly = true)
    public CategoriaResponse buscar(Integer id) {
        return categoriaRepository.findById(id)
                .map(this::aRespuesta)
                .orElseThrow(() -> new IllegalArgumentException("Categoria no encontrada"));
    }

    @Transactional
    public CategoriaResponse registrar(CategoriaRequest request) {
        String nombre = request.nombre().trim();
        if (categoriaRepository.existsByNombreIgnoreCaseAndAmbito(nombre, request.ambito())) {
            throw new IllegalArgumentException("Ya existe una categoria con ese nombre y ambito");
        }

        Categoria categoria = new Categoria();
        categoria.setNombre(nombre);
        categoria.setAmbito(request.ambito());
        return aRespuesta(categoriaRepository.save(categoria));
    }

    @Transactional
    public CategoriaResponse actualizar(Integer id, CategoriaRequest request) {
        Categoria categoria = categoriaRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Categoria no encontrada"));

        String nombre = request.nombre().trim();
        if (!categoria.getNombre().equalsIgnoreCase(nombre)
                || !categoria.getAmbito().equals(request.ambito())) {
            if (categoriaRepository.existsByNombreIgnoreCaseAndAmbito(nombre, request.ambito())) {
                throw new IllegalArgumentException("Ya existe una categoria con ese nombre y ambito");
            }
        }

        categoria.setNombre(nombre);
        categoria.setAmbito(request.ambito());
        return aRespuesta(categoriaRepository.save(categoria));
    }

    @Transactional
    public void eliminar(Integer id) {
        if (!categoriaRepository.existsById(id)) {
            throw new IllegalArgumentException("Categoria no encontrada");
        }
        categoriaRepository.deleteById(id);
    }

    private CategoriaResponse aRespuesta(Categoria categoria) {
        return new CategoriaResponse(
                categoria.getId(),
                categoria.getNombre(),
                categoria.getAmbito()
        );
    }
}
