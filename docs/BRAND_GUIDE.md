# RINGVORA GM — Guía Oficial de Identidad Visual

**Título Oficial:** RINGVORA GM  
**Subtítulo:** Wrestling Promotion Simulator  
**Estudio Desarrollador:** ROMVORA STUDIOS  
**Lema Oficial:** *Build your wrestling empire.*

---

## 1. Paleta Oficial

| Rol | Nombre | Hex | Uso |
|-----|--------|-----|-----|
| Fondo Primario | Obsidian Night | `#07090D` / `#0B0E14` | Fondos base, splash screens, barras |
| Superficie | Slate Broadcast | `#141923` | Tarjetas, paneles, modales |
| Acento Primario | Championship Gold | `#E5A93C` | Logotipo, títulos, botones principales, bordes activos |
| Acento Secundario | Arena Crimson | `#DC2626` / `#EF4444` | Acción en vivo, PPVs, alertas críticas, énfasis |
| Texto Principal | Pure Chalk | `#F1F5F9` | Titulares y cuerpo de lectura |
| Texto Secundario | Steel Mute | `#94A3B8` | Etiquetas, subtítulos, metadatos |

---

## 2. Tipografía

- **Display / Titulares:** `Barlow Condensed` (600, 700, 800) — mayúsculas y tracking compacto para encabezados de arena y marca.
- **UI / Lectura:** `Plus Jakarta Sans` (400, 500, 600, 700) — legibilidad clara en paneles de gestión y móvil.
- **Métricas / Cifras:** `JetBrains Mono` (500, 700) — `tabular-nums` para finanzas, ratings, edades y semanas.

---

## 3. Catálogo de Activos Oficiales

### En `src/assets/branding/`
- `ringvora_gm_emblem.webp` — Emblema principal oficial (escudo hexagonal dorado/carmesí con cuadrilátero y corona).
- `ringvora_gm_emblem_512.png` — Versión PNG maestra 512×512.
- `ringvora_gm_icon.webp` — Símbolo minimalista de ícono de aplicación.
- `romvora_studios_mark.webp` — Sello oficial de **ROMVORA STUDIOS**.
- `ringvora_splash_landscape.webp` — Pantalla de arranque horizontal 1920×1080.
- `ringvora_splash_portrait.webp` — Pantalla de arranque vertical 1080×1920.

### En `public/` y `public/branding/`
- `public/favicon.png` (64×64) y `public/favicon-32x32.png` (32×32)
- `public/apple-touch-icon.png` (180×180)
- `public/pwa-192x192.png` (192×192)
- `public/pwa-512x512.png` (512×512)
- `public/pwa-maskable-512x512.png` (512×512 con área segura)
- `public/og-image.png` (1200×630 para tarjetas sociales)
- `src/assets/images/brand_mark.png` (128×128)

---

## 4. Identidad en Eventos y PPV

Cada PPV y evento especial mantiene una identidad visual y sonora propia (color primario, secundario, halo, emblema, animación de entrada, lema, sede, edición y tono sonoro) en la cinemática de entrada, cartelera, resultados, noticias e historial.

---

## 5. Android / Capacitor

- `appName`: `RingVora GM`
- `appId`: `com.ringsidegm.app` (conservado intencionalmente para mantener compatibilidad con instalaciones y actualizaciones previas; migrar solo en una nueva ficha de tienda).
