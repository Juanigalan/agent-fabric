package com.softtek.agentic.fabric.actuator;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Regresión del perfil dev (H2 + Flyway, configuración usada en Cloud Run):
 * las migraciones de db/migration-h2 deben aplicarse por completo y el health debe ser UP.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class DevProfileH2FlywayTest {

    private static final String EXPECTED_LAST_VERSION = "6";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private Flyway flyway;

    @Test
    void flywayAppliesAllH2MigrationsSuccessfully() {
        var current = flyway.info().current();
        assertThat(current).isNotNull();
        assertThat(current.getVersion().getVersion()).isEqualTo(EXPECTED_LAST_VERSION);
        assertThat(flyway.info().pending()).isEmpty();
    }

    @Test
    void healthIsUpWithDevProfileAndH2() throws Exception {
        mvc.perform(get("/actuator/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void readinessIsUpWithDevProfileAndH2() throws Exception {
        mvc.perform(get("/actuator/health/readiness"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));
    }
}
