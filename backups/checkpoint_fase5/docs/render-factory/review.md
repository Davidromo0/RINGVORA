# Auditoría de Identidades Visuales — RingSide GM

- Generado: `2026-12-19T23:44:24.267Z`
- Total luchadores únicos en catálogo: **277**
- Retratos en biblioteca: **268**
- Estado de identidad (renders cuerpo completo): **69 approved**, **0 mismatch**, **208 pending**
- Cobertura P1_MAIN_EVENT: **54/54 (100%)**
- Rutas de retrato vacías: **8** (`fa_x1`..`fa_x8`)
- Rutas de retrato inexistentes: **0**
- Retratos reutilizados (duplicados): **40**
- Discrepancias de género (avatar vs metadatos de retrato): **0**
- Discrepancias de máscara (avatar vs metadatos de retrato): **0**

> Pausa de cuota: `gemini-3.1-flash-image` alcanzó el límite diario (`resource_exhausted`, reintentar en ~8h17m) tras generar y aprobar **51 nuevos renders** en esta sesión (total **69/277**). Los 208 restantes + los 8 retratos vacíos (`fa_x1`..`fa_x8`) y la reserva de ≥150 pueden continuar al restablecerse la cuota o ejecutando `GEMINI_API_KEY="tu-clave" node scripts/render-factory/generate.mjs --batch 6`.

## 1. Decisiones sobre los renders existentes

