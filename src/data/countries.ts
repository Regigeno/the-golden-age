import { Archetype, Ruler } from '../sim/types';

export interface CountryDef {
  id: string;
  name: string;
  color: string;
  archetype: Archetype;
  ruler: Ruler;
  /** undefined: a generic heir is generated. null: no heir at all. */
  heir?: Ruler | null;
  aggression: number;
  isolationist?: boolean;
  blurb: string;
}

const ruler = (name: string, title: string, age: number, martial: number, diplomacy: number, intrigue: number, traits: string[]): Ruler => ({
  name,
  title,
  age,
  martial,
  diplomacy,
  intrigue,
  traits,
});

export const BLUE_SUN = ruler('Blue Sun', 'Chosen Heir', 28, 5, 8, 3, ['Virtuous', 'Steady']);
export const RED_SUN = ruler('Red Sun', 'Usurper', 30, 8, 3, 8, ['Jealous', 'Ruthless']);
export const GRAY_SUN = ruler('Gray Sun', 'Last of the Three Suns', 27, 3, 2, 2, ['Afflicted']);
export const SHELL_WARLORD = ruler('The Young Warlord', 'Successor of Lakitu', 26, 8, 2, 5, ['Ruthless', 'Proud']);
export const TREX_WARLORD = ruler('The T-Rex Warlord', 'Scarred Brute', 30, 9, 1, 2, ['Feral']);

