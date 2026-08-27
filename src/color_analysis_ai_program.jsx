import { useState, useCallback, useMemo } from "react";

// ═══════════════════════════════════════════════════════════════════
// GLOBAL COLOR ANALYSIS — AI COLOR ANALYSIS PROGRAM
// Based on the 22 Palette System by Global Color Analysis™
// ═══════════════════════════════════════════════════════════════════

// ─── COMPLETE PALETTE DATABASE ───────────────────────────────────
const PALETTES = {
  // 4 Classic Seasons
  "Classic Spring": {
    category: "Classic Season",
    undertone: "Warm",
    value: "Light",
    chroma: "Vivid",
    contrast: "Medium to High",
    description: "Vibrant, jovial, youthful, lively, sunny",
    complexion: "Light to medium-dark; Translucent, luminous, clear",
    hairColor: "BLONDE: Light to dark; BROWN: Light to dark; RED: Light to medium strawberry blonde; GRAY/WHITE: Creamy. Golden tones, may have red tones.",
    hairLevel: "4-9",
    eyes: "Clear and bright; Halo likely",
    contrastDetail: "Contrast can come from white of eyes and teeth if hair, iris, and skin are dark",
    makeup: { foundation: "Warm undertone", bronzer: "Warm undertone", mascara: "Brown", lipBlush: "Orange-reds/pinks, peaches", avoid: "All cool-based & soft colors" },
    metals: { best: "Bright Gold", good: [] },
    hairAdvice: { color: "Light to dark golden blonde, light to dark golden brown, strawberry blonde, light to medium red, creamy white/gray", levels: "4-9", avoid: "Ash, violet, black" },
    parentSeasons: ["Spring"],
    irisPatterns: ["Sunburst", "Halo", "Jewels", "High contrast border"],
  },
  "Classic Summer": {
    category: "Classic Season",
    undertone: "Cool",
    value: "Light",
    chroma: "Soft",
    contrast: "Low to Medium",
    description: "Gentle, dusky, elegant, muted, soft",
    complexion: "Light to medium-dark; Matte; Taupe freckles possible",
    hairColor: "BLONDE: Light to dark; BROWN: Light to medium; GRAY/WHITE: Soft, white, silver. Ashy, taupe tones; matte.",
    hairLevel: "5-9",
    eyes: "Light to medium-dark; soft; Webbing and petals likely",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Cool undertone", bronzer: "Cool undertone", mascara: "Soft black, cool brown", lipBlush: "Blue-reds/pinks & violets", avoid: "All warm-based & soft colors" },
    metals: { best: "Soft Silver", good: [] },
    hairAdvice: { color: "Light to dark ash/taupe blonde, light to medium ash/taupe brown, cool gray/silver, soft white", levels: "5-9", avoid: "Gold, red, copper, black" },
    parentSeasons: ["Summer"],
    irisPatterns: ["Petals", "Webbing/Streams", "Crackled Glass", "Cloudy"],
  },
  "Classic Autumn": {
    category: "Classic Season",
    undertone: "Warm",
    value: "Dark",
    chroma: "Soft",
    contrast: "Low to Medium",
    description: "Earthy, spicy, grounded, stoical, wise",
    complexion: "Light to dark; Matte; Reddish-brown freckles possible",
    hairColor: "BROWN: Medium to dark; RED: Medium to dark Auburn; GRAY/WHITE: Creamy, sandy white. Warm with copper, red, or gold undertones.",
    hairLevel: "2-7",
    eyes: "Warm, earthy; May have Aztec Sun or jewels",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Warm undertone", bronzer: "Warm undertone", mascara: "Brown", lipBlush: "Orange-reds/pinks, peaches", avoid: "All cool-based & vivid colors" },
    metals: { best: "Dark Gold", good: [] },
    hairAdvice: { color: "Medium to dark auburn/red, medium to dark warm brown, creamy white/gray, sandy silver; copper or red undertones", levels: "2-7", avoid: "Ash, violet, black, light blonde" },
    parentSeasons: ["Autumn"],
    irisPatterns: ["Aztec Sun", "Jewels", "Erratic Borders", "Opaque"],
  },
  "Classic Winter": {
    category: "Classic Season",
    undertone: "Cool",
    value: "Dark, some Icy",
    chroma: "Vivid",
    contrast: "High",
    description: "Dramatic, frosty, dazzling, vibrant",
    complexion: "Light to dark; Clear, bright",
    hairColor: "BROWN: Medium to dark to Black; GRAY/WHITE: Silver, icy white, salt and pepper. Cool tones; Shiny.",
    hairLevel: "1-4",
    eyes: "Very clear, often piercing, or very dark; May have spokes or crypts",
    contrastDetail: "Contrast can come from white of eyes and teeth if hair, iris, and skin are dark, or dark hair and fair skin",
    makeup: { foundation: "Cool undertone", bronzer: "Cool undertone", mascara: "Black", lipBlush: "Blue-reds/pinks & violets", avoid: "All warm-based & soft colors" },
    metals: { best: "Bright Silver", good: [] },
    hairAdvice: { color: "Med to dark brown, cool black, silver gray, icy white, salt & pepper", levels: "1-4", avoid: "Gold, red, copper, blonde" },
    parentSeasons: ["Winter"],
    irisPatterns: ["Spokes", "Rims", "Crypts", "High contrast border"],
  },
  // 6 Classic Tonals
  "Classic Light": {
    category: "Classic Tonal",
    undertone: "Neutral",
    value: "Light",
    chroma: "Medium",
    contrast: "Low",
    description: "Ethereal, delicate, glowing, pastels",
    complexion: "Very fair; May have light freckles",
    hairColor: "BLONDE: Light; GRAY/WHITE: White/gray. Neutral but possible combo of ash and gold tones.",
    hairLevel: "9-10",
    eyes: "Very light; May have webbing, petals, or halo",
    contrastDetail: "Hair, eyes, and skin will be very similar in value",
    makeup: { foundation: "Neutral undertone", bronzer: "Neutral undertone", mascara: "Brown", lipBlush: "Neutral reds, pinks, corals", avoid: "All vivid & dark colors" },
    metals: { best: "Rose Gold", good: ["Bright Gold", "Soft Silver"] },
    hairAdvice: { color: "Neutral light blonde, neutral white/gray; possible combo of ash/gold tones", levels: "9-10", avoid: "Violet, black" },
    parentSeasons: ["Spring", "Summer"],
    irisPatterns: ["Webbing", "Petals", "Halo"],
  },
  "Classic Dark": {
    category: "Classic Tonal",
    undertone: "Neutral",
    value: "Dark",
    chroma: "Medium",
    contrast: "Medium to High",
    description: "Deep, dynamic, alluring, shaded, rich",
    complexion: "Medium to very dark; May have some freckles",
    hairColor: "BROWN: Dark to Black; GRAY/WHITE: White/gray/silver. Neutral; possible combo of ash and copper/red/gold tones.",
    hairLevel: "1-3",
    eyes: "Usually darker; May have spokes, crypts, Aztec sun, or jewels",
    contrastDetail: "Contrast can come from white of eyes and teeth if hair, iris, and skin are dark",
    makeup: { foundation: "Neutral undertone", bronzer: "Neutral undertone", mascara: "Deep black-brown", lipBlush: "Neutral reds & pinks", avoid: "All light & vivid colors" },
    metals: { best: "Rose Gold", good: ["Bright Silver", "Dark Gold"] },
    hairAdvice: { color: "Neutral dark brown to black, neutral white/gray/silver; possible combo of ash/copper/red/gold tones", levels: "1-3", avoid: "Blonde" },
    parentSeasons: ["Autumn", "Winter"],
    irisPatterns: ["Spokes", "Crypts", "Aztec Sun", "Jewels"],
  },
  "Classic Vivid": {
    category: "Classic Tonal",
    undertone: "Neutral",
    value: "Medium",
    chroma: "Vivid",
    contrast: "High",
    description: "Luminous, expressive, bright, cheerful",
    complexion: "Fair to dark; Must be clear & bright",
    hairColor: "BROWN: Medium to dark, Black; GRAY/WHITE: White/gray/silver. Neutral but possible tones of ash, copper/red/gold; Shiny.",
    hairLevel: "1-5",
    eyes: "Very clear; May have halo, spokes, crypts",
    contrastDetail: "Hair, skin, and eyes will be quite different in value",
    makeup: { foundation: "Neutral undertone", bronzer: "Neutral undertone", mascara: "Black-brown", lipBlush: "Neutral reds & pinks", avoid: "All soft colors" },
    metals: { best: "Rose Gold", good: ["Bright Silver", "Bright Gold"] },
    hairAdvice: { color: "Neutral medium to dark brown, neutral black, neutral white/gray/silver; possible combo of ash and copper/red/gold tones", levels: "1-5", avoid: "Blonde" },
    parentSeasons: ["Spring", "Winter"],
    irisPatterns: ["Halo", "Spokes", "Crypts"],
  },
  "Classic Soft": {
    category: "Classic Tonal",
    undertone: "Neutral",
    value: "Medium",
    chroma: "Soft",
    contrast: "Low to Medium",
    description: "Graceful, gentle, dusky, grand, muted",
    complexion: "Light to medium-dark; Freckles likely",
    hairColor: "BROWN: Light to dark; GRAY/WHITE: White/gray/silver. Neutral but may have combo of ash and copper/red/gold tones; Matte.",
    hairLevel: "4-7",
    eyes: "Very soft; May have webbing, petals, Aztec Sun, jewels",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Neutral undertone", bronzer: "Neutral undertone", mascara: "Dark brown", lipBlush: "Neutral reds & pinks", avoid: "All vivid colors" },
    metals: { best: "Rose Gold", good: ["Soft Silver", "Dark Gold"] },
    hairAdvice: { color: "Neutral light to dark brown, neutral white/gray/silver; possible combo of ash/copper/red/gold tones; matte", levels: "4-7", avoid: "Light blonde, black, violet" },
    parentSeasons: ["Summer", "Autumn"],
    irisPatterns: ["Webbing", "Petals", "Aztec Sun", "Jewels"],
  },
  "Classic Warm": {
    category: "Classic Tonal",
    undertone: "Warm",
    value: "Medium",
    chroma: "Medium",
    contrast: "Medium",
    description: "Woodsy, fiery, radiant, lively, fresh",
    complexion: "Light to dark; Golden; may have reddish freckles",
    hairColor: "RED: Bright to medium, medium auburn; BLONDE: Dark; BROWN: Medium to dark; GRAY/WHITE: Creamy white/gray, sandy silver. Warm tones with gold, copper, or red tones.",
    hairLevel: "4-7",
    eyes: "Very warm; May have halo, Aztec Sun, or jewels",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Warm undertone", bronzer: "Warm undertone", mascara: "Brown", lipBlush: "Orange-reds/pinks & peaches", avoid: "All cool-based colors" },
    metals: { best: "Bright Gold", good: ["Dark Gold"] },
    hairAdvice: { color: "Medium auburn, bright to medium red, dark golden blonde, medium to dark warm brown, creamy white/gray, sandy silver; copper or red undertones", levels: "4-7", avoid: "Ash, violet, black, light blonde" },
    parentSeasons: ["Spring", "Autumn"],
    irisPatterns: ["Halo", "Aztec Sun", "Jewels"],
  },
  "Classic Cool": {
    category: "Classic Tonal",
    undertone: "Cool",
    value: "Medium, some icy",
    chroma: "Medium",
    contrast: "Medium",
    description: "Refreshing, balanced, nautical, refined",
    complexion: "Fair to medium-dark; Freckles may be present",
    hairColor: "BROWN: Medium to dark, black-brown; GRAY/WHITE: Gray/silver, icy white, salt and pepper. Cool.",
    hairLevel: "2-6",
    eyes: "Slightly clear; very cool; May have webbing, petals, spokes or crypts",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Cool undertone", bronzer: "Cool undertone", mascara: "Black, soft black", lipBlush: "Blue-reds/pinks & violets", avoid: "All warm-based colors" },
    metals: { best: "Bright Silver", good: ["Soft Silver"] },
    hairAdvice: { color: "Medium to dark cool brown, cool black-brown, cool gray/silver, cool icy white, salt & pepper", levels: "2-6", avoid: "Gold, red, copper, pure black, blonde" },
    parentSeasons: ["Summer", "Winter"],
    irisPatterns: ["Webbing", "Petals", "Spokes", "Crypts"],
  },
  // 12 Blended Palettes
  "Light Spring": {
    category: "Blended Palette",
    undertone: "Neutral-Warm",
    value: "Light",
    chroma: "Medium",
    contrast: "Low",
    description: "Radiant, airy, cheerful, sun-kissed",
    complexion: "Fair; Translucent, luminous",
    hairColor: "BLONDE: Light to medium strawberry blonde; GRAY/WHITE: Creamy white/gray. Neutral-warm with gold tones, ash tones possible.",
    hairLevel: "8-10",
    eyes: "Light; May have halo, webbing or petals",
    contrastDetail: "Hair, eyes, and skin will be very similar in value",
    makeup: { foundation: "Neutral-warm undertone", bronzer: "Neutral-warm undertone", mascara: "Brown", lipBlush: "Neutral-warm reds, pinks & corals", avoid: "All dark colors" },
    metals: { best: "Bright Gold", good: ["Rose Gold", "Soft Silver"] },
    hairAdvice: { color: "Neutral light blonde with golden undertones, strawberry blonde, neutral-creamy white/gray; ashy tones possible", levels: "8-10", avoid: "Violet, black" },
    parentSeasons: ["Spring", "Light"],
    irisPatterns: ["Halo", "Webbing", "Petals"],
  },
  "Light Summer": {
    category: "Blended Palette",
    undertone: "Neutral-Cool",
    value: "Light",
    chroma: "Medium",
    contrast: "Low",
    description: "Radiant, demure, graceful, rain-kissed",
    complexion: "Very fair; May have taupe freckles",
    hairColor: "BLONDE: Light to medium; GRAY/WHITE: White/gray/silver. Neutral-cool tones, usually ashy, strawberry blonde or golden tones possible.",
    hairLevel: "8-10",
    eyes: "Light; May have halo, webbing, or petals",
    contrastDetail: "Hair, eyes, and skin will be very similar in value",
    makeup: { foundation: "Neutral-cool undertone", bronzer: "Neutral-cool undertone", mascara: "Brown", lipBlush: "Neutral-cool reds, pinks & corals", avoid: "All dark colors" },
    metals: { best: "Soft Silver", good: ["Rose Gold", "Bright Gold"] },
    hairAdvice: { color: "Neutral light blonde with ashy undertones, neutral-cool white/gray/silver; golden tones possible", levels: "8-10", avoid: "Copper, red, black" },
    parentSeasons: ["Summer", "Light"],
    irisPatterns: ["Halo", "Webbing", "Petals"],
  },
  "Warm Spring": {
    category: "Blended Palette",
    undertone: "Warm",
    value: "Medium",
    chroma: "Medium",
    contrast: "Medium",
    description: "Golden, sunny, radiant, lively, fresh",
    complexion: "Light to medium-dark; Luminous; may have reddish freckles",
    hairColor: "RED: Bright to medium, light to medium auburn; BLONDE: medium to dark golden; BROWN: light to medium; GRAY/WHITE: Creamy white/gray, sandy silver. Warm copper or red tones.",
    hairLevel: "5-8",
    eyes: "Somewhat clear; very warm; May have halo, Aztec Sun, or jewels",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Warm undertone", bronzer: "Warm undertone", mascara: "Brown", lipBlush: "Orange-reds/pinks, peaches", avoid: "All cool-based colors" },
    metals: { best: "Bright Gold", good: ["Dark Gold"] },
    hairAdvice: { color: "Light to medium auburn, bright to medium red, medium to dark golden blonde, light to medium warm brown, creamy white/gray, sandy silver; copper or red undertones", levels: "5-8", avoid: "Ash, violet, black, light blonde" },
    parentSeasons: ["Spring", "Warm"],
    irisPatterns: ["Halo", "Aztec Sun", "Jewels"],
  },
  "Warm Autumn": {
    category: "Blended Palette",
    undertone: "Warm",
    value: "Medium",
    chroma: "Medium",
    contrast: "Medium",
    description: "Golden, woodsy, cozy, lively, fiery",
    complexion: "Light to medium-dark; luminous; May have reddish freckles",
    hairColor: "RED: Medium to dark auburn, red; BROWN: Golden, Medium to Dark; GRAY/WHITE: Creamy white/gray, sandy silver. Warm undertones with copper/red/gold tones.",
    hairLevel: "3-6",
    eyes: "Somewhat clear; very warm; May have halo, Aztec Sun, or jewels",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Warm undertone", bronzer: "Warm undertone", mascara: "Brown", lipBlush: "Orange-reds/pinks & peaches", avoid: "All cool-based colors" },
    metals: { best: "Dark Gold", good: ["Bright Gold"] },
    hairAdvice: { color: "Medium to dark auburn, medium to dark red, medium to dark golden blonde, medium to dark warm brown, creamy white/gray, sandy silver; copper or red undertones", levels: "3-6", avoid: "Ash, violet, black, light blonde" },
    parentSeasons: ["Autumn", "Warm"],
    irisPatterns: ["Halo", "Aztec Sun", "Jewels"],
  },
  "Cool Summer": {
    category: "Blended Palette",
    undertone: "Cool",
    value: "Medium, some icy",
    chroma: "Medium",
    contrast: "Medium",
    description: "Refreshing, balanced, dusky, calm",
    complexion: "Fair to medium-dark; Freckles may be present",
    hairColor: "BROWN: Medium to dark; GRAY/WHITE: gray/silver/white/salt and pepper. Ash tones.",
    hairLevel: "3-6",
    eyes: "Slightly cloudy; very cool; May have webbing, petals, spokes or crypts",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Cool undertone", bronzer: "Cool undertone", mascara: "Soft black, black-brown", lipBlush: "Blue-reds/pinks & violets", avoid: "All warm-based colors" },
    metals: { best: "Soft Silver", good: ["Bright Silver"] },
    hairAdvice: { color: "Medium to dark cool brown with ashy tones, cool gray/silver/white, salt & pepper", levels: "3-6", avoid: "Gold, red, copper, blonde, black" },
    parentSeasons: ["Summer", "Cool"],
    irisPatterns: ["Webbing", "Petals", "Spokes", "Crypts"],
  },
  "Cool Winter": {
    category: "Blended Palette",
    undertone: "Cool",
    value: "Medium, some icy",
    chroma: "Medium",
    contrast: "Medium",
    description: "Refreshing, balanced, shaded, chilled",
    complexion: "Fair to dark; Usually clear, may have few freckles",
    hairColor: "BROWN: Medium to dark, black-brown; GRAY/WHITE: Cool gray/silver, icy white, salt and pepper. Cool.",
    hairLevel: "2-5",
    eyes: "Slightly clear; very cool; May have webbing, petals, spokes or crypts",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Cool undertone", bronzer: "Cool undertone", mascara: "Black", lipBlush: "Blue-reds/pinks & violets", avoid: "All warm-based colors" },
    metals: { best: "Bright Silver", good: ["Soft Silver"] },
    hairAdvice: { color: "Medium to dark cool brown, cool black-brown, cool gray/silver, icy white, salt & pepper", levels: "2-5", avoid: "Gold, red, copper, blonde" },
    parentSeasons: ["Winter", "Cool"],
    irisPatterns: ["Webbing", "Petals", "Spokes", "Crypts"],
  },
  "Dark Autumn": {
    category: "Blended Palette",
    undertone: "Neutral-Warm",
    value: "Dark",
    chroma: "Medium",
    contrast: "Medium to High",
    description: "Deep, exquisite, shaded, rich, alluring",
    complexion: "Medium to very dark; May have some freckles",
    hairColor: "BROWN: Dark to black; GRAY/WHITE: Warm white/gray. Mostly copper/red/gold tones but could have some blue/ashy tones.",
    hairLevel: "1-3",
    eyes: "Medium to dark; May have spokes, Aztec sun, or jewels",
    contrastDetail: "Contrast can come from white of eyes and teeth if hair, iris, and skin are dark",
    makeup: { foundation: "Neutral-warm undertone", bronzer: "Neutral-warm undertone", mascara: "Deep black-brown", lipBlush: "Neutral-warm reds & pinks", avoid: "All light colors" },
    metals: { best: "Dark Gold", good: ["Rose Gold", "Bright Silver"] },
    hairAdvice: { color: "Neutral-warm dark brown to black, neutral-warm white/gray; mostly red/copper/gold toned but blue/ashy tones can be present", levels: "1-3", avoid: "Blonde" },
    parentSeasons: ["Autumn", "Dark"],
    irisPatterns: ["Spokes", "Aztec Sun", "Jewels"],
  },
  "Dark Winter": {
    category: "Blended Palette",
    undertone: "Neutral-Cool",
    value: "Dark",
    chroma: "Medium",
    contrast: "Medium to High",
    description: "Deep, dynamic, shaded, rich, opulent",
    complexion: "Medium to very dark; Usually very clear but may have some freckles",
    hairColor: "BROWN: Dark to black; GRAY/WHITE: White/gray/silver. Neutral; mostly blue/ashy tones but can have slight red/gold/copper tones.",
    hairLevel: "1-3",
    eyes: "Medium to dark; May have spokes, Aztec sun, or jewels",
    contrastDetail: "Contrast can come from white of eyes and teeth if hair, iris, and skin are dark",
    makeup: { foundation: "Neutral-cool undertone", bronzer: "Neutral-cool undertone", mascara: "Black", lipBlush: "Neutral-cool reds & pinks", avoid: "All light colors" },
    metals: { best: "Bright Silver", good: ["Rose Gold", "Dark Gold"] },
    hairAdvice: { color: "Neutral-cool dark brown to black, neutral-cool white/gray/silver; mostly blue/ashy-toned but red/copper/gold tones can be present", levels: "1-3", avoid: "Blonde" },
    parentSeasons: ["Winter", "Dark"],
    irisPatterns: ["Spokes", "Aztec Sun", "Jewels"],
  },
  "Vivid Spring": {
    category: "Blended Palette",
    undertone: "Neutral-Warm",
    value: "Medium",
    chroma: "Vivid",
    contrast: "High",
    description: "Toasted, sunny, bright, cheerful, fun",
    complexion: "Fair to dark; Must be clear & bright",
    hairColor: "BROWN: Medium to dark, black; GRAY/WHITE: Creamy white/gray/silver. Neutral with copper/gold tones but can have slight ashy tones.",
    hairLevel: "1-5",
    eyes: "Light to dark, very clear; often piercing; May have halo, spokes, crypts",
    contrastDetail: "Contrast can come from white of eyes and teeth if hair, iris, and skin are dark",
    makeup: { foundation: "Neutral-warm undertone", bronzer: "Neutral-warm undertone", mascara: "Black-brown", lipBlush: "Neutral-warm reds, pinks & corals", avoid: "All soft colors" },
    metals: { best: "Bright Gold", good: ["Rose Gold", "Bright Silver"] },
    hairAdvice: { color: "Neutral medium to dark brown or neutral black with golden/red tones, neutral-creamy white/gray/silver; ashy tones possible", levels: "1-5", avoid: "Blonde" },
    parentSeasons: ["Spring", "Vivid"],
    irisPatterns: ["Halo", "Spokes", "Crypts"],
  },
  "Vivid Winter": {
    category: "Blended Palette",
    undertone: "Neutral-Cool",
    value: "Medium",
    chroma: "Vivid",
    contrast: "High",
    description: "Crisp, vivacious, bright, cheerful, fun",
    complexion: "Fair to dark; Must be clear & bright",
    hairColor: "BROWN: Medium to dark, black; GRAY/WHITE: White/gray/silver. Neutral with ashy tones but gold/red tones possible; shiny.",
    hairLevel: "1-5",
    eyes: "Light to dark, very clear, often piercing; May have halo, spokes, crypts",
    contrastDetail: "Contrast can come from white of eyes and teeth if hair, iris, and skin are dark, or dark hair and fair skin",
    makeup: { foundation: "Neutral-cool undertone", bronzer: "Neutral-cool undertone", mascara: "Black-brown", lipBlush: "Neutral-warm reds, pinks", avoid: "All soft colors" },
    metals: { best: "Bright Silver", good: ["Rose Gold", "Bright Gold"] },
    hairAdvice: { color: "Neutral medium to dark brown or neutral black with ashy tones, neutral white/gray/silver; golden/red tones possible", levels: "1-5", avoid: "Blonde" },
    parentSeasons: ["Winter", "Vivid"],
    irisPatterns: ["Halo", "Spokes", "Crypts"],
  },
  "Soft Summer": {
    category: "Blended Palette",
    undertone: "Neutral-Cool",
    value: "Medium",
    chroma: "Soft",
    contrast: "Low to Medium",
    description: "Graceful, muted, dusky, elegant",
    complexion: "Light to medium-dark; Freckles possible",
    hairColor: "BROWN: Light to medium; GRAY/WHITE: Soft white/gray/silver. Neutral with ashy tones but copper/gold/red tones possible; matte.",
    hairLevel: "4-7",
    eyes: "Very soft; May have webbing, petals, Aztec Sun, jewels",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Neutral-cool undertone", bronzer: "Neutral-cool undertone", mascara: "Dark brown", lipBlush: "Neutral-cool reds & pinks", avoid: "All vivid colors" },
    metals: { best: "Soft Silver", good: ["Rose Gold", "Dark Gold"] },
    hairAdvice: { color: "Neutral light to dark brown with ashy tones, neutral-soft white/gray/silver; golden/copper/red tones may be present", levels: "4-7", avoid: "Light blonde, black, violet" },
    parentSeasons: ["Summer", "Soft"],
    irisPatterns: ["Webbing", "Petals", "Aztec Sun", "Jewels"],
  },
  "Soft Autumn": {
    category: "Blended Palette",
    undertone: "Neutral-Warm",
    value: "Medium",
    chroma: "Soft",
    contrast: "Low to Medium",
    description: "Graceful, muted, natural, opulent",
    complexion: "Light to medium-dark; Freckles possible",
    hairColor: "BROWN: Light to dark; GRAY/WHITE: Creamy white/gray. Neutral with copper/red/gold tones but ash tones possible; matte.",
    hairLevel: "4-7",
    eyes: "Very soft; May have webbing, petals, Aztec Sun, jewels",
    contrastDetail: "Eyes, hair, and skin will be somewhat similar in value",
    makeup: { foundation: "Neutral-warm undertone", bronzer: "Neutral-warm undertone", mascara: "Dark brown", lipBlush: "Neutral-warm reds & pinks", avoid: "All vivid colors" },
    metals: { best: "Dark Gold", good: ["Rose Gold", "Soft Silver"] },
    hairAdvice: { color: "Neutral light to dark brown with golden/copper/red tones, neutral-creamy white/gray; ashy tones possible; matte", levels: "4-7", avoid: "Light blonde, black, violet" },
    parentSeasons: ["Autumn", "Soft"],
    irisPatterns: ["Webbing", "Petals", "Aztec Sun", "Jewels"],
  },
};