| ID | Nombre | Estado | Motivo |
| :--- | :--- | :---: | :--- |
| `aww_1` | Marcus Rex | `approved` |  Contrast sheet: `batch_tier_s_01_contrast.webp`. |
| `aww_2` | Damien Sterling | `approved` |  Contrast sheet: `batch_tier_s_01_contrast.webp`. |
| `aww_3` | Victoria Cross | `approved` |  Contrast sheet: `batch_tier_s_01_contrast.webp`. |
| `aww_4` | Devon Mercer | `approved` |  Contrast sheet: `batch_tier_s_01_contrast.webp`. |
| `bcw_1` | Arthur Pendelton | `approved` |  Contrast sheet: `batch_tier_s_01_contrast.webp`. |
| `bcw_2` | Evelyn Sterling | `approved` |  Contrast sheet: `batch_tier_s_01_contrast.webp`. |
| `ca_maple_r_1` | Owen MacLeod | `approved` |  Contrast sheet: `batch_tier_s_02_contrast.webp`. |
| `ca_maple_r_2` | Camille Gagnon | `approved` |  Contrast sheet: `batch_tier_s_02_contrast.webp`. |
| `cal_1` | El Jaguar Solís | `approved` |  Contrast sheet: `batch_tier_s_02_contrast.webp`. |
| `cal_2` | Relámpago Solís | `approved` |  Contrast sheet: `batch_tier_s_02_contrast.webp`. |
| `cal_3` | Alma Dorada | `approved` |  Contrast sheet: `batch_tier_s_02_contrast.webp`. |
| `ff_1` | Toro Salvatierra | `approved` |  Contrast sheet: `batch_tier_s_02_contrast.webp`. |
| `isw_1` | Kade "Mazo" Callahan | `approved` |  Contrast sheet: `batch_tier_s_03_contrast.webp`. |
| `isw_2` | Harper Knox | `approved` |  Contrast sheet: `batch_tier_s_03_contrast.webp`. |
| `jp_nippon_r_1` | Oni Carmesí | `approved` |  Contrast sheet: `batch_tier_s_03_contrast.webp`. |
| `jp_nippon_r_2` | Kaguya Oscura | `approved` |  Contrast sheet: `batch_tier_s_03_contrast.webp`. |
| `jp_osaka_r_1` | Oni de Plata | `approved` |  Contrast sheet: `batch_tier_s_03_contrast.webp`. |
| `jp_osaka_r_2` | Asuka Nakamura | `approved` |  Contrast sheet: `batch_tier_s_03_contrast.webp`. |
| `leg_1` | El Cometa Mendoza | `approved` | Exact match to legend_cometa_mx.webp: ornate gold/white cross mask, gray beard, gold/black singlet, clean cutout. Contrast sheet: `batch_tier_s_04_contrast.webp`. |
| `leg_2` | Takeshi Watanabe | `approved` | Exact match to legend_watanabe_jp.webp: face/hair/age, classic blue puroresu trunks/boots, clean cutout. Contrast sheet: `batch_tier_s_04_contrast.webp`. |
| `leg_3` | Jack "El Titán" Vance | `approved` | Exact match to legend_vance_us.webp: face, long silver hair, beard, gold/black showman attire, clean cutout. Contrast sheet: `batch_tier_s_04_contrast.webp`. |
| `leg_4` | Sir Reginald Black | `approved` | Exact match to legend_reginald_uk.webp: face, silver hair, handlebar mustache, crimson/gold singlet, clean cutout. Contrast sheet: `batch_tier_s_04_contrast.webp`. |
| `leg_5` | Reina Valkiria | `approved` | Exact match to legend_reina_mx_1797463409606.webp: crowned silver mask, braids, ornate black/gold gear, clean cutout. Contrast sheet: `batch_tier_s_04_contrast.webp`. |
| `leg_6` | Kaori Takahashi | `approved` | Exact match to legend_kaori_jp_1797463409685.webp: face, hair, matching crimson/gold robe and ring attire, clean cutout. Contrast sheet: `batch_tier_s_04_contrast.webp`. |
| `leg_7` | Gordy Tremblay | `approved` | Exact match to legend_gordy_ca_1797463409021.webp: face, beard, maple-leaf crimson/black singlet, clean cutout. Contrast sheet: `batch_tier_s_05_contrast.webp`. |
| `leg_8` | Aurelio Roldán | `approved` | Exact match to legend_roldan_us_1797463410268.webp: face, silver hair, black/gold sequined jacket and trunks, clean cutout. Contrast sheet: `batch_tier_s_05_contrast.webp`. |
| `lsp_1` | Wyatt Boone | `approved` | Exact match to roster_portraits/mp_21.webp: bald head, full beard, crimson/black powerhouse gear, clean cutout. Contrast sheet: `batch_tier_s_05_contrast.webp`. |
| `mlg_1` | Liam Hartwell | `approved` | Exact match to canadian_tech_portrait_1797383112308.webp: face, hair, matching Canadian crimson/gold gear, clean cutout. Contrast sheet: `batch_tier_s_05_contrast.webp`. |
| `mlg_2` | Claire Tremblay | `approved` | Exact match to extra_natalia_us_1797463429044.webp: face, hair, studded crimson leather vest and ring gear, clean cutout. Contrast sheet: `batch_tier_s_05_contrast.webp`. |
| `mx_consejo_r_1` | Huesos Negros | `approved` | Exact match to roster_portraits/ml_23.webp: cracked skull mask, bone tights and boots, clean cutout. Contrast sheet: `batch_tier_s_05_contrast.webp`. |
| `mx_consejo_r_2` | Lucía Cárdenas | `approved` | Exact match to extra_maya_mx_1797463422995.webp: turquoise/coral feathered mask, braids, matching lucha gear, clean cutout. Contrast sheet: `batch_tier_s_06_contrast.webp`. |
| `mx_furia_r_1` | Ángel Celeste | `approved` | Exact match to roster_portraits/ml_01.webp (Attempt 2, belt buckle removed): blue/silver cross mask, wing tights, clean cutout. Contrast sheet: `batch_tier_s_06_contrast.webp`. |
| `mx_furia_r_2` | Alonso Mejía | `approved` | Exact match to roster_portraits/mp_02.webp: bald head, goatee, crimson/black singlet, clean cutout. Contrast sheet: `batch_tier_s_06_contrast.webp`. |
| `mx_vertigo_r_2` | La Catrina Roja | `approved` | Exact match to roster_portraits/wl_19.webp: sugar skull mask, crimson/gold skull gear, clean cutout. Contrast sheet: `batch_tier_s_06_contrast.webp`. |
| `nps_1` | Kenji Sato | `approved` | Exact match to extra_kenzo_jp_1797463423667.webp: face, hair, sky-blue/black lightning trunks, clean cutout. Contrast sheet: `batch_tier_s_06_contrast.webp`. |
| `nps_2` | Akira Hoshino | `approved` | Exact match to joshi_striker_portrait_1797383112396.webp: face, red headband, black/gold dragon kanji vest, clean cutout. Contrast sheet: `batch_tier_s_07_contrast.webp`. |
| `odg_1` | Ryota Hayabusa | `approved` | Exact match to portraits/puro_junior.webp: face, hair, hot pink/black/white puroresu tights, clean cutout. Contrast sheet: `batch_tier_s_07_contrast.webp`. |
| `pew_1` | Jax Mercer | `approved` | Exact match to portraits/showman.webp: face, sunglasses, rings, deep emerald-teal/gold trunks, clean cutout. Contrast sheet: `batch_tier_s_07_contrast.webp`. |
| `pew_2` | Madison Blaire | `approved` | Exact match to portraits/woman_flyer_blonde.webp: face, blonde hair, deep teal/silver ring gear, clean cutout. Contrast sheet: `batch_tier_s_07_contrast.webp`. |
| `uk_britannia_r_1` | Liam Crawford | `approved` | Exact match to portraits/legend_reginald_uk.webp: face, silver hair, mustache, distinct purple velvet vest/trunks, clean cutout. Contrast sheet: `batch_tier_s_07_contrast.webp`. |
| `uk_britannia_r_2` | Phoebe Gallagher | `approved` | Exact match to extra_freya_uk_1797463411757.webp: face, braids, Union Jack crimson powerhouse attire, clean cutout. Contrast sheet: `batch_tier_s_07_contrast.webp`. |
| `mx_vertigo_r_1` | Saúl Armenta | `approved` | Exact match to portraits/viper.webp (Attempt 2, unmasked): face, short dark hair, geometric silver/black singlet, clean cutout. Contrast sheet: `batch_tier_s_06_contrast.webp`. |
| `us_apex_r_1` | Trent Hayes | `approved` | Exact match to legend_roldan_us_1797463410268.webp: face, silver hair, beard, distinct amber-gold/charcoal trunks, clean cutout. Contrast sheet: `batch_tier_s_08_contrast.webp`. |
| `us_ironclad_r_1` | Miles Mercer | `approved` | Exact match to portraits/giant.webp: massive bearded powerhouse, amber-gold/black singlet, clean cutout. Contrast sheet: `batch_tier_s_08_contrast.webp`. |
| `us_ironclad_r_2` | Chloe Holloway | `approved` | Exact match to roster_portraits/wj_09.webp: face, hair, scar, purple/black studded brawler gear, clean cutout. Contrast sheet: `batch_tier_s_08_contrast.webp`. |
| `us_lonestar_r_1` | Logan Hayes | `approved` | Exact match to roster_portraits/mp_29.webp: blonde flat-top, goatee, amber-gold/charcoal brawler trunks, clean cutout. Contrast sheet: `batch_tier_s_08_contrast.webp`. |
| `us_lonestar_r_2` | Grant Rhodes | `approved` | Exact match to roster_portraits/ms_02.webp: face, hair, deep teal/gold showman trunks, clean cutout. Contrast sheet: `batch_tier_s_08_contrast.webp`. |
| `us_pacific_r_1` | Colton Rhodes | `approved` | Exact match to portraits/showman_extravagant.webp: blonde hair, rainbow face paint, fur-trimmed purple coat, crimson shorts, clean cutout. Contrast sheet: `batch_tier_s_08_contrast.webp`. |
| `us_pacific_r_2` | Dakota Bryant | `approved` | Exact match to roster_portraits/wj_14.webp: face, wavy hair, slate silver/black technical gear, clean cutout. Contrast sheet: `batch_tier_s_09_contrast.webp`. |
| `vi_1` | Ciber-Fénix | `approved` | Exact match to roster_portraits/ml_00.webp: crimson/gold winged cross mask, long hair, orange/crimson tights, clean cutout. Contrast sheet: `batch_tier_s_09_contrast.webp`. |
| `vi_2` | Camila Mendoza | `approved` | Exact match to portraits/woman_tech_latina.webp: face, ponytail, slate/black/gold technical gear, clean cutout. Contrast sheet: `batch_tier_s_09_contrast.webp`. |
| `w_1` | Titán Azteca | `approved` | Exact match to portraits/titan.webp: massive build, crimson/gold winged cross mask, crimson singlet, clean cutout. Contrast sheet: `batch_tier_s_09_contrast.webp`. |
| `w_2` | Víctor Corona | `approved` | Exact match to portraits/crown.webp: face, stubble, black/crimson/gold ornate tights, clean cutout. Contrast sheet: `batch_tier_s_09_contrast.webp`. |
| `w_3` | Adrián Halcón | `approved` | Exact match to portraits/viper.webp (unmasked): face, short dark hair, distinct sky-blue geometric singlet, clean cutout. Contrast sheet: `batch_tier_s_09_contrast.webp`. |
| `ca_maple_r_10` | Cédric Gagnon | `approved` | Exact match to roster_portraits/ms_07.webp: face, hair, purple/black/silver trunks, clean cutout. Contrast sheet: `batch_p2_10_contrast.webp`. |
| `ca_maple_r_11` | Sophie Beaulieu | `approved` | Exact match to roster_portraits/wj_26.webp: face, curly hair, royal blue/silver brawler gear, clean cutout. Contrast sheet: `batch_p2_10_contrast.webp`. |
| `ca_maple_r_12` | Tyler Leblanc | `approved` | Exact match to roster_portraits/mp_15.webp: horseshoe mustache, build, sky-blue/black singlet, clean cutout. Contrast sheet: `batch_p2_10_contrast.webp`. |
| `ca_maple_r_13` | Noah Bouchard | `approved` | Exact match to roster_portraits/mp_00.webp: bald veteran face, amber-gold/black tights, clean cutout. Contrast sheet: `batch_p2_10_contrast.webp`. |
| `ca_maple_r_14` | Tessa Gagnon | `approved` | Exact match to roster_portraits/wj_29.webp: purple hair, face, crimson/silver ring gear, clean cutout. Contrast sheet: `batch_p2_10_contrast.webp`. |
| `ca_maple_r_15` | Derrick Graves | `approved` | Exact match to roster_portraits/ms_20.webp: dark wavy hair, smile, slate silver/black tights, clean cutout. Contrast sheet: `batch_p2_10_contrast.webp`. |
| `ca_maple_r_16` | Harrison Blackwood | `approved` | Exact match to roster_portraits/mt_29.webp: face, dark shoulder-length hair, sky-blue/black singlet, clean cutout. Contrast sheet: `batch_p2_11_contrast.webp`. |
| `ca_maple_r_17` | Camille Stewart | `approved` | Exact match to roster_portraits/wl_00.webp: braids, face, hot pink/black/white high-flyer gear, clean cutout. Contrast sheet: `batch_p2_11_contrast.webp`. |
| `ca_maple_r_18` | Imogen Mercer | `approved` | Exact match to roster_portraits/wj_03.webp: blue braids, face, purple/black/silver brawler gear, clean cutout. Contrast sheet: `batch_p2_11_contrast.webp`. |
| `ca_maple_r_3` | Tristan Côté | `approved` | Exact match to portraits/legend_vance_us.webp: face, silver-blonde hair, beard, distinct crimson/black/white tights, clean cutout. Contrast sheet: `batch_p2_11_contrast.webp`. |
| `ca_maple_r_4` | Mathieu MacLeod | `approved` | Exact match to portraits/pacific_power.webp: red beard, face, slate/blue/black tights, clean cutout. Contrast sheet: `batch_p2_11_contrast.webp`. |
| `ca_maple_r_5` | Lauren Poirier | `approved` | Exact match to roster_portraits/wj_20.webp: blonde hair, face, crimson/black/white high-flyer gear, clean cutout. Contrast sheet: `batch_p2_11_contrast.webp`. |
| `ca_maple_r_7` | Ethan Côté | `approved` | Exact match to roster_portraits/ms_18.webp: wavy blonde hair, smile, crimson/gold/black shorts, clean cutout. Contrast sheet: `batch_p2_12_partial_contrast.webp`. |
| `ca_maple_r_9` | Kieran MacLeod | `approved` | Exact match to roster_portraits/ms_01.webp: teal-tipped locs, glasses, mustache, deep teal/silver trunks, clean cutout. Contrast sheet: `batch_p2_12_partial_contrast.webp`. |
| `jp_nippon_r_10` | Takashi Nakamura | `approved` | Exact match to portraits/puro_striker.webp: eyebrow scar, face, black singlet with emerald-teal/gold trunks, clean cutout. Contrast sheet: `batch_p2_12_partial_contrast.webp`. |

