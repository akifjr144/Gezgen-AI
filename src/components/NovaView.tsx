import React, { useEffect, useState } from 'react';
import { BookOpen, FileText, Volume2, Sparkles, Trash2, Lock } from 'lucide-react';
import { extractPdfText } from '../lib/api.ts';
import type {
  AuthSession,
  FlashCard,
  LibraryItem,
  PlanQuota,
  QuizQuestion,
  StudentState,
} from '../types/app.ts';
import { FlashcardDeck, QuizEngine } from './QuizEngine.tsx';

type StudyMode = 'konu' | 'ornek' | 'test' | 'kart' | 'bulmaca' | 'sor';

interface NovaViewProps {
  student: StudentState;
  session: AuthSession | null;
  planQuota: PlanQuota;
  preselectedTopic: string;
  isOffline: boolean;
  onClearPreselected: () => void;
  onOpenAuth: () => void;
  onOpenShop: () => void;
  onAskAiText: (prompt: string) => Promise<string>;
  onAskAiJson: <T>(prompt: string, schema?: Record<string, unknown>) => Promise<T>;
  onSaveLibrary: (item: LibraryItem) => void;
  onRemoveLibrary: (index: number) => void;
  onIncrementPdfCount: () => void;
  onAddXp: (amount: number) => void;
  onRecordQuizResult: (
    topicKey: string | null,
    res: {
      score: number;
      totalAnswered: number;
      totalQuestions: number;
      xpEarned: number;
      passed: boolean;
      perfect: boolean;
      bonusTriggered: boolean;
    }
  ) => void;
  onAddWrongQuestion: (q: QuizQuestion) => void;
  onCompleteCards: (knownCount: number) => void;
}

