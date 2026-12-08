# Arquitectura: web, API y panel de Tasca Jarana

Estado: propuesta para la fase beta. Contrato de referencia: [`docs/api/openapi.yaml`](api/openapi.yaml), que refleja `src/api/contracts.ts`. Si hay discrepancia, manda el contrato y se corrigen ambos a la vez.

## 1. Tres repositorios

| Repo | Qué es | Quién lo usa |
|---|---|---|
| `tasca-jarana` | Web pública Astro 5 estática (este repo) | Clientes |
| `jarana-api` | API REST JSON, única fuente de verdad | Web y panel |
| `jarana-panel` | Aplicación interna del personal | Dueños y sala |

```mermaid
flowchart LR
  Cliente((Cliente)) -->|HTTPS| Web[tasca-jarana\nAstro estático]
  Cliente -. escanea QR .-> Web
  Web -->|GET público · POST reservas/pedidos| API[(jarana-api)]
  Panel[jarana-panel] -->|/v1/admin/* · JWT| API
  Panel <-.->|SSE /v1/admin/stream| API
  API --> DB[(PostgreSQL / D1)]
  API -->|WhatsApp · email| Notif[Proveedores de mensajería]
```

Regla: web y panel no comparten código, solo el contrato OpenAPI. Los tipos TypeScript se pueden generar desde `openapi.yaml` (`openapi-typescript`) en cada repo para evitar deriva.

## 2. Stack recomendado

**API: Node + Hono + PostgreSQL + Drizzle + Zod.**
- Hono corre igual en Node (VPS) y en Cloudflare Workers; no hay lock-in. Fastify es válida si se prefiere ecosistema de plugins, pero Hono da menos superficie y arranque en frío mínimo.
- Drizzle: esquema en TypeScript, migraciones SQL revisables, soporta Postgres y D1 (SQLite).
- Zod valida entrada y comparte forma con el contrato.
- **Despliegue, dos opciones:**
  - *VPS pequeño* (Hetzner/OVH, 5 a 8 EUR/mes) con Docker, Caddy y Postgres. SSE y transacciones sin límites; backups con `pg_dump`. **Recomendada para v1**: el volumen es de un solo local y se necesitan conexiones SSE largas y bloqueo de aforo transaccional.
  - *Cloudflare Workers + D1*: coste casi nulo y sin servidores que mantener, pero SSE exige Durable Objects y D1 es SQLite (menos cómodo para consultas de analítica). Viable si se prioriza coste cero; el código Hono/Drizzle se porta con cambios de driver.

**Panel: SvelteKit** (SPA con `adapter-static` o `adapter-node`).
- Es una app de uso intensivo con estado en vivo (reservas y comandas llegan por SSE); los stores de Svelte lo resuelven con poco código y poco JS, importante en tablets baratas de sala.
- Astro/React sería coherente con la web, pero Astro aporta poco en una app 100 % interactiva y React añade peso y boilerplate. PWA instalable en la tablet de cocina.

**Web**: se queda en Astro estático.

## 3. Autenticación y roles

- Login `POST /v1/admin/auth/login` → JWT de acceso (15 min, firma EdDSA/ES256) + refresh token opaco rotatorio (30 días, hash en BD).
- Contraseñas con argon2id; rate limit estricto por IP y email; 2FA TOTP opcional para `owner` (v1.1).
- Roles: `owner` (todo: carta, precios, horarios, mesas, borrado RGPD) y `staff` (reservas, comandas, marcar plato agotado). Se aplica por operación (campo `security` del OpenAPI).
- API pública: sin autenticación, protegida con rate limit por IP, honeypot (`website`), `Idempotency-Key` y CORS restringido al dominio de la web.
- SSE con `fetch` y cabecera Bearer (el `EventSource` nativo no la admite).

## 4. Modelo de datos

