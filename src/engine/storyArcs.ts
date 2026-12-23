import {
  BookingSlot,
  CareerState,
  PpvPressConference,
  ShowOutcome,
  StoryArc,
  StoryArcChapter,
  StoryArcTemplateId,
} from '../types/game';
import { findRivalryBetween, segmentNeedsTwoWrestlers, shiftWrestlerMorale } from './simulator';

/** Hard cap for story-arc final payoff bonus routed through `nextShowRatingMod`. */
export const STORY_ARC_PAYOFF_CAP = 0.3;

export interface StoryArcTemplate {
  id: StoryArcTemplateId;
  title: string;
  shortLabel: string;
  summary: string;
  accentColor: 'gold' | 'red' | 'emerald' | 'sky';
  chapters: StoryArcChapter[];
}

export const STORY_ARC_TEMPLATES: StoryArcTemplate[] = [
  {
    id: 'traicion',
    title: 'Traición en el Vestidor',
    shortLabel: 'Traición',
    summary: 'Un aliado rompe la confianza en pleno directo y desata una guerra personal camino al PPV.',
    accentColor: 'red',
    chapters: [
      {
        index: 1,
        title: 'La Grieta',
        prompt: 'Programa un Cara a Cara (Rivalidad) entre ambos implicados.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Cara a Cara (Rivalidad)',
        decisionTitle: '¿Cómo cierras el primer cruce?',
        options: [
          {
            id: 't1_a',
            label: 'Mirada tensa en silencio',
            effectSummary: '+10% calor · +4 Moral',
            heatDelta: 10,
            moraleDelta: 4,
            momentumDelta: 2,
            ratingModDelta: 0.04,
            logText: 'El silencio en el ring dejó a la arena expectante.',
          },
          {
            id: 't1_b',
            label: 'Insulto directo al micrófono',
            effectSummary: '+16% calor · -2 Moral',
            heatDelta: 16,
            moraleDelta: -2,
            momentumDelta: 5,
            ratingModDelta: 0.06,
            logText: 'La tensión explotó con declaraciones incendiarias.',
          },
        ],
      },
      {
        index: 2,
        title: 'El Golpe por la Espalda',
        prompt: 'Ejecuta un Ataque Sorpresa (Rivalidad) en pantalla.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Ataque Sorpresa (Rivalidad)',
        decisionTitle: 'Consecuencia de la emboscada:',
        options: [
          {
            id: 't2_a',
            label: 'Seguridad separa tarde',
            effectSummary: '+14% calor · +5 Momentum',
            heatDelta: 14,
            moraleDelta: 0,
            momentumDelta: 5,
            ratingModDelta: 0.05,
            logText: 'La emboscada dejó una marca imborrable en la grada.',
          },
          {
            id: 't2_b',
            label: 'Multa simbólica al agresor',
            effectSummary: '+8% calor · +5 Moral',
            heatDelta: 8,
            moraleDelta: 5,
            momentumDelta: 2,
            ratingModDelta: 0.03,
            logText: 'La directiva intervino para contener el vestidor.',
          },
        ],
      },
      {
        index: 3,
        title: 'Prueba de Fuerza',
        prompt: 'Programa un combate Normal 1v1 entre ambos.',
        requiredCategory: 'combate',
        requiredMatchType: 'Normal 1v1',
        decisionTitle: 'Final del primer enfrentamiento:',
        options: [
          {
            id: 't3_a',
            label: 'Final controvertido',
            effectSummary: '+15% calor · +4 Momentum',
            heatDelta: 15,
            moraleDelta: 0,
            momentumDelta: 4,
            ratingModDelta: 0.05,
            logText: 'El desenlace polémico obligó a pactar revancha.',
          },
          {
            id: 't3_b',
            label: 'Victoria limpia pero cerrada',
            effectSummary: '+9% calor · +6 Moral',
            heatDelta: 9,
            moraleDelta: 6,
            momentumDelta: 6,
            ratingModDelta: 0.04,
            logText: 'Ambos elevaron el nivel competitivo de la rivalidad.',
          },
        ],
      },
      {
        index: 4,
        title: 'Sin Escapatoria',
        prompt: 'Pacta un duelo Sin Descalificación entre ambos.',
        requiredCategory: 'combate',
        requiredMatchType: 'Sin Descalificación',
        decisionTitle: 'Reacción tras el caos:',
        options: [
          {
            id: 't4_a',
            label: 'Escalar a Jaula de Acero',
            effectSummary: '+16% calor · +0.08★ próx.',
            heatDelta: 16,
            moraleDelta: 0,
            momentumDelta: 5,
            ratingModDelta: 0.08,
            logText: 'El público rugió al confirmar la estipulación definitiva.',
          },
          {
            id: 't4_b',
            label: 'Enfocar en el honor personal',
            effectSummary: '+10% calor · +5 Moral',
            heatDelta: 10,
            moraleDelta: 5,
            momentumDelta: 4,
            ratingModDelta: 0.05,
            logText: 'La narrativa dio un giro emocional rumbo al clímax.',
          },
        ],
      },
      {
        index: 5,
        title: 'Ajuste de Cuentas',
        prompt: 'Cierra la traición en cualquier combate de alto impacto (Jaula, Mesas o 1v1).',
        requiredCategory: 'combate',
        decisionTitle: 'Epílogo de la traición:',
        options: [
          {
            id: 't5_a',
            label: 'Cierre definitivo ovacionado',
            effectSummary: '+0.26★ tope arco · +8 Moral',
            heatDelta: 12,
            moraleDelta: 8,
            momentumDelta: 10,
            ratingModDelta: 0.26,
            logText: 'Culminación histórica de la traición con paga final.',
          },
          {
            id: 't5_b',
            label: 'Dejar puerta a futura secuela',
            effectSummary: '+0.22★ tope arco · +18% calor',
            heatDelta: 18,
            moraleDelta: 4,
            momentumDelta: 8,
            ratingModDelta: 0.22,
            logText: 'El capítulo cierra con gloria y promesa de revancha.',
          },
        ],
      },
    ],
  },
  {
    id: 'regreso',
    title: 'El Regreso Esperado',
    shortLabel: 'Regreso',
    summary: 'Una figura vuelve tras meses de ausencia buscando recuperar su sitio frente a un rival escéptico.',
    accentColor: 'sky',
    chapters: [
      {
        index: 1,
        title: 'Retorno en Vivo',
        prompt: 'Programa un segmento Promocionar Luchador para la figura que regresa.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Promocionar Luchador',
        decisionTitle: 'Tono del retorno:',
        options: [
          { id: 'r1_a', label: 'Agradecer a la afición', effectSummary: '+6 Moral · +8 Momentum', heatDelta: 8, moraleDelta: 6, momentumDelta: 8, ratingModDelta: 0.04, logText: 'La arena recibió el regreso con una ovación.' },
          { id: 'r1_b', label: 'Lanzar reto al estelar', effectSummary: '+14% calor · +5 Momentum', heatDelta: 14, moraleDelta: 1, momentumDelta: 5, ratingModDelta: 0.06, logText: 'Regresó sin rodeos reclamando el protagonismo.' },
        ],
      },
      {
        index: 2,
        title: 'Bienvenida Hostil',
        prompt: 'Programa un Cara a Cara (Rivalidad) con su oponente.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Cara a Cara (Rivalidad)',
        decisionTitle: '¿Quién se queda la última palabra?',
        options: [
          { id: 'r2_a', label: 'El ídolo que regresa', effectSummary: '+10% calor · +6 Momentum', heatDelta: 10, moraleDelta: 3, momentumDelta: 6, ratingModDelta: 0.04, logText: 'Reafirmó su lugar como favorito del público.' },
          { id: 'r2_b', label: 'El rival escéptico', effectSummary: '+15% calor · +0.06★ próx.', heatDelta: 15, moraleDelta: 0, momentumDelta: 3, ratingModDelta: 0.06, logText: 'El antagonista sembró dudas sobre su forma física.' },
        ],
      },
      {
        index: 3,
        title: 'Quitarse el Óxido',
        prompt: 'Reserva un combate Normal 1v1 entre ambos.',
        requiredCategory: 'combate',
        requiredMatchType: 'Normal 1v1',
        decisionTitle: 'Enfoque del combate:',
        options: [
          { id: 'r3_a', label: 'Ritmo técnico de escuela', effectSummary: '+8% calor · +5 Moral', heatDelta: 8, moraleDelta: 5, momentumDelta: 5, ratingModDelta: 0.05, logText: 'Demostró que mantiene intacta su calidad en la lona.' },
          { id: 'r3_b', label: 'Drama al límite de cuenta', effectSummary: '+14% calor · +0.07★ próx.', heatDelta: 14, moraleDelta: 2, momentumDelta: 7, ratingModDelta: 0.07, logText: 'La grada sufrió cada caída cercana a tres.' },
        ],
      },
      {
        index: 4,
        title: 'Consagración del Regreso',
        prompt: 'Cierra el arco en un combate estelar entre ambos.',
        requiredCategory: 'combate',
        decisionTitle: 'Desenlace del regreso:',
        options: [
          { id: 'r4_a', label: 'Noche de regreso triunfal', effectSummary: '+0.28★ tope arco · +10 Moral', heatDelta: 10, moraleDelta: 10, momentumDelta: 10, ratingModDelta: 0.28, logText: 'El regreso quedó grabado como uno de los momentos del año.' },
          { id: 'r4_b', label: 'Empuje al nuevo retador', effectSummary: '+0.24★ tope arco · +14% calor', heatDelta: 14, moraleDelta: 6, momentumDelta: 8, ratingModDelta: 0.24, logText: 'El relevo generacional impulsó la cartelera.' },
        ],
      },
    ],
  },
  {
    id: 'redencion',
    title: 'Camino de Redención',
    shortLabel: 'Redención',
    summary: 'Tras una mala racha, un luchador cambia su actitud para ganarse el respeto de la arena.',
    accentColor: 'emerald',
    chapters: [
      {
        index: 1,
        title: 'Punto de Quiebre',
        prompt: 'Programa un Cambio de Rol (Turn) o Promocionar Luchador del protagonista.',
        requiredCategory: 'segmento',
        decisionTitle: 'Primer paso de cambio:',
        options: [
          { id: 'rd1_a', label: 'Asumir errores en público', effectSummary: '+8 Moral · +5 Momentum', heatDelta: 8, moraleDelta: 8, momentumDelta: 5, ratingModDelta: 0.04, logText: 'Su honestidad conmovió al público.' },
          { id: 'rd1_b', label: 'Prometer hechos, no palabras', effectSummary: '+12% calor · +8 Momentum', heatDelta: 12, moraleDelta: 3, momentumDelta: 8, ratingModDelta: 0.05, logText: 'El reto quedó marcado en el calendario.' },
        ],
      },
      {
        index: 2,
        title: 'La Sombra del Pasado',
        prompt: 'Programa un Cara a Cara (Rivalidad) con su némesis.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Cara a Cara (Rivalidad)',
        decisionTitle: 'Reacción ante las provocaciones:',
        options: [
          { id: 'rd2_a', label: 'Mantener la calma', effectSummary: '+6 Moral · +10% calor', heatDelta: 10, moraleDelta: 6, momentumDelta: 4, ratingModDelta: 0.04, logText: 'Resiste la trampa emocional de su rival.' },
          { id: 'rd2_b', label: 'Responder con firmeza', effectSummary: '+15% calor · +6 Momentum', heatDelta: 15, moraleDelta: 2, momentumDelta: 6, ratingModDelta: 0.05, logText: 'La tensión creció entre abucheos y aplausos.' },
        ],
      },
      {
        index: 3,
        title: 'Prueba de Resistencia',
        prompt: 'Programa un combate Lucha de Rendición o 2 de 3 Caídas.',
        requiredCategory: 'combate',
        decisionTitle: 'Actitud bajo presión:',
        options: [
          { id: 'rd3_a', label: 'Aguantar hasta el límite', effectSummary: '+10% calor · +7 Moral', heatDelta: 10, moraleDelta: 7, momentumDelta: 6, ratingModDelta: 0.06, logText: 'El público valoró cada segundo de entrega.' },
          { id: 'rd3_b', label: 'Arriesgar todo en el cierre', effectSummary: '+14% calor · +8 Momentum', heatDelta: 14, moraleDelta: 3, momentumDelta: 8, ratingModDelta: 0.07, logText: 'Un riesgo arrojado elevó el interés del show.' },
        ],
      },
      {
        index: 4,
        title: 'Última Barrera',
        prompt: 'Programa un Ataque Sorpresa (Rivalidad) previo al cierre.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Ataque Sorpresa (Rivalidad)',
        decisionTitle: 'Respuesta al intento de sabotaje:',
        options: [
          { id: 'rd4_a', label: 'Reponerse en pie', effectSummary: '+12% calor · +0.06★ próx.', heatDelta: 12, moraleDelta: 5, momentumDelta: 8, ratingModDelta: 0.06, logText: 'Se negó a caer antes del evento decisivo.' },
          { id: 'rd4_b', label: 'Firmar contrato de revancha', effectSummary: '+16% calor · +0.08★ próx.', heatDelta: 16, moraleDelta: 2, momentumDelta: 6, ratingModDelta: 0.08, logText: 'La arena aplaudió el reto definitivo.' },
        ],
      },
      {
        index: 5,
        title: 'Redención Completa',
        prompt: 'Concluye el arco con un combate decisivo entre ambos.',
        requiredCategory: 'combate',
        decisionTitle: 'Final de la historia:',
        options: [
          { id: 'rd5_a', label: 'Apretón de manos histórico', effectSummary: '+0.27★ tope arco · +10 Moral', heatDelta: 10, moraleDelta: 10, momentumDelta: 10, ratingModDelta: 0.27, logText: 'Redención consumada ante una ovación unánime.' },
          { id: 'rd5_b', label: 'Victoria categórica y ascenso', effectSummary: '+0.24★ tope arco · +12 Momentum', heatDelta: 14, moraleDelta: 6, momentumDelta: 12, ratingModDelta: 0.24, logText: 'El ganador entra en la élite del roster.' },
        ],
      },
    ],
  },
  {
    id: 'invasion',
    title: 'Invasión de Facción',
    shortLabel: 'Invasión',
    summary: 'Un bando organizado irrumpe en las carteleras para desafiar el control de la empresa.',
    accentColor: 'red',
    chapters: [
      {
        index: 1,
        title: 'Primera Señal',
        prompt: 'Programa un Ataque Sorpresa (Rivalidad) para encender la alerta.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Ataque Sorpresa (Rivalidad)',
        decisionTitle: 'Reacción de la directiva:',
        options: [
          { id: 'i1_a', label: 'Reforzar la seguridad', effectSummary: '+10% calor · +4 Moral', heatDelta: 10, moraleDelta: 4, momentumDelta: 4, ratingModDelta: 0.04, logText: 'El vestidor cierra filas ante la amenaza.' },
          { id: 'i1_b', label: 'Abrir el show a retos libres', effectSummary: '+16% calor · +0.06★ próx.', heatDelta: 16, moraleDelta: -1, momentumDelta: 6, ratingModDelta: 0.06, logText: 'El caos eleva la expectación semanal.' },
        ],
      },
      {
        index: 2,
        title: 'Advertencia Pública',
        prompt: 'Programa un Cara a Cara (Rivalidad) entre los líderes.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Cara a Cara (Rivalidad)',
        decisionTitle: 'Tono del discurso invasor:',
        options: [
          { id: 'i2_a', label: 'Amenazar los cinturones', effectSummary: '+14% calor · +5 Momentum', heatDelta: 14, moraleDelta: 0, momentumDelta: 5, ratingModDelta: 0.05, logText: 'El oro de la compañía pasa a ser el objetivo.' },
          { id: 'i2_b', label: 'Burlarse de la afición local', effectSummary: '+18% calor · +4 Moral local', heatDelta: 18, moraleDelta: 4, momentumDelta: 4, ratingModDelta: 0.06, logText: 'La grada responde con abucheos ensordecedores.' },
        ],
      },
      {
        index: 3,
        title: 'Escaramuza Inicial',
        prompt: 'Programa un combate Normal 1v1 entre ambos.',
        requiredCategory: 'combate',
        requiredMatchType: 'Normal 1v1',
        decisionTitle: 'Balance tras la lucha:',
        options: [
          { id: 'i3_a', label: 'Interferencia en ringside', effectSummary: '+15% calor · +0.06★ próx.', heatDelta: 15, moraleDelta: 0, momentumDelta: 4, ratingModDelta: 0.06, logText: 'La ventaja numérica encendió la ira del público.' },
          { id: 'i3_b', label: 'Resistencia heroica limpia', effectSummary: '+10% calor · +6 Moral', heatDelta: 10, moraleDelta: 6, momentumDelta: 6, ratingModDelta: 0.04, logText: 'El defensor de la marca se ganó el aplauso.' },
        ],
      },
      {
        index: 4,
        title: 'Guerra de Equipos',
        prompt: 'Programa un combate entre los bandos (cualquier modalidad).',
        requiredCategory: 'combate',
        decisionTitle: 'Estado del conflicto:',
        options: [
          { id: 'i4_a', label: 'Control total del ring', effectSummary: '+14% calor · +6 Momentum', heatDelta: 14, moraleDelta: 2, momentumDelta: 6, ratingModDelta: 0.06, logText: 'La guerra ya domina toda la programación.' },
          { id: 'i4_b', label: 'Contraataque del vestidor', effectSummary: '+10% calor · +7 Moral', heatDelta: 10, moraleDelta: 7, momentumDelta: 5, ratingModDelta: 0.05, logText: 'El vestidor unido responde con contundencia.' },
        ],
      },
      {
        index: 5,
        title: 'Ultimátum al PPV',
        prompt: 'Programa un Cara a Cara (Rivalidad) antes de la batalla final.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Cara a Cara (Rivalidad)',
        decisionTitle: 'Condición del duelo final:',
        options: [
          { id: 'i5_a', label: 'El bando perdedor se disuelve', effectSummary: '+18% calor · +0.08★ próx.', heatDelta: 18, moraleDelta: 1, momentumDelta: 8, ratingModDelta: 0.08, logText: 'La estipulación elevó las apuestas al máximo.' },
          { id: 'i5_b', label: 'Oportunidad titular al ganador', effectSummary: '+12% calor · +6 Momentum', heatDelta: 12, moraleDelta: 5, momentumDelta: 6, ratingModDelta: 0.06, logText: 'El oro espera al triunfador de la guerra.' },
        ],
      },
      {
        index: 6,
        title: 'Batalla Final de la Invasión',
        prompt: 'Resuelve la invasión con un combate entre los líderes.',
        requiredCategory: 'combate',
        decisionTitle: 'Resolución de la invasión:',
        options: [
          { id: 'i6_a', label: 'La empresa defiende su hogar', effectSummary: '+0.30★ tope arco · +10 Moral', heatDelta: 14, moraleDelta: 10, momentumDelta: 10, ratingModDelta: 0.3, logText: 'Noche épica: la marca salió fortalecida de la invasión.' },
          { id: 'i6_b', label: 'Nueva era bajo control invasor', effectSummary: '+0.26★ tope arco · +16% calor', heatDelta: 16, moraleDelta: 2, momentumDelta: 12, ratingModDelta: 0.26, logText: 'Un giro histórico redefine el equilibrio de poder.' },
        ],
      },
    ],
  },
  {
    id: 'alianza_rota',
    title: 'Alianza Rota',
    shortLabel: 'Alianza rota',
    summary: 'Dos socios inseparables comienzan a disputarse el foco y terminan enfrentados en el ring.',
    accentColor: 'gold',
    chapters: [
      {
        index: 1,
        title: 'Falta de Sintonía',
        prompt: 'Programa un segmento Promocionar Luchador o Segmento Cómico.',
        requiredCategory: 'segmento',
        decisionTitle: 'Origen del roce:',
        options: [
          { id: 'a1_a', label: 'Celos por protagonismo', effectSummary: '+12% calor · +4 Momentum', heatDelta: 12, moraleDelta: -1, momentumDelta: 4, ratingModDelta: 0.04, logText: 'La cámara dejó en evidencia las diferencias.' },
          { id: 'a1_b', label: 'Malentendido competitivo', effectSummary: '+8% calor · +5 Moral', heatDelta: 8, moraleDelta: 5, momentumDelta: 3, ratingModDelta: 0.03, logText: 'Intentan resolverlo como profesionales.' },
        ],
      },
      {
        index: 2,
        title: 'Discusión en Vivo',
        prompt: 'Programa un Cara a Cara (Rivalidad) entre ambos ex socios.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Cara a Cara (Rivalidad)',
        decisionTitle: '¿Cómo se rompe la sociedad?',
        options: [
          { id: 'a2_a', label: 'Ruptura definitiva en el micrófono', effectSummary: '+16% calor · +6 Momentum', heatDelta: 16, moraleDelta: 0, momentumDelta: 6, ratingModDelta: 0.06, logText: 'La alianza terminó frente a toda la arena.' },
          { id: 'a2_b', label: 'Reto amistoso de despedida', effectSummary: '+10% calor · +6 Moral', heatDelta: 10, moraleDelta: 6, momentumDelta: 5, ratingModDelta: 0.04, logText: 'Acuerdan medirse sin rencor en el ring.' },
        ],
      },
      {
        index: 3,
        title: 'Choque de Conocidos',
        prompt: 'Programa un combate Normal 1v1 entre ambos.',
        requiredCategory: 'combate',
        requiredMatchType: 'Normal 1v1',
        decisionTitle: 'Resultado narrativo:',
        options: [
          { id: 'a3_a', label: 'Uno conoce cada llave del otro', effectSummary: '+12% calor · +0.06★ próx.', heatDelta: 12, moraleDelta: 4, momentumDelta: 5, ratingModDelta: 0.06, logText: 'El conocimiento mutuo dio una exhibición técnica.' },
          { id: 'a3_b', label: 'Cruce intenso fuera de guion', effectSummary: '+16% calor · +0.05★ próx.', heatDelta: 16, moraleDelta: 0, momentumDelta: 6, ratingModDelta: 0.05, logText: 'La rivalidad ya es totalmente personal.' },
        ],
      },
      {
        index: 4,
        title: 'Separación Oficial',
        prompt: 'Ejecuta un Ataque Sorpresa (Rivalidad) o Cara a Cara (Rivalidad).',
        requiredCategory: 'segmento',
        decisionTitle: 'Clima previo al final:',
        options: [
          { id: 'a4_a', label: 'Promesa de no volver atrás', effectSummary: '+14% calor · +6 Momentum', heatDelta: 14, moraleDelta: 2, momentumDelta: 6, ratingModDelta: 0.05, logText: 'Quema los últimos puentes de la vieja alianza.' },
          { id: 'a4_b', label: 'Emoción nostálgica en video', effectSummary: '+10% calor · +6 Moral', heatDelta: 10, moraleDelta: 6, momentumDelta: 4, ratingModDelta: 0.06, logText: 'El video resumen tocó la fibra de los fans.' },
        ],
      },
      {
        index: 5,
        title: 'Duelo de Ex Socios',
        prompt: 'Cierra la historia en un combate final entre ambos.',
        requiredCategory: 'combate',
        decisionTitle: 'Cierre de la alianza:',
        options: [
          { id: 'a5_a', label: 'Despedida con respeto mutuo', effectSummary: '+0.26★ tope arco · +8 Moral', heatDelta: 10, moraleDelta: 8, momentumDelta: 8, ratingModDelta: 0.26, logText: 'Cerraron su ciclo común como verdaderas estrellas.' },
          { id: 'a5_b', label: 'Odio sellado por la gloria', effectSummary: '+0.24★ tope arco · +16% calor', heatDelta: 16, moraleDelta: 3, momentumDelta: 10, ratingModDelta: 0.24, logText: 'El odio entre ambos queda listo para futuros PPV.' },
        ],
      },
    ],
  },
  {
    id: 'duelo_titulo',
    title: 'Duelo por el Título',
    shortLabel: 'Duelo titular',
    summary: 'El campeón defiende su legado frente a un aspirante decidido a coronarse en la noche grande.',
    accentColor: 'gold',
    chapters: [
      {
        index: 1,
        title: 'El Reto Oficial',
        prompt: 'Programa un Cara a Cara (Rivalidad) entre campeón y aspirante.',
        requiredCategory: 'segmento',
        requiredPromoType: 'Cara a Cara (Rivalidad)',
        decisionTitle: 'Estrategia mediática:',
        options: [
          { id: 'd1_a', label: 'Exaltar la historia del cinturón', effectSummary: '+10% calor · +6 Moral', heatDelta: 10, moraleDelta: 6, momentumDelta: 5, ratingModDelta: 0.05, logText: 'El prestigio del campeonato se elevó en televisión.' },
          { id: 'd1_b', label: 'Guerra psicológica total', effectSummary: '+16% calor · +6 Momentum', heatDelta: 16, moraleDelta: 1, momentumDelta: 6, ratingModDelta: 0.06, logText: 'La rivalidad titular acapara todos los titulares.' },
        ],
      },
      {
        index: 2,
        title: 'Firma del Contrato',
        prompt: 'Programa un segmento de entrevista o Cara a Cara (Rivalidad).',
        requiredCategory: 'segmento',
        decisionTitle: 'Momento clave de la firma:',
        options: [
          { id: 'd2_a', label: 'Promesa de lucha limpia', effectSummary: '+8% calor · +5 Moral', heatDelta: 8, moraleDelta: 5, momentumDelta: 5, ratingModDelta: 0.04, logText: 'El público anticipa un clásico de técnica.' },
          { id: 'd2_b', label: 'Mesa volcada en ringside', effectSummary: '+15% calor · +0.06★ próx.', heatDelta: 15, moraleDelta: 0, momentumDelta: 6, ratingModDelta: 0.06, logText: 'Las imágenes se viralizan toda la semana.' },
        ],
      },
      {
        index: 3,
        title: 'Primera Medición',
        prompt: 'Programa un combate entre ambos en el cartel.',
        requiredCategory: 'combate',
        decisionTitle: 'Lectura del cruce:',
        options: [
          { id: 'd3_a', label: 'Empate dramático por límite', effectSummary: '+16% calor · +0.07★ próx.', heatDelta: 16, moraleDelta: 4, momentumDelta: 6, ratingModDelta: 0.07, logText: 'Nadie pudo imponerse y el PPV se vuelve obligatorio.' },
          { id: 'd3_b', label: 'Ventaja mínima del aspirante', effectSummary: '+14% calor · +8 Momentum', heatDelta: 14, moraleDelta: 2, momentumDelta: 8, ratingModDelta: 0.06, logText: 'El campeón llega por primera vez como víctima.' },
        ],
      },
      {
        index: 4,
        title: 'Tensión Pre-PPV',
        prompt: 'Programa un Ataque Sorpresa (Rivalidad) o Cara a Cara (Rivalidad).',
        requiredCategory: 'segmento',
        decisionTitle: 'Cierre de la previa:',
        options: [
          { id: 'd4_a', label: 'Careo bajo los reflectores', effectSummary: '+12% calor · +0.06★ próx.', heatDelta: 12, moraleDelta: 5, momentumDelta: 5, ratingModDelta: 0.06, logText: 'Imagen icónica para el póster oficial del PPV.' },
          { id: 'd4_b', label: 'Robo simbólico del cinturón', effectSummary: '+17% calor · +0.08★ próx.', heatDelta: 17, moraleDelta: -1, momentumDelta: 8, ratingModDelta: 0.08, logText: 'El campeón exige revancha sin cuartel.' },
        ],
      },
      {
        index: 5,
        title: 'La Noche del Oro',
        prompt: 'Concluye el duelo titular con un combate estelar entre ambos.',
        requiredCategory: 'combate',
        decisionTitle: 'Legado de la lucha:',
        options: [
          { id: 'd5_a', label: 'Consagración de época', effectSummary: '+0.30★ tope arco · +10 Moral', heatDelta: 14, moraleDelta: 10, momentumDelta: 12, ratingModDelta: 0.3, logText: 'Un combate titular para la historia de la empresa.' },
          { id: 'd5_b', label: 'Traspaso de antorcha', effectSummary: '+0.26★ tope arco · +10 Momentum', heatDelta: 16, moraleDelta: 6, momentumDelta: 10, ratingModDelta: 0.26, logText: 'El público celebró la coronación de una nueva era.' },
        ],
      },
    ],
  },
];

