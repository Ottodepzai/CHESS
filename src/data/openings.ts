import type { OpeningBookId } from '../types/chess';

export interface OpeningEntry {
  eco: string;
  name: string;
  moves: string[];
  styles: OpeningBookId[];
  whiteWinPct: number;
  drawPct: number;
  blackWinPct: number;
}

export const OPENING_BOOK: OpeningEntry[] = [
  {
    eco: 'C50',
    name: 'Italian Game: Giuoco Piano',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4'],
    styles: ['grandmaster', 'fischer', 'gambit'],
    whiteWinPct: 39,
    drawPct: 33,
    blackWinPct: 28,
  },
  {
    eco: 'C51',
    name: 'Italian Game: Evans Gambit',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5'],
    styles: ['tal', 'gambit'],
    whiteWinPct: 43,
    drawPct: 24,
    blackWinPct: 33,
  },
  {
    eco: 'C65',
    name: 'Ruy Lopez: Berlin Defense',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6', 'O-O', 'Nxe4', 'd4', 'Nd6'],
    styles: ['grandmaster', 'karpov'],
    whiteWinPct: 34,
    drawPct: 44,
    blackWinPct: 22,
  },
  {
    eco: 'C84',
    name: 'Ruy Lopez: Closed Morphy Defense',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O'],
    styles: ['grandmaster', 'fischer', 'karpov'],
    whiteWinPct: 38,
    drawPct: 38,
    blackWinPct: 24,
  },
  {
    eco: 'C68',
    name: 'Ruy Lopez: Exchange Variation (Fischer)',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O'],
    styles: ['fischer'],
    whiteWinPct: 40,
    drawPct: 36,
    blackWinPct: 24,
  },
  {
    eco: 'C30',
    name: "King's Gambit",
    moves: ['e4', 'e5', 'f4', 'exf4', 'Nf3', 'g5', 'h4'],
    styles: ['tal', 'gambit', 'fischer'],
    whiteWinPct: 44,
    drawPct: 19,
    blackWinPct: 37,
  },
  {
    eco: 'C21',
    name: 'Danish Gambit',
    moves: ['e4', 'e5', 'd4', 'exd4', 'c3', 'dxc3', 'Bc4', 'cxb2', 'Bxb2'],
    styles: ['gambit', 'tal'],
    whiteWinPct: 46,
    drawPct: 16,
    blackWinPct: 38,
  },
  {
    eco: 'B90',
    name: 'Sicilian Defense: Najdorf Variation',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Bg5', 'e6', 'f4'],
    styles: ['grandmaster', 'fischer', 'tal'],
    whiteWinPct: 37,
    drawPct: 31,
    blackWinPct: 32,
  },
  {
    eco: 'B70',
    name: 'Sicilian Defense: Dragon Variation',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6', 'Be3', 'Bg7', 'f3', 'O-O', 'Qd2'],
    styles: ['tal', 'fischer', 'gambit'],
    whiteWinPct: 41,
    drawPct: 25,
    blackWinPct: 34,
  },
  {
    eco: 'B33',
    name: 'Sicilian Defense: Sveshnikov Variation',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'e5', 'Ndb5', 'd6'],
    styles: ['grandmaster', 'tal'],
    whiteWinPct: 36,
    drawPct: 37,
    blackWinPct: 27,
  },
  {
    eco: 'B12',
    name: 'Caro-Kann Defense: Advance Variation',
    moves: ['e4', 'c6', 'd4', 'd5', 'e5', 'Bf5', 'Nf3', 'e6'],
    styles: ['karpov', 'grandmaster'],
    whiteWinPct: 37,
    drawPct: 35,
    blackWinPct: 28,
  },
  {
    eco: 'B18',
    name: 'Caro-Kann Defense: Classical (Karpov)',
    moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4', 'Nxe4', 'Bf5', 'Ng3', 'Bg6', 'h4', 'h6'],
    styles: ['karpov', 'grandmaster'],
    whiteWinPct: 36,
    drawPct: 40,
    blackWinPct: 24,
  },
  {
    eco: 'C11',
    name: 'French Defense: Classical / Steinitz',
    moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6', 'e5', 'Nfd7', 'f4', 'c5', 'Nf3'],
    styles: ['grandmaster', 'tal'],
    whiteWinPct: 39,
    drawPct: 31,
    blackWinPct: 30,
  },
  {
    eco: 'B01',
    name: 'Scandinavian Defense',
    moves: ['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qa5', 'd4', 'Nf6'],
    styles: ['gambit', 'grandmaster'],
    whiteWinPct: 41,
    drawPct: 29,
    blackWinPct: 30,
  },
  {
    eco: 'D37',
    name: "Queen's Gambit Declined",
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'Be7', 'Bf4', 'O-O'],
    styles: ['grandmaster', 'karpov', 'fischer'],
    whiteWinPct: 38,
    drawPct: 41,
    blackWinPct: 21,
  },
  {
    eco: 'D10',
    name: 'Slav Defense',
    moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5'],
    styles: ['grandmaster', 'karpov'],
    whiteWinPct: 37,
    drawPct: 40,
    blackWinPct: 23,
  },
  {
    eco: 'D02',
    name: 'London System',
    moves: ['d4', 'd5', 'Bf4', 'Nf6', 'e3', 'c5', 'c3', 'Nc6', 'Nd2'],
    styles: ['grandmaster', 'karpov'],
    whiteWinPct: 39,
    drawPct: 34,
    blackWinPct: 27,
  },
  {
    eco: 'D08',
    name: 'Albin Countergambit',
    moves: ['d4', 'd5', 'c4', 'e5', 'dxe5', 'd4', 'Nf3', 'Nc6'],
    styles: ['gambit', 'tal'],
    whiteWinPct: 43,
    drawPct: 22,
    blackWinPct: 35,
  },
  {
    eco: 'E60',
    name: "King's Indian Defense: Classical",
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6', 'Nf3', 'O-O', 'Be2', 'e5'],
    styles: ['fischer', 'tal', 'grandmaster'],
    whiteWinPct: 40,
    drawPct: 28,
    blackWinPct: 32,
  },
  {
    eco: 'E20',
    name: 'Nimzo-Indian Defense',
    moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4', 'e3', 'O-O', 'Bd3', 'd5'],
    styles: ['karpov', 'grandmaster', 'fischer'],
    whiteWinPct: 35,
    drawPct: 41,
    blackWinPct: 24,
  },
  {
    eco: 'D85',
    name: 'Grünfeld Defense: Exchange Variation',
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5', 'cxd5', 'Nxd5', 'e4', 'Nxc3', 'bxc3', 'Bg7'],
    styles: ['fischer', 'grandmaster'],
    whiteWinPct: 37,
    drawPct: 37,
    blackWinPct: 26,
  },
  {
    eco: 'A57',
    name: 'Benko Gambit',
    moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5', 'cxb5', 'a6', 'bxa6'],
    styles: ['tal', 'gambit'],
    whiteWinPct: 40,
    drawPct: 28,
    blackWinPct: 32,
  },
  {
    eco: 'A20',
    name: 'English Opening: Reversed Sicilian',
    moves: ['c4', 'e5', 'Nc3', 'Nf6', 'Nf3', 'Nc6', 'g3', 'Bb4'],
    styles: ['grandmaster', 'karpov', 'fischer'],
    whiteWinPct: 38,
    drawPct: 36,
    blackWinPct: 26,
  },
];

