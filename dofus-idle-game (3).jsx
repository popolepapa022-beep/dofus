import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Sword, Shield, Zap, Skull, Trophy, Sparkles, Target, FastForward, Heart, Backpack, BarChart3, Swords, MapPin, Lock, Gem, ChevronUp, RotateCcw, X } from "lucide-react";

// =====================================================================================
// GAME DATA — declarative, so new classes/spells/monsters/zones/items can be added
// later without touching engine logic.
// =====================================================================================

const BASE_STATS = {
  iop: { hpBase: 50, hpPerLevel: 11, dmgBase: 4, dmgPerLevel: 1.5, critBase: 4, name: "Iop", color: "#c9432f" },
};

const SPELLS = {
  iop: [
    { id: "pression", name: "Pression", icon: "sword", cooldown: 3, dmgMult: 1.1, desc: "Coup rapide et fiable.", unlockLevel: 1 },
    { id: "epee_destin", name: "Épée du Destin", icon: "zap", cooldown: 5, dmgMult: 2.4, desc: "Frappe lourde, gros dégâts.", unlockLevel: 1 },
    { id: "intimidation", name: "Intimidation", icon: "skull", cooldown: 8, dmgMult: 1.6, desc: "Effraie l'ennemi et frappe.", unlockLevel: 1 },
    { id: "concentration", name: "Concentration", icon: "sword", cooldown: 4, dmgMult: 1.4, desc: "Frappe rapprochée et précise.", unlockLevel: 21 },
    { id: "puissance", name: "Puissance", icon: "zap", cooldown: 6, dmgMult: 1.9, desc: "Mobilise sa force pour un coup puissant.", unlockLevel: 48 },
    { id: "epee_iop", name: "Épée de Iop", icon: "sword", cooldown: 7, dmgMult: 2.7, desc: "Coup signature du Iop, dévastateur.", unlockLevel: 80 },
    { id: "colere_iop", name: "Colère de Iop", icon: "skull", cooldown: 10, dmgMult: 3.6, desc: "Le sort le plus puissant du Iop.", unlockLevel: 100 },
  ],
};
const MAX_ACTIVE_SPELLS = 3;

// ---- Equipment slots --------------------------------------------------------------
const SLOTS = [
  { id: "coiffe", name: "Coiffe" },
  { id: "cape", name: "Cape" },
  { id: "anneau", name: "Anneau" },
  { id: "amulette", name: "Amulette" },
  { id: "ceinture", name: "Ceinture" },
  { id: "bottes", name: "Bottes" },
  { id: "arme", name: "Arme" },
];

const STAT_KEYS = ["force", "intelligence", "agilite", "chance", "sagesse", "vitalite"];
const STAT_LABELS = {
  force: "Force", intelligence: "Intelligence", agilite: "Agilité",
  chance: "Chance", sagesse: "Sagesse", vitalite: "Vitalité",
};

// Item template: defines a drop tied to ONE monster, with a stat roll range per rarity.
// statRanges: { statKey: [min, max] } applied for "normal"; legendary gets a boosted range
// plus one bonus stat rolled from `legendaryBonus`.
function itemTemplate(id, name, slot, monsterId, statRanges, legendaryBonus) {
  return { id, name, slot, monsterId, statRanges, legendaryBonus };
}

const ITEM_TEMPLATES = {
  // Incarnam
  coiffe_bouftou: itemTemplate("coiffe_bouftou", "Coiffe du Bouftou", "coiffe", "bouftou", { force: [1, 40] }, { agilite: [5, 15] }),
  cape_pissenlit: itemTemplate("cape_pissenlit", "Cape du Pissenlit Diabolique", "cape", "pissenlit", { agilite: [1, 30], chance: [1, 15] }, { vitalite: [10, 25] }),
  anneau_larve: itemTemplate("anneau_larve", "Anneau Gluant de Larve", "anneau", "larve", { vitalite: [5, 35] }, { sagesse: [3, 12] }),
  amulette_arakne: itemTemplate("amulette_arakne", "Amulette de l'Arakne", "amulette", "arakne", { agilite: [2, 25], force: [1, 10] }, { chance: [8, 20] }),
  ceinture_chafer: itemTemplate("ceinture_chafer", "Ceinture de Chafer Sacré", "ceinture", "chafer", { vitalite: [10, 40] }, { force: [5, 15] }),
  bottes_milimilou: itemTemplate("bottes_milimilou", "Bottes de Milimilou", "bottes", "milimilou", { agilite: [10, 50], chance: [5, 20] }, { vitalite: [20, 45] }),
  arme_milimilou: itemTemplate("arme_milimilou", "Massue de Milimilou", "arme", "milimilou", { force: [15, 55] }, { agilite: [10, 25] }),

  // Champs d'Astrub
  coiffe_piou: itemTemplate("coiffe_piou", "Coiffe à Plumes de Piou", "coiffe", "piou", { agilite: [5, 45], chance: [2, 12] }, { force: [10, 25] }),
  cape_moskito: itemTemplate("cape_moskito", "Cape de Moskito", "cape", "moskito", { sagesse: [5, 35], vitalite: [5, 20] }, { intelligence: [10, 25] }),
  anneau_champchamp: itemTemplate("anneau_champchamp", "Anneau de Champ Champ", "anneau", "champchamp", { vitalite: [10, 45] }, { sagesse: [10, 25] }),
  amulette_tofu: itemTemplate("amulette_tofu", "Amulette de Tofu", "amulette", "tofu", { force: [5, 30], agilite: [5, 20] }, { chance: [10, 22] }),
  ceinture_sanglier: itemTemplate("ceinture_sanglier", "Ceinture de Sanglier", "ceinture", "sanglier", { force: [10, 40], vitalite: [10, 30] }, { agilite: [8, 20] }),
  bottes_bouftou_royal: itemTemplate("bottes_bouftou_royal", "Bottes du Bouftou Royal", "bottes", "bouftou_royal", { vitalite: [20, 70], force: [10, 25] }, { chance: [15, 30] }),
  arme_bouftou_royal: itemTemplate("arme_bouftou_royal", "Sceptre du Bouftou Royal", "arme", "bouftou_royal", { force: [25, 75] }, { intelligence: [15, 30] }),

  // Tainéla
  coiffe_boufton: itemTemplate("coiffe_boufton", "Coiffe de Boufton", "coiffe", "boufton", { force: [10, 55], vitalite: [5, 20] }, { agilite: [10, 25] }),
  cape_rose: itemTemplate("cape_rose", "Cape de Rose Démoniaque", "cape", "rose_demoniaque", { chance: [10, 45], sagesse: [5, 20] }, { agilite: [12, 28] }),
  anneau_tofu_malefique: itemTemplate("anneau_tofu_malefique", "Anneau de Tofu Maléfique", "anneau", "tofu_malefique", { force: [10, 40], chance: [5, 20] }, { vitalite: [20, 40] }),
  amulette_tournesol: itemTemplate("amulette_tournesol", "Amulette du Tournesol Affamé", "amulette", "tournesol", { sagesse: [15, 50], vitalite: [15, 35] }, { intelligence: [15, 30] }),
  ceinture_tournesol: itemTemplate("ceinture_tournesol", "Ceinture Pétale du Tournesol", "ceinture", "tournesol", { vitalite: [25, 60] }, { sagesse: [15, 30] }),
  bottes_tournesol: itemTemplate("bottes_tournesol", "Bottes Racines du Tournesol", "bottes", "tournesol", { agilite: [15, 55], vitalite: [10, 25] }, { force: [15, 30] }),
  arme_tournesol: itemTemplate("arme_tournesol", "Faux Pétale du Tournesol Affamé", "arme", "tournesol", { force: [30, 90] }, { chance: [15, 30] }),

  // Forêt d'Amakna
  coiffe_abraknyde: itemTemplate("coiffe_abraknyde", "Coiffe d'Abraknyde", "coiffe", "abraknyde", { force: [20, 65], vitalite: [10, 25] }, { agilite: [15, 30] }),
  cape_bwork: itemTemplate("cape_bwork", "Cape de Bwork", "cape", "bwork", { sagesse: [15, 55], intelligence: [10, 25] }, { vitalite: [20, 40] }),
  anneau_craqueleur: itemTemplate("anneau_craqueleur", "Anneau de Craqueleur", "anneau", "craqueleur", { vitalite: [20, 60] }, { force: [15, 30] }),

  // Plaines de Cania
  amulette_kanigrou: itemTemplate("amulette_kanigrou", "Amulette de Kanigrou", "amulette", "kanigrou", { force: [25, 75], chance: [10, 25] }, { vitalite: [25, 45] }),
  ceinture_blop: itemTemplate("ceinture_blop", "Ceinture de Blop", "ceinture", "blop", { vitalite: [30, 80], sagesse: [10, 25] }, { intelligence: [15, 30] }),
  bottes_craqueleur_plaines: itemTemplate("bottes_craqueleur_plaines", "Bottes de Craqueleur des Plaines", "bottes", "craqueleur_plaines", { agilite: [25, 70], vitalite: [15, 35] }, { chance: [15, 30] }),
  arme_sanglier_plaines: itemTemplate("arme_sanglier_plaines", "Hure de Sanglier des Plaines", "arme", "sanglier_plaines", { force: [35, 100] }, { vitalite: [20, 40] }),

  // Île d'Otomaï
  coiffe_corailleur: itemTemplate("coiffe_corailleur", "Coiffe de Corailleur", "coiffe", "corailleur", { agilite: [30, 80], chance: [15, 30] }, { force: [20, 40] }),
  cape_crustorail: itemTemplate("cape_crustorail", "Cape de Crustorail", "cape", "crustorail", { vitalite: [35, 90], force: [15, 30] }, { agilite: [20, 40] }),
  anneau_palmifleur: itemTemplate("anneau_palmifleur", "Anneau de Palmifleur", "anneau", "palmifleur", { sagesse: [25, 70], intelligence: [15, 30] }, { vitalite: [30, 55] }),

  // Landes de Sidimote
  amulette_ouginak: itemTemplate("amulette_ouginak", "Amulette d'Ouginak", "amulette", "ouginak", { force: [40, 110], agilite: [20, 40] }, { vitalite: [35, 60] }),
  ceinture_kolerat: itemTemplate("ceinture_kolerat", "Ceinture de Kolérat", "ceinture", "kolerat", { vitalite: [40, 100], chance: [15, 30] }, { force: [25, 45] }),
  bottes_scorbute: itemTemplate("bottes_scorbute", "Bottes de Scorbute", "bottes", "scorbute", { agilite: [35, 95], vitalite: [20, 40] }, { chance: [20, 35] }),
};

// ---- Monster archetypes (visuals are original CSS/SVG, not Ankama sprites) --------
const MONSTER_TEMPLATES = [
  { id: "bouftou", name: "Bouftou", hpMult: 1, dmgMult: 1, color: "#a8763e", shape: "sheep", xpMult: 1, drops: ["coiffe_bouftou"] },
  { id: "pissenlit", name: "Pissenlit Diabolique", hpMult: 0.7, dmgMult: 1.3, color: "#d6c233", shape: "flower", xpMult: 1.1, drops: ["cape_pissenlit"] },
  { id: "larve", name: "Larve Bleue", hpMult: 0.6, dmgMult: 0.8, color: "#3f6fa8", shape: "larva", xpMult: 0.8, drops: ["anneau_larve"] },
  { id: "arakne", name: "Arakne", hpMult: 1.3, dmgMult: 1.4, color: "#4a3b52", shape: "spider", xpMult: 1.4, drops: ["amulette_arakne"] },
  { id: "chafer", name: "Chafer Sacré", hpMult: 1.1, dmgMult: 1.1, color: "#7a8b3f", shape: "beetle", xpMult: 1.2, drops: ["ceinture_chafer"] },
];

const ASTRUB_MONSTERS = [
  { id: "piou", name: "Piou", hpMult: 0.9, dmgMult: 1.0, color: "#5fa8d6", shape: "larva", xpMult: 1, drops: ["coiffe_piou"] },
  { id: "moskito", name: "Moskito", hpMult: 1.1, dmgMult: 1.2, color: "#8a3f6b", shape: "spider", xpMult: 1.2, drops: ["cape_moskito"] },
  { id: "champchamp", name: "Champ Champ", hpMult: 1.0, dmgMult: 1.0, color: "#c97a3f", shape: "beetle", xpMult: 1, drops: ["anneau_champchamp"] },
  { id: "tofu", name: "Tofu", hpMult: 0.8, dmgMult: 0.9, color: "#e8c870", shape: "sheep", xpMult: 0.9, drops: ["amulette_tofu"] },
  { id: "sanglier", name: "Sanglier", hpMult: 1.3, dmgMult: 1.3, color: "#5c4530", shape: "beetle", xpMult: 1.3, drops: ["ceinture_sanglier"] },
];

const TAINELA_MONSTERS = [
  { id: "boufton", name: "Boufton", hpMult: 1.0, dmgMult: 1.1, color: "#d6d0c0", shape: "sheep", xpMult: 1.1, drops: ["coiffe_boufton"] },
  { id: "rose_demoniaque", name: "Rose Démoniaque", hpMult: 1.1, dmgMult: 1.4, color: "#b0305a", shape: "flower", xpMult: 1.3, drops: ["cape_rose"] },
  { id: "tofu_malefique", name: "Tofu Maléfique", hpMult: 1.0, dmgMult: 1.2, color: "#5a3a6b", shape: "sheep", xpMult: 1.2, drops: ["anneau_tofu_malefique"] },
];

const AMAKNA_MONSTERS = [
  { id: "abraknyde", name: "Abraknyde", hpMult: 1.1, dmgMult: 1.2, color: "#7a5a3f", shape: "beetle", xpMult: 1.2, drops: ["coiffe_abraknyde"] },
  { id: "bwork", name: "Bwork", hpMult: 1.2, dmgMult: 1.25, color: "#4a6b3f", shape: "boss_knight", xpMult: 1.25, drops: ["cape_bwork"] },
  { id: "craqueleur", name: "Craqueleur", hpMult: 0.95, dmgMult: 1.1, color: "#8a8a8a", shape: "beetle", xpMult: 1.1, drops: ["anneau_craqueleur"] },
];

const CANIA_MONSTERS = [
  { id: "kanigrou", name: "Kanigrou", hpMult: 1.3, dmgMult: 1.35, color: "#a87a4a", shape: "sheep", xpMult: 1.35, drops: ["amulette_kanigrou"] },
  { id: "blop", name: "Blop", hpMult: 1.0, dmgMult: 1.0, color: "#4a7ab0", shape: "flower", xpMult: 1.0, drops: ["ceinture_blop"] },
  { id: "craqueleur_plaines", name: "Craqueleur des Plaines", hpMult: 1.1, dmgMult: 1.2, color: "#9a8a6a", shape: "beetle", xpMult: 1.15, drops: ["bottes_craqueleur_plaines"] },
  { id: "sanglier_plaines", name: "Sanglier des Plaines", hpMult: 1.2, dmgMult: 1.25, color: "#5c4530", shape: "beetle", xpMult: 1.2, drops: ["arme_sanglier_plaines"] },
];