export function getStoryArcTemplate(id: StoryArcTemplateId): StoryArcTemplate {
  return STORY_ARC_TEMPLATES.find((t) => t.id === id) ?? STORY_ARC_TEMPLATES[0];
}

export function getCurrentArcChapter(arc: StoryArc): StoryArcChapter | null {
  const tpl = getStoryArcTemplate(arc.templateId);
  return tpl.chapters.find((c) => c.index === arc.currentChapter) ?? null;
}

export function getArcProgressChip(arc: StoryArc): string {
  return `Capítulo ${Math.min(arc.currentChapter, arc.totalChapters)}/${arc.totalChapters}`;
}

export function slotMatchesStoryArc(arc: StoryArc, slot: BookingSlot): boolean {
  if (arc.status !== 'activa' || arc.awaitingDecision) return false;
  const chapter = getCurrentArcChapter(arc);
  if (!chapter) return false;
  if (slot.category !== chapter.requiredCategory) return false;

  const ids = new Set(
    [slot.wrestlerAId, slot.wrestlerBId, slot.wrestlerCId, slot.wrestlerDId].filter(Boolean)
  );
  const needsBoth =
    slot.category === 'combate' || segmentNeedsTwoWrestlers(slot.promoType);
  if (needsBoth) {
    if (!ids.has(arc.wrestlerAId) || !ids.has(arc.wrestlerBId)) return false;
  } else if (!ids.has(arc.wrestlerAId) && !ids.has(arc.wrestlerBId)) {
    return false;
  }

  if (chapter.requiredMatchType && slot.matchType !== chapter.requiredMatchType) {
    return false;
  }
  if (chapter.requiredPromoType && slot.promoType !== chapter.requiredPromoType) {
    return false;
  }
  return true;
}

