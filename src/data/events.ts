import { GameEvent, GameState } from '../sim/types';

export function checkStoryEvents(state: GameState): GameEvent | null {
  const { year, month } = state.date;
  const triggered = state.triggeredEvents;
  const player = state.factions[state.playerFactionId];
  if (!player) return null;

  // 1991: Mario's Parley Ambush
  if (
    year === 1991 &&
    month >= 2 &&
    !triggered.includes('mario_parley_1991') &&
    state.factions['mario'] &&
    !state.factions['mario'].isEliminated &&
    state.factions['funky'] &&
    !state.factions['funky'].isEliminated
  ) {
    return {
      id: 'mario_parley_1991',
      title: 'The White Tissue Parley',
      year: 1991,
      subtitle: 'Mario approaches the encyclopedia hall under a flag of truce',
      body: 'Mario stands square on the oak step beneath a folded strip of white tissue, speaking smoothly of dividing the bedroom floor in peace. Yet your scouts notice his eyes measuring the palace sentry rotations.',
      choices: [
        {
          id: 'prepare_ambush',
          label: 'Double the dawn watch & alert allies',
          tooltip: 'War begins with Mario, but Funky & Shell armies gain +35 strength and +10 stability.',
          effect: (s) => {
            const f = s.factions['funky'];
            const m = s.factions['mario'];
            if (f && m) {
              if (!f.atWarWith.includes('mario')) f.atWarWith.push('mario');
              if (!m.atWarWith.includes('funky')) m.atWarWith.push('funky');
              f.stability = Math.min(100, f.stability + 10);
              const funkyArmy = s.armies.find((a) => a.factionId === 'funky');
              if (funkyArmy) funkyArmy.strength += 35;
            }
          },
        },
        {
          id: 'sign_truce',
          label: 'Review the terms overnight',
          tooltip: 'Mario launches a dawn ambush! Funky loses 30 parts, but gains +25 Buttons from trade.',
          effect: (s) => {
            const f = s.factions['funky'];
            const m = s.factions['mario'];
            if (f && m) {
              if (!f.atWarWith.includes('mario')) f.atWarWith.push('mario');
              if (!m.atWarWith.includes('funky')) m.atWarWith.push('funky');
              f.parts = Math.max(0, f.parts - 30);
              f.treasury += 25;
            }
          },
        },
      ],
    };
  }

  // 1992: The Shoebox Commission of Inquiry
  if (
    year === 1992 &&
    month >= 4 &&
    !triggered.includes('shoebox_commission_1992') &&
    state.factions['shell'] &&
    state.factions['car']
  ) {
    return {
      id: 'shoebox_commission_1992',
      title: 'The Shoebox Commission',
      year: 1992,
      subtitle: 'Who started the First Lands War of 1987?',
      body: 'Skirmishes flare again between Shell patrols and Big Car’s outriders along the braided fringe. Delegations gather on an overturned shoebox lid to testify over the bent paperclip border.',
      choices: [
        {
          id: 'close_ledger',
          label: 'Tie the ledger shut — keep the peace',
          tooltip: '+12 Stability and +30 Buttons for your faction; Shells and Cars remain uneasy.',
          effect: (s) => {
            const p = s.factions[s.playerFactionId];
            if (p) {
              p.stability = Math.min(100, p.stability + 12);
              p.treasury += 30;
            }
          },
        },
        {
          id: 'back_cars',
          label: 'Quietly favor the Car Empire',
          tooltip: 'Gain +40 Parts from Car convoys, but stability drops by 6.',
          effect: (s) => {
            const p = s.factions[s.playerFactionId];
            if (p) {
              p.parts += 40;
              p.stability = Math.max(10, p.stability - 6);
            }
          },
        },
      ],
    };
  }

  // 1994: Disappearance of the Farm Empire
  if (
    year === 1994 &&
    month >= 10 &&
    !triggered.includes('farm_vanish_1994') &&
    state.factions['farm'] &&
    !state.factions['farm'].isEliminated
  ) {
    return {
      id: 'farm_vanish_1994',
      title: 'The Vanishing of the Farm Empire',
      year: 1994,
      subtitle: 'An empty rectangular indentation beside the closet door',
      body: 'There was no flash of light, no smoke, no snapping plastic. One evening the cows, sheep, and horses stood calmly inside their white fences. By morning, not a single rail remained — only a neat rectangle pressed into the wool.',
      choices: [
        {
          id: 'mark_forbidden',
          label: 'Post watchers and leave the empty square',
          tooltip: 'The Farm Empire vanishes from the map; its provinces become unclaimed. +8 Science.',
          effect: (s) => {
            const farm = s.factions['farm'];
            if (farm) {
              farm.isEliminated = true;
              for (const prov of Object.values(s.provinces)) {
                if (prov.ownerId === 'farm') {
                  prov.ownerId = null;
                  prov.isCapital = false;
                }
              }
              s.armies = s.armies.filter((a) => a.factionId !== 'farm');
            }
            const p = s.factions[s.playerFactionId];
            if (p) p.science += 8;
          },
        },
      ],
    };
  }

  // 1995+: Death of Captain America & The Three Suns
  if (
    year >= 1995 &&
    !triggered.includes('three_suns_1995') &&
    state.factions['funky'] &&
    !state.factions['funky'].isEliminated &&
    state.factions['funky'].ruler.name === 'Captain America'
  ) {
    return {
      id: 'three_suns_1995',
      title: 'The Three Suns Succession',
      year,
      subtitle: 'Sun-baked polymer finally gives way',
      body: 'Captain America lies upon a folded square of faded flannel, naming the virtuous Blue Sun his heir. Yet in the shadows of the stacked encyclopedias, jealous Red Sun sharpens his ambition while unstable Gray Sun whispers to the ceiling stars.',
      choices: [
        {
          id: 'crown_blue',
          label: 'Protect Blue Sun’s lawful succession',
          tooltip: 'Blue Sun takes the throne (Virtuous, Steady). +15 Stability, -25 Buttons for palace guards.',
          effect: (s) => {
            const f = s.factions['funky'];
            if (f) {
              f.ruler = {
                id: 'blue_sun',
                name: 'Blue Sun',
                title: 'Virtuous Emperor',
                age: 28,
                maxAge: 62,
                traits: ['Virtuous', 'Lawgiver'],
                martial: 7,
                diplomacy: 9,
                intrigue: 6,
                science: 8,
                heirName: 'Gray Sun',
              };
              f.treasury = Math.max(0, f.treasury - 25);
              f.stability = Math.min(100, f.stability + 15);
            }
          },
        },
        {
          id: 'red_sun_coup',
          label: 'Red Sun seizes the crown in secret',
          tooltip: 'Red Sun rules (Ruthless). +50 Parts, +1 Nuke if Nuclear tech unlocked, -18 Stability.',
          effect: (s) => {
            const f = s.factions['funky'];
            if (f) {
              f.ruler = {
                id: 'red_sun',
                name: 'Red Sun',
                title: 'Iron Usurper',
                age: 30,
                maxAge: 50,
                traits: ['Ruthless', 'Paranoid'],
                martial: 9,
                diplomacy: 4,
                intrigue: 9,
                science: 7,
                heirName: 'Gray Sun',
              };
              f.parts += 50;
              if (f.unlockedTechs.includes('nuclear_fission')) f.nukes += 1;
              f.stability = Math.max(15, f.stability - 18);
            }
          },
        },
      ],
    };
  }

  return null;
}