const OTOMAI_MONSTERS = [
  { id: "corailleur", name: "Corailleur", hpMult: 1.2, dmgMult: 1.3, color: "#d6704a", shape: "spider", xpMult: 1.3, drops: ["coiffe_corailleur"] },
  { id: "crustorail", name: "Crustorail", hpMult: 1.3, dmgMult: 1.3, color: "#c94a4a", shape: "beetle", xpMult: 1.3, drops: ["cape_crustorail"] },
  { id: "palmifleur", name: "Palmifleur", hpMult: 1.1, dmgMult: 1.15, color: "#3f9a5f", shape: "flower", xpMult: 1.2, drops: ["anneau_palmifleur"] },
];

const SIDIMOTE_MONSTERS = [
  { id: "ouginak", name: "Ouginak", hpMult: 1.3, dmgMult: 1.4, color: "#5c4a3a", shape: "sheep", xpMult: 1.4, drops: ["amulette_ouginak"] },
  { id: "kolerat", name: "Kolérat", hpMult: 1.2, dmgMult: 1.3, color: "#6a5a4a", shape: "larva", xpMult: 1.3, drops: ["ceinture_kolerat"] },
  { id: "scorbute", name: "Scorbute", hpMult: 1.25, dmgMult: 1.35, color: "#4a6a6a", shape: "spider", xpMult: 1.35, drops: ["bottes_scorbute"] },
];

const BOSSES = [
  { atLevel: 10, id: "milimilou", name: "Milimilou", hpMult: 8, dmgMult: 2.0, color: "#5b3a8a", shape: "boss_sheep", xpMult: 6, drops: ["bottes_milimilou", "arme_milimilou"] },
  { atLevel: 20, id: "bouftou_royal", name: "Bouftou Royal", hpMult: 10, dmgMult: 2.1, color: "#8a5b2e", shape: "boss_sheep", xpMult: 7, drops: ["bottes_bouftou_royal", "arme_bouftou_royal"] },
  { atLevel: 30, id: "tournesol", name: "Tournesol Affamé", hpMult: 12, dmgMult: 2.2, color: "#c9a227", shape: "boss_flower", xpMult: 8, drops: ["amulette_tournesol", "ceinture_tournesol", "bottes_tournesol", "arme_tournesol"] },
  { atLevel: 40, id: "batofus", name: "Batofus", hpMult: 14, dmgMult: 2.3, color: "#6b2e2e", shape: "boss_sheep", xpMult: 10, drops: ["coiffe_boufton"] },
  { atLevel: 50, id: "donjon_squelettes", name: "Squelettes", hpMult: 18, dmgMult: 2.4, color: "#d6d0c0", shape: "boss_knight", xpMult: 12, drops: ["cape_moskito"] },
  { atLevel: 60, id: "moskito_boss", name: "Moskito Royal", hpMult: 22, dmgMult: 2.5, color: "#8a3f6b", shape: "boss_spider", xpMult: 14, drops: ["cape_moskito"] },
  { atLevel: 70, id: "donjon_scarafeuilles", name: "Scarafeuille Ancestrale", hpMult: 25, dmgMult: 2.55, color: "#5c7a3f", shape: "beetle", xpMult: 16, drops: ["ceinture_chafer"] },
  { atLevel: 80, id: "donjon_blops", name: "Blop Royal", hpMult: 28, dmgMult: 2.6, color: "#3f3f4a", shape: "boss_flower", xpMult: 18, drops: ["anneau_tofu_malefique"] },
  { atLevel: 90, id: "donjon_abraknydes", name: "Abraknyde Majeur", hpMult: 32, dmgMult: 2.7, color: "#2e2e3a", shape: "boss_spider", xpMult: 21, drops: ["amulette_arakne"] },
  { atLevel: 100, id: "dragon_cochon", name: "Dragon Cochon", hpMult: 40, dmgMult: 2.8, color: "#b03030", shape: "boss_dragon", xpMult: 25, drops: ["arme_tournesol"] },
  { atLevel: 110, id: "donjon_canides", name: "Patriarche Canidé", hpMult: 44, dmgMult: 2.9, color: "#7a5a3f", shape: "sheep", xpMult: 28, drops: ["ceinture_sanglier"] },
  { atLevel: 120, id: "maitre_corbac", name: "Maître Corbac", hpMult: 48, dmgMult: 3.0, color: "#1f1f1f", shape: "boss_dragon", xpMult: 30, drops: ["amulette_tofu"] },
  { atLevel: 130, id: "bworker", name: "Bworker", hpMult: 55, dmgMult: 3.0, color: "#2e4a8a", shape: "boss_knight", xpMult: 32, drops: ["arme_bouftou_royal"] },
  { atLevel: 140, id: "sanctuaire_dragoeufs", name: "Dragoeuf Ancestral", hpMult: 60, dmgMult: 3.1, color: "#a83f3f", shape: "boss_dragon", xpMult: 36, drops: ["amulette_tournesol"] },
  { atLevel: 150, id: "repaire_skeunk", name: "Skeunk", hpMult: 65, dmgMult: 3.15, color: "#4a4a4a", shape: "sheep", xpMult: 38, drops: ["coiffe_boufton"] },
  { atLevel: 160, id: "kimbo", name: "Kimbo", hpMult: 70, dmgMult: 3.2, color: "#3f8a5b", shape: "boss_dragon", xpMult: 40, drops: ["bottes_tournesol"] },
  { atLevel: 170, id: "labyrinthe_minotot", name: "Minotot", hpMult: 78, dmgMult: 3.3, color: "#5c3a1f", shape: "boss_knight", xpMult: 44, drops: ["ceinture_tournesol"] },
  { atLevel: 180, id: "donjon_wabbit", name: "Wabbit Chef", hpMult: 85, dmgMult: 3.4, color: "#e8e8e8", shape: "sheep", xpMult: 48, drops: ["bottes_tournesol"] },
  { atLevel: 190, id: "antre_kralamoure", name: "Kralamoure Géant", hpMult: 95, dmgMult: 3.45, color: "#2e4a3f", shape: "boss_dragon", xpMult: 54, drops: ["arme_bouftou_royal"] },
  { atLevel: 200, id: "piou_royal", name: "Piou Royal", hpMult: 100, dmgMult: 3.5, color: "#e8c870", shape: "boss_sheep", xpMult: 60, drops: ["arme_tournesol"] },
];

const ZONES = [
  {
    id: "incarnam", name: "Incarnam", subtitle: "Là où tout commence", unlockLevel: 1, idealMaxLevel: 19,
    bgGradient: "linear-gradient(180deg, #3a5a3f 0%, #2a4530 60%, #1f3324 100%)",
    monsters: MONSTER_TEMPLATES,
  },
  {
    id: "astrub", name: "Champs d'Astrub", subtitle: "Au-delà des portes de la cité", unlockLevel: 20, idealMaxLevel: 29,
    bgGradient: "linear-gradient(180deg, #6b8a4a 0%, #4a6b35 60%, #34501f 100%)",
    monsters: ASTRUB_MONSTERS,
  },
  {
    id: "tainela", name: "Tainéla", subtitle: "Le berceau ancestral des Bouftous", unlockLevel: 30, idealMaxLevel: 49,
    bgGradient: "linear-gradient(180deg, #8a9a5f 0%, #5f7038 60%, #3f521f 100%)",
    monsters: TAINELA_MONSTERS,
  },
  {
    id: "amakna", name: "Forêt d'Amakna", subtitle: "Royaume des Bworks et des Abraknydes", unlockLevel: 50, idealMaxLevel: 79,
    bgGradient: "linear-gradient(180deg, #4a6b3a 0%, #2e4525 60%, #1f3018 100%)",
    monsters: AMAKNA_MONSTERS,
  },
  {
    id: "cania", name: "Plaines de Cania", subtitle: "Terres des Kanigrou et des Blops", unlockLevel: 80, idealMaxLevel: 119,
    bgGradient: "linear-gradient(180deg, #9a8a4a 0%, #7a6a30 60%, #5a4d20 100%)",
    monsters: CANIA_MONSTERS,
  },
  {
    id: "otomai", name: "Île d'Otomaï", subtitle: "Rivages tropicaux et créatures marines", unlockLevel: 120, idealMaxLevel: 159,
    bgGradient: "linear-gradient(180deg, #4a8a9a 0%, #2e6a7a 60%, #1f4a55 100%)",
    monsters: OTOMAI_MONSTERS,
  },
  {
    id: "sidimote", name: "Landes de Sidimote", subtitle: "Étendues sauvages aux confins du monde", unlockLevel: 160, idealMaxLevel: 200,
    bgGradient: "linear-gradient(180deg, #5a4a4a 0%, #3a2e2e 60%, #251f1f 100%)",
    monsters: SIDIMOTE_MONSTERS,
  },
];

const MAX_LEVEL = 200;
const XP_BASE = 80;
const XP_GROWTH = 1.85; // very steep curve: leveling is slow from the start and brutal late-game
const TIER_SIZE = 20; // every 20-level bracket multiplies the requirement further
const TIER_MULT = 2.5; // x2.5 per bracket: levels 1-19 baseline, 20-39 x2.5, 40-59 x6.25, ...
const KILL_YIELD_BASE = 0.20; // fraction of "xpToNext" a same-level kill grants, at level 1
const KILL_YIELD_DECAY = 2.8; // yield collapses hard as level rises -> end-game is dramatically harder, offsetting rising player damage
const INVENTORY_SIZE = 30;

function xpToNext(level) {
  const tier = Math.floor((level - 1) / TIER_SIZE);
  const tierMultiplier = Math.pow(TIER_MULT, tier);
  return Math.round(XP_BASE * Math.pow(level, XP_GROWTH) * tierMultiplier);
}

// The proportion of "xp to next level" that a kill grants shrinks as level increases,
// so progression isn't just slower in absolute terms — it gets relatively harder over time.
function killYieldFactor(level) {
  return KILL_YIELD_BASE * Math.exp(-KILL_YIELD_DECAY * level / 200);
}

function nextBossLevel(level) {
  const upcoming = BOSSES.find(b => b.atLevel >= level);
  return upcoming ? upcoming.atLevel : null;
}

function bossForLevel(level) {
  return BOSSES.find(b => b.atLevel === level) || null;
}

function zoneForId(id) {
  return ZONES.find(z => z.id === id);
}

// Penalizes XP from farming a zone well above its intended bracket: encourages moving
// on to the next zone instead of overstaying in an easy one. Decays smoothly, never to zero.
// The last unlocked zone in the game is exempt — there's nowhere further to send the player yet.
const OVERLEVEL_DECAY = 0.12;
const OVERLEVEL_FLOOR = 0.05;
function overlevelFactor(level, zone) {
  if (!zone || level <= zone.idealMaxLevel) return 1;
  const hasLaterZone = ZONES.some(z => z.unlockLevel > zone.unlockLevel);
  if (!hasLaterZone) return 1;
  const over = level - zone.idealMaxLevel;
  return Math.max(OVERLEVEL_FLOOR, Math.exp(-OVERLEVEL_DECAY * over));
}

// =====================================================================================
// EQUIPMENT / LOOT GENERATION
// =====================================================================================

function rollStatInRange([min, max]) {
  return Math.round(min + Math.random() * (max - min));
}

// Forgemagie stat cap is fixed at item creation, based on the level of the monster
// that dropped it — never changes afterward, even as the player's own level rises.
function forgemagieCapForLevel(monsterLevel) {
  if (monsterLevel <= 50) return 10;
  if (monsterLevel <= 100) return 20;
  if (monsterLevel <= 150) return 50;
  return 100;
}

// Rolls a concrete item instance from a template: picks rarity, rolls stats in range.
// Legendary: ~8% chance, rolls the upper 60% of each range + one bonus stat.
function rollItemInstance(templateId, monsterLevel) {
  const tpl = ITEM_TEMPLATES[templateId];
  if (!tpl) return null;
  const isLegendary = Math.random() < 0.08;
  const stats = {};
  for (const [statKey, range] of Object.entries(tpl.statRanges)) {
    if (isLegendary) {
      const boosted = [range[0] + (range[1] - range[0]) * 0.6, range[1]];
      stats[statKey] = rollStatInRange(boosted);
    } else {
      stats[statKey] = rollStatInRange(range);
    }
  }
  if (isLegendary && tpl.legendaryBonus) {
    for (const [statKey, range] of Object.entries(tpl.legendaryBonus)) {
      stats[statKey] = (stats[statKey] || 0) + rollStatInRange(range);
    }
  }
  return {
    uid: Math.random().toString(36).slice(2),
    templateId,
    name: tpl.name,
    slot: tpl.slot,
    rarity: isLegendary ? "legendaire" : "normal",
    stats,
    itemLevel: monsterLevel,
    forgemagieCap: forgemagieCapForLevel(monsterLevel),
    forgemagieStats: {}, // statKey -> points added via Forgemagie, separate from base rolled stats
  };
}

function rollLoot(monsterTemplate, chanceStat, dropMult = 1, monsterLevel = 1) {
  if (!monsterTemplate.drops || monsterTemplate.drops.length === 0) return null;
  // base 18% drop chance per kill, scaled up by Chance stat (diminishing returns)
  const dropChance = Math.min(0.85, (0.18 + chanceStat * 0.0025) * dropMult);
  if (Math.random() > dropChance) return null;
  const templateId = monsterTemplate.drops[Math.floor(Math.random() * monsterTemplate.drops.length)];
  return rollItemInstance(templateId, monsterLevel);
}

// Breaking an item yields one typed Rune, matching one of the stats actually present on
// the item (base rolled stats only — picked at random among them). Runes are intentionally
// scarce: this is the only source of them, so high-tier Forgemagie investment takes time.
function runeFromBrokenItem(item) {
  const statKeys = Object.keys(item.stats);
  if (statKeys.length === 0) return "vitalite"; // fallback, should not normally happen
  return statKeys[Math.floor(Math.random() * statKeys.length)];
}

// =====================================================================================
// COMBAT MATH
// =====================================================================================

function emptyStatPoints() {
  return { force: 0, intelligence: 0, agilite: 0, chance: 0, sagesse: 0, vitalite: 0 };
}

function sumEquipmentStats(equipment) {
  const totals = emptyStatPoints();
  for (const slot of SLOTS) {
    const item = equipment[slot.id];
    if (!item) continue;
    for (const [k, v] of Object.entries(item.stats)) {
      totals[k] = (totals[k] || 0) + v;
    }
    for (const [k, v] of Object.entries(item.forgemagieStats || {})) {
      totals[k] = (totals[k] || 0) + v;
    }
  }
  return totals;
}