## 2. Rutas de retrato inexistentes o vacías

- VACÍA: `fa_x1` (Gabriel MacLeod)
- VACÍA: `fa_x2` (Emma MacLeod)
- VACÍA: `fa_x3` (Sakura Kojima)
- VACÍA: `fa_x4` (Regina Guerrero)
- VACÍA: `fa_x5` (Tessa Vance)
- VACÍA: `fa_x6` (Gavin Byrne)
- VACÍA: `fa_x7` (Hector Villalobos)
- VACÍA: `fa_x8` (Dominic Keller)

## 3. Discrepancias de género (NO modificadas automáticamente)

Sin incidencias detectadas.

## 4. Discrepancias de máscara (NO modificadas automáticamente)

Sin incidencias detectadas.

## 5. Retratos duplicados (reutilizados por más de un luchador)

- `/src/assets/images/portraits/hardcore_mohawk.webp` (2×): aww_1 (Marcus Rex), w_10 (Damián Sombra)
- `/src/assets/images/portraits/showman_pompadour.webp` (2×): aww_4 (Devon Mercer), fa_9 (Oliver Vance)
- `/src/assets/images/legend_roldan_us_1797463410268.webp` (2×): us_apex_r_1 (Trent Hayes), leg_8 (Aurelio Roldán)
- `/src/assets/images/portraits/legend_cometa_mx.webp` (2×): us_apex_r_13 (Rodrigo Montoya), leg_1 (El Cometa Mendoza)
- `/src/assets/images/portraits/british.webp` (2×): us_apex_r_15 (Dominic McAllister), fa_3 (Lord Alistair)
- `/src/assets/images/extra_connor_ca_1797463425991.webp` (2×): us_apex_r_16 (Noah Leblanc), fa_27 (Shane O'Connor)
- `/src/assets/images/roster_portraits/mp_06.webp` (2×): us_apex_r_21 (Gabriel Campbell), fa_18 (Jaxson Reed)
- `/src/assets/images/portraits/showman.webp` (2×): pew_1 (Jax Mercer), w_6 (Sebastián Luxe)
- `/src/assets/images/portraits/showman_extravagant.webp` (2×): us_pacific_r_1 (Colton Rhodes), fa_5 (Dante Glamour)
- `/src/assets/images/portraits/giant_monster.webp` (2×): us_pacific_r_4 (Tyson Holloway), fa_13 (Goliath Krane)
- `/src/assets/images/extra_donovan_us_1797463426424.webp` (2×): us_pacific_r_15 (Noah Côté), fa_29 (Donovan Cross)
- `/src/assets/images/portraits/veteran_brawler.webp` (2×): isw_1 (Kade "Mazo" Callahan), fa_20 (Rocco Muerte)
- `/src/assets/images/portraits/giant.webp` (2×): us_ironclad_r_1 (Miles Mercer), w_8 (Bruno Coloso)
- `/src/assets/images/powerhouse_viking_portrait_1797383112665.webp` (2×): us_ironclad_r_13 (Nolan Ransom), fa_14 (Alistair McGregor)
- `/src/assets/images/extra_maya_mx_1797463422995.webp` (2×): mx_consejo_r_2 (Lucía Cárdenas), fa_26 (Maya Solís)
- `/src/assets/images/portraits/lucha_cyber_cyan.webp` (2×): mx_consejo_r_4 (Gael Cervantes), fa_12 (Espectro Cibernético)
- `/src/assets/images/portraits/luchadora.webp` (2×): mx_consejo_r_5 (Sofía Armenta), w_7 (Estrella Jade)
- `/src/assets/images/roster_portraits/mt_16.webp` (2×): mx_consejo_r_18 (Arturo Salinas), fa_17 (Lucas Marín)
- `/src/assets/images/portraits/viper.webp` (2×): mx_vertigo_r_1 (Saúl Armenta), w_3 (Adrián Halcón)
- `/src/assets/images/portraits/prospect_young_mx.webp` (2×): mx_vertigo_r_7 (Rodrigo Salinas), fa_8 (Gael Cortés)
- `/src/assets/images/portraits/lucha_tiger_gold.webp` (2×): mx_vertigo_r_10 (Patricio Villalobos), fa_1 (Rey Jaguar)
- `/src/assets/images/extra_relampago_mx_1797463408992.webp` (2×): mx_vertigo_r_12 (Fabián Cortés), fa_23 (Rey Relámpago)
- `/src/assets/images/portraits/euro_tactician.webp` (2×): mx_vertigo_r_19 (Alistair Sinclair), w_9 (Mateo Navarro)
- `/src/assets/images/extra_kenzo_jp_1797463423667.webp` (2×): nps_1 (Kenji Sato), fa_25 (Kenzo Sato)
- `/src/assets/images/roster_portraits/ms_35.webp` (2×): jp_nippon_r_7 (Tetsuya Nakamura), fa_21 (Satoshi Nakamura II)
- `/src/assets/images/portraits/samurai.webp` (2×): jp_nippon_r_9 (Kota Shibata), w_5 (Kaito Takahashi)
- `/src/assets/images/portraits/puro_striker.webp` (2×): jp_nippon_r_10 (Takashi Nakamura), fa_6 (Hiroshi Kaze)
- `/src/assets/images/portraits/crown.webp` (2×): jp_nippon_r_13 (Grant Holloway), w_2 (Víctor Corona)
- `/src/assets/images/roster_portraits/ml_06.webp` (2×): jp_osaka_r_1 (Oni de Plata), fa_16 (Noriaki Morita)
- `/src/assets/images/portraits/legend_reginald_uk.webp` (2×): uk_britannia_r_1 (Liam Crawford), leg_4 (Sir Reginald Black)
- `/src/assets/images/extra_freya_uk_1797463411757.webp` (2×): uk_britannia_r_2 (Phoebe Gallagher), fa_24 (Freya Sterling)
- `/src/assets/images/roster_portraits/mt_22.webp` (2×): uk_britannia_r_6 (Tobias Bennett), fa_22 (Diego Santoro)
- `/src/assets/images/roster_portraits/wj_19.webp` (2×): uk_britannia_r_8 (Imogen Kensington), fa_15 (Valentina Vex)
- `/src/assets/images/portraits/woman_brawler_braids.webp` (2×): uk_britannia_r_11 (Phoebe Crawford), fa_4 (Renata Fuerza)
- `/src/assets/images/roster_portraits/mp_10.webp` (2×): uk_britannia_r_18 (Connor Fraser), fa_11 (Maverick Stone)
- `/src/assets/images/extra_natalia_us_1797463429044.webp` (2×): mlg_2 (Claire Tremblay), fa_30 (Natalia Fierro)
- `/src/assets/images/legend_gordy_ca_1797463409021.webp` (2×): ca_maple_r_1 (Owen MacLeod), leg_7 (Gordy Tremblay)
- `/src/assets/images/portraits/valkyrie.webp` (2×): ca_maple_r_2 (Camille Gagnon), w_4 (Valeria Tormenta)
- `/src/assets/images/portraits/legend_vance_us.webp` (2×): ca_maple_r_3 (Tristan Côté), leg_3 (Jack "El Titán" Vance)
- `/src/assets/images/portraits/pacific_power.webp` (2×): ca_maple_r_4 (Mathieu MacLeod), fa_2 (César Drago)
