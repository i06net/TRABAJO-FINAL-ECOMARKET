package com.ecomarket.api.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import com.ecomarket.api.dto.PlanDia;
import com.ecomarket.api.dto.SerieDia;
import com.ecomarket.api.entity.Categoria;
import com.ecomarket.api.entity.Establecimiento;
import com.ecomarket.api.entity.Horario;
import com.ecomarket.api.entity.Publicacion;
import com.ecomarket.api.entity.Usuario;

class ReglasTest {

    private static Horario horario(int dia, String apertura, String cierre) {
        Horario horario = new Horario();
        horario.setDiaSemana((short) dia);
        horario.setHoraApertura(LocalTime.parse(apertura));
        horario.setHoraCierre(LocalTime.parse(cierre));
        return horario;
    }

    @Test
    void abiertoAhoraRespetaDiaYHora() {
        // 2026-11-30 es lunes (dia 1).
        List<Horario> horarios = List.of(horario(1, "09:00", "18:00"));
        assertThat(HorarioReglas.abiertoAhora(horarios, LocalDateTime.parse("2026-11-30T10:00"))).isTrue();
        assertThat(HorarioReglas.abiertoAhora(horarios, LocalDateTime.parse("2026-11-30T09:00"))).isTrue();
        assertThat(HorarioReglas.abiertoAhora(horarios, LocalDateTime.parse("2026-11-30T18:00"))).isFalse();
        assertThat(HorarioReglas.abiertoAhora(horarios, LocalDateTime.parse("2026-12-01T10:00"))).isFalse();
    }

    @Test
    void sinHorariosNoSeAfirmaAbiertoNiCerrado() {
        assertThat(HorarioReglas.abiertoAhora(List.of(), LocalDateTime.now())).isNull();
    }

    @Test
    void detectaAlergenosPorPalabraCompleta() {
        String texto = LecturaEtiquetaService.normalizar("Avena INTEGRAL, Leche, almendras y Maní tostado");
        assertThat(LecturaEtiquetaService.contieneAlguna(texto, List.of("avena"))).isTrue();
        assertThat(LecturaEtiquetaService.contieneAlguna(texto, List.of("almendra"))).isTrue();
        assertThat(LecturaEtiquetaService.contieneAlguna(texto, List.of("mani"))).isTrue();
        assertThat(LecturaEtiquetaService.contieneAlguna(
                LecturaEtiquetaService.normalizar("manifiesto de origen"), List.of("mani"))).isFalse();
    }

    @Test
    void fotoDePerfilSoloAceptaImagenesBase64() {
        assertThat(PerfilService.FOTO_VALIDA.matcher("data:image/jpeg;base64,QUJD").matches()).isTrue();
        assertThat(PerfilService.FOTO_VALIDA.matcher("data:image/svg+xml;base64,QUJD").matches()).isFalse();
        assertThat(PerfilService.FOTO_VALIDA.matcher("https://ejemplo.com/foto.png").matches()).isFalse();
    }

    @Test
    void autorDeResenaMuestraSoloInicialDelApellido() {
        Usuario usuario = new Usuario();
        usuario.setNombre("Ana");
        usuario.setApellidos("quispe rojas");
        assertThat(ResenaService.autorVisible(usuario)).isEqualTo("Ana Q.");
        usuario.setApellidos(null);
        assertThat(ResenaService.autorVisible(usuario)).isEqualTo("Ana");
    }

    @Test
    void serieDeVisitasRellenaDiasSinDatos() {
        LocalDate hoy = LocalDate.parse("2026-11-29");
        List<Object[]> filas = List.<Object[]>of(new Object[] {Date.valueOf("2026-11-28"), 4L});
        List<SerieDia> serie = PanelEstadisticasService.completarSerie(filas, hoy, 7);
        assertThat(serie).hasSize(7);
        assertThat(serie.get(0).fecha()).isEqualTo(LocalDate.parse("2026-11-23"));
        assertThat(serie.get(5).visitas()).isEqualTo(4L);
        assertThat(serie.get(6).visitas()).isZero();
    }

    @Test
    void planPorReglasCubreLaSemanaYPriorizaPreferencias() {
        Establecimiento tienda = establecimiento("comercio", "Tienda");
        Establecimiento restaurante = establecimiento("restaurante", "Restaurante");
        List<PlanComidaService.Candidato> candidatos = List.of(
                new PlanComidaService.Candidato(publicacion(1, "Granola", tienda, "Cereales"), false, Set.of(), 0),
                new PlanComidaService.Candidato(publicacion(2, "Yogur", tienda, "Lacteos"), false, Set.of("Vegano"), 1),
                new PlanComidaService.Candidato(publicacion(3, "Bowl", restaurante, "Principales"), true, Set.of(), 0),
                new PlanComidaService.Candidato(publicacion(4, "Ensalada", restaurante, "Entrantes"), true, Set.of(), 0));

        List<PlanDia> plan = PlanComidaService.planPorReglas(candidatos);

        assertThat(plan).hasSize(7);
        assertThat(plan).allSatisfy(dia -> assertThat(dia.comidas()).hasSize(3));
        assertThat(plan.get(0).comidas().get(0).nombre()).isEqualTo("Yogur");
        assertThat(plan.get(0).comidas().get(1).momento()).isEqualTo("almuerzo");
        assertThat(plan.get(0).comidas().get(1).publicacionId()).isIn(3, 4);
        assertThat(plan.get(0).comidas().get(1).publicacionId())
                .isNotEqualTo(plan.get(0).comidas().get(2).publicacionId());
    }

    private static Establecimiento establecimiento(String tipo, String nombre) {
        Establecimiento establecimiento = new Establecimiento();
        establecimiento.setTipo(tipo);
        establecimiento.setNombre(nombre);
        return establecimiento;
    }

    private static Publicacion publicacion(int id, String nombre, Establecimiento establecimiento, String categoria) {
        Categoria cat = new Categoria();
        cat.setNombre(categoria);
        Publicacion publicacion = new Publicacion();
        ReflectionTestUtils.setField(publicacion, "id", id);
        publicacion.setNombre(nombre);
        publicacion.setEstablecimiento(establecimiento);
        publicacion.setCategoria(cat);
        publicacion.setPrecio(BigDecimal.TEN);
        return publicacion;
    }
}