function computeCharacterStats(classId, level, prestige, allocatedPoints, equipment) {
  const base = BASE_STATS[classId];
  const prestigeDmgMult = 1 + prestige.dmgBonus;
  const prestigeSpeedMult = 1 + prestige.speedBonus;
  const eq = sumEquipmentStats(equipment);

  const force = allocatedPoints.force + eq.force;
  const agilite = allocatedPoints.agilite + eq.agilite;
  const intelligence = allocatedPoints.intelligence + eq.intelligence;
  const chance = allocatedPoints.chance + eq.chance;
  const sagesse = allocatedPoints.sagesse + eq.sagesse;
  const vitalite = allocatedPoints.vitalite + eq.vitalite;

  const maxHp = Math.round(base.hpBase + base.hpPerLevel * (level - 1) + vitalite * 5);
  const dmg = (base.dmgBase + base.dmgPerLevel * (level - 1) + force * 0.9) * prestigeDmgMult;
  const crit = Math.min(75, base.critBase + Math.min(level * 0.1, 15) + agilite * 0.25);
  const hpRegenPct = Math.min(0.08, intelligence * 0.0012); // % max HP regenerated per tick
  const dropBonus = chance; // consumed directly by rollLoot
  const xpBonusPct = Math.min(0.15, sagesse * 0.0002); // very small per-point xp bonus, capped at +15%

  return {
    maxHp, dmg, crit, speedMult: prestigeSpeedMult, hpRegenPct, dropBonus, xpBonusPct,
    force, agilite, intelligence, chance, sagesse, vitalite,
  };
}

function computeMonsterStats(template, level, isBoss, zone) {
  const hpScale = 9 * Math.pow(level, 1.05) * template.hpMult;
  const dmgScale = 0.55 * Math.pow(level, 0.85) * template.dmgMult;
  const overPenalty = isBoss ? 1 : overlevelFactor(level, zone);
  return {
    maxHp: Math.round(hpScale),
    dmg: Math.round(dmgScale * 10) / 10,
    xp: Math.round(xpToNext(level) * killYieldFactor(level) * template.xpMult * overPenalty),
  };
}

function rollMonster(zone, level, forcedBoss) {
  if (forcedBoss) {
    const stats = computeMonsterStats(forcedBoss, level, true, zone);
    return { ...forcedBoss, ...stats, hp: stats.maxHp, uid: Math.random().toString(36).slice(2), isBoss: true, level };
  }
  const pool = zone.monsters;
  const template = pool[Math.floor(Math.random() * pool.length)];
  const stats = computeMonsterStats(template, level, false, zone);
  return { ...template, ...stats, hp: stats.maxHp, uid: Math.random().toString(36).slice(2), isBoss: false, level };
}

// =====================================================================================
// VISUAL: monster/character shapes drawn in pure SVG/CSS — original silhouettes.
// =====================================================================================

function MonsterSprite({ shape, color, size = 64, hit, dying }) {
  const style = {
    width: size, height: size,
    filter: hit ? "brightness(1.8) saturate(1.4)" : "none",
    transition: "filter 0.12s ease, transform 0.12s ease, opacity 0.3s ease",
    transform: dying ? "scale(0.4) rotate(25deg)" : "scale(1)",
    opacity: dying ? 0 : 1,
  };

  const common = (children) => (
    <svg viewBox="0 0 100 100" style={style}>{children}</svg>
  );

  switch (shape) {
    case "sheep":
    case "boss_sheep":
      return common(<>
        <ellipse cx="50" cy="62" rx="34" ry="26" fill={color} />
        <circle cx="28" cy="40" r="14" fill={color} />
        <circle cx="24" cy="36" r="3.5" fill="#1a1410" />
        <circle cx="14" cy="46" r="6" fill="#3a2a1a" />
        <circle cx="34" cy="46" r="6" fill="#3a2a1a" />
        {shape === "boss_sheep" && <path d="M10 30 Q5 15 18 18 Q22 8 30 20" fill="none" stroke="#c9a227" strokeWidth="3" />}
        <rect x="20" y="82" width="8" height="14" fill="#5a4530" />
        <rect x="62" y="82" width="8" height="14" fill="#5a4530" />
      </>);
    case "flower":
    case "boss_flower":
      return common(<>
        <rect x="46" y="50" width="8" height="40" fill="#3a6b2f" />
        {[0, 60, 120, 180, 240, 300].map(a => (
          <ellipse key={a} cx={50 + 22 * Math.cos(a * Math.PI / 180)} cy={40 + 22 * Math.sin(a * Math.PI / 180)} rx="13" ry="8" fill={color} transform={`rotate(${a} ${50 + 22 * Math.cos(a * Math.PI / 180)} ${40 + 22 * Math.sin(a * Math.PI / 180)})`} />
        ))}
        <circle cx="50" cy="40" r="13" fill="#6b2e2e" />
        <circle cx="45" cy="38" r="2.5" fill="#1a1410" />
        <circle cx="55" cy="38" r="2.5" fill="#1a1410" />
        <path d="M44 44 Q50 48 56 44" stroke="#1a1410" strokeWidth="2" fill="none" />
      </>);
    case "larva":
      return common(<>
        <ellipse cx="50" cy="55" rx="30" ry="22" fill={color} />
        <ellipse cx="30" cy="50" rx="14" ry="16" fill={color} />
        <circle cx="26" cy="45" r="3" fill="white" />
        <circle cx="26" cy="45" r="1.4" fill="#1a1410" />
        <circle cx="36" cy="45" r="3" fill="white" />
        <circle cx="36" cy="45" r="1.4" fill="#1a1410" />
      </>);
    case "spider":
    case "boss_spider":
      return common(<>
        {[-30, -15, 15, 30].map(a => <line key={"l" + a} x1="50" y1="55" x2={50 + 38 * Math.sin(a * Math.PI / 180)} y2={75 + 8 * Math.cos(a * Math.PI / 180)} stroke={color} strokeWidth="4" />)}
        {[-30, -15, 15, 30].map(a => <line key={"r" + a} x1="50" y1="55" x2={50 - 38 * Math.sin(a * Math.PI / 180)} y2={75 + 8 * Math.cos(a * Math.PI / 180)} stroke={color} strokeWidth="4" />)}
        <circle cx="50" cy="50" r="22" fill={color} />
        <circle cx="42" cy="44" r="3" fill="#d6334a" />
        <circle cx="58" cy="44" r="3" fill="#d6334a" />
        {shape === "boss_spider" && <circle cx="50" cy="50" r="22" fill="none" stroke="#c9a227" strokeWidth="2" />}
      </>);
    case "beetle":
      return common(<>
        <ellipse cx="50" cy="58" rx="28" ry="22" fill={color} />
        <line x1="50" y1="36" x2="50" y2="80" stroke="#1a1410" strokeWidth="2" />
        <circle cx="50" cy="34" r="10" fill={color} />
        <circle cx="45" cy="32" r="2" fill="#1a1410" />
        <circle cx="55" cy="32" r="2" fill="#1a1410" />
      </>);
    case "boss_knight":
      return common(<>
        <rect x="30" y="40" width="40" height="44" rx="6" fill={color} />
        <rect x="35" y="20" width="30" height="24" rx="4" fill="#c9a227" />
        <rect x="40" y="28" width="6" height="6" fill="#1a1410" />
        <rect x="54" y="28" width="6" height="6" fill="#1a1410" />
        <rect x="20" y="50" width="10" height="30" fill="#8a8a8a" />
      </>);
    case "boss_dragon":
      return common(<>
        <ellipse cx="50" cy="60" rx="32" ry="24" fill={color} />
        <path d="M30 40 Q20 10 40 20 Q35 30 38 38" fill={color} />
        <path d="M70 40 Q80 10 60 20 Q65 30 62 38" fill={color} />
        <circle cx="38" cy="52" r="3" fill="#f2c94c" />
        <circle cx="62" cy="52" r="3" fill="#f2c94c" />
        <path d="M40 68 Q50 76 60 68" stroke="#1a1410" strokeWidth="2.5" fill="none" />
      </>);
    default:
      return common(<circle cx="50" cy="50" r="30" fill={color} />);
  }
}

function IopSprite({ attacking, activeCast }) {
  // activeCast: null | "slash" | "heavy" | "shout" — changes pose/weapon angle per spell family.
  const lunge = attacking ? 6 : 0;
  const weaponAngle = activeCast === "heavy" ? -35 : activeCast === "shout" ? 0 : -10;
  const weaponLen = activeCast === "heavy" ? 46 : 38;
  const armRaise = activeCast === "shout" ? -10 : 0;

  return (
    <svg viewBox="0 0 100 120" style={{ width: 80, height: 96, transform: `translateX(${lunge}px)`, transition: "transform 0.12s ease" }}>
      <rect x="38" y="58" width="24" height="38" rx="5" fill="#8b2e2e" />
      <circle cx="50" cy="36" r="16" fill="#e8c39e" />
      <path d="M34 30 Q50 8 66 30 Q60 22 50 22 Q40 22 34 30" fill="#c9432f" />
      <rect x="30" y={58 + armRaise} width="10" height="28" rx="4" fill="#e8c39e" />
      <rect x="60" y="58" width="10" height="28" rx="4" fill="#e8c39e" />
      <rect x="40" y="94" width="9" height="20" fill="#3a2a1a" />
      <rect x="53" y="94" width="9" height="20" fill="#3a2a1a" />
      <g transform={`translate(${attacking ? 72 : 62} 62) rotate(${attacking ? weaponAngle : -10})`} style={{ transition: "transform 0.12s ease" }}>
        <rect x="-3" y={-weaponLen} width="6" height={weaponLen} rx="2" fill="#c9a227" />
        <rect x="-7" y="-6" width="14" height="6" rx="1.5" fill="#8a7558" />
      </g>
      {activeCast === "shout" && (
        <g opacity="0.85">
          <circle cx="20" cy="34" r="3" fill="#e8d4a0" />
          <circle cx="14" cy="40" r="2" fill="#e8d4a0" />
        </g>
      )}
    </svg>
  );
}

// Visual family per spell id — lets the engine pick a pose/effect without hardcoding names.
const SPELL_VISUAL_FAMILY = {
  pression: "slash",
  concentration: "slash",
  epee_destin: "heavy",
  puissance: "heavy",
  epee_iop: "heavy",
  intimidation: "shout",
  colere_iop: "shout",
};

// Mid-air effect rendered between hero and monster when a spell resolves.
function SpellEffect({ kind }) {
  const common = {
    position: "absolute",
    left: "50%",
    bottom: 60,
    transform: "translateX(-50%)",
    pointerEvents: "none",
    zIndex: 4,
  };
  if (kind === "heavy") {
    return (
      <div style={common} className="spell-fx-heavy">
        <svg width="64" height="64" viewBox="0 0 64 64">
          <path d="M32 6 L40 30 L58 32 L40 36 L32 58 L26 36 L6 32 L26 30 Z" fill="#f2c94c" opacity="0.9" />
        </svg>
      </div>
    );
  }
  if (kind === "shout") {
    return (
      <div style={common} className="spell-fx-shout">
        <svg width="70" height="70" viewBox="0 0 70 70">
          <circle cx="35" cy="35" r="26" fill="none" stroke="#d6334a" strokeWidth="4" opacity="0.8" />
          <circle cx="35" cy="35" r="14" fill="none" stroke="#d6334a" strokeWidth="3" opacity="0.6" />
        </svg>
      </div>
    );
  }
  // default: quick slash streak
  return (
    <div style={common} className="spell-fx-slash">
      <svg width="56" height="56" viewBox="0 0 56 56">
        <path d="M6 40 Q28 10 50 16" stroke="#e8d4a0" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.9" />
      </svg>
    </div>
  );
}

// Distinct item-icon illustrations per equipment slot — drawn so each piece reads
// instantly as "a hat", "a cape", "a ring", etc. rather than a generic UI glyph.
function ItemIcon({ slotId, size = 36, rarity = "normal" }) {
  const accent = rarity === "legendaire" ? "#f2c94c" : "#8a7558";
  const base = rarity === "legendaire" ? "#c9a227" : "#6b5a3f";
  const style = { width: size, height: size, display: "block" };

  switch (slotId) {
    case "coiffe":
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <path d="M8 30 Q8 12 24 10 Q40 12 40 30 Z" fill={base} />
          <ellipse cx="24" cy="31" rx="17" ry="4" fill={accent} />
          <circle cx="24" cy="14" r="3" fill={accent} />
        </svg>
      );
    case "cape":
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <path d="M16 8 Q24 4 32 8 L34 12 L30 14 L24 11 L18 14 L14 12 Z" fill={accent} />
          <path d="M14 12 Q10 26 16 40 L24 36 L32 40 Q38 26 34 12 L24 16 Z" fill={base} />
        </svg>
      );
    case "anneau":
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <circle cx="24" cy="28" r="12" fill="none" stroke={base} strokeWidth="5" />
          <circle cx="24" cy="14" r="6" fill={accent} />
          <circle cx="24" cy="14" r="2.5" fill="#1a1410" />
        </svg>
      );
    case "amulette":
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <path d="M14 8 Q24 16 34 8" fill="none" stroke={base} strokeWidth="3" />
          <circle cx="24" cy="28" r="11" fill={base} />
          <circle cx="24" cy="28" r="5" fill={accent} />
        </svg>
      );
    case "ceinture":
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <rect x="6" y="20" width="36" height="10" rx="3" fill={base} />
          <rect x="19" y="18" width="10" height="14" rx="2" fill={accent} />
        </svg>
      );
    case "bottes":
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <path d="M16 8 L28 8 L28 28 L36 28 Q40 28 40 34 L40 38 L12 38 L12 14 Q12 8 16 8 Z" fill={base} />
          <rect x="16" y="8" width="12" height="6" fill={accent} />
        </svg>
      );
    case "arme":
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <rect x="22" y="6" width="4" height="26" rx="1.5" fill={base} transform="rotate(20 24 19)" />
          <rect x="14" y="26" width="20" height="6" rx="2" fill={accent} transform="rotate(20 24 29)" />
          <rect x="20" y="32" width="8" height="10" rx="2" fill="#4a3a28" transform="rotate(20 24 37)" />
        </svg>
      );
    default:
      return <Gem size={size} color={accent} />;
  }
}

// Small glyph per equipment slot for compact labels (zone selector, slot headers).
function SlotIcon({ slotId, size = 18, color = "#c9a227" }) {
  const iconMap = {
    coiffe: Shield, cape: Sparkles, anneau: Gem, amulette: Gem,
    ceinture: Backpack, bottes: ChevronUp, arme: Sword,
  };
  const Icon = iconMap[slotId] || Gem;
  return <Icon size={size} color={color} />;
}

