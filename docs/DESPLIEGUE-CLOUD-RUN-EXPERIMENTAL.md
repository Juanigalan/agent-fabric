# Despliegue experimental en Google Cloud Run (perfil `dev` + H2)

> Prueba temporal para aprender el procedimiento. **No es producción.**
> Base de datos H2 en memoria: los datos se pierden cuando Cloud Run reinicia la instancia.
> No usa PostgreSQL externo ni SSO. El acceso es privado mediante IAM de Google Cloud.

## 1. Arquitectura

```
Navegador ──(gcloud run services proxy, autenticado con tu cuenta Google)──> frontend (Cloud Run, privado)
                                                                                  │
                                       Express añade ID token de Google (Cloud Run)│
                                                                                  ▼
                                                              backend (Cloud Run, privado, perfil dev + H2)
```

- Ambos servicios se despliegan con `--no-allow-unauthenticated`: no hay acceso público.
- El navegador no llama directamente al backend. Llama al frontend a través del proxy de `gcloud`.
- El frontend (`frontend-classic/server.js`) reenvía `/api/*` al backend y agrega un ID token de su cuenta de servicio en `X-Serverless-Authorization`, porque el backend exige IAM.
- El JWT de la aplicación viaja en `X-App-Token`, no en `Authorization`, porque el proxy de Cloud Run usa ese header para la identidad de Google.

## 2. Cambios realizados para esta prueba

| Archivo | Cambio |
|---|---|
| `backend/Dockerfile` | Multi-stage Temurin 21, usuario no root. Escucha en `$PORT`. |
| `backend/.dockerignore` | Excluye `target`, `.git`, etc. |
| `backend/src/main/resources/application-dev.yml` | H2, Flyway con `db/migration-h2`, `ddl-auto: none` (solo `dev`). |
| `backend/src/main/resources/db/migration-h2/V1–V6` | Traducción a H2 de V1–V3 de PostgreSQL, más tablas/columnas que las entidades esperan (`app_user_role`, `artifact`, `revision.generated_*`). |
| `backend/src/main/java/.../entity/ArchitectureNode.java` | `@Column` `position_x` / `position_y` (coincide con V2). |
| `backend/.../security/JwtAuthenticationFilter.java` | Lee el JWT de `X-App-Token` y, si no existe, de `Authorization: Bearer`. |
| `frontend-classic/Dockerfile`, `.dockerignore` | Imagen `node:22-alpine`, `npm ci --omit=dev`. |
| `frontend-classic/server.js` | Proxy `/api` con ID token de Google cuando corre en Cloud Run (`K_SERVICE`). |
| `frontend-classic/api-adapter.js` | Envía el JWT de la app en `X-App-Token`. |

PostgreSQL (`db/migration/V1–V3`) y `application.yml` no se modificaron.

## 3. Verificación local (antes de desplegar)

```bash
# Backend con perfil dev (H2). Flyway aplica V1–V6 y el health responde 200.
cd backend
./mvnw -q -B -DskipTests package
java -jar target/agentic-fabric-backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=dev --server.port=8099
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8099/api/actuator/health   # 200

# Frontend apuntando al backend local
cd ../frontend-classic
API_URL=http://localhost:8099/api PORT=3100 node server.js
curl -s -o /dev/null -w '%{http_code}\n' http://localhost:3100/api/actuator/health   # 200
```

## 4. Requisitos

- Proyecto de Google Cloud con facturación activa.
- `gcloud` CLI instalado y autenticado (`gcloud auth login`).
- Docker o Cloud Build (este procedimiento usa Cloud Build, no requiere Docker local).
- Roles de tu usuario: Cloud Run Admin, Cloud Build Editor, Artifact Registry Admin, Service Account User.

## 5. Procedimiento de despliegue

Reemplazá `TU_PROYECTO` y `us-central1` según corresponda.