function FormattedProse({ text }: { text: string }) {
  const lines = text.split('\n');
  const renderInlineBold = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-100">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  };

  return (
    <div className="space-y-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} className="h-1" />;
        const headingMatch = line.match(/^#{1,4}\s+(.*)$/);
        if (headingMatch) {
          return (
            <h4 key={i} className="pt-2 text-base font-bold text-slate-900 dark:text-slate-100">
              {headingMatch[1]}
            </h4>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <p key={i} className="pl-3">
              • {renderInlineBold(line.slice(2))}
            </p>
          );
        }
        return <p key={i}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
}

const MODE_LABELS: { id: StudyMode; label: string }[] = [
  { id: 'konu', label: '📖 Konu Anlat' },
  { id: 'ornek', label: '✏️ Örnekler' },
  { id: 'test', label: '📝 Test (5 Soru)' },
  { id: 'kart', label: '🃏 Bilgi Kartları' },
  { id: 'bulmaca', label: '🧩 Bulmaca' },
  { id: 'sor', label: '💬 Soru Sor' },
];

export function NovaView({
  student,
  session,
  planQuota,
  preselectedTopic,
  isOffline,
  onClearPreselected,
  onOpenAuth,
  onOpenShop,
  onAskAiText,
  onAskAiJson,
  onSaveLibrary,
  onRemoveLibrary,
  onIncrementPdfCount,
  onAddXp,
  onRecordQuizResult,
  onAddWrongQuestion,
  onCompleteCards,
}: NovaViewProps) {
  const [topicInput, setTopicInput] = useState(preselectedTopic);
  const [mode, setMode] = useState<StudyMode>('konu');
  const [pdfText, setPdfText] = useState('');
  const [pdfName, setPdfName] = useState('');
  const [pdfStatus, setPdfStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [textOutput, setTextOutput] = useState('');
  const [quizOutput, setQuizOutput] = useState<{ questions: QuizQuestion[]; key: string | null } | null>(null);
  const [cardsOutput, setCardsOutput] = useState<FlashCard[] | null>(null);

  useEffect(() => {
    if (preselectedTopic) {
      setTopicInput(preselectedTopic);
      onClearPreselected();
    }
  }, [preselectedTopic, onClearPreselected]);

  const handlePdfChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPdfStatus('PDF okunuyor...');
    try {
      const res = await extractPdfText(file);
      setPdfText(res.text);
      setPdfName(file.name);
      setPdfStatus(`${file.name} hazır (${res.pages} sayfa)`);
    } catch (err) {
      setPdfText('');
      setPdfName('');
      setPdfStatus(err instanceof Error ? err.message : 'PDF okunamadı.');
    }
  };

  const speakText = (raw: string) => {
    if (!('speechSynthesis' in window)) return;
    const synth = window.speechSynthesis;
    if (synth.speaking) {
      synth.cancel();
      return;
    }
    const clean = raw.replace(/[*#•]/g, '');
    const chunks = clean.match(/[^.!?\n]{1,180}[.!?\n]?/g) || [];
    chunks.forEach((chunk) => {
      if (!chunk.trim()) return;
      const utter = new SpeechSynthesisUtterance(chunk);
      utter.lang = 'tr-TR';
      synth.speak(utter);
    });
  };

  const runStudy = async (overrideMode?: StudyMode) => {
    const activeMode = overrideMode || mode;
    const cleanTopic = topicInput.trim();
    if (!cleanTopic && !pdfText) {
      setError('Bir konu başlığı yaz veya PDF yükle.');
      return;
    }
    if (!session) {
      onOpenAuth();
      return;
    }

    setLoading(true);
    setError('');
    setTextOutput('');
    setQuizOutput(null);
    setCardsOutput(null);

    const sourceBlock = pdfText
      ? `Şu ders metnini kaynak al${cleanTopic ? ` ve "${cleanTopic}" kısmına odaklan` : ''}:\n"""${pdfText}"""\n`
      : '';
    const subjectTopic = cleanTopic || 'PDF içeriği';

    try {
      if (activeMode === 'test') {
        const prompt =
          sourceBlock +
          `"${subjectTopic}" konusundan 5 çoktan seçmeli soru üret. Biçim: [{"q":"soru","o":["A","B","C","D"],"a":0,"e":"kısa açıklama"}]`;
        const qs = await onAskAiJson<QuizQuestion[]>(prompt, {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              q: { type: 'string' },
              o: { type: 'array', items: { type: 'string' } },
              a: { type: 'integer' },
              e: { type: 'string' },
            },
            required: ['q', 'o', 'a', 'e'],
          },
        });
        onSaveLibrary({ t: 'quiz', title: subjectTopic, d: qs });
        setQuizOutput({ questions: qs, key: cleanTopic || null });
      } else if (activeMode === 'kart') {
        const prompt =
          sourceBlock +
          `"${subjectTopic}" konusundan 8 bilgi kartı üret. Biçim: [{"o":"terim veya soru","a":"kısa cevap veya tanım"}]`;
        const cs = await onAskAiJson<FlashCard[]>(prompt, {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              o: { type: 'string' },
              a: { type: 'string' },
            },
            required: ['o', 'a'],
          },
        });
        onSaveLibrary({ t: 'cards', title: subjectTopic, d: cs });
        setCardsOutput(cs);
      } else {
        const modePrompts: Record<Exclude<StudyMode, 'test' | 'kart'>, string> = {
          konu: `"${subjectTopic}" konusunu sade, adım adım anlat. 2 örnek ver, sonda 3 maddelik özet yaz.`,
          ornek: `"${subjectTopic}" konusunda kolaydan zora 5 çözümlü örnek hazırla, adım adım çöz.`,
          bulmaca: `"${subjectTopic}" konusundan eğlenceli bir bulmaca hazırla: 8 ipucu (harf sayısıyla), cevap anahtarı en altta.`,
          sor: `Öğrenci şunu soruyor, sade ve adım adım cevapla: "${subjectTopic}"`,
        };
        const out = await onAskAiText(sourceBlock + modePrompts[activeMode]);
        setTextOutput(out);
        onSaveLibrary({ t: 'text', title: subjectTopic, d: out });
        if (pdfText) onIncrementPdfCount();
        onAddXp(10);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nova yanıt üretemedi.');
    } finally {
      setLoading(false);
    }
  };

  const runFollowUp = async (instruction: string) => {
    if (!textOutput) return;
    setLoading(true);
    setError('');
    try {
      const out = await onAskAiText(`Önceki açıklaman:\n"""${textOutput}"""\n${instruction}`);
      setTextOutput(out);
      onAddXp(5);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Takip sorusu işlenemedi.');
    } finally {
      setLoading(false);
    }
  };

  const openLibraryItem = (item: LibraryItem) => {
    setError('');
    setTextOutput('');
    setQuizOutput(null);
    setCardsOutput(null);
    if (item.t === 'text') setTextOutput(item.d as string);
    else if (item.t === 'quiz') setQuizOutput({ questions: item.d as QuizQuestion[], key: null });
    else setCardsOutput(item.d as FlashCard[]);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                Nova Çalışma Asistanı
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {!session
                  ? 'Yapay zeka desteği için giriş yapmalısın'
                  : planQuota.premium
                    ? 'Premium aktif · Sınırsız mesaj hakkı'
                    : `Bugün kalan ücretsiz mesaj: ${planQuota.left ?? 15}`}
              </p>
            </div>
            {session && !planQuota.premium && (
              <button
                type="button"
                onClick={onOpenShop}
                className="text-xs font-semibold text-sky-600 hover:underline dark:text-sky-400"
              >
                Sınırsız yap
              </button>
            )}
          </div>

          {!session && (
            <div className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-sm text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/40 dark:text-sky-200">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0" />
                <span>Nova ile çalışmak için hesabına giriş yap.</span>
              </div>
              <button
                type="button"
                onClick={onOpenAuth}
                className="shrink-0 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
              >
                Giriş Yap
              </button>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label
                htmlFor="nova-pdf"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                <FileText className="h-3.5 w-3.5" />
                PDF Ders Notu Yükle (isteğe bağlı)
              </label>
              <input
                id="nova-pdf"
                type="file"
                accept="application/pdf"
                onChange={handlePdfChange}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-slate-200 file:px-3 file:py-1 file:text-xs file:font-semibold file:text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:file:bg-slate-700 dark:file:text-slate-100"
              />
              {pdfStatus && (
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{pdfStatus}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="nova-topic"
                className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Konu veya Sorun
              </label>
              <input
                id="nova-topic"
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="Örn. Hücre bölünmesi (PDF yüklediysen boş bırakabilirsin)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Çalışma Biçimi
              </span>
              <div className="flex flex-wrap gap-2">
                {MODE_LABELS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      mode === m.id
                        ? 'bg-slate-900 text-white dark:bg-sky-600'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={loading || isOffline}
              onClick={() => runStudy()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? 'Nova Hazırlıyor...' : 'Çalışmayı Başlat'}
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        )}

        {textOutput && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <FormattedProse text={textOutput} />
            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={() => speakText(textOutput)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Dinle
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  runFollowUp(
                    'Az önceki açıklamayı çok daha basit, kısa cümlelerle ve günlük hayattan benzetmelerle yeniden anlat.'
                  )
                }
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Daha Basit Anlat
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  runFollowUp('Aynı konuda önceki örneklerden farklı 2 yeni çözümlü örnek ver.')
                }
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Başka Örnek
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setMode('test');
                  runStudy('test');
                }}
                className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
              >
                Test Çöz
              </button>
            </div>
          </div>
        )}

        {quizOutput && (
          <QuizEngine
            questions={quizOutput.questions}
            topicKey={quizOutput.key}
            isOffline={isOffline}
            onAnswerWrong={onAddWrongQuestion}
            onComplete={(res) => onRecordQuizResult(quizOutput.key, res)}
          />
        )}

        {cardsOutput && <FlashcardDeck cards={cardsOutput} onComplete={onCompleteCards} />}
      </div>

      {/* Offline Study Library */}
      <div className="lg:col-span-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-slate-100">
              <BookOpen className="h-4 w-4 text-sky-600" />
              Kütüphanem
            </h3>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {student.lib.length} kayıt
            </span>
          </div>

          {student.lib.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Ürettiğin konu anlatımları, testler ve bilgi kartları burada saklanır. İnternet
              olmadan da tekrar çalışabilirsin.
            </p>
          ) : (
            <div className="space-y-2">
              {student.lib.map((item, idx) => (
                <div
                  key={`${item.title}-${idx}`}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-800 dark:bg-slate-800/60"
                >
                  <span className="pl-1 text-base">
                    {item.t === 'text' ? '📖' : item.t === 'quiz' ? '📝' : '🃏'}
                  </span>
                  <button
                    type="button"
                    onClick={() => openLibraryItem(item)}
                    className="flex-1 truncate text-left text-xs font-medium text-slate-800 hover:text-sky-600 dark:text-slate-200"
                  >
                    {item.title}
                  </button>
                  <button
                    type="button"
                    aria-label="Kütüphaneden sil"
                    onClick={() => onRemoveLibrary(idx)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-rose-600 dark:hover:bg-slate-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
