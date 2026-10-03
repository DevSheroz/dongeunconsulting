import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { UniversityFlashcard } from '../../types';
import { fetchFlashcards } from '../../lib/flashcards';
import { PageHeader } from '../common/PageHeader';
import { Modal } from '../common/Modal';
import { fetchPassedQuizIds, recordPassedQuizzes } from '../../lib/quizProgress';
import { SalesScriptCategory } from '../../types';
import { ui } from '../layout/admin/adminUi';
import { useFreshIds } from '../../hooks/useFreshIds';
import {
  Award,
  BrainCircuit,
  Building2,
  Check,
  CheckCircle2,
  FileCheck,
  Lightbulb,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  XCircle,
} from 'lucide-react';

/** Display names for the stored category codes. */
const CATEGORY_LABELS: Record<SalesScriptCategory, string> = {
  NARX_VA_DISCOUNT: 'Narx va chegirmalar',
  TILLAR_VA_VIZA: 'Til va viza',
  'E’TIROZLAR_BILAN_ISH': 'Ota-ona va xavfsizlik',
  UNIVERSITETLAR: 'Ishlash va daromad',
  'BOG‘LANISH_SSENARIYSI': 'Bog‘lanish ssenariysi',
};
const categoryLabel = (c: string) => CATEGORY_LABELS[c as SalesScriptCategory] || c.replace(/_/g, ' ');

/** Mastery ranks, lowest first; `at` is the percentage that unlocks each. */
const RANKS = [
  { at: 0, title: 'Yangi operator' },
  { at: 25, title: 'Boshlang‘ich daraja' },
  { at: 50, title: 'O‘rta daraja' },
  { at: 75, title: 'Tajribali sotuvchi' },
  { at: 90, title: 'Ekspert mutaxassis' },
];
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const label = 'mb-1.5 block text-[13px] font-semibold text-[#0F1B3D]';

const ModalTitle: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
    <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-[#EEF2FC] text-[#1A47B8]">{icon}</span>
    <span className="truncate">{children}</span>
  </span>
);