```mermaid
erDiagram
  VENUE ||--o{ OPENING_SLOT : tiene
  VENUE ||--o{ CLOSURE : tiene
  VENUE ||--o{ DINING_TABLE : tiene
  VENUE ||--o{ MENU_SECTION : tiene
  MENU_SECTION ||--o{ MENU_ITEM : contiene
  MENU_ITEM ||--o{ ITEM_ALLERGEN : declara
  DINING_TABLE ||--o{ RESERVATION : "asignada a"
  DINING_TABLE ||--o{ ORDER : origina
  ORDER ||--|{ ORDER_LINE : incluye
  MENU_ITEM ||--o{ ORDER_LINE : referencia
  STAFF_USER ||--o{ AUDIT_LOG : genera
  RESERVATION ||--o{ AUDIT_LOG : registra
  VENUE { uuid id string name string phone jsonb address }
  OPENING_SLOT { uuid id smallint day time open time close }
  CLOSURE { uuid id date date text reason jsonb slots }
  DINING_TABLE { uuid id string label enum zone int seats string token_hash bool active timestamptz token_rotated_at }
  MENU_SECTION { uuid id string name string intro int sort_order bool hidden }
  MENU_ITEM { uuid id uuid section_id string name int price_cents string price_label bool available bool orderable int sort_order timestamptz deleted_at }
  ITEM_ALLERGEN { uuid item_id enum allergen }
  RESERVATION { uuid id enum status date date time time int people string name string phone_e164 uuid table_id enum source text internal_note timestamptz created_at }
  ORDER { uuid id uuid table_id enum status int total_cents timestamptz created_at }
  ORDER_LINE { uuid id uuid order_id uuid item_id string name_snapshot int price_snapshot int quantity string note }
  STAFF_USER { uuid id string email string password_hash enum role }
  AUDIT_LOG { uuid id uuid actor_id string entity jsonb change timestamptz at }
  IDEMPOTENCY_KEY { string key string route string body_hash jsonb response timestamptz expires_at }
```

Notas: `ORDER_LINE` guarda copia de nombre y precio para que cambiar la carta no altere el histórico. El token de mesa se guarda hasheado; la URL del QR se muestra solo al crearlo o rotarlo. `ORDER` se llama `orders` en SQL (palabra reservada).

## 5. Ciclos de vida

### Reserva

```mermaid
stateDiagram-v2
  [*] --> pending: POST /v1/reservations
  [*] --> confirmed: alta manual del personal
  pending --> confirmed: staff confirma
  pending --> rejected: staff rechaza
  pending --> cancelled: cliente o staff
  confirmed --> seated: llega el cliente
  confirmed --> no_show: no se presenta
  confirmed --> cancelled: cliente o staff
  rejected --> [*]
  seated --> [*]
  no_show --> [*]
  cancelled --> [*]
```

`pending`, `confirmed` y `seated` ocupan aforo. Una `pending` sin respuesta en N horas (configurable) avisa al panel; no se auto-confirma. Cualquier otra transición devuelve `409`.

### Comanda

```mermaid
stateDiagram-v2
  [*] --> received: POST /v1/orders
  received --> preparing: cocina acepta
  received --> cancelled
  preparing --> served: sala entrega
  preparing --> cancelled
  served --> [*]
  cancelled --> [*]
```

## 6. Flujo QR

1. Cada mesa tiene un QR impreso con `https://tascajarana.es/carta?mesa=TOKEN` (token aleatorio de al menos 64 bits).
2. La web carga la carta y llama a `GET /v1/tables/{token}`; si existe, muestra "Mesa 5" y saluda a la mesa. Si es `404`, ignora el parámetro y muestra la carta normal.
3. Con `features.ordering = false` (beta y v1) la carta es solo lectura. Al activarse, los platos `orderable` muestran "Añadir" y el envío hace `POST /v1/orders` con `Idempotency-Key`.
4. La API recalcula precios, valida disponibilidad y emite `order.created` por SSE.
5. Si un QR se compromete o la mesa cambia de sitio: `POST /v1/admin/tables/{id}/rotate-token` e imprimir de nuevo. El token anterior deja de resolverse al instante.

Mitigación de abuso (pedidos falsos desde fuera del local): rate limit por token e IP, máximo de comandas abiertas por mesa, y en v2 el panel permite bloquear pedidos por mesa. Nota: `contracts.ts` menciona `/mesa/{token}`; la ruta acordada es `/carta?mesa=TOKEN` y conviene actualizar ese comentario.

