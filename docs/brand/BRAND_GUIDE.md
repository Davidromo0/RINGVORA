# Guía Oficial de Identidad Visual — RINGVORA GM

- **Título oficial:** `RINGVORA GM`
- **Subtítulo:** `Wrestling Promotion Simulator`
- **Estudio:** `ROMVORA STUDIOS`
- **Lema oficial:** *Build your wrestling empire.*

## Paleta Oficial

| Token | Hex | Uso |
|---|---|---|
| Obsidian Void | `#07090D` | Fondos cinematográficos / menús principales |
| Broadcast Dark | `#0B0E14` | Fondo base de app, splash screen y barra de estado |
| Studio Surface | `#141923` | Tarjetas, paneles y cajones |
| Elevated Panel | `#1B2230` | Estados activos y elementos elevados |
| Championship Gold | `#E5A93C` | Acento primario, monograma `GM`, títulos e indicadores clave |
| Highlight Gold | `#FFF0A8` | Destellos metálicos y bordes de insignia |
| Main Event Crimson | `#DC2626` | CTA de emisión, rivalidades críticas, emblema inferior |
| Arena Sky | `#38BDF8` | Datos informativos y métricas de rendimiento |
| Ledger Emerald | `#10B981` | Beneficios financieros y estados positivos |
| Primary Ink | `#F1F5F9` | Texto principal |
| Secondary Ink | `#94A3B8` | Etiquetas y descripciones |

## Tipografías

- **Display / Broadcast:** `Barlow Condensed` (700/800) — títulos, marcadores, cabeceras PPV.
- **Interfaz / Lectura:** `Plus Jakarta Sans` (400–700) — cuerpo, tarjetas y botones.
- **Datos / Tablas:** `JetBrains Mono` (500/700) — presupuestos, fechas, ratings, estadísticas.

## Recursos Generados (`docs/brand/`)

| Archivo | Resolución | Uso |
|---|---|---|
| `emblem.png` | `512×512` (transparente) | Símbolo principal, cabecera, `src/assets/images/brand_mark.png` |
| `logo-horizontal.png` | `1200×320` | Cabeceras, web, prensa |
| `logo-alternate.png` | `1200×320` | Variante alternativa Carmesí/Oro para PPV |
| `logo-vertical.png` | `800×800` | Portadas cuadradas, redes, tarjetas |
| `romvora-studios-logo.png` | `900×240` | Créditos y pantalla de estudio |
| `app-icon-1024.png` | `1024×1024` (RGB sin alfa) | Icono maestro iOS App Store / IPA / Google Play |
| `app-icon-512.png` | `512×512` (RGB) | Icono PWA y distribución |
| `splash-portrait-1280x1920.png` | `1280×1920` | Splash vertical `#0B0E14` |
| `splash-landscape-1920x1280.png` | `1920×1280` | Splash horizontal `#0B0E14` |
| `og-image.png` | `1200×630` (RGB) | OpenGraph / Twitter / Discord / itch.io |

## Identificador Técnico

- **Nombre visible al usuario:** `RingVora GM`
- **ID técnico de paquete (`appId`):** `com.ringsidegm.app` *(se conserva deliberadamente para no romper compatibilidad con instalaciones, claves de guardado `ringside_gm_*` ni actualizaciones existentes).*