export const BOOK_STYLE_LABELS: Record<OpeningBookId, string> = {
  grandmaster: 'Grandmaster Mainline (komodo.bin style)',
  fischer: 'Bobby Fischer Classical (fischer.bin style)',
  tal: 'Mikhail Tal Attacking (tal.bin style)',
  karpov: 'Anatoly Karpov Positional (karpov.bin style)',
  gambit: 'Sharp Gambits & Traps (gambit.bin style)',
};

function cleanSan(san: string): string {
  return san.replace(/[+#?!]/g, '');
}

export function detectOpening(sanHistory: string[]): { eco: string; name: string; isExactBookPly: boolean } {
  if (sanHistory.length === 0) {
    return { eco: 'A00', name: 'Thế cờ xuất phát (Starting Position)', isExactBookPly: true };
  }

  let bestMatch: OpeningEntry | null = null;
  let bestDepth = 0;
  let exactBook = false;

  for (const entry of OPENING_BOOK) {
    let matched = 0;
    for (let i = 0; i < Math.min(sanHistory.length, entry.moves.length); i++) {
      if (cleanSan(sanHistory[i]) === cleanSan(entry.moves[i])) {
        matched++;
      } else {
        break;
      }
    }

    if (matched === sanHistory.length && sanHistory.length <= entry.moves.length) {
      exactBook = true;
    }

    if (matched >= 2 && matched > bestDepth) {
      bestDepth = matched;
      bestMatch = entry;
    }
  }

  if (!bestMatch) {
    if (sanHistory.length === 1) {
      const first = cleanSan(sanHistory[0]);
      if (first === 'e4') return { eco: 'B00', name: "King's Pawn Opening (1.e4)", isExactBookPly: true };
      if (first === 'd4') return { eco: 'D00', name: "Queen's Pawn Opening (1.d4)", isExactBookPly: true };
      if (first === 'c4') return { eco: 'A10', name: 'English Opening (1.c4)', isExactBookPly: true };
      if (first === 'Nf3') return { eco: 'A04', name: 'Réti Opening (1.Nf3)', isExactBookPly: true };
    }
    return { eco: 'A00', name: 'Uncommon / Custom Opening', isExactBookPly: false };
  }

  return {
    eco: bestMatch.eco,
    name: bestMatch.name,
    isExactBookPly: exactBook,
  };
}

export interface BookContinuation {
  san: string;
  eco: string;
  openingName: string;
  whiteWinPct: number;
  drawPct: number;
  blackWinPct: number;
  preferred: boolean;
}

export function getBookContinuations(
  sanHistory: string[],
  style: OpeningBookId
): BookContinuation[] {
  const ply = sanHistory.length;
  const map = new Map<string, BookContinuation>();

  for (const entry of OPENING_BOOK) {
    if (entry.moves.length <= ply) continue;
    let prefixMatches = true;
    for (let i = 0; i < ply; i++) {
      if (cleanSan(sanHistory[i]) !== cleanSan(entry.moves[i])) {
        prefixMatches = false;
        break;
      }
    }
    if (!prefixMatches) continue;

    const nextSan = entry.moves[ply];
    const preferred = entry.styles.includes(style);
    const existing = map.get(nextSan);
    if (!existing || (preferred && !existing.preferred)) {
      map.set(nextSan, {
        san: nextSan,
        eco: entry.eco,
        openingName: entry.name,
        whiteWinPct: entry.whiteWinPct,
        drawPct: entry.drawPct,
        blackWinPct: entry.blackWinPct,
        preferred,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => Number(b.preferred) - Number(a.preferred));
}

export interface ClassicGamePreset {
  id: string;
  title: string;
  subtitle: string;
  white: string;
  black: string;
  pgn: string;
}

export const CLASSIC_GAME_PRESETS: ClassicGamePreset[] = [
  {
    id: 'opera-game-1858',
    title: 'Paul Morphy vs Công tước Brunswick (1858)',
    subtitle: 'The Opera Game — Đòn thí Xe & Hậu kinh điển (17 nước)',
    white: 'Paul Morphy',
    black: 'Duke Karl / Count Isouard',
    pgn: `[Event "Paris Opera"]
[Site "Paris FRA"]
[Date "1858.11.02"]
[White "Paul Morphy"]
[Black "Duke Karl / Count Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7
8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8
13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
  },
  {
    id: 'fischer-byrne-1956',
    title: 'Donald Byrne vs Bobby Fischer (1956)',
    subtitle: 'Ván cờ Thế kỷ — Fischer 13 tuổi thí Hậu tuyệt mỹ',
    white: 'Donald Byrne',
    black: 'Bobby Fischer',
    pgn: `[Event "Rosenwald Memorial"]
[Site "New York, NY USA"]
[Date "1956.10.17"]
[White "Donald Byrne"]
[Black "Bobby Fischer"]
[Result "0-1"]

1. Nf3 Nf6 2. c4 g6 3. Nc3 Bg7 4. d4 O-O 5. Bf4 d5 6. Qb3 dxc4 7. Qxc4 c6
8. e4 Nbd7 9. Rd1 Nb6 10. Qc5 Bg4 11. Bg5 Na4 12. Qa3 Nxc3 13. bxc3 Nxe4
14. Bxe7 Qb6 15. Bc4 Nxc3 16. Bc5 Rfe8+ 17. Kf1 Be6 18. Bxb6 Bxc4+ 19. Kg1 Ne2+
20. Kf1 Nxd4+ 21. Kg1 Ne2+ 22. Kf1 Nc3+ 23. Kg1 axb6 24. Qb4 Ra4 25. Qxb6 Nxd1
26. h3 Rxa2 27. Kh2 Nxf2 28. Re1 Rxe1 29. Qd8+ Bf8 30. Nxe1 Bd5 31. Nf3 Ne4
32. Qb8 b5 33. h4 h5 34. Ne5 Kg7 35. Kg1 Bc5+ 36. Kf1 Ng3+ 37. Ke1 Bb4+
38. Kd1 Bb3+ 39. Kc1 Ne2+ 40. Kb1 Nc3+ 41. Kc1 Rc2# 0-1`,
  },
  {
    id: 'kasparov-topalov-1999',
    title: 'Garry Kasparov vs Veselin Topalov (1999)',
    subtitle: "Kasparov's Immortal — Chuỗi thí 2 Xe săn Vua dọc bàn cờ",
    white: 'Garry Kasparov',
    black: 'Veselin Topalov',
    pgn: `[Event "Hoogovens"]
[Site "Wijk aan Zee NED"]
[Date "1999.01.20"]
[White "Garry Kasparov"]
[Black "Veselin Topalov"]
[Result "1-0"]

1. e4 d6 2. d4 Nf6 3. Nc3 g6 4. Be3 Bg7 5. Qd2 c6 6. f3 b5 7. Nge2 Nbd7
8. Bh6 Bxh6 9. Qxh6 Bb7 10. a3 e5 11. O-O-O Qe7 12. Kb1 a6 13. Nc1 O-O-O
14. Nb3 exd4 15. Rxd4 c5 16. Rd1 Nb6 17. g3 Kb8 18. Na5 Ba8 19. Bh3 d5
20. Qf4+ Ka7 21. Rhe1 d4 22. Nd5 Nbxd5 23. exd5 Qd6 24. Rxd4 cxd4 25. Re7+ Kb6
26. Qxd4+ Kxa5 27. b4+ Ka4 28. Qc3 Qxd5 29. Ra7 Bb7 30. Rxb7 Qc4
31. Qxf6 Kxa3 32. Qxa6+ Kxb4 33. c3+ Kxc3 34. Qa1+ Kd2 35. Qb2+ Kd1
36. Bf1 Rd2 37. Rd7 Rxd7 38. Bxc4 bxc4 39. Qxh8 Rd3 40. Qa8 c3 41. Qa4+ Ke1
42. f4 f5 43. Kc1 Rd2 44. Qa7 1-0`,
  },
];
