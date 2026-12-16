import React, { useEffect, useState } from 'react';
import { Trophy, UserPlus, Swords } from 'lucide-react';
import { getTopicsForGrade } from '../data/curriculum.ts';
import { apiRequest } from '../lib/api.ts';
import type { AuthSession, QuizQuestion, StudentState } from '../types/app.ts';
import { QuizEngine } from './QuizEngine.tsx';
import { AvatarBadge } from './AvatarBadge.tsx';

interface FriendsViewProps {
  student: StudentState;
  session: AuthSession | null;
  onOpenAuth: () => void;
  onAskAiJson: <T>(prompt: string) => Promise<T>;
  onAddXp: (n: number) => void;
  onFriendAdded: (friendId: string) => void;
}

interface LeaderboardRow {
  id: string;
  name: string;
  avatar: string;
  xp: number;
  me: boolean;
}

interface DuelRoom {
  code: string;
  hostUserId: string;
  hostName: string;
  guestUserId?: string;
  guestName?: string;
  questions?: QuizQuestion[];
  hostScore?: number;
  guestScore?: number;
  status: 'waiting' | 'playing' | 'finished';
}

export function FriendsView({
  student,
  session,
  onOpenAuth,
  onAskAiJson,
  onAddXp,
  onFriendAdded,
}: FriendsViewProps) {
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [myCode, setMyCode] = useState(session?.friendCode || '');
  const [friendInput, setFriendInput] = useState('');
  const [friendMsg, setFriendMsg] = useState('');

  const [duelCodeInput, setDuelCodeInput] = useState('');
  const [duelRoom, setDuelRoom] = useState<DuelRoom | null>(null);
  const [duelMsg, setDuelMsg] = useState('');
  const [duelPlaying, setDuelPlaying] = useState(false);

  const loadLeaderboard = async () => {
    if (!session?.token) return;
    try {
      const res = await apiRequest<{ code: string; rows: LeaderboardRow[] }>('/api/friends', {
        token: session.token,
      });
      setRows(res.rows);
      setMyCode(res.code);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadLeaderboard();
  }, [session?.token]);

  // Poll active duel room until finished
  useEffect(() => {
    if (!duelRoom || !session?.token || duelRoom.status === 'finished') return;
    const id = window.setInterval(async () => {
      try {
        const updated = await apiRequest<DuelRoom>(`/api/duels/${duelRoom.code}`, {
          token: session.token,
        });
        setDuelRoom(updated);

        // If host sees guest joined and questions not yet generated
        if (
          updated.hostUserId === session.userId &&
          updated.guestUserId &&
          !updated.questions
        ) {
          setDuelMsg(`${updated.guestName || 'Rakip'} odaya katıldı! Sorular hazırlanıyor...`);
          const topics = getTopicsForGrade(student.grade);
          const pick = topics[Math.floor(Math.random() * topics.length)];
          const qs = await onAskAiJson<QuizQuestion[]>(
            `"${pick.k}" konusundan 5 çoktan seçmeli soru üret. Biçim: [{"q":"soru","o":["A","B","C","D"],"a":0,"e":"açıklama"}]`
          );
          const savedRoom = await apiRequest<DuelRoom>(`/api/duels/${updated.code}/questions`, {
            token: session.token,
            body: { questions: qs },
          });
          setDuelRoom(savedRoom);
          setDuelPlaying(true);
        } else if (updated.questions && !duelPlaying) {
          setDuelPlaying(true);
          setDuelMsg('Düello başladı!');
        }
      } catch {
        // ignore transient poll error
      }
    }, 2200);
    return () => window.clearInterval(id);
  }, [duelRoom, session?.token, session?.userId, duelPlaying, student.grade, onAskAiJson]);

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.token) {
      onOpenAuth();
      return;
    }
    const clean = friendInput.trim().toUpperCase();
    if (!clean) return;
    setFriendMsg('');
    try {
      const res = await apiRequest<{ friend: { id: string; name: string } }>('/api/friends/add', {
        token: session.token,
        body: { code: clean },
      });
      onFriendAdded(res.friend.id);
      setFriendInput('');
      setFriendMsg(`${res.friend.name} arkadaş listene eklendi.`);
      await loadLeaderboard();
    } catch (err) {
      setFriendMsg(err instanceof Error ? err.message : 'Arkadaş eklenemedi.');
    }
  };

  const handleCreateDuel = async () => {
    if (!session?.token) {
      onOpenAuth();
      return;
    }
    try {
      const room = await apiRequest<DuelRoom>('/api/duels/create', {
        token: session.token,
        body: {},
      });
      setDuelRoom(room);
      setDuelPlaying(false);
      setDuelMsg(`Düello kodun: ${room.code}. Arkadaşının bu kodla katılmasını bekle.`);
    } catch (err) {
      setDuelMsg(err instanceof Error ? err.message : 'Düello odası kurulamadı.');
    }
  };

  const handleJoinDuel = async () => {
    if (!session?.token) {
      onOpenAuth();
      return;
    }
    const code = duelCodeInput.trim().toUpperCase();
    if (code.length < 4) return;
    try {
      const room = await apiRequest<DuelRoom>('/api/duels/join', {
        token: session.token,
        body: { code },
      });
      setDuelRoom(room);
      setDuelPlaying(Boolean(room.questions));
      setDuelMsg('Odaya bağlandın! Sorular bekleniyor...');
    } catch (err) {
      setDuelMsg(err instanceof Error ? err.message : 'Odaya katılınamadı.');
    }
  };

  if (!session) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 text-4xl">👥</div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Arkadaşlar ve Canlı Düello
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Haftalık sıralamada arkadaşlarınla yarışmak ve canlı düellolara katılmak için giriş yap.
        </p>
        <button
          type="button"
          onClick={onOpenAuth}
          className="mt-5 rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
        >
          Giriş Yap
        </button>
      </div>
    );
  }

  const isHost = duelRoom?.hostUserId === session.userId;
  const myScore = isHost ? duelRoom?.hostScore : duelRoom?.guestScore;
  const oppScore = isHost ? duelRoom?.guestScore : duelRoom?.hostScore;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <Trophy className="h-5 w-5 text-amber-500" />
            Haftalık Sıralama
          </h2>

          <div className="space-y-2">
            {rows.map((u, idx) => (
              <div
                key={u.id}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 ${
                  u.me
                    ? 'border border-sky-200 bg-sky-50/70 dark:border-sky-900/50 dark:bg-sky-950/30'
                    : 'bg-slate-50 dark:bg-slate-800/50'
                }`}
              >
                <span className="w-6 text-center font-mono text-sm font-bold">
                  {['🥇', '🥈', '🥉'][idx] || idx + 1}
                </span>
                {u.me ? (
                  <AvatarBadge avatar={student.avatar} frameId={student.eq.fr} size="xs" />
                ) : (
                  <span className="text-xl">{u.avatar}</span>
                )}
                <span className="flex-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                  {u.name}
                  {u.me ? ' (sen)' : ''}
                </span>
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {u.xp} XP
                </span>
              </div>
            ))}
          </div>

          {rows.length < 2 && (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Henüz arkadaş eklemedin. Kodunu paylaşarak arkadaşlarını davet edebilirsin.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-slate-100">
            <UserPlus className="h-4 w-4 text-sky-600" />
            Arkadaş Ekle
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Senin kodun:{' '}
            <span className="font-mono text-base font-bold tracking-widest text-slate-900 dark:text-slate-100">
              {myCode}
            </span>
          </p>
          <form onSubmit={handleAddFriend} className="mt-3 flex gap-2">
            <input
              type="text"
              value={friendInput}
              onChange={(e) => setFriendInput(e.target.value)}
              placeholder="Arkadaş kodu (örn. A3F91C)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm uppercase outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Ekle
            </button>
          </form>
          {friendMsg && (
            <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-400">
              {friendMsg}
            </p>
          )}
        </div>
      </div>

      {/* Live Duel */}
      <div className="lg:col-span-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
            <Swords className="h-5 w-5 text-indigo-600" />
            Canlı Düello
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Arkadaşınla aynı anda 5 soruyu çöz. Kazanana +30 XP!
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCreateDuel}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-sky-600"
            >
              Düello Kur
            </button>
            <input
              type="text"
              maxLength={4}
              value={duelCodeInput}
              onChange={(e) => setDuelCodeInput(e.target.value)}
              placeholder="Kod"
              className="w-24 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center font-mono text-sm uppercase dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={handleJoinDuel}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
            >
              Katıl
            </button>
          </div>

          {duelMsg && (
            <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {duelMsg}
            </p>
          )}

          {duelRoom?.questions && duelPlaying && myScore === undefined && (
            <div className="mt-4">
              <QuizEngine
                questions={duelRoom.questions}
                topicKey="Canlı Düello"
                onComplete={async (res) => {
                  const updated = await apiRequest<DuelRoom>(`/api/duels/${duelRoom.code}/score`, {
                    token: session.token,
                    body: { score: res.score },
                  });
                  setDuelRoom(updated);
                }}
              />
            </div>
          )}

          {duelRoom && duelRoom.status === 'finished' && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <div className="text-base font-bold text-slate-900 dark:text-slate-100">
                {(myScore || 0) > (oppScore || 0)
                  ? '🏆 Düelloyu Kazandın! (+30 XP)'
                  : myScore === oppScore
                    ? '🤝 Berabere Bitti!'
                    : '💪 Rövanşta Başarılar!'}
              </div>
              <div className="mt-1 font-mono text-sm text-slate-700 dark:text-slate-300 tabular-nums">
                Sen: {myScore} · Rakip: {oppScore}
              </div>
              {(myScore || 0) > (oppScore || 0) && (
                <button
                  type="button"
                  onClick={() => {
                    onAddXp(30);
                    setDuelRoom(null);
                    setDuelPlaying(false);
                  }}
                  className="mt-3 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white"
                >
                  +30 XP Ödülünü Al
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
