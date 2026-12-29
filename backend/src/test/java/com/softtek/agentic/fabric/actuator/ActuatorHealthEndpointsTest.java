package com.softtek.agentic.fabric.actuator;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.availability.ApplicationAvailability;
import org.springframework.boot.availability.ReadinessState;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Regresión: las sondas de Actuator deben responder 200 UP sin autenticación
 * (Cloud Run las consulta sin token) y el estado de readiness debe ser ACCEPTING_TRAFFIC
 * tras el arranque. Si alguna de estas condiciones se rompe, estas pruebas fallan.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ActuatorHealthEndpointsTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ApplicationAvailability availability;

    @Test
    void healthEndpointIsUpWithoutAuthentication() throws Exception {
        mvc.perform(get("/actuator/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void livenessProbeIsUpWithoutAuthentication() throws Exception {
        mvc.perform(get("/actuator/health/liveness"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void readinessProbeIsUpWithoutAuthentication() throws Exception {
        mvc.perform(get("/actuator/health/readiness"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void readinessStateIsAcceptingTrafficAfterStartup() {
        assertThat(availability.getReadinessState()).isEqualTo(ReadinessState.ACCEPTING_TRAFFIC);
    }

    @Test
    void businessApiStillRequiresAuthentication() throws Exception {
        mvc.perform(get("/initiatives"))
            .andExpect(status().isForbidden());
    }
}