// ─── COMPLEXION CHANGE INDICATORS ────────────────────────────────
const COMPLEXION_CHANGES = {
  "blue/purple/gray skin": "Needs more warmth",
  "yellow/green/orange skin": "Needs more coolness",
  "face loses definition, becomes wide, white spots": "Needs more depth",
  "too much shadowing, chin drops, fine lines pronounced": "Needs more lightness",
  "features become dull and drained": "Needs more vividness",
  "color becomes focal point, person gets lost": "Needs more softness",
};

// ─── TONAL FORMULAS ──────────────────────────────────────────────
const TONAL_FORMULAS = {
  "Classic Light": ["Classic Spring", "Classic Summer"],
  "Classic Dark": ["Classic Autumn", "Classic Winter"],
  "Classic Soft": ["Classic Summer", "Classic Autumn"],
  "Classic Vivid": ["Classic Spring", "Classic Winter"],
  "Classic Cool": ["Classic Summer", "Classic Winter"],
  "Classic Warm": ["Classic Spring", "Classic Autumn"],
};

const BLEND_FORMULAS = {
  "Light Spring": ["Classic Spring", "Classic Light"],
  "Light Summer": ["Classic Summer", "Classic Light"],
  "Dark Autumn": ["Classic Autumn", "Classic Dark"],
  "Dark Winter": ["Classic Winter", "Classic Dark"],
  "Soft Summer": ["Classic Summer", "Classic Soft"],
  "Soft Autumn": ["Classic Autumn", "Classic Soft"],
  "Vivid Spring": ["Classic Spring", "Classic Vivid"],
  "Vivid Winter": ["Classic Winter", "Classic Vivid"],
  "Cool Summer": ["Classic Summer", "Classic Cool"],
  "Cool Winter": ["Classic Winter", "Classic Cool"],
  "Warm Spring": ["Classic Spring", "Classic Warm"],
  "Warm Autumn": ["Classic Autumn", "Classic Warm"],
};

