import { GUESSES_EN } from './data/guesses-en.js';

const COLS = 5; // word length; kept local to avoid a circular import with board.js

// Valid guesses: real 5-letter English words (stored upper case).
const WORDS = `
about above abuse actor acute admit adopt adult after again agent agree ahead alarm album alert alike alive allow alone along alter among anger angle angry apart apple apply arena argue arise armor array aside asset audio avoid award aware badly baker bases basic basis beach began begin being below bench birth black blame blank blast blind block blood board boost booth bound brain brand bread break breed brief bring broad broke brown brush build built buyer cable carry catch cause chain chair chart chase cheap check chess chest chief child chose civil claim class clean clear click climb clock close cloud coach coast could count court cover craft crane crash cream crime cross crowd crown curve cycle daily dance dated dealt death debut delay depth doing doubt dozen draft drama drawn dream dress drill drink drive drove dying eager early earth eight elite empty enemy enjoy enter entry equal error event every exact exist extra faith false fault fiber field fifth fifty fight final first fixed flash fleet floor fluid focus force forth forty forum found frame frank fraud fresh front fruit fully funny giant given glass globe going grace grade grand grant grass great green gross group grown guard guess guest guide happy heart heavy hence horse hotel house human ideal image index inner input issue joint judge known label large laser later laugh layer learn lease least leave legal level light limit links lives local logic loose lower lucky lunch lying magic major maker march match maybe mayor meant media metal might minor minus mixed model money month moral motor mount mouse mouth movie music needs never newly night noise north noted novel nurse occur ocean offer often order other ought paint panel paper party peace phase phone photo piece pilot pitch place plain plane plant plate point pound power press price pride prime print prior prize proof proud prove queen quick quiet quite radio raise range rapid ratio reach ready refer right rival river rough round route royal rural scale scene scope score sense serve seven shall shape share sharp sheet shelf shell shift shirt shock shoot short shown sight since sixth sixty sized skill sleep slide small smart smile smoke solid solve sorry sound south space spare speak speed spend spent split spoke sport staff stage stake stand start state steam steel stick still stock stone stood store storm story strip stuck study stuff style sugar suite super sweet table taken taste taxes teach thank their theme there these thick thing think third those three threw throw tight times tired title today topic total touch tough tower track trade train treat trend trial tribe trick tried tries truck truly trust truth twice under undue union unity until upper upset urban usage usual valid value video virus visit vital voice waste watch water wheel where which while white whole whose woman women world worry worse worst worth would wound write wrong wrote yield young youth
`.trim().split(/\s+/).map((w) => w.toUpperCase());

export const WORD_LIST = new Set(WORDS.filter((w) => w.length === COLS));

// English guesses: the common list plus the large guess list. Never use this
// for answers, practice words or hints; those stay on WORD_LIST.
export const GUESS_LIST_EN = new Set([
  ...WORD_LIST,
  ...GUESSES_EN.trim().split(/\s+/).map((w) => w.toUpperCase()).filter((w) => w.length === COLS),
]);

// True only for a string of exactly 5 letters that is in the word list (case-insensitive).
// An alternative list (e.g. the Danish one) can be passed in.
export function isValidWord(word, list = WORD_LIST) {
  if (typeof word !== 'string' || [...word].length !== COLS) return false;
  return list.has(word.toUpperCase());
}
