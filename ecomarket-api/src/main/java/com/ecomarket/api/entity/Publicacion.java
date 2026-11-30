package com.ecomarket.api.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "publicaciones")
public class Publicacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "publicacion_id")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "establecimiento_id", nullable = false)
    private Establecimiento establecimiento;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "categoria_id", nullable = false)
    private Categoria categoria;

    @Column(nullable = false, length = 150)
    private String nombre;

    @Column(columnDefinition = "text")
    private String descripcion;

    @Column(columnDefinition = "text")
    private String ingredientes;

    @Column(length = 80)
    private String presentacion;

    @Column(precision = 10, scale = 2)
    private BigDecimal precio;

    @Column(nullable = false)
    private boolean disponible = true;

    @Column(nullable = false, length = 20)
    private String estado = "borrador";

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDateTime fechaCreacion = LocalDateTime.now();

    @Column(name = "base_nutricional", length = 20)
    private String baseNutricional;

    @Column(precision = 8, scale = 2)
    private BigDecimal calorias;

    @Column(precision = 8, scale = 2)
    private BigDecimal proteinas;

    @Column(precision = 8, scale = 2)
    private BigDecimal carbohidratos;

    @Column(precision = 8, scale = 2)
    private BigDecimal azucares;

    @Column(precision = 8, scale = 2)
    private BigDecimal grasas;

    @Column(precision = 8, scale = 2)
    private BigDecimal fibra;

    @Column(precision = 8, scale = 2)
    private BigDecimal sodio;

    public Integer getId() { return id; }
    public Establecimiento getEstablecimiento() { return establecimiento; }
    public void setEstablecimiento(Establecimiento establecimiento) { this.establecimiento = establecimiento; }
    public Categoria getCategoria() { return categoria; }
    public void setCategoria(Categoria categoria) { this.categoria = categoria; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getDescripcion() { return descripcion; }
    public void setDescripcion(String descripcion) { this.descripcion = descripcion; }
    public String getIngredientes() { return ingredientes; }
    public void setIngredientes(String ingredientes) { this.ingredientes = ingredientes; }
    public String getPresentacion() { return presentacion; }
    public void setPresentacion(String presentacion) { this.presentacion = presentacion; }
    public BigDecimal getPrecio() { return precio; }
    public void setPrecio(BigDecimal precio) { this.precio = precio; }
    public boolean isDisponible() { return disponible; }
    public void setDisponible(boolean disponible) { this.disponible = disponible; }
    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public LocalDateTime getFechaCreacion() { return fechaCreacion; }
    public String getBaseNutricional() { return baseNutricional; }
    public void setBaseNutricional(String baseNutricional) { this.baseNutricional = baseNutricional; }
    public BigDecimal getCalorias() { return calorias; }
    public void setCalorias(BigDecimal calorias) { this.calorias = calorias; }
    public BigDecimal getProteinas() { return proteinas; }
    public void setProteinas(BigDecimal proteinas) { this.proteinas = proteinas; }
    public BigDecimal getCarbohidratos() { return carbohidratos; }
    public void setCarbohidratos(BigDecimal carbohidratos) { this.carbohidratos = carbohidratos; }
    public BigDecimal getAzucares() { return azucares; }
    public void setAzucares(BigDecimal azucares) { this.azucares = azucares; }
    public BigDecimal getGrasas() { return grasas; }
    public void setGrasas(BigDecimal grasas) { this.grasas = grasas; }
    public BigDecimal getFibra() { return fibra; }
    public void setFibra(BigDecimal fibra) { this.fibra = fibra; }
    public BigDecimal getSodio() { return sodio; }
    public void setSodio(BigDecimal sodio) { this.sodio = sodio; }
}
