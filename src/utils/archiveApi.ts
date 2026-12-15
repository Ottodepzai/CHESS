import type { ArchiveGameItem } from '../types/chess';

interface ChessComArchiveList {
  archives?: string[];
}

interface ChessComGame {
  url?: string;
  pgn?: string;
  time_control?: string;
  end_time?: number;
  white?: { username?: string; rating?: number; result?: string };
  black?: { username?: string; rating?: number; result?: string };
}

export async function fetchPublicCompletedGames(
  platform: 'chess.com' | 'lichess',
  username: string,
  maxGames = 10
): Promise<ArchiveGameItem[]> {
  const cleanUser = username.trim();
  if (!cleanUser) {
    throw new Error('Vui lòng nhập username để tải lịch sử ván đấu đã kết thúc.');
  }

  if (platform === 'chess.com') {
    const archivesRes = await fetch(
      `https://api.chess.com/pub/player/${encodeURIComponent(cleanUser.toLowerCase())}/games/archives`
    );
    if (!archivesRes.ok) {
      throw new Error(`Không tìm thấy người chơi "${cleanUser}" trên Chess.com (HTTP ${archivesRes.status}).`);
    }
    const archivesData = (await archivesRes.json()) as ChessComArchiveList;
    const archives = archivesData.archives ?? [];
    if (archives.length === 0) {
      return [];
    }

    const latestArchiveUrl = archives[archives.length - 1];
    const gamesRes = await fetch(latestArchiveUrl);
    if (!gamesRes.ok) {
      throw new Error('Không thể tải danh sách ván đấu tháng gần nhất từ Chess.com.');
    }
    const gamesData = (await gamesRes.json()) as { games?: ChessComGame[] };
    const games = (gamesData.games ?? []).filter((g) => Boolean(g.pgn)).reverse().slice(0, maxGames);

    return games.map((g, idx) => {
      const resultMatch = g.pgn?.match(/\[Result\s+"([^"]+)"\]/);
      const dateStr = g.end_time
        ? new Date(g.end_time * 1000).toLocaleDateString('vi-VN')
        : 'Gần đây';
      return {
        id: g.url ?? `chesscom-${idx}`,
        platform: 'chess.com',
        white: g.white?.username ?? 'White',
        black: g.black?.username ?? 'Black',
        whiteRating: g.white?.rating,
        blackRating: g.black?.rating,
        result: resultMatch?.[1] ?? '*',
        date: dateStr,
        timeControl: g.time_control ?? 'Standard',
        pgn: g.pgn ?? '',
      };
    });
  }

  // Lichess Public NDJSON / PGN API for completed games
  const lichessRes = await fetch(
    `https://lichess.org/api/games/user/${encodeURIComponent(cleanUser)}?max=${maxGames}&pgnInJson=true&clocks=false&evals=false`,
    {
      headers: {
        Accept: 'application/x-ndjson',
      },
    }
  );

  if (!lichessRes.ok) {
    throw new Error(`Không tìm thấy người chơi "${cleanUser}" trên Lichess (HTTP ${lichessRes.status}).`);
  }

  const text = await lichessRes.text();
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const obj = JSON.parse(line) as {
      id?: string;
      createdAt?: number;
      speed?: string;
      winner?: 'white' | 'black';
      pgn?: string;
      players?: {
        white?: { user?: { name?: string }; rating?: number };
        black?: { user?: { name?: string }; rating?: number };
      };
    };

    const result =
      obj.winner === 'white' ? '1-0' : obj.winner === 'black' ? '0-1' : '1/2-1/2';

    return {
      id: obj.id ?? `lichess-${idx}`,
      platform: 'lichess',
      white: obj.players?.white?.user?.name ?? 'Anonymous',
      black: obj.players?.black?.user?.name ?? 'Anonymous',
      whiteRating: obj.players?.white?.rating,
      blackRating: obj.players?.black?.rating,
      result,
      date: obj.createdAt
        ? new Date(obj.createdAt).toLocaleDateString('vi-VN')
        : 'Gần đây',
      timeControl: obj.speed ?? 'Standard',
      pgn: obj.pgn ?? '',
    };
  });
}