// Distinct icon per characteristic, drawn to evoke what the stat does.
function StatIcon({ statKey, size = 20, color = "#c9a227" }) {
  const style = { width: size, height: size, display: "block" };
  switch (statKey) {
    case "force": // fist
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <rect x="14" y="20" width="22" height="18" rx="6" fill={color} />
          <rect x="10" y="16" width="8" height="16" rx="4" fill={color} />
          <rect x="24" y="8" width="6" height="16" rx="3" fill={color} />
        </svg>
      );
    case "intelligence": // crystal / spark
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <path d="M24 6 L34 24 L24 42 L14 24 Z" fill={color} />
          <path d="M24 6 L24 42" stroke="#1a1410" strokeWidth="1.5" opacity="0.3" />
        </svg>
      );
    case "agilite": // feather / bolt
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <path d="M28 4 L14 26 L22 26 L18 44 L36 18 L26 18 Z" fill={color} />
        </svg>
      );
    case "chance": // four-leaf clover
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <circle cx="18" cy="18" r="8" fill={color} />
          <circle cx="30" cy="18" r="8" fill={color} />
          <circle cx="18" cy="30" r="8" fill={color} />
          <circle cx="30" cy="30" r="8" fill={color} />
          <rect x="22" y="24" width="4" height="16" rx="2" fill={color} />
        </svg>
      );
    case "sagesse": // open book
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <path d="M6 12 Q16 8 24 12 L24 38 Q16 34 6 38 Z" fill={color} />
          <path d="M42 12 Q32 8 24 12 L24 38 Q32 34 42 38 Z" fill={color} />
          <line x1="24" y1="12" x2="24" y2="38" stroke="#1a1410" strokeWidth="1" opacity="0.3" />
        </svg>
      );
    case "vitalite": // heart
      return (
        <svg viewBox="0 0 48 48" style={style}>
          <path d="M24 40 C8 28 6 16 16 12 C21 10 24 14 24 18 C24 14 27 10 32 12 C42 16 40 28 24 40 Z" fill={color} />
        </svg>
      );
    default:
      return <Gem size={size} color={color} />;
  }
}

// =====================================================================================
// MAIN GAME COMPONENT
// =====================================================================================

const SPELL_ICONS = { sword: Sword, zap: Zap, skull: Skull };
const TABS = [
  { id: "combat", label: "Combat", icon: Swords },
  { id: "stats", label: "Caractéristiques", icon: BarChart3 },
  { id: "spells", label: "Sorts", icon: Sparkles },
  { id: "inventory", label: "Inventaire", icon: Backpack },
  { id: "forgemagie", label: "Forgemagie", icon: Gem },
  { id: "dungeon", label: "Donjon", icon: Trophy },
  { id: "prestige", label: "Prestige", icon: RotateCcw },
];

