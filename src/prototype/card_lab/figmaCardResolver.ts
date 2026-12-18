// src/prototype/card_lab/figmaCardResolver.ts - Maps techniques to Figma templates & illustrations
import { getKarsaSinByCardId, KARSA_SINS_META } from '../../data/karsaCards';
import type { KarsaSinId, TechniqueId } from '../../data/types';

export type KarsaCardTemplateType = `karsa_${KarsaSinId}`;

export type CardTemplateType =
  | 'standar'
  | 'fabian'
  | 'rendra'
  | 'bhumi'
  | 'mahika'
  | 'logical_fallacy'
  | 'senja_negative'
  | KarsaCardTemplateType;

export interface CardResolvedAssets {
  templateType: CardTemplateType;
  frameSrc: string;
  illustrationSrc: string;
}

export function resolveCardTemplateAndArt(
  cardId: TechniqueId | string,
  karsaMaskOverride?: KarsaSinId | null
): CardResolvedAssets {
  // 0a. Catalog / Gallery Karsa 7DS Sin Card (uses animal mask/7ds full illustration + 7DS frame)
  const catalogSin = getKarsaSinByCardId(cardId);
  if (catalogSin) {
    const meta = KARSA_SINS_META[catalogSin];
    return {
      templateType: `karsa_${catalogSin}`,
      frameSrc: meta.frameTemplatePath,
      illustrationSrc: meta.galleryArtPath,
    };
  }

  // Resolve base illustration first so in-game masked technique cards preserve their own illustration
  const baseAssets = resolveBaseCardTemplateAndArt(cardId);
  if (karsaMaskOverride && KARSA_SINS_META[karsaMaskOverride]) {
    return {
      templateType: `karsa_${karsaMaskOverride}`,
      frameSrc: KARSA_SINS_META[karsaMaskOverride].frameTemplatePath,
      illustrationSrc: baseAssets.illustrationSrc,
    };
  }
  return baseAssets;
}

function resolveBaseCardTemplateAndArt(cardId: TechniqueId | string): CardResolvedAssets {
  // 1. Exclusive Characters (Fixed 1:1 image allocation per user directive)
  // Fabian <- Mahika (8.webp), Bhumi <- Rendra (9.webp), Mahika <- Fabian (10.webp), Rendra <- Bhumi (7.webp)
  if (cardId === 'TEK_23') {
    return {
      templateType: 'fabian',
      frameSrc: '/assets/cards/templates/frame_fabian.webp',
      illustrationSrc: '/assets/cards/illustrations/exclusive/8.webp',
    };
  }
  if (cardId === 'TEK_36') {
    return {
      templateType: 'bhumi',
      frameSrc: '/assets/cards/templates/frame_bhumi.webp',
      illustrationSrc: '/assets/cards/illustrations/exclusive/9.webp',
    };
  }
  if (cardId === 'TEK_37') {
    return {
      templateType: 'mahika',
      frameSrc: '/assets/cards/templates/frame_mahika.webp',
      illustrationSrc: '/assets/cards/illustrations/exclusive/10.webp',
    };
  }
  if (cardId === 'TEK_38') {
    return {
      templateType: 'rendra',
      frameSrc: '/assets/cards/templates/frame_rendra.webp',
      illustrationSrc: '/assets/cards/illustrations/exclusive/7.webp',
    };
  }

  // 2. Senja Negative Thought Cards (NEG_01 .. NEG_05)
  const senjaArtMap: Record<string, string> = {
    NEG_01: '/assets/cards/illustrations/senja_memorabilia.webp',
    NEG_02: '/assets/cards/illustrations/senja_claustrophobia.webp',
    NEG_03: '/assets/cards/illustrations/senja_learned_helplessness.webp',
    NEG_04: '/assets/cards/illustrations/senja_avoidant.webp',
    NEG_05: '/assets/cards/illustrations/senja_titled.webp',
  };
  if (senjaArtMap[cardId]) {
    return {
      templateType: 'senja_negative',
      frameSrc: '/assets/cards/templates/frame_senja.webp',
      illustrationSrc: senjaArtMap[cardId],
    };
  }

  // 3. Logical Fallacies (FAL_01..FAL_05 mapping to tek (40)..tek (44))
  if (cardId.startsWith('FAL_') || cardId.includes('fallacy')) {
    const numMatch = cardId.match(/\d+/);
    const fallacyIdx = numMatch ? parseInt(numMatch[0], 10) : 1;
    const fileNum = 39 + (((fallacyIdx - 1) % 5) + 1); // 40..44
    return {
      templateType: 'logical_fallacy',
      frameSrc: '/assets/cards/templates/frame_logical_fallacy.webp',
      illustrationSrc: `/assets/cards/illustrations/fallacy/tek (${fileNum}).webp`,
    };
  }

  // 3. Standard Cards (TEK_01 .. TEK_35)
  const numMatch = cardId.match(/\d+/);
  const cardNum = numMatch ? parseInt(numMatch[0], 10) : 1;

  return {
    templateType: 'standar',
    frameSrc: '/assets/cards/templates/frame_standar.webp',
    illustrationSrc: `/assets/cards/illustrations/tek (${cardNum}).webp`,
  };
}
