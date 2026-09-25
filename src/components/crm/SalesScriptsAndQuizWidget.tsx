import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { UniversityFlashcard } from '../../types';
import { fetchFlashcards } from '../../lib/flashcards';
import { fetchPassedQuizIds, recordPassedQuizzes } from '../../lib/quizProgress';
import { SalesScriptCategory, SalesScript, QuizQuestion } from '../../types';
import { AlertCircle, Award, BrainCircuit, Building2, Check, CheckCircle2, FileCheck, Lightbulb, MessageSquare, PartyPopper, PenLine, Plus, PlusCircle, Rocket, RotateCcw, Search, Target, TrendingUp, X, XCircle } from 'lucide-react';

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
  const [quizOpt0, setQuizOpt0] = useState('');
  const [quizOpt1, setQuizOpt1] = useState('');
  const [quizOpt2, setQuizOpt2] = useState('');
  const [quizOpt3, setQuizOpt3] = useState('');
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


  // Dachchik (Progress Percentage) Calculation
  const totalQuestionsCount = quizQuestions.length;
  const passedQuestionsCount = passedQuizIds.length;
  const progressPercentage =
    totalQuestionsCount > 0 ? Math.min(100, Math.round((passedQuestionsCount / totalQuestionsCount) * 100)) : 0;

  // Calculate Rank Title based on percentage
  const getRankBadge = (pct: number) => {
    if (pct >= 90) return { title: 'Ekspert Mutaxassis', color: 'bg-emerald-500 text-white border-emerald-400' };
    if (pct >= 75) return { title: 'Tajribali Sotuvchi', color: 'bg-blue-600 text-white border-blue-400' };
    if (pct >= 50) return { title: 'O‘rta Daraja (50% O‘zlashtirildi)', color: 'bg-amber-500 text-slate-950 border-amber-300' };
    if (pct >= 25) return { title: 'Boshlang‘ich Daraja', color: 'bg-sky-500 text-white border-sky-300' };
    return { title: 'Yangi Operator', color: 'bg-slate-700 text-white border-slate-600' };
  };

  const rankInfo = getRankBadge(progressPercentage);

  // Filter scripts
  const filteredScripts = salesScripts.filter((s) => {
    const matchesCategory = selectedScriptCategory === 'ALL' || s.category === selectedScriptCategory;
    const matchesSearch =
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.customer_objection.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.recommended_answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Add Sales Script Submit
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

    // Reset Form
    setScriptTitle('');
    setScriptObjection('');
    setScriptAnswer('');
    setScriptTips('');
    setScriptPoint1('');
    setScriptPoint2('');
    setScriptPoint3('');
    setIsAddScriptModalOpen(false);
  };

  // Add Quiz Question Submit
  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizQuestionText.trim() || !quizOpt0.trim() || !quizOpt1.trim()) {
      alert('Iltimos, savol matni va kamida 2 ta variantni kiriting!');
      return;
    }

    addQuizQuestion(
      {
        module_type: quizModuleType,
        related_id: `custom_${Date.now()}`,
        question: quizQuestionText.trim(),
        options: [quizOpt0.trim(), quizOpt1.trim(), quizOpt2.trim() || 'Boshqa variant', quizOpt3.trim() || 'Boshqa variant'],
        correct_index: quizCorrectIndex,
        explanation: quizExplanation.trim() || 'To‘g‘ri javob muvaffaqiyatli tanlandi.',
      },
      user?.full_name
    );

    // Reset Form
    setQuizQuestionText('');
    setQuizOpt0('');
    setQuizOpt1('');
    setQuizOpt2('');
    setQuizOpt3('');
    setQuizExplanation('');
    setIsAddQuizModalOpen(false);
  };

  // Handle quiz option selection
  const handleOptionSelect = (questionId: string, optionIndex: number) => {
    if (quizSubmitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  // Submit quiz form & update Dachchik
  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuizSubmitted(true);

    // Identify newly passed questions
    const newlyPassed: string[] = [];
    quizQuestions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correct_index) {
        newlyPassed.push(q.id);
      }
    });

    setPassedQuizIds((prev) => Array.from(new Set([...prev, ...newlyPassed])));
    recordPassedQuizzes(newlyPassed);
  };

  // Reset quiz test
  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
  };

  return (
    <div className="space-y-6">
      {/* ════════════════ O'ZLASHTIRISH KO'RSATKICHI (PROGRESS GAUGE BANNER) ════════════════ */}
      <div className="bg-gradient-to-r from-[#1B2A4A] via-slate-900 to-dongeun-navy text-white p-6 rounded-3xl shadow-xl border border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-widest">
              <BrainCircuit className="w-4 h-4 text-amber-400" />
              <span>Call Center Malaka Oshirish Akademiya Ko‘rsatkichi</span>
            </div>
            <h2 className="text-2xl font-black mt-1 text-white flex items-center gap-3">
              <span>Sotuv Skriptlari va Bilim Testi Ko‘rsatkichi</span>
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Skript va universitetlarni o‘rganib test topshiring — Ko‘rsatkich foizingiz (0% → 50% → 100%) test natijasiga qarab o‘sadi!
            </p>
          </div>

          {/* Current Rank Badge */}
          <div className="flex items-center gap-3 bg-slate-950/80 p-3 rounded-2xl border border-slate-700/80">
            <Award className="w-8 h-8 text-amber-400 flex-shrink-0" />
            <div>
              <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Joriy Malaka Unvoni</span>
              <span className={`inline-block text-xs font-black px-2.5 py-0.5 rounded-lg border mt-0.5 ${rankInfo.color}`}>
                {rankInfo.title}
              </span>
            </div>
          </div>
        </div>

        {/* Live Gauged Progress Meter Bar */}
        <div className="bg-slate-950/90 p-4 rounded-2xl border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-black uppercase">
            <span className="text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>O‘zlashtirish Ko‘rsatkichi:</span>
            </span>
            <span className="text-amber-400 text-sm font-mono tracking-wider">{progressPercentage}% O‘ZLASHTIRILDI</span>
          </div>

          {/* Progress Bar Container */}
          <div className="w-full bg-slate-800 h-4 rounded-full overflow-hidden p-0.5 border border-slate-700">
            <div
              style={{ width: `${Math.max(progressPercentage, 4)}%` }}
              className="h-full bg-gradient-to-r from-amber-500 via-sky-400 to-emerald-400 rounded-full transition-all duration-700 shadow-md shadow-emerald-500/30"
            />
          </div>

          <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-400 pt-1">
            <span>0% (Boshlang‘ich)</span>
            <span>25%</span>
            <span className="text-amber-400 font-black">50% (O‘rta)</span>
            <span>75%</span>
            <span className="text-emerald-400 font-black">100% (Ekspert)</span>
          </div>
        </div>
      </div>

      {/* ════════════════ MAIN TABS & EXECUTIVE ACTION BUTTONS ════════════════ */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActiveTab('SCRIPTS')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-extrabold text-xs tracking-wider transition-all cursor-pointer ${
              activeTab === 'SCRIPTS'
                ? 'bg-[#1B2A4A] text-white shadow-md'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-amber-400" />
            <span>SOTUV SKRIPTLARI ({salesScripts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('UNIVERSITIES')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-extrabold text-xs tracking-wider transition-all cursor-pointer ${
              activeTab === 'UNIVERSITIES'
                ? 'bg-[#1B2A4A] text-white shadow-md'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Building2 className="w-4 h-4 text-sky-400" />
            <span>UNIVERSITETLAR KANSOB</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('QUIZ')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-3 rounded-xl font-extrabold text-xs tracking-wider transition-all cursor-pointer ${
              activeTab === 'QUIZ'
                ? 'bg-[#1B2A4A] text-white shadow-md'
                : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FileCheck className="w-4 h-4 text-emerald-400" />
            <span className="inline-flex items-center gap-1.5"><PenLine className="w-3.5 h-3.5" /> BILIM TESTI ({quizQuestions.length})</span>
          </button>
        </div>

        {/* Executive Action Controls for Rahbar and Admin */}
        {isExecutive && (
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => setIsAddScriptModalOpen(true)}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-sm transition-all border border-amber-400 cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Skript Qo‘shish</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddQuizModalOpen(true)}
              className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider shadow-sm transition-all border border-emerald-400 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Test Qo‘shish</span>
            </button>
          </div>
        )}
      </div>

      {/* ════════════════ TAB 1: SOTUV SKRIPTLARI ════════════════ */}
      {activeTab === 'SCRIPTS' && (
        <div className="space-y-4">
          {/* Search & Filter */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="E’tirozlar yoki kalit so‘zlardan qidirish..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2.5 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={selectedScriptCategory}
                onChange={(e) => setSelectedScriptCategory(e.target.value)}
                className="text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="ALL">Barcha Kategoriyalar</option>
                <option value="NARX_VA_DISCOUNT">Narx va Chegirmalar</option>
                <option value="TILLAR_VA_VIZA">Tillar va Viza</option>
                <option value="E’TIROZLAR_BILAN_ISH">Ota-ona va Xavfsizlik</option>
                <option value="UNIVERSITETLAR">Ishlash va Oylik Daromad</option>
              </select>
            </div>
          </div>

          {/* Script Cards List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredScripts.map((script) => (
              <div key={script.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-black uppercase text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                      {script.category.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <h3 className="text-sm font-black text-slate-900">{script.title}</h3>

                  {/* Customer Objection Box */}
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase text-rose-700 flex items-center gap-1.5">
                      <AlertCircle className="w-3 h-3" /> Mijoz E’tirozi / Savoli:
                    </span>
                    <p className="text-xs font-bold text-rose-950 italic">"{script.customer_objection}"</p>
                  </div>

                  {/* Recommended Answer Box */}
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                    <span className="text-[10px] font-extrabold uppercase text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3" /> Tavsiya Etilgan Professional Javob:
                    </span>
                    <p className="text-xs font-semibold text-emerald-950 leading-relaxed">
                      {script.recommended_answer}
                    </p>
                  </div>

                  {/* Selling Points */}
                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-1.5">
                      <Lightbulb className="w-3 h-3" /> Kalit Argumentlar:
                    </span>
                    <ul className="space-y-1">
                      {script.key_selling_points.map((pt, i) => (
                        <li key={i} className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Trigger Quiz Action */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400">
                    O‘rganib bo‘ldingizmi?
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('QUIZ')}
                    className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded-xl font-extrabold text-xs shadow-xs transition-all cursor-pointer"
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span className="inline-flex items-center gap-1.5"><PenLine className="w-3.5 h-3.5" /> Test Topshirish</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ════════════════ TAB 2: UNIVERSITETLAR BILIM BAZASI ════════════════ */}
      {activeTab === 'UNIVERSITIES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {flashcards.map((univ) => (
            <div key={univ.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div>
                    <h3 className="text-base font-black text-slate-900">{univ.name}</h3>
                    <span className="text-xs font-bold text-slate-500">{univ.city}</span>
                  </div>
                  <span className="text-[10px] font-extrabold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200">
                    {univ.visa_type}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-black text-slate-400 uppercase block">Kontrakt Narxi</span>
                    <span className="font-extrabold text-slate-900">{univ.tuition_per_year}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                    <span className="text-[10px] font-black text-amber-700 uppercase block">Grant Imkoniyati</span>
                    <span className="font-extrabold text-amber-900">{univ.grants_info}</span>
                  </div>
                </div>

                <div>
                  <span className="text-[10px] font-black uppercase text-slate-500 flex items-center gap-1.5 mb-1">
                    <Target className="w-3 h-3" /> TOP Yo‘nalishlar:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {univ.top_majors.map((m, i) => (
                      <span key={i} className="text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                  "{univ.key_highlights}"
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-bold text-slate-400">
                  Universitetni yodladingizmi?
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('QUIZ')}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded-xl font-extrabold text-xs shadow-xs transition-all cursor-pointer"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span className="inline-flex items-center gap-1.5"><PenLine className="w-3.5 h-3.5" /> Test Topshirish</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ════════════════ TAB 3: BILIM TESTI (QUIZ) ════════════════ */}
      {activeTab === 'QUIZ' && (
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-emerald-500" />
                <span>Call Center Xodimlari Bilim Testi</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Har bir to‘g‘ri javob berilgan test uchun Ko‘rsatkich foizingiz (0% → 50% → 100%) test natijasiga qarab o‘sadi!
              </p>
            </div>

            {quizSubmitted && (
              <button
                type="button"
                onClick={handleResetQuiz}
                className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Qayta Test Topshirish</span>
              </button>
            )}
          </div>

          <form onSubmit={handleQuizSubmit} className="space-y-6">
            {quizQuestions.map((q, qIdx) => {
              const isPassed = passedQuizIds.includes(q.id);
              const userSelected = selectedAnswers[q.id];

              return (
                <div key={q.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="text-xs font-black text-slate-900 leading-snug">
                      {qIdx + 1}. {q.question}
                    </h4>
                    {isPassed && (
                      <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1 flex-shrink-0">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Topshirilgan</span>
                      </span>
                    )}
                  </div>

                  {/* Options list */}
                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = userSelected === optIdx;
                      const isCorrect = q.correct_index === optIdx;

                      let btnStyle = 'bg-white border-slate-200 text-slate-800 hover:bg-slate-100';

                      if (quizSubmitted) {
                        if (isCorrect) {
                          btnStyle = 'bg-emerald-100 border-emerald-400 text-emerald-950 font-bold';
                        } else if (isSelected && !isCorrect) {
                          btnStyle = 'bg-rose-100 border-rose-400 text-rose-950 font-bold';
                        }
                      } else if (isSelected) {
                        btnStyle = 'bg-blue-600 border-blue-600 text-white font-bold shadow-md';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleOptionSelect(q.id, optIdx)}
                          className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex items-center justify-between cursor-pointer ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {quizSubmitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />}
                          {quizSubmitted && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Explanation after submission */}
                  {quizSubmitted && (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 font-medium">
                      <Lightbulb className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" /><strong>Izoh:</strong> {q.explanation}
                    </div>
                  )}
                </div>
              );
            })}

            {!quizSubmitted ? (
              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg border border-emerald-400 transition-all cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">Test Natijasini Saqlash va Ko‘rsatkichni Yangilash <Rocket className="w-4 h-4" /></span>
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-emerald-500 text-white text-center space-y-1 shadow-lg">
                <h4 className="text-base font-black uppercase flex items-center justify-center gap-2"><PartyPopper className="w-5 h-5" /> Test Yakunlandi!</h4>
                <p className="text-xs font-bold">
                  Ko‘rsatkich foizingiz real-vaqtda yangilandi: <span className="font-black text-amber-300 font-mono text-sm">{progressPercentage}%</span> O‘zlashtirildi!
                </p>
              </div>
            )}
          </form>
        </div>
      )}

      {/* ════════════════ MODAL 1: ADD NEW SALES SCRIPT (RAHBAR / ADMIN) ════════════════ */}
      {isAddScriptModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-[#1B2A4A] to-slate-900 text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2">
                  <Plus className="w-5 h-5 text-amber-400" />
                  <span>Yangi Sotuv Skripti Qo‘shish</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">Xodimlarga mijoz e’tirozi bilan ishlash ssenariysi</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddScriptModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateScript} className="p-6 space-y-3.5">
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  Skript Sarlavhasi / Mavzusi *
                </label>
                <input
                  type="text"
                  placeholder="Masalan: E’tiroz: 'Shartnoma tuzishga ikkilanmoqdaman'..."
                  value={scriptTitle}
                  onChange={(e) => setScriptTitle(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  Kategoriya *
                </label>
                <select
                  value={scriptCategory}
                  onChange={(e) => setScriptCategory(e.target.value as SalesScriptCategory)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-semibold focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  <option value="NARX_VA_DISCOUNT">Narx va Chegirmalar</option>
                  <option value="TILLAR_VA_VIZA">Tillar va Viza</option>
                  <option value="E’TIROZLAR_BILAN_ISH">Ota-ona va Xavfsizlik</option>
                  <option value="UNIVERSITETLAR">Ishlash va Oylik Daromad</option>
                  <option value="BOG‘LANISH_SSENARIYSI">Bog‘lanish Ssenariysi</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  <AlertCircle className="w-3 h-3 inline-block mr-1 -mt-0.5" />Mijoz E’tirozi / Savoli *
                </label>
                <textarea
                  rows={2}
                  placeholder="Mijoz nima deydi? (Masalan: 'Narxi qimmat ekan, nega arzonroq emas?')..."
                  value={scriptObjection}
                  onChange={(e) => setScriptObjection(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  <CheckCircle2 className="w-3 h-3 inline-block mr-1 -mt-0.5" />Tavsiya Etilgan Professional Javob *
                </label>
                <textarea
                  rows={3}
                  placeholder="Sotuvchi mijozga qanday javob berishi kerak?..."
                  value={scriptAnswer}
                  onChange={(e) => setScriptAnswer(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Kalit argument 1"
                  value={scriptPoint1}
                  onChange={(e) => setScriptPoint1(e.target.value)}
                  className="text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
                />
                <input
                  type="text"
                  placeholder="Kalit argument 2"
                  value={scriptPoint2}
                  onChange={(e) => setScriptPoint2(e.target.value)}
                  className="text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
                />
                <input
                  type="text"
                  placeholder="Kalit argument 3"
                  value={scriptPoint3}
                  onChange={(e) => setScriptPoint3(e.target.value)}
                  className="text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddScriptModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-md border border-amber-400 cursor-pointer"
                >
                  Skriptni Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════ MODAL 2: ADD NEW QUIZ QUESTION (RAHBAR / ADMIN) ════════════════ */}
      {isAddQuizModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-[#1B2A4A] to-slate-900 text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2">
                  <PlusCircle className="w-5 h-5 text-emerald-400" />
                  <span>Yangi Test Savoli Qo‘shish</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">Xodimlar bilimini sinash uchun yangi savol va javoblar</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddQuizModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateQuiz} className="p-6 space-y-3.5">
              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  Savol Matni *
                </label>
                <textarea
                  rows={2}
                  placeholder="Masalan: Mijoz 'Ota-onam ruxsat bermayapti' desa, nima qilish kerak?..."
                  value={quizQuestionText}
                  onChange={(e) => setQuizQuestionText(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                    Modul Turi
                  </label>
                  <select
                    value={quizModuleType}
                    onChange={(e) => setQuizModuleType(e.target.value as 'SCRIPT' | 'UNIVERSITY')}
                    className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-semibold focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value="SCRIPT">Sotuv Skripti Testi</option>
                    <option value="UNIVERSITY">Universitet Bilim Testi</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                    To‘g‘ri Javob Qaysi *
                  </label>
                  <select
                    value={quizCorrectIndex}
                    onChange={(e) => setQuizCorrectIndex(parseInt(e.target.value, 10))}
                    className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-extrabold text-emerald-700 focus:outline-none focus:border-blue-600 cursor-pointer"
                  >
                    <option value={0}>Variant 1</option>
                    <option value={1}>Variant 2</option>
                    <option value={2}>Variant 3</option>
                    <option value={3}>Variant 4</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider">
                  Variantlar (Variant 1 — 4) *
                </label>
                <input
                  type="text"
                  placeholder="Variant 1"
                  value={quizOpt0}
                  onChange={(e) => setQuizOpt0(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
                  required
                />
                <input
                  type="text"
                  placeholder="Variant 2"
                  value={quizOpt1}
                  onChange={(e) => setQuizOpt1(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
                  required
                />
                <input
                  type="text"
                  placeholder="Variant 3"
                  value={quizOpt2}
                  onChange={(e) => setQuizOpt2(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
                />
                <input
                  type="text"
                  placeholder="Variant 4"
                  value={quizOpt3}
                  onChange={(e) => setQuizOpt3(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 font-medium"
                />
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  To‘g‘ri Javob Tushuntirishi (Izoh)
                </label>
                <input
                  type="text"
                  placeholder="Nega aynan shu javob to‘g‘ri ekanligi..."
                  value={quizExplanation}
                  onChange={(e) => setQuizExplanation(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 font-medium"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddQuizModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider shadow-md border border-emerald-400 cursor-pointer"
                >
                  Test Savolini Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
