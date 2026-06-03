import React, { useState, useEffect } from 'react';
import './App.css';

const API_URL = '/ajax0/kvizapi.php';

function App() {
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    fetchQuestions();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}?action=listQuestion`);
      if (!response.ok) throw new Error(`HTTP chyba: ${response.status}`);
      
      const data = await response.json();
      
      let questionsArray = [];
      if (Array.isArray(data)) {
        questionsArray = data;
      } else if (data && data.data && Array.isArray(data.data)) {
        questionsArray = data.data; 
      } else {
         throw new Error("Z API se nevrátilo pole. Zkontrolujte strukturu dat.");
      }

      const shuffled = questionsArray.sort(() => 0.5 - Math.random());
      
      setQuestions(shuffled);
      localStorage.setItem('cachedQuestions', JSON.stringify(shuffled));
    } catch (error) {
      console.error('Při načítání dat došlo k chybě:', error);
      
      const cached = localStorage.getItem('cachedQuestions');
      if (cached) {
        setQuestions(JSON.parse(cached));
      } else {
        alert(`API selhalo a nemáte uložené staré otázky. Důvod: ${error.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAnswer = (questionId, answerIndex) => {
    const newAnswers = [...userAnswers];
    const existingIndex = newAnswers.findIndex(a => a.id === questionId);
    
    if (existingIndex > -1) {
      newAnswers[existingIndex].answer = answerIndex;
    } else {
      newAnswers.push({ id: questionId, answer: answerIndex });
    }
    setUserAnswers(newAnswers);
  };

  const handleSubmit = async () => {
    if (isOffline) {
      localStorage.setItem('pendingAnswers', JSON.stringify(userAnswers));
      alert('Jste offline. Odpovědi byly uloženy a vyhodnotí se po připojení.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}?action=validationAnswer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userAnswers)
      });
      const data = await response.json();
      setResults(data);
    } catch (error) {
      alert('Došlo k chybě při ověřování odpovědí.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loader">Načítám kvíz...</div>;
  
  if (results) {
    const correctCount = results.filter(r => r.correct).length;
    const total = results.length;
    const percentage = Math.round((correctCount / total) * 100);

    return (
      <div className="quiz-container results-container">
        <h2>Výsledky kvízu</h2>
        
        <div className="score-summary">
          <span className="score-number">{correctCount} / {total}</span>
          <p>Vaše úspěšnost je <strong>{percentage} %</strong>.</p>
        </div>

        <div className="results-list">
          {results.map((result, index) => {
            const originalQuestion = questions.find(q => q.id === result.id);
            const qText = originalQuestion ? (originalQuestion.text || originalQuestion.question) : `Otázka ID: ${result.id}`;

            return (
              <div key={index} className={`result-item ${result.correct ? 'correct' : 'incorrect'}`}>
                <div className="result-icon">
                  {result.correct ? '✅' : '❌'}
                </div>
                <div className="result-text">
                  {qText}
                </div>
              </div>
            );
          })}
        </div>
        
        <button className="btn btn-primary mt-4" onClick={() => window.location.reload()}>
          Zkusit znovu
        </button>
      </div>
    );
  }

  if (questions.length === 0) return <div className="loader">Žádné otázky k dispozici.</div>;

  const currentQuestion = questions[currentIndex];
  const currentAnswer = userAnswers.find(a => a.id === currentQuestion.id)?.answer;

  return (
    <div className="quiz-container">
      {isOffline && <div className="offline-banner">Jste v offline režimu</div>}
      
      <div className="quiz-header">
        <h2>Otázka {currentIndex + 1} z {questions.length}</h2>
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          ></div>
        </div>
      </div>

      <div className="question-body">
        <h3 className="question-text">{currentQuestion.text || currentQuestion.question}</h3>
        <div className="options-list">
          {currentQuestion.options?.map((option, index) => (
            <button
              key={index}
              className={`option-btn ${currentAnswer === index ? 'selected' : ''}`}
              onClick={() => handleSelectAnswer(currentQuestion.id, index)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="quiz-footer">
        <button 
          className="btn btn-secondary" 
          disabled={currentIndex === 0} 
          onClick={() => setCurrentIndex(c => c - 1)}
        >
          Předchozí
        </button>
        
        {currentIndex === questions.length - 1 ? (
          <button 
            className="btn btn-primary" 
            onClick={handleSubmit}
            disabled={userAnswers.length !== questions.length}
          >
            Odeslat k vyhodnocení
          </button>
        ) : (
          <button 
            className="btn btn-primary" 
            onClick={() => setCurrentIndex(c => c + 1)}
          >
            Další
          </button>
        )}
      </div>
    </div>
  );
}

export default App;