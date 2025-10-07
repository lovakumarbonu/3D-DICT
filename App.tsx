import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { WordPair, LearnedWord } from './types';
import { DICTIONARY_WORDS } from './constants';
import DictionaryCard from './components/DictionaryCard';
import HistoryModal from './components/HistoryModal';

type Difficulty = 'Simple' | 'Medium' | 'Hard';

const App: React.FC = () => {
  const [currentWord, setCurrentWord] = useState<WordPair | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [dailyChallengeWords, setDailyChallengeWords] = useState<WordPair[]>([]);
  const [challengeIndex, setChallengeIndex] = useState<number>(-1);
  const [isChallengeComplete, setIsChallengeComplete] = useState<boolean>(false);
  const [history, setHistory] = useState<LearnedWord[]>([]);
  const [isHistoryVisible, setIsHistoryVisible] = useState<boolean>(false);
  
  const [dailyChallengeCount, setDailyChallengeCount] = useState<number>(5);
  const [isEditingCount, setIsEditingCount] = useState<boolean>(false);
  const [tempCount, setTempCount] = useState<string>('5');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');


  const getDailyChallengeWords = useCallback((allWords: WordPair[], count: number, difficulty: Difficulty): WordPair[] => {
    const filteredWords = allWords.filter(word => word.difficulty === difficulty);
    const shuffled = [...filteredWords].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }, []);
  
  const availableWordsForDifficulty = useMemo(() => {
    return DICTIONARY_WORDS.filter(w => w.difficulty === difficulty).length;
  }, [difficulty]);

  useEffect(() => {
    let loadedCount = 5;
    let loadedDifficulty: Difficulty = 'Medium';
    try {
      const savedDifficulty = localStorage.getItem('wordDifficulty') as Difficulty;
      if (savedDifficulty && ['Simple', 'Medium', 'Hard'].includes(savedDifficulty)) {
        loadedDifficulty = savedDifficulty;
        setDifficulty(savedDifficulty);
      }

      const savedCountRaw = localStorage.getItem('dailyChallengeCount');
      if (savedCountRaw) {
        const savedCount = parseInt(savedCountRaw, 10);
        if (!isNaN(savedCount) && savedCount > 0) {
           const maxWords = DICTIONARY_WORDS.filter(w => w.difficulty === loadedDifficulty).length;
           loadedCount = Math.min(savedCount, maxWords);
        }
      }
      setDailyChallengeCount(loadedCount);
      setTempCount(String(loadedCount));
      
      const challengeWords = getDailyChallengeWords(DICTIONARY_WORDS, loadedCount, loadedDifficulty);
      setDailyChallengeWords(challengeWords);

      const savedHistoryRaw = localStorage.getItem('wordHistory');
      if (savedHistoryRaw) {
        const savedHistory = JSON.parse(savedHistoryRaw) as LearnedWord[];
        if (Array.isArray(savedHistory)) {
          setHistory(savedHistory);
        }
      }
    } catch (error) {
      console.error("Failed to parse data from localStorage", error);
    }
  }, [getDailyChallengeWords]);

  const handleChallengeStep = useCallback(() => {
    setIsLoading(true);

    setTimeout(() => {
      const nextIndex = challengeIndex + 1;

      if (nextIndex < dailyChallengeWords.length) {
        const newWord = dailyChallengeWords[nextIndex];
        setChallengeIndex(nextIndex);
        setCurrentWord(newWord);

        setHistory(prevHistory => {
            const wordExists = prevHistory.some(item => item.english === newWord.english);
            if (!wordExists) {
                const todayStr = new Date().toISOString().split('T')[0];
                const newLearnedWord: LearnedWord = { ...newWord, learnedDate: todayStr };
                const updatedHistory = [...prevHistory, newLearnedWord];
                localStorage.setItem('wordHistory', JSON.stringify(updatedHistory));
                return updatedHistory;
            }
            return prevHistory;
        });
      } else {
        setIsChallengeComplete(true);
      }
      setIsLoading(false);
    }, 500);
  }, [challengeIndex, dailyChallengeWords]);
  
  const resetChallengeState = useCallback(() => {
    setChallengeIndex(-1);
    setCurrentWord(null);
    setIsChallengeComplete(false);
  }, []);

  const handleDifficultyChange = useCallback((newDifficulty: Difficulty) => {
    setDifficulty(newDifficulty);
    localStorage.setItem('wordDifficulty', newDifficulty);
    
    const maxWords = DICTIONARY_WORDS.filter(w => w.difficulty === newDifficulty).length;
    const newCount = Math.min(dailyChallengeCount, maxWords);
    if(dailyChallengeCount > maxWords) {
      setDailyChallengeCount(newCount);
      setTempCount(String(newCount));
      localStorage.setItem('dailyChallengeCount', String(newCount));
    }

    const newWords = getDailyChallengeWords(DICTIONARY_WORDS, newCount, newDifficulty);
    setDailyChallengeWords(newWords);
    resetChallengeState();
  }, [dailyChallengeCount, getDailyChallengeWords, resetChallengeState]);

  const handleResetChallenge = useCallback(() => {
    if (window.confirm('Are you sure you want to reset your progress? This will give you a new set of words.')) {
        setIsLoading(true);
        setTimeout(() => {
            const newWords = getDailyChallengeWords(DICTIONARY_WORDS, dailyChallengeCount, difficulty);
            setDailyChallengeWords(newWords);
            resetChallengeState();
            setIsLoading(false);
        }, 300);
    }
  }, [resetChallengeState, getDailyChallengeWords, dailyChallengeCount, difficulty]);

  const handleSaveCount = useCallback(() => {
    const newCount = parseInt(tempCount, 10);
    if (!isNaN(newCount) && newCount > 0 && newCount <= availableWordsForDifficulty) {
        setDailyChallengeCount(newCount);
        localStorage.setItem('dailyChallengeCount', String(newCount));
        setIsEditingCount(false);
        setDailyChallengeWords(getDailyChallengeWords(DICTIONARY_WORDS, newCount, difficulty));
        resetChallengeState();
    } else {
        alert(`Please enter a number between 1 and ${availableWordsForDifficulty}.`);
        setTempCount(String(dailyChallengeCount));
    }
  }, [tempCount, dailyChallengeCount, getDailyChallengeWords, resetChallengeState, difficulty, availableWordsForDifficulty]);

  const getButtonText = () => {
    if (isLoading) return 'Loading...';
    if (isChallengeComplete) return 'Challenge Complete!';
    if (challengeIndex === -1) return 'Start Daily Challenge';
    return 'Next Word';
  };
  
  const challengeProgress = challengeIndex > -1 ? ((challengeIndex + 1) / dailyChallengeWords.length) * 100 : 0;

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 text-white font-sans overflow-hidden relative">
      <div className="group absolute top-6 right-6 z-10">
        <button
          onClick={() => setIsHistoryVisible(true)}
          aria-label="View history"
          className="p-3 rounded-full bg-slate-800/70 hover:bg-slate-700 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-max bg-slate-700 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          View History
        </span>
      </div>
      
      <div className="text-center mb-6">
        <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
          3D English to Telugu Dictionary
        </h1>
        <p className="text-slate-400 mt-2">Master new words every day with the Daily Challenge</p>
      </div>

      <div className="flex justify-center items-center gap-2 mb-6">
        {(['Simple', 'Medium', 'Hard'] as const).map(level => (
          <button
            key={level}
            onClick={() => handleDifficultyChange(level)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 border-2 ${
                difficulty === level
                    ? 'bg-purple-600 border-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            {level}
          </button>
        ))}
      </div>

      <div className="w-80 md:w-96 mb-6">
          <div className="flex justify-between items-center mb-1 text-sm text-slate-300 h-6">
            <div className="flex items-center">
              <span>Daily Challenge</span>
              {!isEditingCount && !isChallengeComplete && (
                  <div className="group relative">
                    <button onClick={() => setIsEditingCount(true)} aria-label="Edit challenge count" className="ml-2 text-slate-400 hover:text-white transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                          <path d="M17.414 2.586a2 2 0 00-2.828 0L7 10.172V13h2.828l7.586-7.586a2 2 0 000-2.828z" />
                          <path fillRule="evenodd" d="M2 6a2 2 0 012-2h4a1 1 0 010 2H4v10h10v-4a1 1 0 112 0v4a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" clipRule="evenodd" />
                        </svg>
                    </button>
                    <span className="absolute top-full mt-1 left-1/2 -translate-x-1/2 w-max bg-slate-700 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20">
                      Edit daily goal
                    </span>
                  </div>
              )}
            </div>
             {isEditingCount ? (
                <div className="flex items-center space-x-2">
                    <input 
                        type="number"
                        value={tempCount}
                        onChange={(e) => setTempCount(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleSaveCount() }}
                        className="w-16 bg-slate-600 border border-slate-500 rounded px-2 py-0.5 text-center"
                        min="1"
                        max={availableWordsForDifficulty}
                    />
                    <button onClick={handleSaveCount} className="text-green-400 hover:text-green-300 transition-colors font-bold">✓</button>
                    <button onClick={() => setIsEditingCount(false)} className="text-red-400 hover:text-red-300 transition-colors font-bold">×</button>
                </div>
            ) : (
                <span>{challengeIndex > -1 ? `${challengeIndex + 1} / ${dailyChallengeWords.length}`: `0 / ${dailyChallengeWords.length}`}</span>
            )}
          </div>
          <div className="w-full bg-slate-700 rounded-full h-2.5">
              <div 
                className="bg-gradient-to-r from-purple-500 to-pink-500 h-2.5 rounded-full transition-all duration-500 ease-out" 
                style={{width: `${isChallengeComplete ? 100 : challengeProgress}%`}}
              ></div>
          </div>
      </div>


      <DictionaryCard word={currentWord} isLoading={isLoading} isChallengeComplete={isChallengeComplete} dailyChallengeCount={dailyChallengeCount} />

      <div className="flex items-center justify-center mt-12 space-x-4">
        <button
          onClick={handleChallengeStep}
          disabled={isLoading || isChallengeComplete}
          className="px-8 py-4 bg-purple-600 rounded-xl text-lg font-semibold text-white shadow-lg shadow-purple-600/30
                     transform transition-all duration-300 ease-in-out
                     hover:bg-purple-700 hover:scale-105 active:scale-95
                     disabled:bg-slate-500 disabled:cursor-not-allowed disabled:scale-100 disabled:shadow-none"
        >
          {getButtonText()}
        </button>

        {challengeIndex > -1 && !isChallengeComplete && !isLoading && (
          <div className="group relative">
            <button
              onClick={handleResetChallenge}
              disabled={isLoading}
              aria-label="Reset daily challenge"
              className="p-4 bg-slate-700 rounded-xl text-white shadow-lg shadow-slate-700/30
                         transform transition-all duration-300 ease-in-out
                         hover:bg-slate-600 hover:scale-105 active:scale-95
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 11A8.1 8.1 0 004.5 9M4 5v4h4M4 13a8.1 8.1 0 0015.5 2m.5 4v-4h-4" />
              </svg>
            </button>
            <span className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-max bg-slate-700 text-white text-xs rounded py-1 px-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
              Reset Challenge
            </span>
          </div>
        )}
      </div>


      {isHistoryVisible && <HistoryModal words={history} onClose={() => setIsHistoryVisible(false)} />}
    </div>
  );
};

export default App;