# Reglas de trabajo — farolabs.pro

Estas reglas valen para cualquier persona o modelo de IA que trabaje en este
repositorio. Son obligatorias, aunque parezcan redundantes. Si una regla no
se puede cumplir, **detente y pregunta** antes de seguir.

## 0. Antes de empezar

1. Lee este archivo completo y luego `SPEC.md` (la especificación del sitio).
2. Responde y escribe en **español** (commits, PR, comentarios, documentación).
3. El sitio es **HTML, CSS y JS estático**. No hay build, ni framework, ni
   dependencias. No agregues ninguno sin aprobación explícita.

## 1. Cómo se publica el sitio

- GitHub Pages publica la rama **`main`**, carpeta raíz, en
  https://farolabs.pro (dominio en `CNAME`).
- **Todo lo que llega a `main` sale a producción en uno o dos minutos.**
- Por eso `main` está **protegida**: solo acepta cambios mediante Pull Request.

## 2. Flujo de trabajo (GitHub Flow)

1. Actualiza `main`: `git checkout main && git pull`.
2. Crea **una rama por cambio** desde `main`, con un prefijo según el tipo:
   - `seo/…` — metadatos, sitemap, robots, datos estructurados.
   - `diseno/…` — CSS, maquetación, animaciones.
   - `contenido/…` — textos del sitio.
   - `fix/…` — corrección de errores.
   - `docs/…` — SPEC, este archivo, documentación.

   Ejemplo: `git checkout -b diseno/bitacora-contraste`.
   Un cambio = una rama = un tema. No mezcles temas.
3. Haz commits pequeños y descriptivos, en español, en modo imperativo
   (ej.: «Corregir contraste del texto de la Bitácora»).
4. Revisa en local (sección 4).
5. Sube la rama: `git push -u origin <rama>`.
6. Abre un **Pull Request hacia `main`** con la plantilla de la sección 6.
7. **El dueño del sitio aprueba y fusiona.** Un modelo de IA nunca fusiona
   un PR ni publica sin la confirmación explícita del dueño en esa misma
   conversación.
8. Después de fusionar, borra la rama (en GitHub y en local).

### Prohibido

- Hacer commit o push directo a `main`.
- `git push --force` a `main`, o reescribir historia ya publicada.
- Fusionar sin revisar en local.
- Desactivar la protección de `main` para «ir más rápido».

## 3. Reglas del repositorio

### 3.1 El repositorio es público

Nunca agregues nada privado: claves, tokens, contraseñas, IDs de hojas de
cálculo, datos de clientes, documentos internos de la empresa ni código de
backend con credenciales. Si dudas, no lo subas y pregunta.

Excepción conocida: la URL del Apps Script en `index.html`
(`window.FAROLABS_FORM_ENDPOINT`) es pública por diseño; el formulario la
necesita. `backend/apps-script.js` es una plantilla sin el ID real.

### 3.2 Las imágenes deben estar versionadas

`assets/**` y `favicon.svg` forman parte del sitio. Un `.gitignore` genérico
las borró una vez y producción quedó sin íconos.

- **No quites** la excepción al final de `.gitignore` (`!assets/**`,
  `!favicon.svg`).
- Toda imagen nueva va dentro de `assets/`. Fuera de esa carpeta, `.gitignore`
  ignora `*.png`, `*.svg`, `*.jpg`, etc.
- Antes de cada PR, comprueba: `git ls-files assets favicon.svg`.

### 3.3 Solo el sitio se publica en farolabs.pro

GitHub Pages publica todo lo que está en la raíz del repo. `_config.yml`
excluye lo que no es parte del sitio (SPEC, estas reglas, `backend/`).

- Todo archivo o carpeta nuevo que **no** sea del sitio (documentación, notas,
  scripts) se agrega a `exclude` en `_config.yml` **en el mismo PR**.
- **No borres** `_config.yml` ni agregues `.nojekyll`: desactivaría esa lista y
  los archivos internos volverían a quedar públicos en el dominio.
- Después de fusionar, comprueba que responden 404:
  `curl -s -o /dev/null -w "%{http_code}\n" https://farolabs.pro/SPEC.md`

### 3.4 `SPEC.md` es la fuente de verdad

- Si cambias comportamiento, diseño o textos, **actualiza `SPEC.md` en el
  mismo PR**. Los textos marcados como «literal» deben coincidir con el HTML.
- Si algo del pedido contradice `SPEC.md`, pregunta antes de cambiarlo.

## 4. Revisión local (obligatoria antes del PR)

1. Levanta un servidor desde la raíz del repo:
   `python3 -m http.server 8000` y abre http://localhost:8000.
2. Revisa en **escritorio (~1280 px) y móvil (~390 px)**.
3. Prueba el panel «Necesito ayuda»: abrir, cerrar, validación del formulario.
   No envíes datos reales: el formulario escribe en la hoja de producción.
4. Si tocaste animaciones, prueba con `prefers-reduced-motion: reduce`.
5. Revisa la consola del navegador: sin errores.

## 5. Calidad mínima

- **Accesibilidad**: contraste WCAG AA (4,5:1 texto normal, 3:1 texto grande);
  textos alternativos en imágenes; navegación con teclado.
- **Animaciones**: toda animación respeta `prefers-reduced-motion`.
- **SEO**: no elimines title, description, canonical, Open Graph ni el JSON-LD.
  Si cambias una página, actualiza su `lastmod` en `sitemap.xml`.
- **Voz del sitio**: «nosotros» y trato de «tú».

## 6. Plantilla de Pull Request

```
## Qué cambia
<una o dos frases>

## Por qué
<motivo>

## Cómo lo revisé
- [ ] Escritorio y móvil en local
- [ ] Imágenes versionadas (`git ls-files assets favicon.svg`)
- [ ] SPEC.md actualizada (o no aplica)
- [ ] Sin datos privados
```