export default function DofusIdleGame() {
  const [classId] = useState("iop");
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(0);
  const xpRef = useRef(0);
  useEffect(() => { xpRef.current = xp; }, [xp]);
  const [prestige, setPrestige] = useState({ count: 0, dmgBonus: 0, speedBonus: 0, xpBonus: 0 });
  const [playerHp, setPlayerHp] = useState(null);
  const [monster, setMonster] = useState(null);
  const [log, setLog] = useState([]);
  const [demoMode, setDemoMode] = useState(false);
  const [playerHit, setPlayerHit] = useState(false);
  const [monsterHit, setMonsterHit] = useState(false);
  const [monsterDying, setMonsterDying] = useState(false);
  const [attacking, setAttacking] = useState(false);
  const [activeCastVisual, setActiveCastVisual] = useState(null); // "slash" | "heavy" | "shout" | null
  const [spellVisuals, setSpellVisuals] = useState([]); // floating mid-air effects in flight
  const [kills, setKills] = useState(0);
  const [spellCooldowns, setSpellCooldowns] = useState({});
  const [showPrestigeModal, setShowPrestigeModal] = useState(false);
  const [showReincarnationModal, setShowReincarnationModal] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState([]);
  const [paused, setPaused] = useState(false);
  const [activeTab, setActiveTab] = useState("combat");
  const [currentZoneId, setCurrentZoneId] = useState("incarnam");

  // V2 additions
  const [statPoints, setStatPoints] = useState(0); // unspent points
  const [allocated, setAllocated] = useState(emptyStatPoints());
  const [equipment, setEquipment] = useState({}); // slotId -> item instance
  const [inventory, setInventory] = useState([]); // array of item instances, max INVENTORY_SIZE
  const [runes, setRunes] = useState(() => ({ force: 0, intelligence: 0, agilite: 0, chance: 0, sagesse: 0, vitalite: 0 })); // typed rune currency, gained by breaking items
  const totalRunes = Object.values(runes).reduce((a, b) => a + b, 0);
  const [activeSpellIds, setActiveSpellIds] = useState(
    SPELLS.iop.filter(s => s.unlockLevel === 1).slice(0, MAX_ACTIVE_SPELLS).map(s => s.id)
  ); // which spells are "equipped" in rotation (max MAX_ACTIVE_SPELLS at a time)
  const [lastLoot, setLastLoot] = useState(null); // for toast-style notification
  const [defeatedBossIds, setDefeatedBossIds] = useState([]); // boss ids beaten at least once -> unlocks dungeon re-run
  const [inDungeon, setInDungeon] = useState(null); // boss object when fighting inside the dungeon mode, else null
  const [statAllocAmount, setStatAllocAmount] = useState(1); // how many points the "+" buttons add at once
  const [forgemagieSelectedUid, setForgemagieSelectedUid] = useState(null); // item.uid currently selected for forging
  const [inventorySortBy, setInventorySortBy] = useState("recent"); // "recent" | "level" | "slot" | "rarity"
  const [zoneMenuOpen, setZoneMenuOpen] = useState(false);
  const [reincarnations, setReincarnations] = useState(0); // count since last true Prestige
  const [reincarnationBonusPoints, setReincarnationBonusPoints] = useState(0); // bonus stat points granted by reincarnating, reset on true Prestige

  const stats = useMemo(
    () => computeCharacterStats(classId, level, prestige, allocated, equipment),
    [classId, level, prestige, allocated, equipment]
  );
  const allSpells = SPELLS[classId];
  const activeSpells = useMemo(
    () => allSpells.filter(s => activeSpellIds.includes(s.id) && level >= s.unlockLevel),
    [allSpells, activeSpellIds, level]
  );
  const currentZone = zoneForId(currentZoneId);

  // Derived: the player is gated by the first boss (in level order) not yet beaten. They can
  // freely level up to (gatingBoss.atLevel + 9) without fighting it; beating it in the Dungeon
  // unlocks the next 10-level stretch. Bosses never auto-spawn in the open zone.
  const gatingBoss = BOSSES.find(b => !defeatedBossIds.includes(b.id)) || null;
  const levelCap = gatingBoss ? gatingBoss.atLevel + 9 : MAX_LEVEL;
  const bossBlocked = !!gatingBoss && level >= levelCap;

  const logRef = useRef(null);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = 0; }, [log]);

  const xpGainResultRef = useRef(null); // carries the one-shot computeXpGain result between the nested setLevel/setXp updaters in handleMonsterDeath

  useEffect(() => {
    setPlayerHp(stats.maxHp);
  }, [level, prestige.count]);

  useEffect(() => {
    if (!monster) spawnMonster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addLog = useCallback((text, type = "info") => {
    setLog(l => [{ text, type, id: Math.random().toString(36).slice(2) }, ...l].slice(0, 40));
  }, []);

  const addFloatingText = useCallback((text, color, target) => {
    const id = Math.random().toString(36).slice(2);
    setFloatingTexts(f => [...f, { id, text, color, target, born: Date.now() }]);
    setTimeout(() => setFloatingTexts(f => f.filter(t => t.id !== id)), 900);
  }, []);

  function spawnMonster(forceBoss, zoneOverride) {
    const zone = zoneOverride || currentZone;
    // Bosses never appear automatically in the open zone anymore — only via the Dungeon tab.
    const m = rollMonster(zone, level, forceBoss || null);
    setMonster(m);
  }

  function switchZone(zoneId) {
    const zone = zoneForId(zoneId);
    if (!zone || level < zone.unlockLevel) return;
    setCurrentZoneId(zoneId);
    addLog(`🗺️ Vous voyagez vers ${zone.name}.`, "info");
    setTimeout(() => spawnMonster(null, zone), 50);
  }

  // Dungeon mode: fight any boss at or below the player's current level, beaten before or not.
  // Beating the boss gating the current level threshold unblocks further leveling.
  function enterDungeon(boss) {
    if (level < boss.atLevel) return;
    setInDungeon(boss);
    setActiveTab("combat");
    addLog(`🏰 Entrée dans le donjon de ${boss.name}.`, "zone");
    setMonster(rollMonster(currentZone, level, boss));
  }

  function exitDungeon() {
    setInDungeon(null);
    addLog("🚪 Vous quittez le donjon.", "info");
    spawnMonster();
  }

  // Combat loop: player casts spells from the active rotation by cooldown priority.
  useEffect(() => {
    if (paused || !monster || playerHp === null) return;
    const tickMs = demoMode ? 80 : 220;

    const interval = setInterval(() => {
      setSpellCooldowns(prevCd => {
        const next = { ...prevCd };
        let chosenSpell = null;
        for (const sp of activeSpells) {
          const remaining = next[sp.id] || 0;
          if (remaining <= 0 && !chosenSpell) chosenSpell = sp;
        }
        for (const sp of activeSpells) {
          if ((next[sp.id] || 0) > 0) next[sp.id] = Math.max(0, next[sp.id] - tickMs / 1000 * stats.speedMult);
        }
        if (chosenSpell) {
          next[chosenSpell.id] = chosenSpell.cooldown;
          performPlayerAttack(chosenSpell);
        }
        return next;
      });

      // passive HP regen from Intelligence
      if (stats.hpRegenPct > 0) {
        setPlayerHp(curHp => {
          if (curHp === null) return curHp;
          const healed = Math.min(stats.maxHp, curHp + stats.maxHp * stats.hpRegenPct * (tickMs / 1000));
          return healed;
        });
      }
    }, tickMs);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monster, paused, demoMode, activeSpells, stats.speedMult, stats.hpRegenPct, stats.maxHp, playerHp]);

  function performPlayerAttack(spell) {
    const family = SPELL_VISUAL_FAMILY[spell.id] || "slash";
    setActiveCastVisual(family);
    setTimeout(() => setActiveCastVisual(null), 220);

    const fxId = Math.random().toString(36).slice(2);
    setSpellVisuals(v => [...v, { id: fxId, kind: family }]);
    setTimeout(() => setSpellVisuals(v => v.filter(s => s.id !== fxId)), 260);

    setMonster(curMonster => {
      if (!curMonster) return curMonster;
      const isCrit = Math.random() * 100 < stats.crit;
      let dmg = stats.dmg * spell.dmgMult;
      if (isCrit) dmg *= 1.5;
      dmg = Math.round(dmg);

      setAttacking(true);
      setTimeout(() => setAttacking(false), 150);
      setMonsterHit(true);
      setTimeout(() => setMonsterHit(false), 150);
      addFloatingText(isCrit ? `${dmg}!` : `${dmg}`, isCrit ? "#c9a227" : "#e8d4a0", "monster");

      const newHp = Math.max(0, curMonster.hp - dmg);
      if (newHp <= 0) {
        handleMonsterDeath(curMonster);
        return { ...curMonster, hp: 0 };
      }
      return { ...curMonster, hp: newHp };
    });
  }

  function handleMonsterDeath(deadMonster) {
    setMonsterDying(true);
    addLog(`${deadMonster.name} a été vaincu ! (+${deadMonster.xp} XP)`, deadMonster.isBoss ? "boss-kill" : "kill");
    setKills(k => k + 1);

    if (deadMonster.isBoss) {
      setDefeatedBossIds(ids => ids.includes(deadMonster.id) ? ids : [...ids, deadMonster.id]);
    }

    // loot roll — dungeon re-runs get a boosted drop chance for the boss's special loot
    const loot = rollLoot(deadMonster, stats.dropBonus, inDungeon ? 1.6 : 1, deadMonster.level || level);
    if (loot) {
      setInventory(inv => {
        if (inv.length >= INVENTORY_SIZE) {
          const runeType = runeFromBrokenItem(loot);
          setRunes(r => ({ ...r, [runeType]: r[runeType] + 1 }));
          addLog(`🎒 Inventaire plein ! ${loot.name} s'est brisé en 1 Rune de ${STAT_LABELS[runeType]}.`, "rune");
          setLastLoot({ broken: true, name: loot.name });
          return inv;
        }
        addLog(`✨ Butin : ${loot.name}${loot.rarity === "legendaire" ? " (Légendaire !)" : ""}`, loot.rarity === "legendaire" ? "legendary" : "loot");
        setLastLoot({ ...loot, broken: false });
        return [...inv, loot];
      });
    }

    // Dungeon mode: no XP-gated leveling logic while inside. If this kill just unlocked a new
    // level-progression tier (first time beating this specific gating boss), automatically
    // step out of the dungeon so the player resumes normal-zone farming right away instead of
    // looping the same boss with no visible progress. Otherwise (already-unlocked re-runs for
    // loot), keep looping the boss as before.
    if (inDungeon) {
      const wasNewlyUnlocked = deadMonster.isBoss && !defeatedBossIds.includes(deadMonster.id);
      if (wasNewlyUnlocked) {
        addLog(`🔓 Palier débloqué ! Tu peux maintenant monter jusqu'au niveau ${deadMonster.atLevel + 9}. Retour en zone de chasse.`, "levelup");
        setTimeout(() => {
          setMonsterDying(false);
          setInDungeon(null);
          spawnMonster();
        }, 320);
        return;
      }
      setTimeout(() => {
        setMonsterDying(false);
        setMonster(rollMonster(currentZone, level, inDungeon));
      }, 320);
      return;
    }

    // Open-zone kills (never bosses anymore) simply grant XP, gated by the next boss threshold.
    // `level` is read fresh via setLevel's updater (avoids a stale closure on `level` causing
    // a gated boss level to be skipped under rapid consecutive kills). The result is computed
    // once and stashed in a ref so the immediately-following setXp call can apply it.
    setTimeout(() => {
      setMonsterDying(false);
      setLevel(curLevel => {
        const result = computeXpGain(xpRef.current, deadMonster.xp, curLevel, prestige, demoMode, stats.xpBonusPct, defeatedBossIds);
        xpGainResultRef.current = result;
        if (result.newLevel !== curLevel) {
          setStatPoints(p => p + (result.newLevel - curLevel) * 5);
        }
        result.logs.forEach(l => addLog(l, "levelup"));
        if (!result.hitNewBossLevel) spawnMonster();
        return result.newLevel;
      });
      setXp(() => xpGainResultRef.current ? xpGainResultRef.current.remainingXp : 0);
    }, 320);
  }

  // The cap for a given boss tier: you can freely level up to (atLevel + 9) without having
  // beaten that boss. Beating it unlocks the next 10-level stretch. E.g. boss at 10 caps you
  // at 19 until beaten; once beaten, the boss at 20 caps you at 29, and so on.
  function levelCapForProgress(defeatedIds) {
    for (const boss of BOSSES) {
      if (!defeatedIds.includes(boss.id)) {
        return boss.atLevel + 9;
      }
    }
    return MAX_LEVEL; // every boss beaten — no further gating
  }

  function computeXpGain(curXp, amount, startLevel, prestigeState, isDemo, xpBonusPct, defeatedIds) {
    let totalXp = curXp + amount * (1 + prestigeState.xpBonus + xpBonusPct) * (isDemo ? 12 : 1);
    let curLevel = startLevel;
    let needed = xpToNext(curLevel);
    let hitNewBossLevel = false;
    const logs = [];
    const cap = levelCapForProgress(defeatedIds);

    while (totalXp >= needed && curLevel < MAX_LEVEL) {
      if (curLevel >= cap) {
        hitNewBossLevel = true; // signals: progress is gated, stay put, don't auto-respawn a normal monster
        totalXp = 0; // excess xp earned while capped is lost, not stockpiled for a later jump
        break;
      }
      totalXp -= needed;
      curLevel += 1;
      needed = xpToNext(curLevel);
      logs.push(`🆙 Niveau ${curLevel} atteint ! (+5 points de caractéristique)`);
      const newSpell = SPELLS.iop.find(s => s.unlockLevel === curLevel);
      if (newSpell) logs.push(`📖 Nouveau sort débloqué : ${newSpell.name} ! (onglet Sorts)`);
      if (curLevel >= cap) {
        hitNewBossLevel = true;
        totalXp = 0; // already at the cap exactly on level-up — clear any tiny remainder too
        break;
      }
    }
    if (curLevel >= MAX_LEVEL) totalXp = 0;
    return { newLevel: curLevel, remainingXp: Math.max(0, totalXp), hitNewBossLevel, logs };
  }

  // when level changes, announce newly unlocked zones
  useEffect(() => {
    const justUnlocked = ZONES.find(z => z.unlockLevel === level);
    if (justUnlocked) {
      addLog(`🗺️ Nouvelle zone débloquée : ${justUnlocked.name} !`, "zone");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level]);

  // Monster attacks player
  useEffect(() => {
    if (paused || !monster || playerHp === null || monster.hp <= 0) return;
    const atkSpeed = demoMode ? 700 : 1600;
    const interval = setInterval(() => {
      setPlayerHp(curHp => {
        if (curHp === null) return curHp;
        const dmg = Math.round(monster.dmg * (0.85 + Math.random() * 0.3));
        const newHp = Math.max(0, curHp - dmg);
        setPlayerHit(true);
        setTimeout(() => setPlayerHit(false), 150);
        addFloatingText(`-${dmg}`, "#d6334a", "player");
        if (newHp <= 0) {
          addLog(`💀 Vous avez été mis K.O. par ${monster.name} ! Le combat reprend depuis le début.`, "death");
          setMonster(m => (m ? { ...m, hp: m.maxHp } : m));
          return stats.maxHp;
        }
        return newHp;
      });
    }, atkSpeed);
    return () => clearInterval(interval);
  }, [monster?.uid, paused, demoMode, stats.maxHp]);

  function doPrestige() {
    setPrestige(p => ({
      count: p.count + 1,
      dmgBonus: p.dmgBonus + 0.25,
      speedBonus: p.speedBonus + 0.12,
      xpBonus: p.xpBonus + 0.2,
    }));
    setLevel(1);
    setXp(0);
    setKills(0);
    setDefeatedBossIds([]);
    setReincarnations(0);
    setReincarnationBonusPoints(0);
    resetSpellsToStarterIfInvalid(1);
    setShowPrestigeModal(false);
    addLog(`✨ Prestige ${prestige.count + 1} atteint ! Bonus permanents augmentés.`, "prestige");
    setTimeout(() => spawnMonster(), 100);
  }

  // ---- Reincarnation: a local "mini-prestige" used to push past a dungeon boss that's
  // currently too strong. Resets level to 1 (keeps gear/inventory) and grants a small,
  // permanent (until the next true Prestige) batch of bonus stat points based on how
  // deep the player got — encourages retrying after a boost rather than grinding forever.
  function reincarnate() {
    const tier = Math.max(1, Math.floor(level / 10)); // 1 point per 10 levels reached: lvl10->1, lvl20->2, lvl30->3...
    setReincarnations(r => r + 1);
    setReincarnationBonusPoints(p => p + tier);
    setStatPoints(p => p + tier);
    setLevel(1);
    setXp(0);
    resetSpellsToStarterIfInvalid(1);
    addLog(`🔄 Réincarnation ! +${tier} point${tier > 1 ? "s" : ""} de caractéristique bonus (permanent jusqu'au prochain Prestige).`, "prestige");
    setTimeout(() => spawnMonster(), 100);
  }

  // Safety net: if resetting to a lower level would leave zero usable spells active,
  // fall back to the starter rotation so combat never silently stalls with no valid spell.
  function resetSpellsToStarterIfInvalid(newLevel) {
    setActiveSpellIds(ids => {
      const stillValid = ids.filter(id => {
        const sp = SPELLS.iop.find(s => s.id === id);
        return sp && newLevel >= sp.unlockLevel;
      });
      if (stillValid.length > 0) return stillValid;
      return SPELLS.iop.filter(s => s.unlockLevel === 1).slice(0, MAX_ACTIVE_SPELLS).map(s => s.id);
    });
  }

  // ---- stat allocation ----
  function allocateStat(statKey, amount = 1) {
    const toAdd = Math.max(0, Math.min(statPoints, amount));
    if (toAdd <= 0) return;
    setAllocated(a => ({ ...a, [statKey]: a[statKey] + toAdd }));
    setStatPoints(p => p - toAdd);
  }

  // ---- inventory / equipment ----
  function equipItem(item) {
    setEquipment(eq => {
      const previous = eq[item.slot];
      const newEq = { ...eq, [item.slot]: item };
      setInventory(inv => {
        let next = inv.filter(i => i.uid !== item.uid);
        if (previous) next = [...next, previous];
        return next;
      });
      return newEq;
    });
    addLog(`🛡️ ${item.name} équipé.`, "info");
  }

  function unequipItem(slotId) {
    setEquipment(eq => {
      const item = eq[slotId];
      if (!item) return eq;
      setInventory(inv => {
        if (inv.length >= INVENTORY_SIZE) {
          const runeType = runeFromBrokenItem(item);
          setRunes(r => ({ ...r, [runeType]: r[runeType] + 1 }));
          addLog(`🎒 Inventaire plein ! ${item.name} s'est brisé en 1 Rune de ${STAT_LABELS[runeType]}.`, "rune");
          return inv;
        }
        return [...inv, item];
      });
      const { [slotId]: _, ...rest } = eq;
      return rest;
    });
  }

  function breakItem(uid) {
    setInventory(inv => {
      const item = inv.find(i => i.uid === uid);
      if (!item) return inv;
      const runeType = runeFromBrokenItem(item);
      setRunes(r => ({ ...r, [runeType]: r[runeType] + 1 }));
      addLog(`🔨 ${item.name} cassé en 1 Rune de ${STAT_LABELS[runeType]}.`, "rune");
      return inv.filter(i => i.uid !== uid);
    });
  }

  // ---- Forgemagie: spend a typed Rune to add +1 to that stat on a piece of gear,
  // capped by the item's forgemagieCap (fixed at drop time, based on the dropping
  // monster's level). Works on equipped items or items still in the bag.
  function totalForgemagieUsed(item) {
    return Object.values(item.forgemagieStats || {}).reduce((a, b) => a + b, 0);
  }

  function applyForgemagie(item, statKey) {
    if (runes[statKey] <= 0) return;
    if (totalForgemagieUsed(item) >= item.forgemagieCap) return;

    const updateItem = (it) => ({
      ...it,
      forgemagieStats: { ...it.forgemagieStats, [statKey]: (it.forgemagieStats[statKey] || 0) + 1 },
    });

    setRunes(r => ({ ...r, [statKey]: r[statKey] - 1 }));

    setEquipment(eq => {
      const slotId = Object.keys(eq).find(s => eq[s]?.uid === item.uid);
      if (slotId) return { ...eq, [slotId]: updateItem(eq[slotId]) };
      return eq;
    });
    setInventory(inv => inv.map(i => (i.uid === item.uid ? updateItem(i) : i)));
    addLog(`🔮 Forgemagie : +1 ${STAT_LABELS[statKey]} sur ${item.name}.`, "info");
  }

  const xpNeeded = xpToNext(level);
  const xpPct = Math.min(100, (xp / xpNeeded) * 100);
  const hpPct = playerHp === null ? 100 : Math.max(0, (playerHp / stats.maxHp) * 100);
  const monsterHpPct = monster ? Math.max(0, (monster.hp / monster.maxHp) * 100) : 0;
  const upcomingBoss = nextBossLevel(level);
  const canPrestige = level >= MAX_LEVEL;

  const RARITY_ORDER = { legendaire: 0, normal: 1 };
  const SLOT_ORDER = Object.fromEntries(SLOTS.map((s, i) => [s.id, i]));
  const sortedInventory = useMemo(() => {
    const arr = [...inventory];
    switch (inventorySortBy) {
      case "level":
        arr.sort((a, b) => b.itemLevel - a.itemLevel);
        break;
      case "slot":
        arr.sort((a, b) => (SLOT_ORDER[a.slot] ?? 99) - (SLOT_ORDER[b.slot] ?? 99));
        break;
      case "rarity":
        arr.sort((a, b) => (RARITY_ORDER[a.rarity] ?? 9) - (RARITY_ORDER[b.rarity] ?? 9));
        break;
      default:
        break; // "recent": keep insertion order as-is (most recently added last... or first?)
    }
    if (inventorySortBy === "recent") arr.reverse(); // show most recently picked up first
    return arr;
  }, [inventory, inventorySortBy]);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#1a1410",
      color: "#e8d4a0",
      fontFamily: "'Trebuchet MS', 'Segoe UI', sans-serif",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "20px 12px",
    }}>
      <style>{`
        @keyframes floatUp { 0% { transform: translateY(0); opacity: 1; } 100% { transform: translateY(-40px); opacity: 0; } }
        @keyframes pulseGlow { 0%, 100% { box-shadow: 0 0 0px rgba(201,162,39,0); } 50% { box-shadow: 0 0 14px rgba(201,162,39,0.5); } }
        @keyframes slideIn { 0% { transform: translateY(-10px); opacity: 0; } 100% { transform: translateY(0); opacity: 1; } }
        @keyframes slashFx { 0% { transform: translateX(-50%) scale(0.6) rotate(-15deg); opacity: 0; } 40% { opacity: 1; } 100% { transform: translateX(-50%) scale(1.3) rotate(10deg); opacity: 0; } }
        @keyframes heavyFx { 0% { transform: translateX(-50%) scale(0.3) rotate(0deg); opacity: 0; } 50% { opacity: 1; transform: translateX(-50%) scale(1.1) rotate(25deg); } 100% { transform: translateX(-50%) scale(1.5) rotate(45deg); opacity: 0; } }
        @keyframes shoutFx { 0% { transform: translateX(-50%) scale(0.4); opacity: 0.9; } 100% { transform: translateX(-50%) scale(1.6); opacity: 0; } }
        .spell-ready { animation: pulseGlow 1.4s ease-in-out infinite; }
        .loot-toast { animation: slideIn 0.25s ease-out; }
        .spell-fx-slash { animation: slashFx 0.26s ease-out forwards; }
        .spell-fx-heavy { animation: heavyFx 0.26s ease-out forwards; }
        .spell-fx-shout { animation: shoutFx 0.26s ease-out forwards; }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-thumb { background: #4a3a28; border-radius: 4px; }
        .item-card:hover { border-color: #c9a227 !important; }
        .tab-btn { transition: background 0.15s ease, color 0.15s ease; }
      `}</style>

      <div style={{ width: "100%", maxWidth: 820 }}>

        {/* HEADER */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14, flexWrap: "wrap", gap: 6 }}>
          <div>
            <h1 style={{ fontFamily: "Georgia, serif", fontSize: 26, margin: 0, color: "#c9a227", letterSpacing: 0.5 }}>
              {BASE_STATS[classId].name} <span style={{ color: "#e8d4a0", fontSize: 16, fontWeight: 400 }}>— {currentZone.name}</span>
            </h1>
            <div style={{ fontSize: 13, opacity: 0.6, fontStyle: "italic" }}>{currentZone.subtitle}</div>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {totalRunes > 0 && (
              <div style={{ background: "#241c3a", border: "1px solid #5a4a8a", borderRadius: 8, padding: "4px 10px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                <Gem size={14} color="#9a8af0" /> {totalRunes} Rune{totalRunes > 1 ? "s" : ""}
              </div>
            )}
            {reincarnations > 0 && (
              <div style={{ background: "#2a1f3a", border: "1px solid #6b4a8a", borderRadius: 8, padding: "4px 10px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                <RotateCcw size={14} color="#b88af0" /> {reincarnations} réinc. (+{reincarnationBonusPoints} pts)
              </div>
            )}
            {prestige.count > 0 && (
              <div style={{ background: "#2a1f3a", border: "1px solid #6b4a8a", borderRadius: 8, padding: "4px 10px", fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                <Sparkles size={14} color="#b88af0" /> Prestige {prestige.count}
              </div>
            )}
          </div>
        </div>

        {/* ZONE SELECTOR (compact) */}
        <div style={{ position: "relative", marginBottom: 14 }}>
          <button
            onClick={() => setZoneMenuOpen(o => !o)}
            style={{
              background: "#241c14", border: "1px solid #5a9b6f", borderRadius: 8,
              padding: "8px 14px", color: "#e8d4a0", fontSize: 13, fontWeight: 700,
              cursor: "pointer", display: "flex", alignItems: "center", gap: 8, width: "100%",
            }}
          >
            <MapPin size={15} color="#8aa86b" />
            <span style={{ flex: 1, textAlign: "left" }}>{currentZone.name}</span>
            <ChevronUp size={14} style={{ transform: zoneMenuOpen ? "none" : "rotate(180deg)", transition: "transform 0.15s ease" }} />
          </button>

          {zoneMenuOpen && (
            <div style={{
              position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, zIndex: 20,
              background: "#1a1410", border: "1px solid #3a2e1f", borderRadius: 8,
              boxShadow: "0 8px 20px rgba(0,0,0,0.5)", overflow: "hidden",
            }}>
              {ZONES.map(z => {
                const unlocked = level >= z.unlockLevel;
                const active = z.id === currentZoneId;
                return (
                  <button
                    key={z.id}
                    onClick={() => {
                      if (!unlocked) return;
                      switchZone(z.id);
                      setZoneMenuOpen(false);
                    }}
                    disabled={!unlocked}
                    style={{
                      display: "flex", alignItems: "center", gap: 8, width: "100%",
                      background: active ? "#2a4530" : "transparent",
                      border: "none", borderBottom: "1px solid #2a2218",
                      padding: "9px 14px", color: unlocked ? "#e8d4a0" : "#5a4a30",
                      fontSize: 12, fontWeight: 600, cursor: unlocked ? "pointer" : "not-allowed",
                      textAlign: "left",
                    }}
                  >
                    {unlocked ? <MapPin size={13} color={active ? "#8aa86b" : "#8a7558"} /> : <Lock size={13} />}
                    <span style={{ flex: 1 }}>{z.name}</span>
                    {!unlocked && <span style={{ opacity: 0.7, fontSize: 11 }}>niv. {z.unlockLevel}</span>}
                    {active && <span style={{ fontSize: 10, color: "#8aa86b" }}>● actuel</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* OVERLEVEL WARNING */}
        {currentZone && level > currentZone.idealMaxLevel && ZONES.some(z => z.unlockLevel > currentZone.unlockLevel) && (() => {
          const factor = overlevelFactor(level, currentZone);
          const suggested = ZONES.filter(z => z.unlockLevel > currentZone.unlockLevel).sort((a, b) => a.unlockLevel - b.unlockLevel)[0];
          return (
            <div style={{ background: "#3a2a1f", border: "1px solid #8a5b2e", borderRadius: 8, padding: 10, marginBottom: 14, fontSize: 12, display: "flex", alignItems: "center", gap: 8 }}>
              <Trophy size={16} color="#e8a23f" />
              <span>
                Tu es désormais trop fort pour {currentZone.name} : seulement <strong>{Math.round(factor * 100)}%</strong> de l'XP normale ici.
                {suggested ? ` Rends-toi à ${suggested.name} (niv. ${suggested.unlockLevel}+) pour xp efficacement.` : " Cette zone reste la plus avancée pour le moment."}
              </span>
            </div>
          );
        })()}

        {/* LEVEL / XP BAR */}
        <div style={{ background: "#241c14", border: "1px solid #4a3a28", borderRadius: 10, padding: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
            <span style={{ fontWeight: 700 }}>Niveau {level} <span style={{ opacity: 0.5, fontWeight: 400 }}>/ {MAX_LEVEL}</span></span>
            {upcomingBoss && <span style={{ opacity: 0.7 }}>Prochain boss : niv. {upcomingBoss}</span>}
          </div>
          <div style={{ height: 12, background: "#100c08", borderRadius: 6, overflow: "hidden", border: "1px solid #3a2e1f" }}>
            <div style={{ height: "100%", width: `${xpPct}%`, background: "linear-gradient(90deg, #8a6b1f, #c9a227)", transition: "width 0.3s ease" }} />
          </div>
          <div style={{ fontSize: 11, opacity: 0.6, marginTop: 4, textAlign: "right" }}>{Math.floor(xp)} / {xpNeeded} XP</div>
        </div>

        {/* TABS */}
        <div style={{ display: "flex", gap: 4, marginBottom: 14, background: "#100c08", borderRadius: 10, padding: 4, border: "1px solid #3a2e1f" }}>
          {TABS.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                className="tab-btn"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  flex: 1,
                  background: active ? "#3a2e1f" : "transparent",
                  border: "none",
                  borderRadius: 7,
                  padding: "8px 6px",
                  color: active ? "#c9a227" : "#a8967a",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 3,
                }}
              >
                <Icon size={16} />
                {tab.label}
                {tab.id === "stats" && statPoints > 0 && (
                  <span style={{ position: "absolute", top: 2, right: 2, background: "#d6334a", color: "white", borderRadius: 8, fontSize: 9, padding: "1px 5px" }}>{statPoints}</span>
                )}
              </button>
            );
          })}
        </div>

        {/* LOOT TOAST */}
        {lastLoot && (
          <div className="loot-toast" style={{
            background: lastLoot.broken ? "#2a1f3a" : (lastLoot.rarity === "legendaire" ? "#3a2f0f" : "#1f2a1f"),
            border: `1px solid ${lastLoot.broken ? "#5a4a8a" : (lastLoot.rarity === "legendaire" ? "#c9a227" : "#3a6b4f")}`,
            borderRadius: 10, padding: "10px 12px", marginBottom: 14,
            display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {!lastLoot.broken && (
                <div style={{
                  width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                  background: lastLoot.rarity === "legendaire" ? "#4a3a10" : "#1a2a1f",
                  border: `1px solid ${lastLoot.rarity === "legendaire" ? "#c9a227" : "#3a6b4f"}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <ItemIcon slotId={lastLoot.slot} size={24} rarity={lastLoot.rarity} />
                </div>
              )}
              <span style={{ fontSize: 12 }}>
                {lastLoot.broken
                  ? `💔 ${lastLoot.name} cassé en Rune (inventaire plein)`
                  : <>✨ Obtenu : <strong style={{ color: lastLoot.rarity === "legendaire" ? "#c9a227" : "#e8d4a0" }}>{lastLoot.name}</strong>{lastLoot.rarity === "legendaire" && <span style={{ color: "#c9a227" }}> — Légendaire !</span>}</>
                }
              </span>
            </div>
            <button onClick={() => setLastLoot(null)} style={{ background: "none", border: "none", color: "#a8967a", cursor: "pointer" }}><X size={14} /></button>
          </div>
        )}

        {/* TAB CONTENT */}
        {activeTab === "combat" && (
          <>
            {/* ARENA */}
            <div style={{
              position: "relative",
              height: 220,
              borderRadius: 12,
              background: currentZone.bgGradient,
              border: "2px solid #3a2e1f",
              overflow: "hidden",
              marginBottom: 14,
              boxShadow: "inset 0 0 40px rgba(0,0,0,0.4)",
            }}>
              <div style={{ position: "absolute", bottom: 28, left: 0, right: 0, height: 1, background: "rgba(0,0,0,0.3)" }} />

              <div style={{ position: "absolute", left: "32%", bottom: 28, textAlign: "center", filter: playerHit ? "brightness(1.6) drop-shadow(0 0 6px #d6334a)" : "none", zIndex: 2 }}>
                <IopSprite attacking={attacking} activeCast={activeCastVisual} />
              </div>

              {/* mid-air spell projectile/impact layer, between hero and monster */}
              {spellVisuals.map(sv => (
                <SpellEffect key={sv.id} kind={sv.kind} />
              ))}

              {monster && (
                <div style={{ position: "absolute", right: "32%", bottom: 28, textAlign: "center", zIndex: 2 }}>
                  <div style={{ marginBottom: 4, fontSize: 12, fontWeight: 700, color: monster.isBoss ? "#c9a227" : "#e8d4a0", textShadow: "0 1px 2px black" }}>
                    {monster.isBoss && "👑 "}{monster.name}
                  </div>
                  <div style={{ width: 70, height: 8, background: "#100c08", borderRadius: 4, overflow: "hidden", border: "1px solid #3a2e1f", marginBottom: 6, marginLeft: "auto", marginRight: "auto" }}>
                    <div style={{ height: "100%", width: `${monsterHpPct}%`, background: "linear-gradient(90deg, #6b1f1f, #d6334a)", transition: "width 0.15s ease" }} />
                  </div>
                  <MonsterSprite shape={monster.shape} color={monster.color} size={monster.isBoss ? 90 : 60} hit={monsterHit} dying={monsterDying} />
                </div>
              )}

              {floatingTexts.map(ft => (
                <div key={ft.id} style={{
                  position: "absolute",
                  left: ft.target === "player" ? "26%" : "auto",
                  right: ft.target === "monster" ? "26%" : "auto",
                  bottom: 90,
                  color: ft.color,
                  fontWeight: 800,
                  fontSize: 16,
                  textShadow: "0 1px 2px black",
                  animation: "floatUp 0.9s ease-out forwards",
                  pointerEvents: "none",
                  zIndex: 3,
                }}>{ft.text}</div>
              ))}
            </div>

            {/* PLAYER HP BAR */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Heart size={13} color="#d6334a" /> Points de vie</span>
                <span>{Math.round(playerHp ?? stats.maxHp)} / {stats.maxHp}</span>
              </div>
              <div style={{ height: 14, background: "#100c08", borderRadius: 7, overflow: "hidden", border: "1px solid #3a2e1f" }}>
                <div style={{ height: "100%", width: `${hpPct}%`, background: "linear-gradient(90deg, #6b1f1f, #d6334a)", transition: "width 0.2s ease" }} />
              </div>
            </div>

            {/* ACTIVE SPELLS (rotation) */}
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${activeSpells.length || 1}, 1fr)`, gap: 8, marginBottom: 14 }}>
              {activeSpells.map(sp => {
                const Icon = SPELL_ICONS[sp.icon] || Sword;
                const cd = spellCooldowns[sp.id] || 0;
                const ready = cd <= 0;
                const pct = Math.max(0, Math.min(100, 100 - (cd / sp.cooldown) * 100));
                const dmgValue = Math.round(stats.dmg * sp.dmgMult);
                return (
                  <div key={sp.id} className={ready ? "spell-ready" : ""} style={{
                    background: "#241c14", border: `1px solid ${ready ? "#c9a227" : "#3a2e1f"}`,
                    borderRadius: 8, padding: 8, position: "relative", overflow: "hidden",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                      <Icon size={15} color={ready ? "#c9a227" : "#8a7558"} />
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{sp.name}</span>
                    </div>
                    <div style={{ fontSize: 10, opacity: 0.6, marginBottom: 3 }}>⚔ {dmgValue} dégâts</div>
                    <div style={{ height: 4, background: "#100c08", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: ready ? "#3a6b4f" : "#5a4a30", transition: "width 0.1s linear" }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* STATS PANEL */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8, marginBottom: 14, fontSize: 12 }}>
              <StatBox icon={<Sword size={14} color="#c9432f" />} label="Dégâts" value={stats.dmg.toFixed(1)} />
              <StatBox icon={<Target size={14} color="#c9a227" />} label="Critique" value={`${stats.crit.toFixed(0)}%`} />
              <StatBox icon={<Shield size={14} color="#3a6b4f" />} label="PV max" value={stats.maxHp} />
              <StatBox icon={<Skull size={14} color="#8a7558" />} label="Tués" value={kills} />
            </div>

            {/* CONTROLS */}
            <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
              <button onClick={() => setPaused(p => !p)} style={btnStyle(paused ? "#3a6b4f" : "#4a3a28")}>
                {paused ? "▶ Reprendre" : "⏸ Pause"}
              </button>
              <button onClick={() => setDemoMode(d => !d)} style={btnStyle(demoMode ? "#8a6b1f" : "#4a3a28")}>
                <FastForward size={13} style={{ marginRight: 4, verticalAlign: -2 }} />
                Mode démo {demoMode ? "ON (x12 XP, combats rapides)" : "OFF"}
              </button>
              {canPrestige && (
                <button onClick={() => setShowPrestigeModal(true)} style={btnStyle("#6b2e8a")}>
                  <Sparkles size={13} style={{ marginRight: 4, verticalAlign: -2 }} /> Prestige disponible !
                </button>
              )}
            </div>

            {inDungeon ? (
              <div style={{ background: "#2a1f3a", border: "1px solid #6b4a8a", borderRadius: 8, padding: 10, marginBottom: 14, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <Trophy size={16} color="#b88af0" /> Donjon de {inDungeon.name} — combat en boucle pour le butin spécial.
                </span>
                <button onClick={exitDungeon} style={{ ...btnStyle("#4a3a28"), fontSize: 11, padding: "4px 10px" }}>Quitter</button>
              </div>
            ) : bossBlocked && (
              <div style={{ background: "#3a1f1f", border: "1px solid #8a2e2e", borderRadius: 8, padding: 10, marginBottom: 14, fontSize: 13 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <Trophy size={16} color="#c9a227" />
                  <span>Affronte <strong>{gatingBoss.name}</strong> dans l'onglet Donjon pour dépasser le niveau {level}.</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button onClick={() => setActiveTab("dungeon")} style={{ ...btnStyle("#3a6b4f"), fontSize: 11, padding: "5px 10px" }}>
                    Aller au donjon
                  </button>
                  <button onClick={() => setShowReincarnationModal(true)} style={{ ...btnStyle("#6b2e8a"), fontSize: 11, padding: "5px 10px" }}>
                    <RotateCcw size={12} style={{ marginRight: 4, verticalAlign: -2 }} />
                    Se réincarner (trop difficile ?)
                  </button>
                </div>
              </div>
            )}

            {/* COMBAT LOG */}
            <div ref={logRef} style={{
              background: "#100c08", border: "1px solid #3a2e1f", borderRadius: 8, padding: 10,
              height: 140, overflowY: "auto", fontSize: 12, fontFamily: "Consolas, monospace",
            }}>
              {log.length === 0 && <div style={{ opacity: 0.4 }}>Le combat commence...</div>}
              {log.map(entry => (
                <div key={entry.id} style={{ marginBottom: 3, color: logColor(entry.type) }}>{entry.text}</div>
              ))}
            </div>
          </>
        )}

        {activeTab === "stats" && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ background: "#241c14", border: "1px solid #4a3a28", borderRadius: 10, padding: 14, marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span style={{ fontWeight: 700, fontSize: 14 }}>Points disponibles</span>
                <span style={{ fontSize: 20, fontWeight: 800, color: statPoints > 0 ? "#c9a227" : "#5a4a30" }}>{statPoints}</span>
              </div>
              <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 10 }}>+5 points à chaque niveau gagné.</div>
              <div style={{ display: "flex", gap: 6 }}>
                <span style={{ fontSize: 11, opacity: 0.6, alignSelf: "center", marginRight: 2 }}>Ajouter par clic :</span>
                {[1, 5, 10, "max"].map(amt => {
                  const isActive = statAllocAmount === amt;
                  return (
                    <button
                      key={amt}
                      onClick={() => setStatAllocAmount(amt)}
                      style={{
                        background: isActive ? "#3a6b4f" : "#1a1410",
                        border: `1px solid ${isActive ? "#5a9b6f" : "#3a2e1f"}`,
                        borderRadius: 6, padding: "4px 10px", fontSize: 11, fontWeight: 700,
                        color: isActive ? "#e8d4a0" : "#8a7558", cursor: "pointer",
                      }}
                    >
                      {amt === "max" ? "Max" : `+${amt}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {STAT_KEYS.map(key => {
              const fromAlloc = allocated[key];
              const fromEq = sumEquipmentStats(equipment)[key];
              const total = fromAlloc + fromEq;
              const toAdd = statAllocAmount === "max" ? statPoints : Math.min(statPoints, statAllocAmount);

              // Per-point conversion + current total effect, made explicit per stat.
              const info = {
                force: { perPoint: "+0,9 dégât par sort", current: `Total : +${(total * 0.9).toFixed(1)} dégâts` },
                agilite: { perPoint: "+0,25% de critique", current: `Total : +${(total * 0.25).toFixed(1)}% critique` },
                intelligence: {
                  perPoint: "+0,12% de PV régénérés / tick",
                  current: `Total : +${Math.min(8, total * 0.12).toFixed(1)}% PV régénérés / tick (plafond 8%)`,
                },
                chance: { perPoint: "+0,25% de chance de drop", current: `Total : +${(total * 0.25).toFixed(1)}% drop` },
                sagesse: {
                  perPoint: "+0,02% de gain d'XP",
                  current: `Total : +${Math.min(15, total * 0.02).toFixed(2)}% XP (plafond 15%)`,
                },
                vitalite: { perPoint: "+5 PV max", current: `Total : +${total * 5} PV max` },
              }[key];

              const effectDesc = {
                force: "Augmente vos dégâts de sort",
                agilite: "Augmente votre taux de critique",
                intelligence: "Régénération de vie passive",
                chance: "Augmente le taux de drop d'objets",
                sagesse: "Léger bonus de gain d'XP (plafonné)",
                vitalite: "Augmente vos points de vie max",
              }[key];

              return (
                <div key={key} style={{
                  background: "#241c14", border: "1px solid #3a2e1f", borderRadius: 10,
                  padding: 12, marginBottom: 8,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 38, height: 38, borderRadius: 9, background: "#1a1410", border: "1px solid #3a2e1f", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <StatIcon statKey={key} size={20} color="#c9a227" />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{STAT_LABELS[key]}</div>
                        <div style={{ fontSize: 11, opacity: 0.6 }}>{effectDesc}</div>
                        <div style={{ fontSize: 11, opacity: 0.5, marginTop: 2 }}>
                          Alloué : {fromAlloc} {fromEq > 0 && <span style={{ color: "#8aa86b" }}>+{fromEq} (équipement)</span>}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 22, fontWeight: 800, color: "#c9a227", minWidth: 36, textAlign: "right" }}>{total}</span>
                      <button
                        onClick={() => allocateStat(key, toAdd)}
                        disabled={statPoints <= 0}
                        style={{
                          minWidth: 46, height: 34, borderRadius: 8, padding: "0 8px",
                          background: statPoints > 0 ? "#3a6b4f" : "#2a2218",
                          border: "1px solid rgba(255,255,255,0.15)",
                          color: statPoints > 0 ? "#e8d4a0" : "#5a4a30",
                          cursor: statPoints > 0 ? "pointer" : "not-allowed",
                          fontSize: 13, fontWeight: 800,
                        }}
                      >+{toAdd > 0 ? toAdd : 0}</button>
                    </div>
                  </div>
                  <div style={{
                    marginTop: 8, paddingTop: 8, borderTop: "1px solid #2e2418",
                    display: "flex", justifyContent: "space-between", fontSize: 11,
                  }}>
                    <span style={{ opacity: 0.55 }}>1 point = {info.perPoint}</span>
                    <span style={{ color: "#8aa86b", fontWeight: 600 }}>{info.current}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "spells" && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ background: "#241c14", border: "1px solid #4a3a28", borderRadius: 10, padding: 12, marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 12, opacity: 0.7 }}>
                Choisis jusqu'à <strong style={{ color: "#c9a227" }}>{MAX_ACTIVE_SPELLS}</strong> sorts actifs. Le combat utilise le premier sort disponible (sans cooldown), dans l'ordre où ils sont activés.
              </span>
              <span style={{ fontSize: 13, fontWeight: 700, color: activeSpellIds.length >= MAX_ACTIVE_SPELLS ? "#c9a227" : "#8aa86b", whiteSpace: "nowrap", marginLeft: 10 }}>
                {activeSpellIds.length} / {MAX_ACTIVE_SPELLS}
              </span>
            </div>

            {allSpells.map(sp => {
              const Icon = SPELL_ICONS[sp.icon] || Sword;
              const isActive = activeSpellIds.includes(sp.id);
              const unlocked = level >= sp.unlockLevel;
              const normalDmg = Math.round(stats.dmg * sp.dmgMult);
              const critDmg = Math.round(normalDmg * 1.5);
              const atCapacity = activeSpellIds.length >= MAX_ACTIVE_SPELLS;
              return (
                <div key={sp.id} style={{
                  background: "#241c14",
                  border: `1px solid ${isActive ? "#c9a227" : unlocked ? "#3a2e1f" : "#2a2218"}`,
                  borderRadius: 10, padding: 12, marginBottom: 8,
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  opacity: unlocked ? 1 : 0.6,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    {unlocked ? <Icon size={20} color={isActive ? "#c9a227" : "#8a7558"} /> : <Lock size={18} color="#5a4a30" />}
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{sp.name}</div>
                      {unlocked ? (
                        <>
                          <div style={{ fontSize: 11, opacity: 0.6 }}>{sp.desc}</div>
                          <div style={{ fontSize: 11, marginTop: 3, display: "flex", gap: 10 }}>
                            <span style={{ color: "#e8d4a0" }}>⚔ {normalDmg} dégâts</span>
                            <span style={{ color: "#c9a227" }}>★ {critDmg} (critique)</span>
                            <span style={{ opacity: 0.5 }}>· {sp.cooldown}s cooldown</span>
                          </div>
                        </>
                      ) : (
                        <div style={{ fontSize: 11, color: "#d6334a" }}>Débloqué au niveau {sp.unlockLevel}</div>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (!unlocked) return;
                      setActiveSpellIds(ids => {
                        if (isActive) {
                          if (ids.length <= 1) return ids; // keep at least one spell active
                          return ids.filter(id => id !== sp.id);
                        }
                        if (ids.length >= MAX_ACTIVE_SPELLS) return ids; // hard cap
                        return [...ids, sp.id];
                      });
                    }}
                    disabled={!unlocked || (!isActive && atCapacity)}
                    style={{
                      ...btnStyle(!unlocked ? "#2a2218" : isActive ? "#6b2e2e" : atCapacity ? "#2a2218" : "#3a6b4f"),
                      color: !unlocked || (!isActive && atCapacity) ? "#5a4a30" : "#e8d4a0",
                      cursor: !unlocked || (!isActive && atCapacity) ? "not-allowed" : "pointer",
                    }}
                  >
                    {!unlocked ? <Lock size={12} /> : isActive ? "Retirer" : atCapacity ? "Plein" : "Activer"}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "inventory" && (
          <div style={{ marginBottom: 14 }}>
            {/* EQUIPMENT SLOTS */}
            <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, opacity: 0.8 }}>Équipement</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 8, marginBottom: 18 }}>
              {SLOTS.map(slot => {
                const item = equipment[slot.id];
                return (
                  <div key={slot.id} style={{
                    background: "#241c14",
                    border: `1px solid ${item ? (item.rarity === "legendaire" ? "#c9a227" : "#5a8a6f") : "#3a2e1f"}`,
                    borderRadius: 10, padding: 10, minHeight: 96,
                    display: "flex", flexDirection: "column",
                  }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: 8, flexShrink: 0,
                        background: item ? (item.rarity === "legendaire" ? "#3a2f0f" : "#1a2a1f") : "#1a1410",
                        border: `1px solid ${item ? (item.rarity === "legendaire" ? "#c9a227" : "#3a6b4f") : "#2e2418"}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        <ItemIcon slotId={slot.id} size={30} rarity={item?.rarity || "normal"} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                          <span style={{ fontSize: 9, opacity: 0.45, textTransform: "uppercase", letterSpacing: 0.3 }}>{slot.name}</span>
                          {item && <span style={{ fontSize: 9, opacity: 0.45 }}>Niv. {item.itemLevel}</span>}
                        </div>
                        {item ? (
                          <div style={{ fontSize: 12, fontWeight: 700, color: item.rarity === "legendaire" ? "#c9a227" : "#e8d4a0", lineHeight: 1.2 }}>
                            {item.name}
                          </div>
                        ) : (
                          <div style={{ fontSize: 11, opacity: 0.35, fontStyle: "italic" }}>Vide</div>
                        )}
                      </div>
                    </div>
                    {item && (
                      <>
                        <ItemStatsList stats={item.stats} forgemagieStats={item.forgemagieStats} />
                        <button onClick={() => unequipItem(slot.id)} style={{ ...btnStyle("#4a3a28"), fontSize: 10, padding: "3px 8px", marginTop: 4, alignSelf: "flex-start" }}>
                          Retirer
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* INVENTORY GRID */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.8 }}>Sac</span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 11, opacity: 0.5 }}>{inventory.length} / {INVENTORY_SIZE} emplacements</span>
                <div style={{ display: "flex", gap: 4 }}>
                  {[
                    { id: "recent", label: "Récent" },
                    { id: "level", label: "Niveau" },
                    { id: "slot", label: "Type" },
                    { id: "rarity", label: "Rareté" },
                  ].map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => setInventorySortBy(opt.id)}
                      style={{
                        background: inventorySortBy === opt.id ? "#3a6b4f" : "#1a1410",
                        border: `1px solid ${inventorySortBy === opt.id ? "#5a9b6f" : "#3a2e1f"}`,
                        borderRadius: 6, padding: "3px 8px", fontSize: 10, fontWeight: 700,
                        color: inventorySortBy === opt.id ? "#e8d4a0" : "#8a7558", cursor: "pointer",
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 8 }}>
              {sortedInventory.map(item => (
                <div key={item.uid} className="item-card" style={{
                  background: "#241c14",
                  border: `1px solid ${item.rarity === "legendaire" ? "#c9a227" : "#3a2e1f"}`,
                  borderRadius: 10, padding: 10, transition: "border-color 0.15s ease",
                }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 4 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 8, flexShrink: 0,
                      background: item.rarity === "legendaire" ? "#3a2f0f" : "#1a2a1f",
                      border: `1px solid ${item.rarity === "legendaire" ? "#c9a227" : "#3a6b4f"}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <ItemIcon slotId={item.slot} size={30} rarity={item.rarity} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                        <span style={{ fontSize: 9, opacity: 0.5, textTransform: "uppercase", letterSpacing: 0.3, color: item.rarity === "legendaire" ? "#c9a227" : "#8a7558" }}>
                          {item.rarity === "legendaire" ? "★ Légendaire" : SLOTS.find(s => s.id === item.slot)?.name}
                        </span>
                        <span style={{ fontSize: 9, opacity: 0.45 }}>Niv. {item.itemLevel}</span>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: item.rarity === "legendaire" ? "#c9a227" : "#e8d4a0", lineHeight: 1.2 }}>
                        {item.name}
                      </div>
                    </div>
                  </div>
                  <ItemStatsList stats={item.stats} forgemagieStats={item.forgemagieStats} />
                  <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                    <button onClick={() => equipItem(item)} style={{ ...btnStyle("#3a6b4f"), fontSize: 10, padding: "3px 8px", flex: 1 }}>Équiper</button>
                    <button onClick={() => breakItem(item.uid)} title="Casser en Rune" style={{ ...btnStyle("#4a3a28"), fontSize: 10, padding: "3px 8px" }}>🔨</button>
                  </div>
                </div>
              ))}
              {Array.from({ length: Math.max(0, INVENTORY_SIZE - inventory.length) }).map((_, i) => (
                <div key={`empty-${i}`} style={{
                  border: "1px dashed #2e2418", borderRadius: 10, minHeight: 40,
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, opacity: 0.18,
                }}>·</div>
              ))}
            </div>
            {totalRunes > 0 && (
              <div style={{ marginTop: 14, background: "#241c3a", border: "1px solid #5a4a8a", borderRadius: 8, padding: 10, fontSize: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <Gem size={16} color="#9a8af0" />
                  <span>{totalRunes} Rune{totalRunes > 1 ? "s" : ""} en réserve — utilisables dans l'onglet Forgemagie.</span>
                </div>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 11 }}>
                  {STAT_KEYS.filter(k => runes[k] > 0).map(k => (
                    <span key={k} style={{ display: "flex", alignItems: "center", gap: 4, opacity: 0.85 }}>
                      <StatIcon statKey={k} size={13} color="#9a8af0" /> {runes[k]} {STAT_LABELS[k]}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "forgemagie" && (() => {
          const statTotal = (item) => {
            const base = Object.values(item.stats).reduce((a, b) => a + b, 0);
            const forged = Object.values(item.forgemagieStats || {}).reduce((a, b) => a + b, 0);
            return base + forged;
          };
          const equippedItems = SLOTS.map(s => equipment[s.id]).filter(Boolean).sort((a, b) => {
            const rarityDiff = (a.rarity === "legendaire" ? 0 : 1) - (b.rarity === "legendaire" ? 0 : 1);
            if (rarityDiff !== 0) return rarityDiff;
            return statTotal(b) - statTotal(a); // best total stats first
          });
          const selected = equippedItems.find(i => i.uid === forgemagieSelectedUid) || null;
          const usedOnSelected = selected ? totalForgemagieUsed(selected) : 0;

          return (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 12, opacity: 0.6, marginBottom: 12 }}>
                Dépense des Runes pour ajouter des points de caractéristique permanents sur un équipement porté. Chaque objet a un plafond total de points forgeables, fixé selon le niveau du monstre qui l'a fait tomber.
              </div>

              {/* RUNE INVENTORY */}
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
                {STAT_KEYS.map(k => (
                  <div key={k} style={{
                    background: "#241c14", border: "1px solid #5a4a8a", borderRadius: 8,
                    padding: "6px 10px", display: "flex", alignItems: "center", gap: 6, fontSize: 12,
                  }}>
                    <StatIcon statKey={k} size={15} color="#9a8af0" />
                    <span style={{ fontWeight: 700, color: runes[k] > 0 ? "#e8d4a0" : "#5a4a30" }}>{runes[k]}</span>
                    <span style={{ opacity: 0.6 }}>{STAT_LABELS[k]}</span>
                  </div>
                ))}
              </div>

              {/* ITEM PICKER */}
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, opacity: 0.8 }}>Équipement porté</div>
              {equippedItems.length === 0 ? (
                <div style={{ fontSize: 12, opacity: 0.5, fontStyle: "italic", marginBottom: 16 }}>Équipe d'abord un objet pour pouvoir le forger.</div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 6, marginBottom: 16 }}>
                  {equippedItems.map(item => {
                    const used = totalForgemagieUsed(item);
                    const isSel = item.uid === forgemagieSelectedUid;
                    return (
                      <button
                        key={item.uid}
                        onClick={() => setForgemagieSelectedUid(item.uid)}
                        style={{
                          background: isSel ? "#3a2f5a" : "#241c14",
                          border: `1px solid ${isSel ? "#9a8af0" : item.rarity === "legendaire" ? "#c9a227" : "#3a2e1f"}`,
                          borderRadius: 8, padding: 6, textAlign: "left", cursor: "pointer",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 2 }}>
                          <ItemIcon slotId={item.slot} size={18} rarity={item.rarity} />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div style={{ fontSize: 9, fontWeight: 700, color: item.rarity === "legendaire" ? "#c9a227" : "#e8d4a0", lineHeight: 1.1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {item.name}
                            </div>
                            <div style={{ fontSize: 8, opacity: 0.5 }}>Niv. {item.itemLevel}</div>
                          </div>
                        </div>
                        <div style={{ fontSize: 9, opacity: 0.7 }}>
                          <strong style={{ color: used >= item.forgemagieCap ? "#d6334a" : "#8aa86b" }}>{used}/{item.forgemagieCap}</strong>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* FORGE PANEL */}
              {selected && (
                <div style={{ background: "#241c14", border: "1px solid #5a4a8a", borderRadius: 10, padding: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <ItemIcon slotId={selected.slot} size={36} rarity={selected.rarity} />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: selected.rarity === "legendaire" ? "#c9a227" : "#e8d4a0" }}>{selected.name}</div>
                      <div style={{ fontSize: 11, opacity: 0.6 }}>Niveau {selected.itemLevel} · Plafond de Forgemagie : {selected.forgemagieCap} points</div>
                    </div>
                  </div>

                  <div style={{ height: 8, background: "#100c08", borderRadius: 4, overflow: "hidden", border: "1px solid #3a2e1f", marginBottom: 12 }}>
                    <div style={{ height: "100%", width: `${Math.min(100, (usedOnSelected / selected.forgemagieCap) * 100)}%`, background: "linear-gradient(90deg, #5a4a8a, #9a8af0)", transition: "width 0.2s ease" }} />
                  </div>

                  <ItemStatsList stats={selected.stats} forgemagieStats={selected.forgemagieStats} />

                  <div style={{ fontSize: 11, opacity: 0.6, margin: "10px 0 6px" }}>
                    {usedOnSelected >= selected.forgemagieCap ? "Plafond atteint — cet objet ne peut plus être forgé." : "Choisis une Rune à appliquer :"}
                  </div>

                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {STAT_KEYS.map(k => {
                      const canApply = runes[k] > 0 && usedOnSelected < selected.forgemagieCap;
                      return (
                        <button
                          key={k}
                          onClick={() => applyForgemagie(selected, k)}
                          disabled={!canApply}
                          style={{
                            ...btnStyle(canApply ? "#5a4a8a" : "#2a2218"),
                            color: canApply ? "#e8d4a0" : "#5a4a30",
                            cursor: canApply ? "pointer" : "not-allowed",
                            fontSize: 11, padding: "6px 10px",
                            display: "flex", alignItems: "center", gap: 5,
                          }}
                        >
                          <StatIcon statKey={k} size={13} color={canApply ? "#e8d4a0" : "#5a4a30"} />
                          +1 {STAT_LABELS[k]} ({runes[k]})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {activeTab === "dungeon" && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 12, opacity: 0.6, marginBottom: 10 }}>
              Les boss ne se rencontrent que dans cet onglet. Affronte-les dès que ton niveau est suffisant ; une fois vaincus, refais-les en boucle pour farmer leur butin spécial.
              {inDungeon && <span style={{ color: "#c9a227" }}> Donjon en cours : {inDungeon.name}.</span>}
            </div>

            {inDungeon && (
              <button onClick={exitDungeon} style={{ ...btnStyle("#6b2e2e"), marginBottom: 12 }}>
                <X size={13} style={{ marginRight: 4, verticalAlign: -2 }} /> Quitter le donjon
              </button>
            )}

            {bossBlocked && (
              <div style={{ background: "#3a2a1f", border: "1px solid #8a5b2e", borderRadius: 8, padding: 10, marginBottom: 12, fontSize: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span>Bloqué sur <strong>{gatingBoss.name}</strong> ? Tu peux te réincarner pour obtenir un bonus permanent et retenter.</span>
                <button onClick={() => setShowReincarnationModal(true)} style={{ ...btnStyle("#6b2e8a"), fontSize: 11, padding: "5px 10px" }}>
                  Se réincarner
                </button>
              </div>
            )}

            {BOSSES.map(boss => {
              const defeated = defeatedBossIds.includes(boss.id);
              const levelOk = level >= boss.atLevel;
              const isGating = gatingBoss?.id === boss.id;
              const isCurrent = inDungeon?.id === boss.id;
              return (
                <div key={boss.id} style={{
                  background: "#241c14",
                  border: `1px solid ${isCurrent ? "#c9a227" : isGating ? "#8a5b2e" : levelOk ? "#5a8a6f" : "#3a2e1f"}`,
                  borderRadius: 10, padding: 12, marginBottom: 8,
                  display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10,
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: 8, flexShrink: 0,
                      background: "#1a1410", border: "1px solid #3a2e1f",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}>
                      <MonsterSprite shape={boss.shape} color={boss.color} size={34} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{boss.name}</div>
                      <div style={{ fontSize: 11, opacity: 0.6 }}>
                        Niveau {boss.atLevel} {!levelOk && <span style={{ color: "#d6334a" }}>(niveau insuffisant)</span>}
                        {!defeated && levelOk && <span style={{ color: "#e8a23f" }}> · jamais vaincu</span>}
                        {defeated && <span style={{ color: "#8aa86b" }}> · déjà vaincu</span>}
                        {isGating && <span style={{ color: "#e8a23f" }}> · bloque ta progression</span>}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => levelOk && enterDungeon(boss)}
                    disabled={!levelOk}
                    style={{
                      ...btnStyle(isCurrent ? "#c9a227" : levelOk ? "#3a6b4f" : "#2a2218"),
                      color: levelOk ? (isCurrent ? "#1a1410" : "#e8d4a0") : "#5a4a30",
                      cursor: levelOk ? "pointer" : "not-allowed",
                    }}
                  >
                    {isCurrent ? "En cours" : levelOk ? "Entrer" : <Lock size={12} />}
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "prestige" && (
          <div style={{ marginBottom: 14 }}>
            {/* REINCARNATION SECTION */}
            <div style={{ background: "#241c14", border: "1px solid #6b4a8a", borderRadius: 10, padding: 14, marginBottom: 16 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <RotateCcw size={18} color="#b88af0" />
                <span style={{ fontWeight: 700, fontSize: 15, color: "#b88af0" }}>Réincarnation</span>
              </div>
              <p style={{ fontSize: 12, opacity: 0.7, marginBottom: 10 }}>
                Un boss de donjon trop difficile ? Tu peux te réincarner à tout moment : ton niveau revient à 1, mais tu gagnes un bonus permanent de points de caractéristique (basé sur le niveau atteint), qui reste tant que tu n'as pas fait le vrai Prestige. Ton équipement et ton inventaire sont conservés.
              </p>
              <div style={{ display: "flex", gap: 16, marginBottom: 12, fontSize: 12 }}>
                <div><span style={{ opacity: 0.6 }}>Réincarnations : </span><strong style={{ color: "#c9a227" }}>{reincarnations}</strong></div>
                <div><span style={{ opacity: 0.6 }}>Points bonus cumulés : </span><strong style={{ color: "#c9a227" }}>+{reincarnationBonusPoints}</strong></div>
                <div><span style={{ opacity: 0.6 }}>Bonus si tu te réincarnes maintenant : </span><strong style={{ color: "#8aa86b" }}>+{Math.max(1, Math.floor(level / 10))}</strong></div>
              </div>
              <button
                onClick={() => setShowReincarnationModal(true)}
                disabled={level < 10}
                style={{
                  ...btnStyle(level >= 10 ? "#6b2e8a" : "#2a2218"),
                  color: level >= 10 ? "#e8d4a0" : "#5a4a30",
                  cursor: level >= 10 ? "pointer" : "not-allowed",
                }}
              >
                {level < 10 ? "Atteins le niveau 10 pour pouvoir te réincarner" : "Se réincarner"}
              </button>
            </div>

            {/* PRESTIGE SECTION */}
            <div style={{ background: "#241c14", border: "1px solid #6b2e8a", borderRadius: 10, padding: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                <Sparkles size={18} color="#c9a227" />
                <span style={{ fontWeight: 700, fontSize: 15, color: "#c9a227" }}>Prestige</span>
              </div>
              <p style={{ fontSize: 12, opacity: 0.7, marginBottom: 10 }}>
                Réservé au niveau {MAX_LEVEL}. Ton niveau revient à 1 et tous tes boss vaincus sont remis à zéro (à refaire en donjon), mais tu gagnes des bonus permanents et définitifs qui ne disparaissent jamais :
              </p>
              <ul style={{ fontSize: 12, lineHeight: 1.7, marginBottom: 12, paddingLeft: 18 }}>
                <li>+25% dégâts permanents</li>
                <li>+12% vitesse d'attaque</li>
                <li>+20% gain d'expérience</li>
              </ul>
              <div style={{ fontSize: 12, marginBottom: 12 }}>
                <span style={{ opacity: 0.6 }}>Niveau actuel : </span>
                <strong style={{ color: level >= MAX_LEVEL ? "#8aa86b" : "#e8d4a0" }}>{level} / {MAX_LEVEL}</strong>
                {prestige.count > 0 && <span style={{ marginLeft: 12, opacity: 0.6 }}>Prestige actuel : <strong style={{ color: "#c9a227" }}>{prestige.count}</strong></span>}
              </div>
              <button
                onClick={() => canPrestige && setShowPrestigeModal(true)}
                disabled={!canPrestige}
                style={{
                  ...btnStyle(canPrestige ? "#6b2e8a" : "#2a2218"),
                  color: canPrestige ? "#e8d4a0" : "#5a4a30",
                  cursor: canPrestige ? "pointer" : "not-allowed",
                }}
              >
                {canPrestige ? "Passer Prestige" : `Atteins le niveau ${MAX_LEVEL} pour débloquer le Prestige`}
              </button>
            </div>
          </div>
        )}

        <div style={{ marginTop: 16, fontSize: 11, opacity: 0.4, textAlign: "center" }}>
          Classe Iop · 7 zones (Incarnam → Sidimote) · Niveau max {MAX_LEVEL} · {BOSSES.length} boss en donjon · Réincarnation &amp; Prestige illimités
        </div>
      </div>


      {/* PRESTIGE MODAL */}
      {showPrestigeModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#241c14", border: "2px solid #6b2e8a", borderRadius: 12, padding: 24, maxWidth: 380, textAlign: "center" }}>
            <Sparkles size={32} color="#b88af0" style={{ marginBottom: 8 }} />
            <h2 style={{ color: "#b88af0", fontFamily: "Georgia, serif" }}>Passer Prestige {prestige.count + 1} ?</h2>
            <p style={{ fontSize: 13, opacity: 0.8, marginBottom: 14 }}>
              Ton niveau reviendra à 1, mais tu gagneras des bonus permanents :
            </p>
            <ul style={{ textAlign: "left", fontSize: 13, lineHeight: 1.6, marginBottom: 18 }}>
              <li>+25% dégâts permanents</li>
              <li>+12% vitesse d'attaque</li>
              <li>+20% gain d'expérience</li>
            </ul>
            <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 14 }}>
              Ton équipement, ton inventaire et tes points de caractéristiques alloués sont conservés.
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              <button onClick={() => setShowPrestigeModal(false)} style={btnStyle("#4a3a28")}>Annuler</button>
              <button onClick={doPrestige} style={btnStyle("#6b2e8a")}><RotateCcw size={13} style={{ marginRight: 4, verticalAlign: -2 }} />Confirmer le Prestige</button>
            </div>
          </div>
        </div>
      )}
      {/* REINCARNATION MODAL */}
      {showReincarnationModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 }}>
          <div style={{ background: "#241c14", border: "2px solid #6b2e8a", borderRadius: 12, padding: 24, maxWidth: 380, textAlign: "center" }}>
            <RotateCcw size={32} color="#b88af0" style={{ marginBottom: 8 }} />
            <h2 style={{ color: "#b88af0", fontFamily: "Georgia, serif" }}>Se réincarner ?</h2>
            <p style={{ fontSize: 13, opacity: 0.8, marginBottom: 14 }}>
              Ton niveau reviendra à 1. En échange, tu gagnes un bonus permanent de points de caractéristique, basé sur le niveau que tu viens d'atteindre :
            </p>
            <div style={{ background: "#1a1410", border: "1px solid #3a2e1f", borderRadius: 8, padding: 12, marginBottom: 14 }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#c9a227" }}>+{Math.max(1, Math.floor(level / 10))}</div>
              <div style={{ fontSize: 11, opacity: 0.6 }}>point{Math.max(1, Math.floor(level / 10)) > 1 ? "s" : ""} de caractéristique bonus</div>
            </div>
            <div style={{ fontSize: 11, opacity: 0.6, marginBottom: 14, textAlign: "left" }}>
              <div>• Ton équipement et ton inventaire sont conservés.</div>
              <div>• Ce bonus reste tant que tu n'as pas atteint le Prestige (niveau 200).</div>
              <div>• Déjà {reincarnations} réincarnation{reincarnations > 1 ? "s" : ""} (+{reincarnationBonusPoints} point{reincarnationBonusPoints > 1 ? "s" : ""} cumulés).</div>
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
              <button onClick={() => setShowReincarnationModal(false)} style={btnStyle("#4a3a28")}>Annuler</button>
              <button onClick={() => { reincarnate(); setShowReincarnationModal(false); }} style={btnStyle("#6b2e8a")}>
                <RotateCcw size={13} style={{ marginRight: 4, verticalAlign: -2 }} />Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ItemStatsList({ stats, forgemagieStats }) {
  return (
    <div style={{ fontSize: 10, lineHeight: 1.5, opacity: 0.75 }}>
      {Object.entries(stats).map(([k, v]) => {
        const forged = forgemagieStats?.[k] || 0;
        return (
          <div key={k}>
            +{v} {STAT_LABELS[k]}
            {forged > 0 && <span style={{ color: "#9a8af0" }}> (+{forged} forgé)</span>}
          </div>
        );
      })}
      {Object.entries(forgemagieStats || {})
        .filter(([k]) => !(k in stats))
        .map(([k, v]) => (
          <div key={k} style={{ color: "#9a8af0" }}>+{v} {STAT_LABELS[k]} (forgé)</div>
        ))}
    </div>
  );
}

function StatBox({ icon, label, value }) {
  return (
    <div style={{ background: "#241c14", border: "1px solid #3a2e1f", borderRadius: 8, padding: "8px 6px", textAlign: "center" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 2 }}>{icon}</div>
      <div style={{ fontWeight: 700 }}>{value}</div>
      <div style={{ opacity: 0.5, fontSize: 10 }}>{label}</div>
    </div>
  );
}

function btnStyle(bg) {
  return {
    background: bg,
    border: "1px solid rgba(255,255,255,0.15)",
    borderRadius: 8,
    padding: "8px 14px",
    color: "#e8d4a0",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  };
}

function logColor(type) {
  switch (type) {
    case "levelup": return "#c9a227";
    case "kill": return "#8aa86b";
    case "boss-kill": return "#c9a227";
    case "boss": return "#d6334a";
    case "death": return "#d6334a";
    case "prestige": return "#b88af0";
    case "loot": return "#8aa86b";
    case "legendary": return "#c9a227";
    case "rune": return "#9a8af0";
    case "zone": return "#5fa8d6";
    default: return "#a8967a";
  }
}

