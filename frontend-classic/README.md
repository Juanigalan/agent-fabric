# Agentic Fabric · Espacio de entrega

Rediseño visual del frontend de Agentic Fabric al diseño Santander especificado en el paquete de referencia.

## Ejecutar

```bash
cd frontend-classic
npm start
```

Abrir `http://localhost:3000`.

### Variables de entorno

| Variable | Descripción | Por defecto |
|---|---|---|
| `PORT` | Puerto HTTP. Cloud Run lo inyecta automáticamente. | `3000` (local), `8080` (imagen Docker) |
| `API_URL` | URL del backend incluyendo `/api`, p. ej. `https://<backend>.run.app/api`. **Obligatoria en Cloud Run.** | `http://localhost:8080/api` |
| `BACKEND_ID_TOKEN` | `true` fuerza el envío de ID token fuera de Cloud Run. | no definida |

## Pruebas

```bash
npm test
```

Ejecuta `tests/proxy.test.js` (proxy Express, con backend y metadata server simulados). No requiere credenciales.

## Despliegue en Cloud Run (backend privado con IAM)

El backend no es público. El proxy `/api` de este servidor obtiene un ID token de la cuenta de servicio del frontend desde el metadata server de Cloud Run (audiencia = origen de `API_URL`) y lo envía en `X-Serverless-Authorization`. El JWT de la aplicación viaja en `X-App-Token`. No se usan claves ni credenciales en el repositorio.

Requisitos:

1. La cuenta de servicio del frontend tiene el rol `roles/run.invoker` sobre el servicio backend.
2. El backend sigue con ingreso restringido (no `allUsers`).
3. El frontend se despliega como servicio separado con `API_URL` apuntando a la URL del backend.

```bash
gcloud run deploy agentic-fabric-frontend \
  --source frontend-classic \
  --region southamerica-east1 \
  --allow-unauthenticated \
  --set-env-vars API_URL=https://<URL_DEL_BACKEND>/api
```

`--allow-unauthenticated` solo hace público el frontend. El backend se mantiene privado.

## URLs de demo

- Login: `http://localhost:3000`
- Génesis: `http://localhost:3000/?autostart=architect&stage=genesis&section=work`
- Entregables: `http://localhost:3000/?autostart=architect&stage=genesis&section=work&modal=deliverables`
- Motor: `http://localhost:3000/?autostart=architect&stage=genesis&section=work&modal=motor`
- Kanban: `http://localhost:3000/?autostart=architect&stage=genesis&section=work&modal=kanban`
- Business Model: `http://localhost:3000/?autostart=architect&stage=business&section=work&subtab=model`
- Entidades: `http://localhost:3000/?autostart=architect&stage=business&section=work&subtab=entities`
- Diagramas: `http://localhost:3000/?autostart=architect&stage=business&section=work&subtab=diagrams`
- Go-Fabric: `http://localhost:3000/?autostart=analyst&stage=gofabric&section=work`

> ⚠️ **Demo · DATOS FICTICIOS**: todo el contenido es ilustrativo. No se ejecutan acciones reales contra sistemas externos.