export function startStoryArc(
  state: CareerState,
  templateId: StoryArcTemplateId,
  wrestlerAId: string,
  wrestlerBId: string,
  factionId?: string | null
): { ok: boolean; nextState: CareerState; arc?: StoryArc; message: string } {
  const activeCount = (state.storyArcs ?? []).filter((a) => a.status === 'activa').length;
  if (activeCount >= 2) {
    return {
      ok: false,
      nextState: state,
      message: 'Ya tienes 2 historias con arco activas. Completa o cierra una primero.',
    };
  }
  if (wrestlerAId === wrestlerBId) {
    return {
      ok: false,
      nextState: state,
      message: 'Debes elegir dos luchadores distintos para iniciar el arco.',
    };
  }
  const wA = state.roster.find((w) => w.id === wrestlerAId);
  const wB = state.roster.find((w) => w.id === wrestlerBId);
  if (!wA || !wB) {
    return { ok: false, nextState: state, message: 'Luchadores no encontrados en tu roster.' };
  }

  const tpl = getStoryArcTemplate(templateId);
  let nextRivalries = [...(state.rivalries ?? [])];
  let linkedRivalry = findRivalryBetween(nextRivalries, wrestlerAId, wrestlerBId);
  if (!linkedRivalry) {
    linkedRivalry = {
      id: `riv_arc_${state.week}_${Date.now()}`,
      wrestlerAId,
      wrestlerBId,
      heat: 42,
      weeksActive: 1,
      resolved: false,
      titleInvolved: templateId === 'duelo_titulo',
      category: templateId === 'duelo_titulo' ? 'titular' : 'personal',
      stage: 'escalada',
      originNote: `Iniciada por arco: ${tpl.title}`,
    };
    nextRivalries.push(linkedRivalry);
  }

  const arc: StoryArc = {
    id: `arc_${templateId}_${state.week}_${Math.random().toString(36).slice(2, 7)}`,
    templateId,
    title: tpl.title,
    summary: tpl.summary,
    wrestlerAId,
    wrestlerBId,
    factionId: factionId ?? null,
    rivalryId: linkedRivalry.id,
    currentChapter: 1,
    totalChapters: tpl.chapters.length,
    status: 'activa',
    awaitingDecision: false,
    payoffBonusApplied: 0,
    startedWeek: state.week,
    lastProgressWeek: state.week,
    log: [`Semana ${state.week}: Inicia "${tpl.title}" entre ${wA.name} y ${wB.name}.`],
  };

  return {
    ok: true,
    nextState: {
      ...state,
      rivalries: nextRivalries,
      storyArcs: [arc, ...(state.storyArcs ?? [])],
    },
    arc,
    message: `Historia iniciada: ${tpl.title} (${getArcProgressChip(arc)}).`,
  };
}