export const COUNTRY_DEFS: Record<string, CountryDef> = {
  funky: {
    id: 'funky',
    name: 'Funky Empire',
    color: '#3f74d9',
    archetype: 'plastic',
    ruler: ruler('Captain America', 'Knockoff Founder', 54, 6, 8, 4, ['Lawgiver', 'Steady']),
    heir: BLUE_SUN,
    aggression: 0.25,
    blurb: 'The first empire the world ever saw, founded by a knockoff with an off-centre star who prizes endurance above swagger.',
  },
  shell: {
    id: 'shell',
    name: 'Shell Empire',
    color: '#2f9e58',
    archetype: 'shell',
    ruler: ruler('Lakitu', 'Cloud Overseer', 52, 7, 7, 6, ['Watchful', 'Disciplined']),
    heir: SHELL_WARLORD,
    aggression: 0.3,
    blurb: 'Compact, armored and slow to trust. From his cloud, Lakitu can see clean across the rug.',
  },
  car: {
    id: 'car',
    name: 'Car Empire',
    color: '#e2b72f',
    archetype: 'car',
    ruler: ruler('Big Car', 'F1 Sovereign', 40, 8, 6, 3, ['Steady', 'Proud']),
    aggression: 0.35,
    blurb: 'Die-cast metal rolling in tight formation. Big Car need only idle at the head of the column.',
  },
  mario: {
    id: 'mario',
    name: 'Mario Empire',
    color: '#e0572b',
    archetype: 'plastic',
    ruler: ruler('Mario', 'The Quiet Assassin', 38, 8, 3, 9, ['Ruthless', 'Patient']),
    heir: null,
    aggression: 0.7,
    blurb: 'Opportunists and hardened survivors who admire the sheer coldness of what Mario did in 1988.',
  },
  junk: {
    id: 'junk',
    name: 'Junk Cars',
    color: '#8d97a6',
    archetype: 'junk',
    ruler: ruler('Cracked Grille', 'Spokesman of the Castoffs', 44, 6, 2, 8, ['Patient', 'Ruthless']),
    aggression: 0,
    isolationist: true,
    blurb: 'Rusted tin bodies discarded on the high shelf before anyone laid claim to the First Lands. They wait.',
  },
  mushroom: {
    id: 'mushroom',
    name: 'Mushroom Remnant',
    color: '#d98fb0',
    archetype: 'plastic',
    ruler: ruler('The Orphaned Steward', 'Keeper of the Ashes', 47, 2, 6, 3, ['Pacifist']),
    aggression: 0,
    blurb: 'Citizens of a burned kingdom, hiding beneath the school desk and whispering one name.',
  },
  sneaker: {
    id: 'sneaker',
    name: 'Sneaker-Heel Villages',
    color: '#9d7fd1',
    archetype: 'plastic',
    ruler: ruler('The Lace Elder', 'Headman of the Heels', 50, 3, 6, 3, ['Pacifist']),
    aggression: 0,
    blurb: 'Fragile hamlets inside worn sneakers, paying tribute or praying not to be noticed.',
  },
  hamper: {
    id: 'hamper',
    name: 'Hamper Refuge',
    color: '#c9a37c',
    archetype: 'plastic',
    ruler: ruler('The Wicker Warden', 'Keeper of the Refuge', 45, 4, 5, 4, ['Watchful']),
    aggression: 0,
    blurb: 'A hidden refuge behind the laundry hamper.',
  },
  bandit: {
    id: 'bandit',
    name: 'Bandit Empire',
    color: '#7f8f2c',
    archetype: 'raider',
    ruler: ruler('The Zombie', 'Slack-Jawed Warlord', 35, 8, 1, 4, ['Feral']),
    heir: null,
    aggression: 0.9,
    blurb: 'Legions that loot, burn barricades and hack through every patrol they meet.',
  },
  japanese: {
    id: 'japanese',
    name: 'Japanese Empire',
    color: '#b8205a',
    archetype: 'plastic',
    ruler: ruler('The Bus Driver', 'Commander in Navy', 41, 8, 4, 6, ['Disciplined', 'Ruthless']),
    aggression: 0.8,
    blurb: 'Ordered with rigid precision by a driver whose hands still grip a wheel that is no longer there.',
  },
  angel: {
    id: 'angel',
    name: 'Angel Empire',
    color: '#efe6c4',
    archetype: 'animal',
    ruler: ruler('The Unicorn', 'Gilded Sovereign', 29, 3, 9, 2, ['Beloved', 'Virtuous']),
    heir: null,
    aggression: 0,
    blurb: 'A bright enclave near the window, led by a slender white Unicorn with a gilded horn.',
  },
  farm: {
    id: 'farm',
    name: 'Farm Empire',
    color: '#cc8a3c',
    archetype: 'animal',
    ruler: ruler('The Barn Council', 'Commonwealth of the Herds', 40, 3, 7, 3, ['Pacifist', 'Steady']),
    aggression: 0,
    isolationist: true,
    blurb: 'Cows, horses, sheep and pigs governing themselves behind white plastic fences. They will not move a hoof.',
  },
  plush: {
    id: 'plush',
    name: 'Plush Empire',
    color: '#e58bb6',
    archetype: 'plush',
    ruler: ruler('The Cotton Marshal', 'Stitched Sovereign', 36, 7, 6, 5, ['Patient', 'Steady']),
    aggression: 0.5,
    blurb: 'Legions of stitched cloth and matted fur that absorb blows without cracking.',
  },
  kaiju: {
    id: 'kaiju',
    name: 'Kaiju Empire',
    color: '#7d4ec9',
    archetype: 'kaiju',
    ruler: ruler('The Ridged Tyrant', 'Heavy-Tailed Giant', 39, 9, 2, 4, ['Ruthless', 'Proud']),
    aggression: 0.6,
    blurb: 'Towering vinyl giants whose footsteps shake the loose floorboards.',
  },
  prosthetic: {
    id: 'prosthetic',
    name: 'Prosthetic Empire',
    color: '#2a9d8f',
    archetype: 'prosthetic',
    ruler: ruler('The Borrowed Socket', 'Voice of the Remnants', 45, 6, 2, 8, ['Patient', 'Watchful']),
    aggression: 0.55,
    blurb: 'Snapped-off arms, spare heads and loose joints, walking again on borrowed sockets.',
  },
  tylonian: {
    id: 'tylonian',
    name: 'Tylonian Republic',
    color: '#3ba3e3',
    archetype: 'plastic',
    ruler: ruler('Purrate', 'Prime Minister', 33, 5, 9, 7, ['Beloved', 'Lawgiver']),
    aggression: 0.15,
    blurb: 'A rare hope: an intelligent, widely loved prime minister in a world that remembers too many betrayals.',
  },
  monster: {
    id: 'monster',
    name: 'Monster Empire',
    color: '#8b5a2b',
    archetype: 'raider',
    ruler: ruler('Tazmania', 'Howling Oppressor', 37, 8, 2, 5, ['Tyrant', 'Feral']),
    aggression: 0.75,
    blurb: 'Crushed beneath the howling, relentless oppression of Tazmania.',
  },
  nickelodeon: {
    id: 'nickelodeon',
    name: 'Nickelodeon Empire',
    color: '#f59e0b',
    archetype: 'shell',
    ruler: ruler('Ninja Turtle', 'Merciless Autocrat', 34, 7, 3, 7, ['Slaver', 'Ruthless']),
    aggression: 0.65,
    blurb: 'A sprawling economy that runs openly on slavery.',
  },
  spider: {
    id: 'spider',
    name: 'Spider Empire',
    color: '#b3202a',
    archetype: 'plastic',
    ruler: ruler('Spiderman', 'Suffocating Overlord', 31, 7, 3, 8, ['Tyrant', 'Watchful']),
    aggression: 0.65,
    blurb: 'Locked under suffocating, extreme oppression.',
  },
  nuks: {
    id: 'nuks',
    name: 'Tsardom of Nuks',
    color: '#d9482b',
    archetype: 'kaiju',
    ruler: ruler('Charmeleon', 'Tsar of Nuks', 30, 8, 2, 6, ['Tyrant', 'Ruthless']),
    aggression: 0.7,
    blurb: 'Rule by terror, a painted flame throwing long, cruel shadows across the wood.',
  },
  alaskan: {
    id: 'alaskan',
    name: 'Alaskan Empire',
    color: '#a5d8ec',
    archetype: 'plush',
    ruler: ruler('Super Teddy', 'Indifferent Bear', 42, 3, 4, 1, ['Indifferent']),
    aggression: 0.1,
    blurb: 'One of the largest empires in the history of the bedroom, ruled by a bear who scarcely grasps his own borders.',
  },
  minecraft: {
    id: 'minecraft',
    name: 'Minecraft United',
    color: '#5cb85c',
    archetype: 'plastic',
    ruler: ruler('Creeper', 'Silent Arbiter', 30, 6, 6, 5, ['Silent', 'Steady']),
    aggression: 0,
    blurb: 'Neat, angular and deliberately apart. It keeps its edges sharp and its treaties simple.',
  },
};