export const SalesScriptsAndQuizWidget: React.FC = () => {
  const { user } = useAuth();
  const { salesScripts = [], quizQuestions = [], addSalesScript, addQuizQuestion } = useCentralDataContext();

  const isExecutive =
    user?.role === 'BOSH_RAHBAR' ||
    user?.role === 'RAHBAR' ||
    user?.role === 'DIRECTOR' ||
    user?.role === 'ADMIN';

  // Navigation tab state
  const [activeTab, setActiveTab] = useState<'SCRIPTS' | 'UNIVERSITIES' | 'QUIZ'>('SCRIPTS');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScriptCategory, setSelectedScriptCategory] = useState<string>('ALL');

  // Modals state
  const [isAddScriptModalOpen, setIsAddScriptModalOpen] = useState(false);
  const [isAddQuizModalOpen, setIsAddQuizModalOpen] = useState(false);

  // New Script Form State
  const [scriptTitle, setScriptTitle] = useState('');
  const [scriptCategory, setScriptCategory] = useState<SalesScriptCategory>('NARX_VA_DISCOUNT');
  const [scriptObjection, setScriptObjection] = useState('');
  const [scriptAnswer, setScriptAnswer] = useState('');
  const [scriptTips, setScriptTips] = useState('');
  const [scriptPoint1, setScriptPoint1] = useState('');
  const [scriptPoint2, setScriptPoint2] = useState('');
  const [scriptPoint3, setScriptPoint3] = useState('');

  // New Quiz Question Form State
  const [quizQuestionText, setQuizQuestionText] = useState('');
  const [quizModuleType, setQuizModuleType] = useState<'SCRIPT' | 'UNIVERSITY'>('SCRIPT');
  const [quizOptions, setQuizOptions] = useState<string[]>(['', '', '', '']);
  const [quizCorrectIndex, setQuizCorrectIndex] = useState(0);
  const [quizExplanation, setQuizExplanation] = useState('');

  // Passed quizzes and the flashcard deck both live in Postgres now.
  const [passedQuizIds, setPassedQuizIds] = useState<string[]>([]);
  const [flashcards, setFlashcards] = useState<UniversityFlashcard[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchPassedQuizIds(), fetchFlashcards()]).then(([passed, cards]) => {
      if (cancelled) return;
      setPassedQuizIds(passed);
      setFlashcards(cards);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Quiz active state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [lastResult, setLastResult] = useState<{ correct: number; answered: number } | null>(null);

  // Progress: share of all questions this person has ever passed.
  const totalQuestionsCount = quizQuestions.length;
  const passedQuestionsCount = passedQuizIds.filter((id) => quizQuestions.some((q) => q.id === id)).length;
  const progressPercentage =
    totalQuestionsCount > 0 ? Math.min(100, Math.round((passedQuestionsCount / totalQuestionsCount) * 100)) : 0;

  const rankIndex = RANKS.reduce((acc, r, i) => (progressPercentage >= r.at ? i : acc), 0);
  const rank = RANKS[rankIndex];
  const nextRank = RANKS[rankIndex + 1];

  const freshScripts = useFreshIds(salesScripts.map((s) => s.id));
  const freshQuestions = useFreshIds(quizQuestions.map((q) => q.id));

  // Categories in use, so every stored script can be filtered to.
  const scriptCategories = Array.from(new Set(salesScripts.map((s) => s.category)));

  const query = searchQuery.trim().toLowerCase();
  const filteredScripts = salesScripts.filter((s) => {
    const matchesCategory = selectedScriptCategory === 'ALL' || s.category === selectedScriptCategory;
    const matchesSearch =
      s.title.toLowerCase().includes(query) ||
      s.customer_objection.toLowerCase().includes(query) ||
      s.recommended_answer.toLowerCase().includes(query) ||
      (s.tips || '').toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  const handleCreateScript = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scriptTitle.trim() || !scriptObjection.trim() || !scriptAnswer.trim()) {
      alert('Iltimos, skript sarlavhasi, mijoz e’tirozi va javobini kiriting!');
      return;
    }

    const sellingPoints = [scriptPoint1, scriptPoint2, scriptPoint3].filter((p) => p.trim() !== '');

    addSalesScript(
      {
        title: scriptTitle.trim(),
        category: scriptCategory,
        customer_objection: scriptObjection.trim(),
        recommended_answer: scriptAnswer.trim(),
        tips: scriptTips.trim() || 'Professional va muloyim tonda tushuntiring.',
        key_selling_points: sellingPoints.length > 0 ? sellingPoints : ['Kafolatlangan natija va professional xizmat.'],
      },
      user?.full_name
    );

    setScriptTitle('');
    setScriptObjection('');
    setScriptAnswer('');
    setScriptTips('');
    setScriptPoint1('');
    setScriptPoint2('');
    setScriptPoint3('');
    setIsAddScriptModalOpen(false);
  };

  const filledOptions = quizOptions.map((o) => o.trim());

  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    const filled = filledOptions.filter(Boolean);
    if (!quizQuestionText.trim() || filled.length < 2) {
      alert('Iltimos, savol matni va kamida 2 ta variantni kiriting!');
      return;
    }
    if (!filledOptions[quizCorrectIndex]) {
      alert('To‘g‘ri javob sifatida to‘ldirilgan variantni belgilang.');
      return;
    }

    // Only the options actually written are saved. Empty slots used to be
    // filled with "Boshqa variant", which could even be marked correct.
    const options: string[] = [];
    let correct = 0;
    filledOptions.forEach((o, i) => {
      if (!o) return;
      if (i === quizCorrectIndex) correct = options.length;
      options.push(o);
    });

    addQuizQuestion(
      {
        module_type: quizModuleType,
        related_id: `custom_${Date.now()}`,
        question: quizQuestionText.trim(),
        options,
        correct_index: correct,
        explanation: quizExplanation.trim() || 'To‘g‘ri javob muvaffaqiyatli tanlandi.',
      },
      user?.full_name
    );

    setQuizQuestionText('');
    setQuizOptions(['', '', '', '']);
    setQuizCorrectIndex(0);
    setQuizExplanation('');
    setIsAddQuizModalOpen(false);
  };

  const handleOptionSelect = (questionId: string, optionIndex: number) => {
    if (quizSubmitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const answeredCount = quizQuestions.filter((q) => selectedAnswers[q.id] !== undefined).length;

  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (answeredCount === 0) return;
    setQuizSubmitted(true);

    const newlyPassed: string[] = [];
    quizQuestions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correct_index) {
        newlyPassed.push(q.id);
      }
    });

    setLastResult({ correct: newlyPassed.length, answered: answeredCount });
    setPassedQuizIds((prev) => Array.from(new Set([...prev, ...newlyPassed])));
    recordPassedQuizzes(newlyPassed);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setLastResult(null);
  };

  const tabs = [
    { id: 'SCRIPTS' as const, label: 'Skriptlar', count: salesScripts.length, icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'UNIVERSITIES' as const, label: 'Universitetlar', count: flashcards.length, icon: <Building2 className="h-4 w-4" /> },
    { id: 'QUIZ' as const, label: 'Bilim testi', count: quizQuestions.length, icon: <FileCheck className="h-4 w-4" /> },
  ];

  const goToQuiz = (
    <button type="button" onClick={() => setActiveTab('QUIZ')} className={`${ui.secondaryButton} h-10`}>
      <FileCheck className="h-4 w-4" />
      Bilimni tekshirish
    </button>
  );

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<BrainCircuit className="h-4 w-4" />}
        eyebrow="Malaka oshirish"
        title="Sotuv skriptlari va test"
        description="Mijoz e’tirozlariga javoblarni va universitetlarni o‘rganing, keyin testda bilimingizni tekshiring."
        actions={
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-inset ring-white/20">
            <Award className="h-7 w-7 flex-shrink-0 text-amber-300" />
            <div>
              <p className="text-[12px] font-medium text-white/70">Darajangiz</p>
              <p className="text-[15px] font-bold text-white">{rank.title}</p>
            </div>
          </div>
        }
        footer={
          <div className="space-y-4">
            <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-inset ring-white/15">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[14px] font-semibold text-white">
                  <span className="text-[20px] font-extrabold tabular-nums">{progressPercentage}%</span> o‘zlashtirildi
                </p>
                <p className="text-[13px] text-white/75 tabular-nums">
                  {passedQuestionsCount} / {totalQuestionsCount} savol
                  {nextRank ? `, keyingi daraja ${nextRank.at}% da` : ''}
                </p>
              </div>
              <div className="relative mt-3 h-2.5 rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-700 ease-out"
                  style={{ width: `${Math.max(progressPercentage, 2)}%` }}
                />
                {RANKS.slice(1).map((r) => (
                  <span
                    key={r.at}
                    className={`absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-full ${progressPercentage >= r.at ? 'bg-[#1A47B8]/60' : 'bg-white/40'}`}
                    style={{ left: `${r.at}%` }}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <div className="mt-2 hidden justify-between text-[11px] font-medium sm:flex">
                {RANKS.map((r, i) => (
                  <span key={r.at} className={i === rankIndex ? 'text-white' : 'text-white/55'}>
                    {r.title}
                  </span>
                ))}
              </div>
            </div>

            <div role="tablist" aria-label="Bo‘lim" className="flex flex-wrap gap-1.5">
              {tabs.map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-[14px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 ${
                      active ? 'bg-white text-[#1A47B8]' : 'text-white/85 ring-1 ring-inset ring-white/25 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {t.icon}
                    {t.label}
                    <span className={`tabular-nums ${active ? 'text-[#1A47B8]/60' : 'text-white/55'}`}>{t.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        }
      />

      <div key={activeTab} className="de-swap space-y-5">
        {/* ═══ Scripts ═══ */}
        {activeTab === 'SCRIPTS' && (
          <>
            {/* Search and the add button share a row; the categories get their own,
                so a wrapping chip row never knocks the other controls out of line. */}
            <div className="space-y-3">
              <div className="flex gap-2">
                <label className="relative min-w-0 flex-1 sm:max-w-md">
                  <span className="sr-only">Skriptlarni qidirish</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    placeholder="E’tiroz yoki kalit so‘z"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`${ui.input} pl-9`}
                  />
                </label>
                {isExecutive && (
                  <button type="button" onClick={() => setIsAddScriptModalOpen(true)} className={`${ui.primaryButton} ml-auto flex-shrink-0`}>
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">Skript qo‘shish</span>
                    <span className="sm:hidden">Qo‘shish</span>
                  </button>
                )}
              </div>
              <div role="group" aria-label="Toifa" className="flex flex-wrap gap-1.5">
                {['ALL', ...scriptCategories].map((cat) => {
                  const active = selectedScriptCategory === cat;
                  const count = cat === 'ALL' ? salesScripts.length : salesScripts.filter((s) => s.category === cat).length;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedScriptCategory(cat)}
                      className={`inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 active:scale-[0.97] ${
                        active ? 'bg-[#0F1B3D] text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-[#D8E0EF] hover:text-[#0F1B3D] hover:ring-[#1A47B8]'
                      }`}
                    >
                      {cat === 'ALL' ? 'Barchasi' : categoryLabel(cat)}
                      <span className={`tabular-nums ${active ? 'text-white/60' : 'text-slate-400'}`}>{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredScripts.length === 0 ? (
              <div className={`${ui.card} px-6 py-12 text-center text-[14px] text-slate-500`}>
                {salesScripts.length === 0 ? 'Hali skript qo‘shilmagan.' : 'Bu qidiruvga mos skript yo‘q.'}
              </div>
            ) : (
              <div key={selectedScriptCategory} className="de-swap grid grid-cols-1 gap-4 xl:grid-cols-2">
                {filteredScripts.map((script) => (
                  <article key={script.id} className={`${ui.card} flex flex-col p-5 ${freshScripts.has(script.id) ? 'de-enter' : ''}`}>
                    <p className="text-[12px] font-semibold text-[#1A47B8]">{categoryLabel(script.category)}</p>
                    <h3 className="mt-1 text-[16px] font-bold leading-snug">{script.title}</h3>

                    {/* The exchange, as it happens on the phone */}
                    <div className="mt-4 space-y-3">
                      <div className="flex justify-start">
                        <div className="max-w-[88%]">
                          <p className="mb-1 pl-1 text-[12px] font-semibold text-slate-500">Mijoz</p>
                          <p className="rounded-2xl rounded-tl-md bg-[#F1F4FA] px-4 py-3 text-[14px] leading-relaxed text-[#0F1B3D]">
                            “{script.customer_objection}”
                          </p>
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <div className="max-w-[88%]">
                          <p className="mb-1 pr-1 text-right text-[12px] font-semibold text-[#1A47B8]">Siz</p>
                          <p className="rounded-2xl rounded-tr-md bg-[#1A47B8] px-4 py-3 text-[14px] leading-relaxed text-white">
                            {script.recommended_answer}
                          </p>
                        </div>
                      </div>
                    </div>

                    {script.key_selling_points?.length > 0 && (
                      <div className="mt-4">
                        <p className="mb-1.5 text-[13px] font-semibold">Asosiy dalillar</p>
                        <ul className="space-y-1.5">
                          {script.key_selling_points.map((pt, i) => (
                            <li key={i} className="flex items-start gap-2 text-[13px] text-slate-700">
                              <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#1A47B8]" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {script.tips && (
                      <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] leading-relaxed text-amber-900 ring-1 ring-inset ring-amber-600/15">
                        <Lightbulb className="mt-0.5 h-4 w-4 flex-shrink-0 text-amber-600" />
                        <span>{script.tips}</span>
                      </p>
                    )}

                    <div className="mt-auto pt-5">
                      <div className="flex justify-end border-t border-[#EDF1F7] pt-4">{goToQuiz}</div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}

        {/* ═══ Universities ═══ */}
        {activeTab === 'UNIVERSITIES' &&
          (flashcards.length === 0 ? (
            <div className={`${ui.card} px-6 py-12 text-center text-[14px] text-slate-500`}>Universitet kartochkalari hali kiritilmagan.</div>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              {flashcards.map((univ) => (
                <article key={univ.id} className={`${ui.card} flex flex-col p-5`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[16px] font-bold leading-snug">{univ.name}</h3>
                      {univ.city && <p className="text-[13px] text-slate-500">{univ.city}</p>}
                    </div>
                    {univ.visa_type && (
                      <span className="flex-shrink-0 rounded-full bg-[#EEF2FC] px-2.5 py-0.5 text-[12px] font-semibold text-[#1A47B8]">
                        {univ.visa_type}
                      </span>
                    )}
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#F5F7FB] px-3.5 py-3">
                      <dt className="text-[12px] text-slate-500">Kontrakt (yiliga)</dt>
                      <dd className="mt-0.5 text-[15px] font-bold tabular-nums">{univ.tuition_per_year || '-'}</dd>
                    </div>
                    <div className="rounded-xl bg-amber-50 px-3.5 py-3">
                      <dt className="text-[12px] text-amber-700">Grant</dt>
                      <dd className="mt-0.5 text-[15px] font-bold text-amber-900">{univ.grants_info || '-'}</dd>
                    </div>
                  </dl>

                  {univ.top_majors.length > 0 && (
                    <div className="mt-4">
                      <p className="mb-1.5 text-[13px] font-semibold">Mashhur yo‘nalishlar</p>
                      <div className="flex flex-wrap gap-1.5">
                        {univ.top_majors.map((m, i) => (
                          <span key={i} className="rounded-lg bg-[#F1F4FA] px-2 py-1 text-[12px] font-medium text-slate-700">
                            {m}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {univ.key_highlights && <p className="mt-4 text-[14px] leading-relaxed text-slate-600">{univ.key_highlights}</p>}

                  <div className="mt-auto pt-5">
                      <div className="flex justify-end border-t border-[#EDF1F7] pt-4">{goToQuiz}</div>
                    </div>
                </article>
              ))}
            </div>
          ))}

        {/* ═══ Quiz ═══ */}
        {activeTab === 'QUIZ' && (
          <>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[14px] text-slate-600">
                Har bir to‘g‘ri javob darajangizni oshiradi. Topshirilgan savollar belgilanadi.
              </p>
              {isExecutive && (
                <button type="button" onClick={() => setIsAddQuizModalOpen(true)} className={ui.primaryButton}>
                  <Plus className="h-4 w-4" />
                  Savol qo‘shish
                </button>
              )}
            </div>

            {lastResult && (
              <section className={`${ui.card} de-enter flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between`} aria-live="polite">
                <div className="flex items-center gap-4">
                  <span
                    className={`grid h-14 w-14 flex-shrink-0 place-items-center rounded-2xl text-[18px] font-extrabold tabular-nums ${
                      lastResult.correct === lastResult.answered ? 'bg-emerald-50 text-emerald-700' : 'bg-[#EEF2FC] text-[#1A47B8]'
                    }`}
                  >
                    {lastResult.correct}/{lastResult.answered}
                  </span>
                  <div>
                    <p className="text-[16px] font-bold">
                      {lastResult.correct === lastResult.answered
                        ? 'Barchasi to‘g‘ri!'
                        : `${lastResult.correct} ta to‘g‘ri, ${lastResult.answered - lastResult.correct} ta xato`}
                    </p>
                    <p className="text-[14px] text-slate-500">
                      Darajangiz endi {progressPercentage}%: {rank.title}. Pastda har bir savol izohi bilan.
                    </p>
                  </div>
                </div>
                <button type="button" onClick={handleResetQuiz} className={`${ui.secondaryButton} h-10`}>
                  <RotateCcw className="h-4 w-4" />
                  Qayta topshirish
                </button>
              </section>
            )}

            {quizQuestions.length === 0 ? (
              <div className={`${ui.card} px-6 py-12 text-center text-[14px] text-slate-500`}>Hali test savollari yo‘q.</div>
            ) : (
              <form onSubmit={handleQuizSubmit} className="space-y-4">
                {quizQuestions.map((q, qIdx) => {
                  const isPassed = passedQuizIds.includes(q.id);
                  const userSelected = selectedAnswers[q.id];
                  return (
                    <fieldset key={q.id} className={`${ui.card} p-5 ${freshQuestions.has(q.id) ? 'de-enter' : ''}`}>
                      <legend className="sr-only">{qIdx + 1}-savol</legend>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="grid h-7 w-7 flex-shrink-0 place-items-center rounded-lg bg-[#F1F4FA] text-[13px] font-bold tabular-nums text-slate-600">
                            {qIdx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[12px] font-semibold text-slate-500">
                              {q.module_type === 'UNIVERSITY' ? 'Universitetlar' : 'Sotuv skriptlari'}
                            </p>
                            <h4 className="text-[15px] font-semibold leading-snug">{q.question}</h4>
                          </div>
                        </div>
                        {isPassed && (
                          <span className="inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Topshirilgan
                          </span>
                        )}
                      </div>

                      <div role="radiogroup" aria-label={q.question} className="mt-4 grid gap-2 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = userSelected === optIdx;
                          const isCorrect = q.correct_index === optIdx;
                          let tone = 'bg-white ring-[#D8E0EF] hover:ring-[#1A47B8] text-[#0F1B3D]';
                          let letterTone = 'bg-[#F1F4FA] text-slate-600';
                          if (quizSubmitted) {
                            if (isCorrect) {
                              tone = 'bg-emerald-50 ring-emerald-500 text-emerald-950';
                              letterTone = 'bg-emerald-600 text-white';
                            } else if (isSelected) {
                              tone = 'bg-[#FCEEF0] ring-[#B3263A] text-[#7A1626]';
                              letterTone = 'bg-[#B3263A] text-white';
                            } else {
                              tone = 'bg-white ring-[#E3E8F2] text-slate-400';
                            }
                          } else if (isSelected) {
                            tone = 'bg-[#EEF2FC] ring-[#1A47B8] ring-2 text-[#0F1B3D]';
                            letterTone = 'bg-[#1A47B8] text-white';
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              disabled={quizSubmitted}
                              onClick={() => handleOptionSelect(q.id, optIdx)}
                              className={`flex min-h-[3rem] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] ring-1 ring-inset transition-[background-color,box-shadow,color] duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/25 active:scale-[0.99] disabled:cursor-default ${quizSubmitted ? '' : 'cursor-pointer'} ${tone}`}
                            >
                              <span className={`grid h-7 w-7 flex-shrink-0 place-items-center rounded-lg text-[12px] font-bold transition-colors duration-200 ${letterTone}`}>
                                {LETTERS[optIdx] || optIdx + 1}
                              </span>
                              <span className="min-w-0 flex-1">{opt}</span>
                              {quizSubmitted && isCorrect && <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-emerald-600" />}
                              {quizSubmitted && isSelected && !isCorrect && <XCircle className="h-5 w-5 flex-shrink-0 text-[#B3263A]" />}
                            </button>
                          );
                        })}
                      </div>

                      {quizSubmitted && q.explanation && (
                        <p className="de-swap mt-3 flex items-start gap-2 rounded-xl bg-[#F5F7FB] px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-700">
                          <Lightbulb className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#1A47B8]" />
                          <span>{q.explanation}</span>
                        </p>
                      )}
                    </fieldset>
                  );
                })}

                {!quizSubmitted && (
                  <div className={`${ui.card} sticky bottom-4 flex flex-col gap-3 p-4 shadow-[0_8px_24px_rgba(15,27,61,0.12)] sm:flex-row sm:items-center sm:justify-between`}>
                    <p className="text-[14px] text-slate-600 tabular-nums">
                      <span className="font-semibold text-[#0F1B3D]">{answeredCount}</span> / {quizQuestions.length} savolga javob berildi
                    </p>
                    <button type="submit" disabled={answeredCount === 0} className={ui.primaryButton}>
                      <FileCheck className="h-4 w-4" />
                      Natijani tekshirish
                    </button>
                  </div>
                )}
              </form>
            )}
          </>
        )}
      </div>

      {/* New script */}
      <Modal
        isOpen={isAddScriptModalOpen}
        onClose={() => setIsAddScriptModalOpen(false)}
        title={<ModalTitle icon={<MessageSquare className="h-4 w-4" />}>Yangi skript</ModalTitle>}
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateScript} className="font-display space-y-4 text-[#0F1B3D]">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_14rem]">
            <div>
              <label htmlFor="sc-title" className={label}>Mavzu</label>
              <input
                id="sc-title"
                required
                placeholder="Masalan: Shartnoma tuzishga ikkilanmoqda"
                value={scriptTitle}
                onChange={(e) => setScriptTitle(e.target.value)}
                className={ui.input}
              />
            </div>
            <div>
              <label htmlFor="sc-cat" className={label}>Toifa</label>
              <select
                id="sc-cat"
                value={scriptCategory}
                onChange={(e) => setScriptCategory(e.target.value as SalesScriptCategory)}
                className={`${ui.input} cursor-pointer`}
              >
                {(Object.keys(CATEGORY_LABELS) as SalesScriptCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="sc-obj" className={label}>Mijoz nima deydi</label>
            <textarea
              id="sc-obj"
              rows={2}
              required
              placeholder="Masalan: Narxi qimmat ekan, nega arzonroq emas?"
              value={scriptObjection}
              onChange={(e) => setScriptObjection(e.target.value)}
              className={`${ui.input} h-auto py-2.5`}
            />
          </div>

          <div>
            <label htmlFor="sc-ans" className={label}>Siz nima deysiz</label>
            <textarea
              id="sc-ans"
              rows={3}
              required
              placeholder="Xodim mijozga qanday javob berishi kerak"
              value={scriptAnswer}
              onChange={(e) => setScriptAnswer(e.target.value)}
              className={`${ui.input} h-auto py-2.5`}
            />
          </div>

          <div>
            <span className={label}>
              Asosiy dalillar <span className="font-normal text-slate-400">(ixtiyoriy, 3 tagacha)</span>
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                [scriptPoint1, setScriptPoint1],
                [scriptPoint2, setScriptPoint2],
                [scriptPoint3, setScriptPoint3],
              ].map(([value, set], i) => (
                <input
                  key={i}
                  aria-label={`${i + 1}-dalil`}
                  placeholder={`${i + 1}-dalil`}
                  value={value as string}
                  onChange={(e) => (set as (v: string) => void)(e.target.value)}
                  className={ui.input}
                />
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="sc-tip" className={label}>
              Maslahat <span className="font-normal text-slate-400">(ixtiyoriy)</span>
            </label>
            <input
              id="sc-tip"
              placeholder="Masalan: ovozingizni tinch va ishonchli tuting"
              value={scriptTips}
              onChange={(e) => setScriptTips(e.target.value)}
              className={ui.input}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EDF1F7] pt-4">
            <button type="button" onClick={() => setIsAddScriptModalOpen(false)} className={`${ui.secondaryButton} h-10`}>
              Bekor qilish
            </button>
            <button type="submit" className={ui.primaryButton}>
              Skriptni saqlash
            </button>
          </div>
        </form>
      </Modal>

      {/* New quiz question */}
      <Modal
        isOpen={isAddQuizModalOpen}
        onClose={() => setIsAddQuizModalOpen(false)}
        title={<ModalTitle icon={<FileCheck className="h-4 w-4" />}>Yangi test savoli</ModalTitle>}
        maxWidth="2xl"
      >
        <form onSubmit={handleCreateQuiz} className="font-display space-y-4 text-[#0F1B3D]">
          <div>
            <label htmlFor="qz-text" className={label}>Savol</label>
            <textarea
              id="qz-text"
              rows={2}
              required
              placeholder="Masalan: Mijoz 'Ota-onam ruxsat bermayapti' desa, nima qilish kerak?"
              value={quizQuestionText}
              onChange={(e) => setQuizQuestionText(e.target.value)}
              className={`${ui.input} h-auto py-2.5`}
            />
          </div>

          <div>
            <span className={label}>Mavzu</span>
            <div role="radiogroup" aria-label="Mavzu" className="flex gap-1.5">
              {([
                ['SCRIPT', 'Sotuv skriptlari'],
                ['UNIVERSITY', 'Universitetlar'],
              ] as const).map(([v, text]) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={quizModuleType === v}
                  onClick={() => setQuizModuleType(v)}
                  className={`inline-flex h-9 cursor-pointer items-center rounded-xl px-3 text-[13px] font-semibold transition-colors ${
                    quizModuleType === v ? 'bg-[#0F1B3D] text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-[#D8E0EF] hover:ring-[#1A47B8]'
                  }`}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className={label}>
              Variantlar <span className="font-normal text-slate-400">(kamida 2 ta; to‘g‘ri javobni chapdagi doirachadan belgilang)</span>
            </span>
            <div className="space-y-2">
              {quizOptions.map((opt, i) => {
                const isCorrect = quizCorrectIndex === i;
                return (
                  <div key={i} className="flex items-center gap-2">
                    <button
                      type="button"
                      role="radio"
                      aria-checked={isCorrect}
                      aria-label={`${LETTERS[i]} variant to‘g‘ri javob`}
                      onClick={() => setQuizCorrectIndex(i)}
                      className={`grid h-10 w-10 flex-shrink-0 cursor-pointer place-items-center rounded-xl text-[13px] font-bold transition-colors duration-200 ${
                        isCorrect ? 'bg-emerald-600 text-white' : 'bg-[#F1F4FA] text-slate-500 hover:bg-emerald-50 hover:text-emerald-700'
                      }`}
                    >
                      {isCorrect ? <Check className="h-4 w-4" /> : LETTERS[i]}
                    </button>
                    <input
                      aria-label={`${LETTERS[i]} variant`}
                      placeholder={`${LETTERS[i]} variant${i < 2 ? '' : ' (ixtiyoriy)'}`}
                      value={opt}
                      onChange={(e) => setQuizOptions((prev) => prev.map((o, j) => (j === i ? e.target.value : o)))}
                      className={`${ui.input} ${isCorrect ? 'border-emerald-500' : ''}`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="qz-exp" className={label}>
              Izoh <span className="font-normal text-slate-400">(nega aynan shu javob to‘g‘ri)</span>
            </label>
            <input
              id="qz-exp"
              placeholder="Javobdan keyin xodimga ko‘rsatiladi"
              value={quizExplanation}
              onChange={(e) => setQuizExplanation(e.target.value)}
              className={ui.input}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#EDF1F7] pt-4">
            <button type="button" onClick={() => setIsAddQuizModalOpen(false)} className={`${ui.secondaryButton} h-10`}>
              Bekor qilish
            </button>
            <button type="submit" className={ui.primaryButton}>
              Savolni saqlash
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