```bash
export PROJECT_ID=TU_PROYECTO
export REGION=us-central1
export REPO=agentic
gcloud config set project "$PROJECT_ID"

# 5.1 APIs necesarias
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com iam.googleapis.com

# 5.2 Repositorio de imágenes
gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGION"

# 5.3 Cuentas de servicio (una por servicio, mínimo privilegio)
gcloud iam service-accounts create backend-sa --display-name="Backend experimental"
gcloud iam service-accounts create frontend-sa --display-name="Frontend experimental"

# 5.4 Construir e subir imágenes (desde la raíz del repo)
gcloud builds submit backend  --tag "$REGION-docker.pkg.dev/$PROJECT_ID/$REPO/backend:v1"
gcloud builds submit frontend-classic --tag "$REGION-docker.pkg.dev/$PROJECT_ID/$REPO/frontend:v1"

# 5.5 Desplegar backend (privado, perfil dev con H2)
gcloud run deploy backend \
  --image "$REGION-docker.pkg.dev/$PROJECT_ID/$REPO/backend:v1" \
  --region "$REGION" \
  --no-allow-unauthenticated \
  --service-account "backend-sa@$PROJECT_ID.iam.gserviceaccount.com" \
  --set-env-vars "SPRING_PROFILES_ACTIVE=dev" \
  --memory 1Gi --cpu 1 --min-instances 0 --max-instances 1

BACKEND_URL=$(gcloud run services describe backend --region "$REGION" --format='value(status.url)')

# 5.6 Desplegar frontend (privado). API_URL apunta al backend + /api.
gcloud run deploy frontend \
  --image "$REGION-docker.pkg.dev/$PROJECT_ID/$REPO/frontend:v1" \
  --region "$REGION" \
  --no-allow-unauthenticated \
  --service-account "frontend-sa@$PROJECT_ID.iam.gserviceaccount.com" \
  --set-env-vars "API_URL=$BACKEND_URL/api" \
  --memory 512Mi --cpu 1 --min-instances 0 --max-instances 1

# 5.7 Permisos IAM
# La cuenta del frontend puede invocar el backend (necesario para el ID token).
gcloud run services add-iam-policy-binding backend --region "$REGION" \
  --member "serviceAccount:frontend-sa@$PROJECT_ID.iam.gserviceaccount.com" \
  --role roles/run.invoker

# Tu usuario puede invocar el frontend (necesario para el proxy).
gcloud run services add-iam-policy-binding frontend --region "$REGION" \
  --member "user:TU_EMAIL" \
  --role roles/run.invoker
```

## 6. Acceso desde el navegador

```bash
gcloud run services proxy frontend --region "$REGION" --port 8080
```

Abrí `http://localhost:8080` en el navegador. El proxy usa tu cuenta de Google y las llamadas a `/api` pasan por el frontend privado hacia el backend privado.

Si el puerto 8080 está ocupado, usá otro (`--port 9090`).

## 7. Comprobaciones

```bash
gcloud run services describe backend  --region "$REGION" --format='value(status.url)'
gcloud run services logs read backend  --region "$REGION" --limit 50
gcloud run services logs read frontend --region "$REGION" --limit 50

# Sin autenticación debe responder 403 (no hay acceso público):
curl -s -o /dev/null -w '%{http_code}\n' "$BACKEND_URL/api/actuator/health"
```

En los logs del backend deben aparecer las migraciones `Successfully applied 6 migrations` (Flyway, H2).

## 8. Limpieza (para no generar costos)

```bash
gcloud run services delete frontend --region "$REGION" --quiet
gcloud run services delete backend  --region "$REGION" --quiet
gcloud artifacts repositories delete "$REPO" --location "$REGION" --quiet
gcloud iam service-accounts delete "frontend-sa@$PROJECT_ID.iam.gserviceaccount.com" --quiet
gcloud iam service-accounts delete "backend-sa@$PROJECT_ID.iam.gserviceaccount.com" --quiet
```

## 9. Riesgos y limitaciones de esta prueba

- **Pérdida de datos:** H2 en memoria. Cada reinicio de instancia (escalado a cero, despliegue nuevo) borra todo y vuelve a aplicar Flyway.
- **Sin producción:** el secreto JWT del perfil `dev` es un valor de prueba fijo en `application-dev.yml`. No usar con datos reales.
- **Usuarios demo:** `DataSeeder` crea usuarios de ejemplo con rol ADMIN. Login sin verificación de contraseña (hallazgo P0 del diagnóstico).
- **Costos:** con `--min-instances 0` no hay costo ocioso relevante, pero Cloud Build y Artifact Registry sí generan cargos mínimos. Borrar los recursos al terminar.
- **Procedimiento no validado en la nube:** Docker y `gcloud` no están instalados en la máquina donde se preparó esto. Los comandos siguen la documentación de Cloud Run, pero deben probarse la primera vez.
- **Cuando se pase a PostgreSQL:** volver `ddl-auto` a `validate`, quitar `db/migration-h2`, y revisar el hallazgo de `columnDefinition = "jsonb"` (no compatible con H2).