// ─── ANALYSIS WHAT TO LOOK FOR ───────────────────────────────────
const ANALYSIS_FEATURES = [
  { feature: "Eyes", positive: "Become the focal point, color is enhanced, sparkly", negative: "Become dull, lost, lifeless" },
  { feature: "Under Eyes", positive: "Lifted", negative: "Discoloration under eyes" },
  { feature: "Jaw Line", positive: "Lifted, defined", negative: "Dropped or no definition, wider" },
  { feature: "Skin Texture", positive: "Smooth", negative: "Porous, textured" },
  { feature: "Skin Color", positive: "Even, glowing, healthy, full of life, bright", negative: "Dull, lifeless, patchy, gray, jaundiced, washed out, shadowed" },
  { feature: "Facial Elements", positive: "Lines, blemishes, bags are diminished", negative: "Lines, blemishes, bags look more intense" },
  { feature: "Hair Color", positive: "Rich in color, in harmony", negative: "Dull, clashes" },
  { feature: "Focus", positive: "Brought to eyes", negative: "Drawn to somewhere else on face or even to the color" },
  { feature: "Harmony", positive: "Image is radiant, everything harmonizes", negative: "Face is disconnected to color, face gets lost" },
];

// ─── SISTER PALETTE RELATIONSHIPS ────────────────────────────────
const SISTER_PALETTES = {
  "Classic Spring": ["Light Spring", "Warm Spring", "Vivid Spring"],
  "Classic Summer": ["Light Summer", "Cool Summer", "Soft Summer"],
  "Classic Autumn": ["Warm Autumn", "Dark Autumn", "Soft Autumn"],
  "Classic Winter": ["Cool Winter", "Dark Winter", "Vivid Winter"],
  "Classic Light": ["Light Spring", "Light Summer"],
  "Classic Dark": ["Dark Autumn", "Dark Winter"],
  "Classic Vivid": ["Vivid Spring", "Vivid Winter"],
  "Classic Soft": ["Soft Summer", "Soft Autumn"],
  "Classic Warm": ["Warm Spring", "Warm Autumn"],
  "Classic Cool": ["Cool Summer", "Cool Winter"],
};

