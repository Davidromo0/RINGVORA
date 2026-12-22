# Guía de Estilo — Fábrica de Renders (RingSide GM)

- **Formato de entrega**: `2:3` WebP con canal alfa transparente (cero SVG).
  - **Full**: `src/assets/renders/full/<id>.webp` · máx. `768×1152` px · `≤ 450 KB`
  - **Thumb**: `src/assets/renders/thumb/<id>.webp` · `256×384` px · `≤ 90 KB`
- **Encuadre obligatorio**: cuerpo completo de la punta de la cabeza/máscara a las suelas de ambas botas, margen mínimo `6%`, ángulo 3/4 frontal.
- **Fondo de captura**: verde croma plano sólido `#00FF00` sin sombras de suelo ni accesorios externos. Evitar verde neón idéntico al croma en el vestuario (usar esmeralda oscuro/teal si el personaje lleva verde).
- **Iluminación**: key light limpia de estudio + rim light fría de arena para unificar todos los luchadores al componerse sobre fondos oscuros (`#0B0E14` / `#141923`).
- **Negative prompt base**: `text, logo, watermark, cropped feet, cropped head, floor shadow, crowd, ring ropes, extra limbs, distorted hands, cartoon, anime, 2D flat drawing, green spill`.
- **Procesamiento automático**:
  ```bash
  node docs/render-factory/process-render.mjs <input.jpg> <id>
  ```
  Realiza flood-fill de croma desde los 4 bordes + limpieza de bolsillos `#00FF00` puros + despill verde + feather 1px + recorte inteligente + generación de `full` y `thumb` WebP + verificación de presupuesto de peso.
- **Actualización de manifiesto y cobertura**:
  ```bash
  node scripts/build-asset-manifest.mjs
  node scripts/check-render-coverage.mjs
  ```