export function cancelStoryArc(state: CareerState, arcId: string): CareerState {
  return {
    ...state,
    storyArcs: (state.storyArcs ?? []).map((a) =>
      a.id === arcId && a.status === 'activa' ? { ...a, status: 'cancelada', awaitingDecision: false } : a
    ),
  };
}

export function advanceStoryArcsAfterShow(
  state: CareerState,
  bookingSlots: BookingSlot[],
  outcome: ShowOutcome
): CareerState {
  const arcs = state.storyArcs ?? [];
  if (arcs.length === 0) return state;

  let changed = false;
  const nextArcs = arcs.map((arc) => {
    if (arc.status !== 'activa' || arc.awaitingDecision) return arc;
    const matched = bookingSlots.some((slot) => slotMatchesStoryArc(arc, slot));
    if (!matched) return arc;

    changed = true;
    const chapter = getCurrentArcChapter(arc);
    return {
      ...arc,
      awaitingDecision: true,
      lastProgressWeek: outcome.week,
      log: [
        ...arc.log,
        `Sem. ${outcome.week}: ${getArcProgressChip(arc)} ("${chapter?.title ?? ''}") listo para decisión.`,
      ].slice(-12),
    };
  });

  return changed ? { ...state, storyArcs: nextArcs } : state;
}

