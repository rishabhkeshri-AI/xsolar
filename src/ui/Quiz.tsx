import { useMemo, useState } from 'react';
import { QUIZ } from '../data/bodies';
import { useStore } from '../store';
import { Btn } from './common';

export function Quiz() {
  const setMode = useStore(s => s.setMode);
  const [seed, setSeed] = useState(0);
  const questions = useMemo(() => QUIZ.slice().sort(() => Math.random() - 0.5).slice(0, 8), [seed]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0); const [picked, setPicked] = useState<number | null>(null); const [score, setScore] = useState(0); const [done, setDone] = useState(false);
  const q = questions[i];
  const next = () => { if (i + 1 >= questions.length) setDone(true); else { setI(i + 1); setPicked(null); } };
  const restart = () => { setSeed(s => s + 1); setI(0); setPicked(null); setScore(0); setDone(false); };
  return (
    <div className="pointer-events-auto absolute inset-0 z-20 flex items-center justify-center p-4 pt-20 pb-16">
      <div className="w-full max-w-xl rounded-2xl border border-white/10 bg-black/70 backdrop-blur-xl shadow-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div><div className="font-mono text-[10px] uppercase tracking-[0.25em] text-cyan-300/70">Mission debrief</div><div className="text-xl font-bold text-white">Solar System Quiz</div></div>
          <div className="font-mono text-sm text-white/70">{done ? 'Complete' : `Q ${i + 1} / ${questions.length}`} · Score {score}</div>
        </div>
        {done ? (
          <div className="text-center py-6">
            <div className="text-5xl mb-3">{score >= 7 ? '🏆' : score >= 5 ? '🚀' : '🔭'}</div>
            <div className="text-2xl font-bold text-white">{score} / {questions.length}</div>
            <div className="text-white/70 mt-1">{score >= 7 ? 'Outstanding – mission commander material!' : score >= 5 ? 'Great work, cadet. Review the labs to reach the top.' : 'Keep exploring – the labs will make these click.'}</div>
            <div className="flex gap-2 justify-center mt-5"><Btn onClick={restart}>Try again</Btn><Btn onClick={() => setMode('system')}>Back to the Solar System</Btn></div>
          </div>
        ) : (
          <div>
            <div className="text-[16px] text-white font-medium leading-snug mb-4">{q.q}</div>
            <div className="space-y-2">
              {q.options.map((o, k) => {
                const state = picked === null ? 'idle' : k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim';
                return (
                  <button key={o} disabled={picked !== null} onClick={() => { setPicked(k); if (k === q.answer) setScore(s => s + 1); }}
                    className={`w-full text-left px-4 py-2.5 rounded-xl border text-[14px] transition ${state === 'idle' ? 'border-white/10 bg-white/5 text-white/85 hover:bg-white/10 hover:border-cyan-300/40' : state === 'right' ? 'border-emerald-300/70 bg-emerald-400/15 text-emerald-100' : state === 'wrong' ? 'border-rose-300/70 bg-rose-400/15 text-rose-100' : 'border-white/5 bg-white/[0.02] text-white/40'}`}>
                    <span className="font-mono text-[11px] mr-2 opacity-60">{String.fromCharCode(65 + k)}</span>{o}
                  </button>);
              })}
            </div>
            {picked !== null && (
              <div className="mt-4 rounded-xl border border-cyan-300/20 bg-cyan-400/[0.07] p-3 text-[13px] text-white/80 leading-relaxed">
                <span className="font-semibold text-cyan-100">{picked === q.answer ? 'Correct! ' : 'Not quite. '}</span>{q.explain}
                <div className="mt-3"><Btn onClick={next}>{i + 1 >= questions.length ? 'See results' : 'Next question →'}</Btn></div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
