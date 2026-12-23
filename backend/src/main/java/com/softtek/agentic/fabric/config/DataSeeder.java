package com.softtek.agentic.fabric.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.softtek.agentic.fabric.entity.*;
import com.softtek.agentic.fabric.repository.*;
import com.softtek.agentic.fabric.security.Role;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.util.List;
import java.util.Map;
import java.util.Set;

@Configuration
@Profile("!test")
public class DataSeeder {

    @Bean
    public CommandLineRunner seedDemoData(OrganizationRepository organizationRepository,
                                          UserRepository userRepository,
                                          ProjectRepository projectRepository,
                                          InitiativeRepository initiativeRepository,
                                          RevisionRepository revisionRepository,
                                          ObjectMapper objectMapper) {
        return args -> {
            if (userRepository.count() > 0) {
                return;
            }

            Organization org = Organization.builder()
                    .name("Softtek")
                    .slug("softtek")
                    .build();
            organizationRepository.save(org);

            UserEntity business = createUser(userRepository, org, "business@softtek.demo", "Ana Business", Set.of(Role.BUSINESS));
            UserEntity architect = createUser(userRepository, org, "architect@softtek.demo", "Carlos Architect", Set.of(Role.ARCHITECT));
            UserEntity technical = createUser(userRepository, org, "technical@softtek.demo", "Diana Technical", Set.of(Role.TECHNICAL));
            UserEntity reviewer = createUser(userRepository, org, "reviewer@softtek.demo", "Roberto Reviewer", Set.of(Role.REVIEWER));
            UserEntity admin = createUser(userRepository, org, "admin@softtek.demo", "Admin Softtek", Set.of(Role.ADMIN, Role.BUSINESS, Role.ARCHITECT, Role.REVIEWER));

            Project onboarding = Project.builder()
                    .organization(org)
                    .name("Onboarding de empleados")
                    .description("Automatización del proceso de onboarding para nuevos empleados")
                    .templateKey("banking")
                    .build();
            projectRepository.save(onboarding);

            Initiative onbInitiative = Initiative.builder()
                    .project(onboarding)
                    .code("ONB-001")
                    .title("Automatización de onboarding")
                    .status(Initiative.Status.DRAFT)
                    .createdBy(admin)
                    .build();
            initiativeRepository.save(onbInitiative);

            Map<String, String> onbFields = Map.ofEntries(
                Map.entry("problem", "El onboarding de nuevos empleados tarda 5 días en promedio. Hay errores manuales, retrabajo y falta de trazabilidad. El proceso involucra a RRHH, TI, Seguridad y el manager del nuevo empleado, coordinados por email y hojas de cálculo."),
                Map.entry("impact", "Cada día de retraso cuesta aproximadamente USD 400 en productividad perdida. RRHH dedica 12 horas semanales a tareas operativas repetitivas y el 8% de los empleados reportan una mala primera experiencia."),
                Map.entry("objective", "Reducir el tiempo de onboarding de 5 días a 1 día hábil, eliminar errores manuales y alcanzar una experiencia del nuevo empleado con NPS mayor a 70."),
                Map.entry("users", "RRHH, managers directos, nuevos empleados, equipo de TI y Seguridad."),
                Map.entry("volume", "50 nuevos empleados por mes, con picos de 90 en enero y julio."),
                Map.entry("currentProcess", "1) RRHH carga datos manualmente en el ERP. 2) Manager solicita equipos por email. 3) TI crea cuentas mediante tickets. 4) Seguridad valida políticas firmadas en papel. 5) RRHH hace seguimiento por correo."),
                Map.entry("scope", "Registro de datos personales, asignación de equipos, creación de cuentas corporativas, capacitación inicial, firma digital de políticas y seguimiento del manager."),
                Map.entry("businessRules", "Todo nuevo empleado debe firmar las políticas de seguridad y privacidad antes de recibir accesos. El manager debe confirmar la asignación de equipos. RRHH valida la documentación contractual."),
                Map.entry("assumptions", "El cliente ya cuenta con Azure AD para autenticación. El ERP expone API REST para consultar empleados. Existe un proveedor de firma digital válido legalmente."),
                Map.entry("constraints", "Cumplir con GDPR y la normativa local de protección de datos personales. No almacenar contraseñas en texto plano. Tiempo máximo de respuesta del asistente: 3 segundos."),
                Map.entry("kpis", "Tiempo de onboarding ≤ 1 día, errores manuales = 0, políticas firmadas al 100%, satisfacción del nuevo empleado ≥ NPS 70, carga operativa de RRHH reducida 60%."),
                Map.entry("architecture", "Aplicación web responsive con backend en Spring Boot, orquestador de tareas, conectores a Azure AD, ERP y firma digital, y base de datos PostgreSQL. Modelo híbrido: automatización con aprobación humana en pasos críticos."),
                Map.entry("techStack", "Angular 22, Spring Boot 3, PostgreSQL 16, Azure AD, RabbitMQ para eventos, OpenTelemetry para observabilidad."),
                Map.entry("integrations", "Azure AD (creación de cuentas), ERP (datos de empleados), proveedor de firma digital, sistema de tickets de TI, email corporativo."),
                Map.entry("security", "Autenticación OIDC, autorización basada en roles, encriptación de datos sensibles en tránsito y en reposo, auditoría de cambios, retención de datos según política."),
                Map.entry("dataModel", "Empleado, Contrato, Equipo, Cuenta, Política, Flujo de Onboarding, Tarea, Aprobación, Evidencia."),
                Map.entry("functional", "El sistema debe permitir iniciar un onboarding desde el ERP, asignar tareas automáticamente, notificar responsables, recolectar firmas, crear cuentas y generar reportes de cumplimiento."),
                Map.entry("nonFunctional", "Disponibilidad 99.5%, respuesta de UI < 3s, throughput de 20 onboarding concurrentes, trazabilidad completa, cumplimiento normativo."),
                Map.entry("edgeCases", "Empleado que renuncia antes de completar el onboarding, reincorporación, onboarding de prácticas sin acceso a ciertos sistemas, falla del proveedor de firma digital."),
                Map.entry("openQuestions", "¿El cliente prefiere despliegue en su nube o SaaS administrado por Softtek? ¿Se requiere integración con algún proveedor de firma digital específico?")
            );

            List<Map<String, Object>> onbOpenItems = List.of(
                Map.of("id", "OI-1", "field", "architecture", "question", "¿El despliegue será on-premise, cloud del cliente o SaaS administrado por Softtek?", "answered", false),
                Map.of("id", "OI-2", "field", "integrations", "question", "¿El ERP actual tiene API REST disponible o requiere conector personalizado?", "answered", false),
                Map.of("id", "OI-3", "field", "security", "question", "¿Existe un proveedor de firma digital preferido o debemos proponer uno?", "answered", false)
            );

            Revision onbRevision = Revision.builder()
                    .initiative(onbInitiative)
                    .revisionNumber(1)
                    .state(Revision.State.DRAFT)
                    .fields(objectMapper.writeValueAsString(onbFields))
                    .openItems(objectMapper.writeValueAsString(onbOpenItems))
                    .approvals("[]")
                    .createdBy(business)
                    .build();
            revisionRepository.save(onbRevision);

            Project credit = Project.builder()
                    .organization(org)
                    .name("Crédito digital para banca")
                    .description("Nuevo canal digital para solicitud y aprobación de créditos personales")
                    .templateKey("banking")
                    .build();
            projectRepository.save(credit);

            Initiative creditInitiative = Initiative.builder()
                    .project(credit)
                    .code("CRE-001")
                    .title("Crédito 100% digital")
                    .status(Initiative.Status.DRAFT)
                    .createdBy(admin)
                    .build();
            initiativeRepository.save(creditInitiative);

            Map<String, String> creditFields = Map.ofEntries(
                Map.entry("problem", "Los clientes abandonan el proceso de solicitud de crédito porque requiere visita a sucursal y documentación en papel. El 60% de las solicitudes digitales actuales no se completan."),
                Map.entry("impact", "Pérdida estimada de USD 2M anuales en créditos no otorgados por fricción. Competencia ofrece aprobación en minutos."),
                Map.entry("objective", "Permitir solicitud, evaluación y aprobación de créditos personales 100% digital en menos de 10 minutos."),
                Map.entry("users", "Clientes bancarios, analistas de riesgo, oficiales de cumplimiento, backend de core bancario."),
                Map.entry("volume", "5.000 solicitudes mensuales en el primer año, escalando a 20.000."),
                Map.entry("currentProcess", "El cliente completa un formulario web, descarga PDF, lo firma, lo sube y espera revisión manual que puede tardar 48 horas."),
                Map.entry("scope", " onboarding digital del cliente, scoring integrado, firma digital, desembolso a cuenta y seguimiento de pagos."),
                Map.entry("businessRules", "Solo clientes con score crediticio ≥ 600 pueden acceder a aprobación inmediata. Montos mayores a USD 10.000 requieren revisión humana."),
                Map.entry("assumptions", "El banco cuenta con motor de scoring propio. Existe API del core bancario para desembolso. El registro digital es válido legalmente."),
                Map.entry("constraints", "Cumplimiento normativa bancaria y de prevención de lavado de dinero. Almacenamiento de datos financieros en el país."),
                Map.entry("kpis", "Tiempo de aprobación ≤ 10 min, tasa de abandono < 20%, falsos positivos en scoring < 5%, satisfacción del cliente ≥ NPS 65."),
                Map.entry("architecture", ""),
                Map.entry("techStack", ""),
                Map.entry("integrations", ""),
                Map.entry("security", ""),
                Map.entry("dataModel", ""),
                Map.entry("functional", ""),
                Map.entry("nonFunctional", ""),
                Map.entry("edgeCases", ""),
                Map.entry("openQuestions", "")
            );

            List<Map<String, Object>> creditOpenItems = List.of(
                Map.of("id", "OI-1", "field", "problem", "question", "¿Cuál es el monto promedio de crédito que se busca aprobar digitalmente?", "answered", false),
                Map.of("id", "OI-2", "field", "integrations", "question", "¿El motor de scoring actual expone API REST o solo batch?", "answered", false),
                Map.of("id", "OI-3", "field", "security", "question", "¿Se requiere autenticación con biometricía facial o solo usuario/clave?", "answered", false)
            );

            Revision creditRevision = Revision.builder()
                    .initiative(creditInitiative)
                    .revisionNumber(1)
                    .state(Revision.State.DRAFT)
                    .fields(objectMapper.writeValueAsString(creditFields))
                    .openItems(objectMapper.writeValueAsString(creditOpenItems))
                    .approvals("[]")
                    .createdBy(business)
                    .build();
            revisionRepository.save(creditRevision);
        };
    }

    private UserEntity createUser(UserRepository userRepository, Organization org, String email,
                                  String fullName, Set<Role> roles) {
        UserEntity user = UserEntity.builder()
                .organization(org)
                .email(email)
                .fullName(fullName)
                .roles(roles)
                .active(true)
                .build();
        return userRepository.save(user);
    }
}