export function resolveStoryArcDecision(
  state: CareerState,
  arcId: string,
  optionId: string
): { ok: boolean; nextState: CareerState; message: string } {
  const arcs = state.storyArcs ?? [];
  const target = arcs.find((a) => a.id === arcId && a.status === 'activa');
  if (!target || !target.awaitingDecision) {
    return { ok: false, nextState: state, message: 'No hay una decisión pendiente en este arco.' };
  }
  const chapter = getCurrentArcChapter(target);
  const opt = chapter?.options.find((o) => o.id === optionId);
  if (!chapter || !opt) {
    return { ok: false, nextState: state, message: 'Opción no válida.' };
  }

  const isFinal = target.currentChapter >= target.totalChapters;
  const allowedDelta = Math.max(0, STORY_ARC_PAYOFF_CAP - target.payoffBonusApplied);
  const appliedRatingBonus = Number(Math.min(allowedDelta, Math.max(0, opt.ratingModDelta)).toFixed(2));
  const nextPayoffApplied = Number((target.payoffBonusApplied + appliedRatingBonus).toFixed(2));

  const nextRoster = state.roster.map((w) => {
    if (w.id !== target.wrestlerAId && w.id !== target.wrestlerBId) return w;
    const shifted = shiftWrestlerMorale(w, opt.moraleDelta);
    return {
      ...shifted,
      momentum: Math.max(0, Math.min(100, shifted.momentum + opt.momentumDelta)),
    };
  });

  const nextRivalries = state.rivalries.map((r) => {
    const matchesPair =
      r.id === target.rivalryId ||
      (r.wrestlerAId === target.wrestlerAId && r.wrestlerBId === target.wrestlerBId) ||
      (r.wrestlerAId === target.wrestlerBId && r.wrestlerBId === target.wrestlerAId);
    if (!matchesPair) return r;
    return {
      ...r,
      heat: Math.max(0, Math.min(100, r.heat + opt.heatDelta)),
    };
  });

  const nextArcs = arcs.map((a) => {
    if (a.id !== arcId) return a;
    return {
      ...a,
      awaitingDecision: false,
      currentChapter: isFinal ? a.totalChapters : a.currentChapter + 1,
      status: isFinal ? ('completada' as const) : ('activa' as const),
      payoffBonusApplied: nextPayoffApplied,
      lastProgressWeek: state.week,
      log: [
        ...a.log,
        `Sem. ${state.week}: "${opt.label}" — ${opt.logText}${appliedRatingBonus > 0 ? ` (+${appliedRatingBonus.toFixed(2)}★ próx. show)` : ''}`,
      ].slice(-12),
    };
  });

  const cappedNextMod = Number(
    Math.min(0.45, Math.max(-0.4, (state.nextShowRatingMod ?? 0) + appliedRatingBonus)).toFixed(2)
  );

  return {
    ok: true,
    nextState: {
      ...state,
      roster: nextRoster,
      rivalries: nextRivalries,
      storyArcs: nextArcs,
      nextShowRatingMod: cappedNextMod,
    },
    message: isFinal
      ? `¡Arco "${target.title}" completado! Pago final aplicado (+${appliedRatingBonus.toFixed(2)}★).`
      : `${getArcProgressChip(target)} resuelto. Avanzas al Capítulo ${target.currentChapter + 1}/${target.totalChapters}.`,
  };
}