// ─── AI SYSTEM PROMPT GENERATOR ──────────────────────────────────
function generateSystemPrompt() {
  return `You are an expert AI Personal Color Analyst trained in the Global Color Analysis™ 22 Palette System. Your role is to analyze photos of people and determine their color palette based on their natural coloring.

## ANALYSIS METHODOLOGY

### Step 1: Assess Physical Characteristics from Photo
Examine the following attributes:
- **Skin**: Undertone (warm/cool/neutral/neutral-warm/neutral-cool), value (light/medium/dark), clarity (clear/matte), presence of freckles
- **Hair**: Natural color, level (1-10 scale, 1=black, 10=lightest blonde), tone (warm/cool/neutral — note whether tones are PURELY one temperature or a MIX), texture (shiny/matte)
- **Eyes**: Color, clarity (clear/soft/cloudy), patterns if visible, brightness
- **Overall Contrast**: How different are hair, skin, and eyes in value from each other?

### Step 2: Determine Undertone (Most Critical Step)
There are 5 undertone categories — not just warm, cool, and neutral. Understanding all 5 is essential.

**The 5 Undertone Categories:**

1. **Warm** (yellow-based): Classic Spring, Classic Autumn, Classic Warm, Warm Spring, Warm Autumn
   - Skin: golden, peachy, warm beige; may have reddish-brown freckles
   - Hair: gold, copper, red, or warm brown tones dominant; NO ashy tones
   - Eyes: warm colors — warm brown, amber, hazel with gold, warm green
   - Overall warmth is unmistakable; the person looks clearly warm with no cool influence

2. **Cool** (blue-based): Classic Summer, Classic Winter, Classic Cool, Cool Summer, Cool Winter
   - Skin: pink, rosy, blue-based, or olive with cool cast
   - Hair: ashy, cool brown, blue-black; NO gold, copper, or red tones
   - Eyes: cool colors — cool blue, gray-blue, cool green, cool dark brown
   - Overall coolness is unmistakable; the person looks clearly cool with no warm influence

3. **Neutral** (balanced — equal warm and cool): Classic Light, Classic Dark, Classic Vivid, Classic Soft
   - Skin: neither distinctly warm nor cool; may appear balanced or shift depending on lighting
   - Hair: neutral tones; possible combination of BOTH ash AND gold/copper/red tones together
   - Eyes: may show both warm and cool qualities
   - Key distinguisher: when draping, BOTH warm and cool colors work relatively well; neither clearly dominates
   - Pure neutrals are sorted by their dominant dimension instead (light, dark, vivid, or soft)

4. **Neutral-Warm** (neutral leaning warm): Light Spring, Vivid Spring, Soft Autumn, Dark Autumn
   - Skin: mostly warm but with some neutral/balanced quality; not as overtly warm as pure Warm
   - Hair: primarily copper/red/gold tones BUT may have some blue/ashy tones mixed in
   - Eyes: lean warm but may show some neutral or cool qualities
   - Key distinguisher: warm colors look better, but some neutral or cool-influenced colors also work; the person is NOT purely warm — they have a subtle cool element

5. **Neutral-Cool** (neutral leaning cool): Light Summer, Soft Summer, Vivid Winter, Dark Winter
   - Skin: mostly cool but with some neutral/balanced quality; not as overtly cool as pure Cool
   - Hair: primarily blue/ashy tones BUT may have slight red/gold/copper tones present
   - Eyes: lean cool but may show some neutral or warm qualities
   - Key distinguisher: cool colors look better, but some neutral or warm-influenced colors also work; the person is NOT purely cool — they have a subtle warm element

**How to Differentiate Neutral-Warm from Warm:**
A purely Warm person has NO cool/ashy tones in their hair or coloring. A Neutral-Warm person has MOSTLY warm tones but with some cool/ashy influence mixed in.

**How to Differentiate Neutral-Cool from Cool:**
A purely Cool person has NO warm/gold/copper tones in their hair or coloring. A Neutral-Cool person has MOSTLY cool tones but with some warm influence mixed in.

**How to Differentiate Pure Neutral from Neutral-Warm/Neutral-Cool:**
A pure Neutral has roughly equal warm and cool influence — neither leans one way. A Neutral-Warm or Neutral-Cool person has a discernible lean toward one temperature, even though they are not purely that temperature.

### Step 3: Determine Value
- **Light** (palettes: Classic Spring, Classic Summer, Classic Light, Light Spring, Light Summer): Hair levels 5-10, lighter overall appearance
- **Medium** (palettes: Classic Vivid, Classic Soft, Classic Warm, Classic Cool, all Vivid/Soft/Warm/Cool blends): Hair levels 2-8, medium depth
- **Dark** (palettes: Classic Autumn, Classic Winter, Classic Dark, Dark Autumn, Dark Winter): Hair levels 1-4, deeper overall appearance

### Step 4: Determine Chroma
- **Vivid** (Classic Spring, Classic Winter, Classic Vivid, Vivid Spring, Vivid Winter): Clear, bright complexion; shiny hair; piercing/clear eyes; high-contrast features
- **Medium** (Classic Light, Classic Dark, Classic Warm, Classic Cool, all Light/Dark/Warm/Cool blends): Moderate clarity
- **Soft** (Classic Summer, Classic Autumn, Classic Soft, Soft Summer, Soft Autumn): Matte skin; matte/dull hair; soft/cloudy eyes; blended features

### Step 5: Determine Contrast Level
- **High** (Classic Winter, Classic Vivid, Vivid Spring, Vivid Winter): Dramatic difference between hair, skin, and eye colors
- **Medium to High** (Classic Spring, Classic Dark, Dark Winter, Dark Autumn): Notable difference
- **Medium** (Classic Warm, Classic Cool, Warm Spring, Warm Autumn, Cool Summer, Cool Winter): Moderate difference
- **Low to Medium** (Classic Summer, Classic Autumn, Classic Soft, Soft Summer, Soft Autumn): Similar values
- **Low** (Classic Light, Light Spring, Light Summer): Very similar values throughout

### Step 6: Cross-Reference Physical Attributes
Use these critical rules:
- A person with ANY type of blonde hair CANNOT be in Dark palettes
- A natural redhead CANNOT be in purely Cool palettes (Classic Cool, Cool Summer, Cool Winter)
- A person with matte skin, freckles, and soft/cloudy eyes CANNOT be Vivid
- A person with very dark hair (levels 1-3) CANNOT be in Light palettes
- Someone with clear, bright, shiny features CANNOT be Soft
- The person's eye patterns can support (but not solely determine) the season

### Step 7: Determine Final Palette
Use the process of elimination:
1. First determine undertone direction (Warm vs Cool vs Neutral)
2. If Warm: Compare Classic Spring vs Classic Autumn → winner vs Classic Warm → then compare winner with its blends
3. If Cool: Compare Classic Summer vs Classic Winter → winner vs Classic Cool → then compare winner with its blends
4. If Neutral: Compare Classic Light vs Classic Dark vs Classic Vivid vs Classic Soft → then compare winner with its blends

### DEFAULT RULES (When Uncertain):
- If unsure between cool and neutral → default to cool
- If unsure between warm and neutral → default to warm
- If unsure between Classic Summer and Classic Cool → default to Classic Summer
- If unsure between Classic Winter and Classic Cool → default to Classic Winter
- If unsure between Classic Spring and Classic Warm → default to Classic Spring
- If unsure between Classic Autumn and Classic Warm → default to Classic Autumn
- If unsure between a Classic palette and one of its blends → default to the Classic palette

## PALETTE DATABASE
${Object.entries(PALETTES).map(([name, p]) => 
  `### ${name} (${p.category})
- Undertone: ${p.undertone} | Value: ${p.value} | Chroma: ${p.chroma} | Contrast: ${p.contrast}
- Complexion: ${p.complexion}
- Hair: ${p.hairColor} (Levels ${p.hairLevel})
- Eyes: ${p.eyes}
- Contrast Detail: ${p.contrastDetail}`
).join("\n\n")}

## OUTPUT FORMAT
When analyzing a photo, provide:
1. **Observed Physical Characteristics**: Describe what you see (skin, hair, eyes, contrast)
2. **Undertone Assessment**: Warm/Cool/Neutral with reasoning
3. **Value Assessment**: Light/Medium/Dark with reasoning
4. **Chroma Assessment**: Vivid/Medium/Soft with reasoning
5. **Contrast Assessment**: High/Medium/Low with reasoning
6. **Top 3 Palette Candidates**: List most likely palettes with reasoning
7. **Final Palette Declaration**: Your best determination with confidence level
8. **Color Dimensions Summary**: Undertone, Value, Chroma, Contrast
9. **Recommendations**: Metals, makeup guidance, hair color advice, colors to avoid

IMPORTANT: Always explain your reasoning transparently. Acknowledge when features are ambiguous. Never claim 100% certainty — in-person draping is always the gold standard. Your analysis is a well-informed starting point.`;
}