## 7. Notificaciones

- **Panel (tiempo real):** SSE `GET /v1/admin/stream` con `reservation.created|updated`, `order.created|updated`, `menu.item_availability`. Reconexión con `Last-Event-ID`; si no se puede reanudar, `resync` y recarga. Sonido y aviso visual en la tablet.
- **Cliente:** al confirmar o rechazar una reserva, mensaje por WhatsApp (plantilla aprobada de WhatsApp Business Cloud API) y, si hay email, correo transaccional. El teléfono es obligatorio, el email no existe en el contrato actual.
- **Personal:** aviso por email o WhatsApp al dueño si hay reservas `pending` sin atender.
- Envíos asíncronos con cola y reintentos; el fallo de un envío nunca bloquea la reserva.

## 8. RGPD

- **Minimización:** solo nombre, teléfono y nota. Sin cuentas de cliente, sin email obligatorio, sin cookies de seguimiento en la web.
- **Base legal:** ejecución de la reserva (art. 6.1.b); se informa en el formulario con enlace a la política de privacidad. Marketing solo con casilla de consentimiento separada y sin marcar.
- **Retención:** datos personales de la reserva 12 meses tras la fecha; después se anonimizan (`name`, `phone` a nulo) conservando contadores. Comandas no llevan datos personales.
- **Derechos:** `DELETE /v1/admin/reservations/{id}` anonimiza bajo petición del titular. Registro de auditoría sin datos personales en claro.
- **Seguridad:** TLS, cifrado de disco, copias cifradas, acceso del personal por rol, logs sin teléfonos completos. Alérgenos: la carta es informativa; la responsabilidad de la información al cliente sigue siendo del local.

## 9. Cómo pasa la web de datos estáticos a la API

`src/api/index.ts` ya implementa el cambio:

- Sin `PUBLIC_API_URL`: `staticApi` (datos de `src/data/site.ts`, reserva por WhatsApp con `handoff`).
- Con `PUBLIC_API_URL=https://api.tascajarana.es`: `createHttpApi`. Las lecturas (`features`, `venue`, `hours`, `menu`) caen a datos estáticos si la API falla, de modo que un despliegue nunca rompe la web. Las escrituras (`reserve`, `order`) muestran el error.
- **Build time:** Astro lee `menu`, `hours` y `venue` al construir. Para que los cambios del panel se reflejen sin tocar código, la API dispara un webhook de rebuild (Cloudflare Pages/Netlify/GitHub Actions) al guardar carta u horarios, con debounce de unos minutos. Las pantallas dinámicas (disponibilidad, mesa, pedido) consultan en el navegador.
- **Feature flags:** `GET /v1/features` (`reservations`, `qrMenu`, `ordering`) gobierna la UI. Se activan por entorno en el panel o configuración de la API, sin redeploy de la web.
- CORS: la API admite solo el origen de la web (y `localhost` en desarrollo).

## 10. Hoja de ruta

| Fase | Alcance | Criterio de salida |
|---|---|---|
| **Beta** (ahora) | Web estática; reservas por WhatsApp (`handoff`); carta provisional; contrato OpenAPI cerrado | El local valida la beta |
| **v1** | `jarana-api` con público + reservas + horarios + carta; `jarana-panel` con reservas, edición de carta y horarios, plato agotado; SSE; WhatsApp al confirmar; `features.reservations = true` | El personal gestiona todas las reservas desde el panel durante 2 semanas |
| **v2** | Mesas y QR (`qrMenu`), pedidos desde mesa (`ordering`), pantalla de cocina (comandas en vivo), impresión de QR | Servicio completo con comandas digitales en una zona piloto |
| **v3** | Analítica (ocupación, no-shows, platos más pedidos, horas punta), exportaciones, recordatorios automáticos anti no-show, 2FA y roles adicionales | Decisiones de carta y turnos basadas en datos |

Riesgos a vigilar: dependencia del WhatsApp Business API (coste y aprobación de plantillas), pedidos falsos por QR, y mantener la carta actualizada (si el panel es incómodo, la carta vuelve a quedar obsoleta).