const PRESS_CONFERENCE_SCRIPTS: {
  title: string;
  subtitle: string;
  options: [
    { label: string; tone: 'respetuoso' | 'provocador' | 'corporativo'; quote: string; fansDelta: number; rivalRelationDelta: number; rivalryHeatDelta: number },
    { label: string; tone: 'respetuoso' | 'provocador' | 'corporativo'; quote: string; fansDelta: number; rivalRelationDelta: number; rivalryHeatDelta: number },
    { label: string; tone: 'respetuoso' | 'provocador' | 'corporativo'; quote: string; fansDelta: number; rivalRelationDelta: number; rivalryHeatDelta: number },
  ];
}[] = [
  {
    title: 'Rueda de Prensa Pre-PPV: La Guerra de la Audiencia',
    subtitle: 'La prensa especializada pregunta cómo planeas superar a la competencia en el evento especial.',
    options: [
      {
        label: 'Elogiar el deporte global',
        tone: 'respetuoso',
        quote: '"Respetamos a cada liga rival; nuestra respuesta se verá sobre la lona."',
        fansDelta: 1200,
        rivalRelationDelta: 7,
        rivalryHeatDelta: 5,
      },
      {
        label: 'Lanzar desafío directo',
        tone: 'provocador',
        quote: '"Que tomen nota los demás promotores: esta noche el estándar es nuestro."',
        fansDelta: 2400,
        rivalRelationDelta: -8,
        rivalryHeatDelta: 14,
      },
      {
        label: 'Anunciar acuerdo corporativo',
        tone: 'corporativo',
        quote: '"Nuestra visión se mide en taquilla, disciplina y crecimiento sostenible."',
        fansDelta: 800,
        rivalRelationDelta: 3,
        rivalryHeatDelta: 8,
      },
    ],
  },
  {
    title: 'Conferencia Oficial: El Pulso por el Evento Estelar',
    subtitle: 'Los periodistas presionan por conocer el nivel de tensión detrás de cámaras antes del PPV.',
    options: [
      {
        label: 'Prometer un clásico limpio',
        tone: 'respetuoso',
        quote: '"Nuestros atletas saldrán a robarse la noche sin atajos."',
        fansDelta: 1500,
        rivalRelationDelta: 5,
        rivalryHeatDelta: 6,
      },
      {
        label: 'Encender el feudo estelar',
        tone: 'provocador',
        quote: '"Si no se aguantan fuera del ring, que arreglen cuentas bajo los focos."',
        fansDelta: 2600,
        rivalRelationDelta: -5,
        rivalryHeatDelta: 16,
      },
      {
        label: 'Destacar la proyección mundial',
        tone: 'corporativo',
        quote: '"Este PPV consolida nuestra marca en todos los mercados internacionales."',
        fansDelta: 1100,
        rivalRelationDelta: 4,
        rivalryHeatDelta: 7,
      },
    ],
  },
  {
    title: 'Comparecencia Especial: Noche de Leyendas y Rivales',
    subtitle: 'Medios locales e internacionales cuestionan tu estrategia ante los últimos movimientos del mercado.',
    options: [
      {
        label: 'Abrir puertas a alianzas',
        tone: 'respetuoso',
        quote: '"Las mejores historias nacen cuando el talento compite sin fronteras."',
        fansDelta: 1350,
        rivalRelationDelta: 9,
        rivalryHeatDelta: 6,
      },
      {
        label: 'Defender el territorio',
        tone: 'provocador',
        quote: '"Ninguna empresa nos va a dictar el ritmo en nuestra propia arena."',
        fansDelta: 2250,
        rivalRelationDelta: -7,
        rivalryHeatDelta: 15,
      },
      {
        label: 'Resaltar el proyecto a largo plazo',
        tone: 'corporativo',
        quote: '"Apostamos por talento propio y decisiones frías para liderar la temporada."',
        fansDelta: 950,
        rivalRelationDelta: 2,
        rivalryHeatDelta: 9,
      },
    ],
  },
  {
    title: 'Careo Verbal en Vivo: Tensión Antes de la Campana',
    subtitle: 'Las figuras del evento estelar se encuentran cara a cara durante la emisión promocional previa al PPV.',
    options: [
      {
        label: 'Aprobar firma de contrato respetuosa',
        tone: 'respetuoso',
        quote: '"El respeto se gana entre las cuerdas y la afición merece un duelo puro."',
        fansDelta: 1400,
        rivalRelationDelta: 4,
        rivalryHeatDelta: 8,
      },
      {
        label: 'Permitir desafío sin filtros',
        tone: 'provocador',
        quote: '"No hay seguridad suficiente cuando el orgullo y el oro están en juego."',
        fansDelta: 2900,
        rivalRelationDelta: -4,
        rivalryHeatDelta: 18,
      },
      {
        label: 'Convertirlo en campaña viral de patrocinio',
        tone: 'corporativo',
        quote: '"Llevamos el espectáculo al prime time con respaldo récord de socios."',
        fansDelta: 1200,
        rivalRelationDelta: 3,
        rivalryHeatDelta: 9,
      },
    ],
  },
  {
    title: 'Festival de Aficionados en la Ciudad Anfitriona',
    subtitle: 'La ciudad sede recibe actividades comunitarias, firmas, entrevistas y una aparición sorpresa previa al PPV.',
    options: [
      {
        label: 'Encuentro abierto y firmas de autógrafos',
        tone: 'respetuoso',
        quote: '"Sin la ciudad y su gente no existe ninguna noche histórica."',
        fansDelta: 1900,
        rivalRelationDelta: 5,
        rivalryHeatDelta: 6,
      },
      {
        label: 'Irrumpir con un reto abierto en el escenario',
        tone: 'provocador',
        quote: '"Quien se crea listo para esta arena, que suba ahora mismo."',
        fansDelta: 2500,
        rivalRelationDelta: -3,
        rivalryHeatDelta: 15,
      },
      {
        label: 'Presentar anuncio corporativo y nueva gira',
        tone: 'corporativo',
        quote: '"Este fin de semana marca el inicio de nuestra expansión internacional."',
        fansDelta: 1250,
        rivalRelationDelta: 6,
        rivalryHeatDelta: 7,
      },
    ],
  },
  {
    title: 'Mesa Redonda con la Prensa Especializada',
    subtitle: 'Analistas y críticos debaten el conflicto de vestidores y el peso de los títulos en juego.',
    options: [
      {
        label: 'Reconocer el mérito del vestidor',
        tone: 'respetuoso',
        quote: '"Cada atleta de esta cartelera se ha ganado su lugar a pulso."',
        fansDelta: 1300,
        rivalRelationDelta: 5,
        rivalryHeatDelta: 7,
      },
      {
        label: 'Responder con polémica a los críticos',
        tone: 'provocador',
        quote: '"Si creen que es fácil llenar una arena, que se suban a intentarlo."',
        fansDelta: 2350,
        rivalRelationDelta: -6,
        rivalryHeatDelta: 14,
      },
      {
        label: 'Revelar incentivos de taquilla y patrocinadores',
        tone: 'corporativo',
        quote: '"El crecimiento en audiencia y rentabilidad habla por sí solo."',
        fansDelta: 1050,
        rivalRelationDelta: 3,
        rivalryHeatDelta: 8,
      },
    ],
  },
];