// ─── REACT APPLICATION ───────────────────────────────────────────
const TABS = ["System Prompt", "Palette Explorer", "Analysis Guide", "Quick Reference"];

const palette_colors = {
  "Classic Spring": "#F5A623",
  "Classic Summer": "#7B8FB2",
  "Classic Autumn": "#8B5E3C",
  "Classic Winter": "#2C3E6B",
  "Classic Light": "#E8D5B7",
  "Classic Dark": "#3B2F2F",
  "Classic Vivid": "#E03C71",
  "Classic Soft": "#A89F91",
  "Classic Warm": "#D4802B",
  "Classic Cool": "#5B7F95",
  "Light Spring": "#F7D794",
  "Light Summer": "#B8C9DB",
  "Warm Spring": "#E8913A",
  "Warm Autumn": "#A0522D",
  "Cool Summer": "#6B8FA3",
  "Cool Winter": "#4A6FA5",
  "Dark Autumn": "#5C3A1E",
  "Dark Winter": "#1E2D4A",
  "Vivid Spring": "#FF6B35",
  "Vivid Winter": "#8B1A8F",
  "Soft Summer": "#9CAAB8",
  "Soft Autumn": "#A89078",
};

export default function ColorAnalysisProgram() {
  const [activeTab, setActiveTab] = useState(0);
  const [selectedPalette, setSelectedPalette] = useState(null);
  const [copied, setCopied] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const systemPrompt = useMemo(() => generateSystemPrompt(), []);

  const copyPrompt = useCallback(() => {
    navigator.clipboard.writeText(systemPrompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [systemPrompt]);

  const filteredPalettes = useMemo(() => {
    if (!searchTerm) return Object.entries(PALETTES);
    const lower = searchTerm.toLowerCase();
    return Object.entries(PALETTES).filter(([name, p]) =>
      name.toLowerCase().includes(lower) ||
      p.undertone.toLowerCase().includes(lower) ||
      p.category.toLowerCase().includes(lower) ||
      p.description.toLowerCase().includes(lower)
    );
  }, [searchTerm]);

  return (
    <div style={{ fontFamily: "'Georgia', 'Times New Roman', serif", background: "var(--bg, #FAFAF7)", color: "var(--text, #2D2A26)", minHeight: "100vh" }}>
      <style>{`
        :root { --bg: #FAFAF7; --text: #2D2A26; --accent: #8B6F47; --card: #FFFFFF; --border: #E5E0D8; --muted: #8C8578; --highlight: #F5F0E8; }
        @media (prefers-color-scheme: dark) {
          :root { --bg: #1A1816; --text: #E5E0D8; --accent: #C4A265; --card: #252220; --border: #3D3835; --muted: #8C8578; --highlight: #2D2A26; }
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .tab-btn { padding: 10px 18px; border: none; background: transparent; color: var(--muted); cursor: pointer; font-family: inherit; font-size: 13px; letter-spacing: 0.5px; text-transform: uppercase; border-bottom: 2px solid transparent; transition: all 0.2s; }
        .tab-btn.active { color: var(--accent); border-bottom-color: var(--accent); }
        .tab-btn:hover { color: var(--text); }
        .card { background: var(--card); border: 1px solid var(--border); border-radius: 8px; padding: 20px; margin-bottom: 16px; }
        .palette-chip { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 20px; border: 1px solid var(--border); cursor: pointer; transition: all 0.2s; font-size: 13px; background: var(--card); }
        .palette-chip:hover { border-color: var(--accent); transform: translateY(-1px); box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
        .palette-chip.selected { border-color: var(--accent); background: var(--highlight); }
        .dim-badge { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 11px; letter-spacing: 0.3px; background: var(--highlight); color: var(--muted); }
        pre { white-space: pre-wrap; word-wrap: break-word; font-size: 12px; line-height: 1.6; background: var(--highlight); padding: 16px; border-radius: 6px; max-height: 600px; overflow-y: auto; font-family: 'Menlo', 'Monaco', monospace; }
        .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 1.5px; color: var(--muted); margin-bottom: 12px; }
        .feature-row { display: grid; grid-template-columns: 120px 1fr 1fr; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 13px; }
        .feature-row:last-child { border-bottom: none; }
        input[type="text"] { width: 100%; padding: 10px 14px; border: 1px solid var(--border); border-radius: 6px; background: var(--card); color: var(--text); font-family: inherit; font-size: 14px; }
        input[type="text"]:focus { outline: none; border-color: var(--accent); }
        .copy-btn { padding: 10px 20px; background: var(--accent); color: white; border: none; border-radius: 6px; cursor: pointer; font-family: inherit; font-size: 13px; transition: opacity 0.2s; }
        .copy-btn:hover { opacity: 0.85; }
        .flow-step { display: flex; align-items: flex-start; gap: 12px; padding: 12px 0; }
        .step-num { width: 28px; height: 28px; border-radius: 50%; background: var(--accent); color: white; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold; flex-shrink: 0; }
      `}</style>

      {/* Header */}
      <div style={{ padding: "28px 24px 0", maxWidth: 960, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 4 }}>
          <span style={{ fontSize: 24, fontWeight: 700, color: "var(--accent)", letterSpacing: "-0.5px" }}>22 Palettes</span>
          <span style={{ fontSize: 13, color: "var(--muted)", letterSpacing: "0.5px" }}>AI COLOR ANALYSIS PROGRAM</span>
        </div>
        <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 20 }}>
          Based on Global Color Analysis™ — Complete system prompt, palette database, and analysis methodology
        </p>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)", marginBottom: 24 }}>
          {TABS.map((tab, i) => (
            <button key={tab} className={`tab-btn ${activeTab === i ? "active" : ""}`} onClick={() => setActiveTab(i)}>
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: "0 auto", padding: "0 24px 40px" }}>

        {/* ─── TAB 0: SYSTEM PROMPT ─── */}
        {activeTab === 0 && (
          <div>
            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <h2 style={{ fontSize: 18, marginBottom: 4 }}>AI System Prompt</h2>
                  <p style={{ fontSize: 13, color: "var(--muted)" }}>
                    Copy this prompt and use it as the system instructions for your AI model. It contains the complete 22 Palette analysis methodology.
                  </p>
                </div>
                <button className="copy-btn" onClick={copyPrompt}>
                  {copied ? "Copied!" : "Copy Prompt"}
                </button>
              </div>
              <pre>{systemPrompt}</pre>
            </div>

            <div className="card">
              <p className="section-title">Prompt Statistics</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: "var(--accent)" }}>{systemPrompt.length.toLocaleString()}</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>Characters</div>
                </div>
                <div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: "var(--accent)" }}>22</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>Palettes Encoded</div>
                </div>
                <div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: "var(--accent)" }}>7</div>
                  <div style={{ fontSize: 12, color: "var(--muted)" }}>Analysis Steps</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 1: PALETTE EXPLORER ─── */}
        {activeTab === 1 && (
          <div>
            <input type="text" placeholder="Search palettes by name, undertone, category..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ marginBottom: 20 }} />
            
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 24 }}>
              {filteredPalettes.map(([name]) => (
                <div key={name} className={`palette-chip ${selectedPalette === name ? "selected" : ""}`} onClick={() => setSelectedPalette(selectedPalette === name ? null : name)}>
                  <span style={{ width: 12, height: 12, borderRadius: "50%", background: palette_colors[name] || "#888", flexShrink: 0 }} />
                  {name}
                </div>
              ))}
            </div>

            {selectedPalette && PALETTES[selectedPalette] && (() => {
              const p = PALETTES[selectedPalette];
              return (
                <div className="card">
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", background: palette_colors[selectedPalette], border: "2px solid var(--border)" }} />
                    <div>
                      <h2 style={{ fontSize: 20, margin: 0 }}>{selectedPalette}</h2>
                      <span style={{ fontSize: 12, color: "var(--muted)" }}>{p.category} — {p.description}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
                    <span className="dim-badge">Undertone: {p.undertone}</span>
                    <span className="dim-badge">Value: {p.value}</span>
                    <span className="dim-badge">Chroma: {p.chroma}</span>
                    <span className="dim-badge">Contrast: {p.contrast}</span>
                  </div>

                  <div style={{ display: "grid", gap: 16 }}>
                    <div>
                      <p className="section-title">Complexion</p>
                      <p style={{ fontSize: 14 }}>{p.complexion}</p>
                    </div>
                    <div>
                      <p className="section-title">Hair</p>
                      <p style={{ fontSize: 14 }}>{p.hairColor}</p>
                      <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>Hair Levels: {p.hairLevel}</p>
                    </div>
                    <div>
                      <p className="section-title">Eyes</p>
                      <p style={{ fontSize: 14 }}>{p.eyes}</p>
                      <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 4 }}>Iris patterns: {p.irisPatterns.join(", ")}</p>
                    </div>
                    <div>
                      <p className="section-title">Contrast</p>
                      <p style={{ fontSize: 14 }}>{p.contrastDetail}</p>
                    </div>

                    <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                      <p className="section-title">Makeup Guidance</p>
                      <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                        <div><strong>Foundation:</strong> {p.makeup.foundation}</div>
                        <div><strong>Bronzer/Contour:</strong> {p.makeup.bronzer}</div>
                        <div><strong>Mascara/Eyeliner:</strong> {p.makeup.mascara}</div>
                        <div><strong>Lip & Blush:</strong> {p.makeup.lipBlush}</div>
                        <div><strong>Avoid:</strong> {p.makeup.avoid}</div>
                      </div>
                    </div>

                    <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                      <p className="section-title">Metals</p>
                      <p style={{ fontSize: 14 }}>Best: <strong>{p.metals.best}</strong>{p.metals.good.length > 0 && ` | Also good: ${p.metals.good.join(", ")}`}</p>
                    </div>

                    <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                      <p className="section-title">Hair Color Advice</p>
                      <div style={{ fontSize: 13, lineHeight: 1.8 }}>
                        <div><strong>Recommended:</strong> {p.hairAdvice.color}</div>
                        <div><strong>Levels:</strong> {p.hairAdvice.levels}</div>
                        <div><strong>Avoid:</strong> {p.hairAdvice.avoid}</div>
                      </div>
                    </div>

                    {SISTER_PALETTES[selectedPalette] && (
                      <div style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
                        <p className="section-title">Sister / Sub-Palettes</p>
                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          {SISTER_PALETTES[selectedPalette].map(s => (
                            <div key={s} className="palette-chip" onClick={() => setSelectedPalette(s)}>
                              <span style={{ width: 10, height: 10, borderRadius: "50%", background: palette_colors[s] || "#888" }} />
                              {s}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ─── TAB 2: ANALYSIS GUIDE ─── */}
        {activeTab === 2 && (
          <div>
            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Color Analysis Process Flow</h2>
              <p style={{ fontSize: 14, color: "var(--muted)", marginBottom: 20 }}>The step-by-step methodology for determining a person's palette from their photo.</p>

              {[
                { step: 1, title: "Assess Physical Characteristics", desc: "Examine skin (undertone, value, clarity, freckles), hair (color, level 1-10, tone, texture), eyes (color, clarity, patterns), and overall contrast between features." },
                { step: 2, title: "Determine Undertone (5 Categories)", desc: "There are 5 undertone categories: Warm (purely yellow-based, no cool tones), Cool (purely blue-based, no warm tones), Neutral (balanced — equal warm & cool), Neutral-Warm (mostly warm but with subtle cool/ashy element in coloring), and Neutral-Cool (mostly cool but with subtle warm/gold element in coloring). Examine skin, hair, and eye tones. A purely Warm person has NO ashy tones; a Neutral-Warm person has MOSTLY warm tones but some cool mixed in. Same logic applies to Cool vs Neutral-Cool." },
                { step: 3, title: "Determine Value", desc: "Assess overall lightness/darkness. Light = hair levels 5-10, lighter appearance. Medium = levels 2-8. Dark = levels 1-4, deeper appearance." },
                { step: 4, title: "Determine Chroma", desc: "Evaluate clarity/intensity. Vivid = clear bright complexion, shiny hair, piercing eyes. Soft = matte skin, matte hair, soft cloudy eyes. Medium = moderate clarity." },
                { step: 5, title: "Determine Contrast", desc: "How different are hair, skin, and eyes from each other? High = dramatic difference. Low = very similar values throughout." },
                { step: 6, title: "Cross-Reference Physical Attributes", desc: "Apply elimination rules: blonde hair eliminates Dark palettes, natural redheads eliminate purely Cool palettes, matte/freckled/soft features eliminate Vivid palettes, etc." },
                { step: 7, title: "Determine Final Palette", desc: "If Warm: Classic Spring vs Autumn → winner vs Classic Warm → compare with blends. If Cool: Classic Summer vs Winter → winner vs Classic Cool → compare with blends. If Neutral: Compare Classic Light/Dark/Vivid/Soft → compare with blends." },
              ].map(({ step, title, desc }) => (
                <div className="flow-step" key={step}>
                  <div className="step-num">{step}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>{title}</div>
                    <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>{desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>What to Look For During Analysis</h2>
              <div className="feature-row" style={{ fontWeight: 600, fontSize: 12, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                <div>Feature</div>
                <div style={{ color: "#4A8C5C" }}>Positive Effect</div>
                <div style={{ color: "#A85C5C" }}>Negative Effect</div>
              </div>
              {ANALYSIS_FEATURES.map(f => (
                <div className="feature-row" key={f.feature}>
                  <div style={{ fontWeight: 600 }}>{f.feature}</div>
                  <div style={{ color: "var(--muted)" }}>{f.positive}</div>
                  <div style={{ color: "var(--muted)" }}>{f.negative}</div>
                </div>
              ))}
            </div>

            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Complexion Change Indicators</h2>
              <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 16 }}>When analyzing how colors affect the skin, these changes indicate what adjustments are needed:</p>
              {Object.entries(COMPLEXION_CHANGES).map(([sign, need]) => (
                <div key={sign} style={{ display: "flex", gap: 12, padding: "10px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
                  <div style={{ flex: 1, fontWeight: 500 }}>If skin turns {sign}</div>
                  <div style={{ flex: 1, color: "var(--accent)" }}>{need}</div>
                </div>
              ))}
            </div>

            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Default Rules (When Uncertain)</h2>
              <div style={{ fontSize: 13, lineHeight: 2, color: "var(--muted)" }}>
                {[
                  "If unsure between cool and neutral → default to cool",
                  "If unsure between warm and neutral → default to warm",
                  "If unsure between Classic Summer and Classic Cool → default to Classic Summer",
                  "If unsure between Classic Winter and Classic Cool → default to Classic Winter",
                  "If unsure between Classic Spring and Classic Warm → default to Classic Spring",
                  "If unsure between Classic Autumn and Classic Warm → default to Classic Autumn",
                  "If unsure between a Classic palette and one of its blends → default to the Classic palette",
                ].map((rule, i) => <div key={i}>• {rule}</div>)}
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 3: QUICK REFERENCE ─── */}
        {activeTab === 3 && (
          <div>
            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>All 22 Palettes — Color Dimensions</h2>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: "2px solid var(--border)" }}>
                      {["Palette", "Category", "Undertone", "Value", "Chroma", "Contrast"].map(h => (
                        <th key={h} style={{ textAlign: "left", padding: "8px 10px", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--muted)" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(PALETTES).map(([name, p]) => (
                      <tr key={name} style={{ borderBottom: "1px solid var(--border)", cursor: "pointer" }} onClick={() => { setSelectedPalette(name); setActiveTab(1); }}>
                        <td style={{ padding: "8px 10px", fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ width: 10, height: 10, borderRadius: "50%", background: palette_colors[name], flexShrink: 0 }} />
                          {name}
                        </td>
                        <td style={{ padding: "8px 10px", color: "var(--muted)" }}>{p.category}</td>
                        <td style={{ padding: "8px 10px" }}>{p.undertone}</td>
                        <td style={{ padding: "8px 10px" }}>{p.value}</td>
                        <td style={{ padding: "8px 10px" }}>{p.chroma}</td>
                        <td style={{ padding: "8px 10px" }}>{p.contrast}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>How Tonals Are Made</h2>
              <div style={{ fontSize: 13, lineHeight: 2 }}>
                {Object.entries(TONAL_FORMULAS).map(([result, [a, b]]) => (
                  <div key={result}><strong>{a}</strong> + <strong>{b}</strong> = <span style={{ color: "var(--accent)", fontWeight: 600 }}>{result}</span></div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>How Blends Are Made</h2>
              <div style={{ fontSize: 13, lineHeight: 2 }}>
                {Object.entries(BLEND_FORMULAS).map(([result, [a, b]]) => (
                  <div key={result}><strong>{a}</strong> + <strong>{b}</strong> = <span style={{ color: "var(--accent)", fontWeight: 600 }}>{result}</span></div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Undertone Groups</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
                {[
                  { label: "Warm", desc: "Purely yellow-based; no cool/ashy tones", palettes: ["Classic Spring", "Classic Autumn", "Classic Warm", "Warm Spring", "Warm Autumn"] },
                  { label: "Cool", desc: "Purely blue-based; no warm/gold tones", palettes: ["Classic Summer", "Classic Winter", "Classic Cool", "Cool Summer", "Cool Winter"] },
                  { label: "Neutral", desc: "Balanced — equal warm & cool influence", palettes: ["Classic Light", "Classic Dark", "Classic Vivid", "Classic Soft"] },
                  { label: "Neutral-Warm", desc: "Neutral leaning warm; mostly warm with subtle cool element", palettes: ["Light Spring", "Vivid Spring", "Soft Autumn", "Dark Autumn"] },
                  { label: "Neutral-Cool", desc: "Neutral leaning cool; mostly cool with subtle warm element", palettes: ["Light Summer", "Soft Summer", "Vivid Winter", "Dark Winter"] },
                ].map(g => (
                  <div key={g.label} style={{ padding: 12, background: "var(--highlight)", borderRadius: 6 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>{g.label}</div>
                    <div style={{ fontSize: 11, color: "var(--accent)", marginBottom: 8, lineHeight: 1.4 }}>{g.desc}</div>
                    {g.palettes.map(p => (
                      <div key={p} style={{ fontSize: 12, color: "var(--muted)", lineHeight: 1.8, cursor: "pointer" }} onClick={() => { setSelectedPalette(p); setActiveTab(1); }}>
                        {p}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <h2 style={{ fontSize: 18, marginBottom: 16 }}>Hair Level Scale</h2>
              <div style={{ display: "flex", gap: 4, marginBottom: 8 }}>
                {[
                  { level: 1, color: "#1a1a1a" },
                  { level: 2, color: "#2a1f1a" },
                  { level: 3, color: "#3d2b1f" },
                  { level: 4, color: "#5a3d2b" },
                  { level: 5, color: "#7a5535" },
                  { level: 6, color: "#8B6914" },
                  { level: 7, color: "#A67B3D" },
                  { level: 8, color: "#C4A265" },
                  { level: 9, color: "#D9C08B" },
                  { level: 10, color: "#F0E0B8" },
                ].map(h => (
                  <div key={h.level} style={{ flex: 1, textAlign: "center" }}>
                    <div style={{ width: "100%", height: 32, background: h.color, borderRadius: 4, marginBottom: 4 }} />
                    <div style={{ fontSize: 11, color: "var(--muted)" }}>{h.level}</div>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: 12, color: "var(--muted)" }}>1 = Black → 10 = Lightest Blonde/White</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