export function generatePpvPressConference(state: CareerState): PpvPressConference | null {
  if (state.week % 4 !== 0) return null;
  if ((state.pressConferenceResolvedWeeks ?? []).includes(state.week)) return null;
  const scriptIdx = Math.floor(state.week / 4 - 1) % PRESS_CONFERENCE_SCRIPTS.length;
  const script = PRESS_CONFERENCE_SCRIPTS[(scriptIdx + PRESS_CONFERENCE_SCRIPTS.length) % PRESS_CONFERENCE_SCRIPTS.length];
  const topRiv = state.rivalries.find((r) => !r.resolved);
  const nameA = topRiv ? state.roster.find((w) => w.id === topRiv.wrestlerAId)?.name : undefined;
  const nameB = topRiv ? state.roster.find((w) => w.id === topRiv.wrestlerBId)?.name : undefined;
  const contextSuffix =
    nameA && nameB
      ? ` Foco especial en ${nameA} vs ${nameB} (${state.brand.city}).`
      : ` Sede confirmada: ${state.brand.city}.`;
  return {
    id: `press_w${state.week}`,
    week: state.week,
    title: script.title,
    subtitle: `${script.subtitle}${contextSuffix}`,
    options: [
      { id: 'opt_respetuoso', ...script.options[0] },
      { id: 'opt_provocador', ...script.options[1] },
      { id: 'opt_corporativo', ...script.options[2] },
    ],
  };
}

export function resolvePpvPressConference(
  state: CareerState,
  optionId: string
): { ok: boolean; nextState: CareerState; message: string } {
  const conf = state.activePressConference;
  if (!conf || conf.chosenOptionId) {
    return { ok: false, nextState: state, message: 'No hay conferencia de prensa pendiente.' };
  }
  const chosen = conf.options.find((o) => o.id === optionId);
  if (!chosen) {
    return { ok: false, nextState: state, message: 'Opción no válida.' };
  }

  const nextRelations = { ...(state.gmLeagueRelations ?? {}) };
  for (const ligId of Object.keys(nextRelations)) {
    const rel = nextRelations[ligId];
    const nextScore = Math.max(-100, Math.min(100, rel.score + chosen.rivalRelationDelta));
    nextRelations[ligId] = {
      ...rel,
      score: nextScore,
      status:
        nextScore >= 35
          ? 'Aliado Estratégico'
          : nextScore >= 10
          ? 'Socio Cordial'
          : nextScore <= -30
          ? 'Rival Declarado'
          : nextScore <= -10
          ? 'Competidor Tenso'
          : 'Neutral',
    };
  }

  const activeRiv = state.rivalries.find((r) => !r.resolved);
  const nextRivalries = state.rivalries.map((r) =>
    activeRiv && r.id === activeRiv.id
      ? { ...r, heat: Math.max(0, Math.min(100, r.heat + chosen.rivalryHeatDelta)) }
      : r
  );

  // Real multi-system consequences tailored to the chosen build-up tone:
  const sponsorCashBonus =
    chosen.tone === 'corporativo' ? 18000 : chosen.tone === 'respetuoso' ? 6000 : 0;
  const moraleDelta =
    chosen.tone === 'respetuoso' ? 4 : chosen.tone === 'provocador' ? -1 : 2;
  const ratingModDelta =
    chosen.tone === 'provocador' ? 0.08 : chosen.tone === 'respetuoso' ? 0.05 : 0.03;
  const crowdModDelta =
    chosen.tone === 'provocador' ? 0.08 : chosen.tone === 'corporativo' ? 0.05 : 0.04;
  const prestigeDelta = chosen.fansDelta >= 2400 || chosen.tone === 'corporativo' ? 1 : 0;

  const nextRoster =
    moraleDelta !== 0
      ? state.roster.map((w) => shiftWrestlerMorale(w, moraleDelta, 12, 100))
      : state.roster;

  const cashPart = sponsorCashBonus > 0 ? `, +$${sponsorCashBonus.toLocaleString('es-ES')} patrocinio` : '';
  const summaryText = `Acción "${chosen.label}": +${chosen.fansDelta.toLocaleString('es-ES')} fans, ${
    chosen.rivalRelationDelta >= 0 ? '+' : ''
  }${chosen.rivalRelationDelta} relación con rivales, +${chosen.rivalryHeatDelta}% calor, +${ratingModDelta.toFixed(2)}★ próx. show${cashPart}.`;

  return {
    ok: true,
    nextState: {
      ...state,
      budget: state.budget + sponsorCashBonus,
      fans: Math.max(1000, state.fans + chosen.fansDelta),
      prestige: Math.min(100, state.prestige + prestigeDelta),
      roster: nextRoster,
      nextShowRatingMod: Number(Math.min(0.45, (state.nextShowRatingMod ?? 0) + ratingModDelta).toFixed(2)),
      nextShowCrowdMod: Number(Math.min(0.35, (state.nextShowCrowdMod ?? 0) + crowdModDelta).toFixed(2)),
      gmLeagueRelations: nextRelations,
      rivalries: nextRivalries,
      pressConferenceResolvedWeeks: Array.from(
        new Set([...(state.pressConferenceResolvedWeeks ?? []), conf.week])
      ),
      activePressConference: {
        ...conf,
        chosenOptionId: chosen.id,
        summaryText,
      },
    },
    message: summaryText,
  };
}
