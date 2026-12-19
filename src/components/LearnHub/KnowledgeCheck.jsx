/**
 * Knowledge Check Component
 * Task 1622: Add Knowledge Checks to Learn Hub
 * Provides quiz/check functionality with progress tracking
 */

import React, { useState, useEffect } from 'react';
import './KnowledgeCheck.css';

const KnowledgeCheck = ({ 
  checkId, 
  title, 
  description, 
  questions = [], 
  onComplete, 
  difficulty = 'intermediate' 
}) => {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState({});

  const handleAnswerSelect = (questionId, answer) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const calculateScore = () => {
    let correct = 0;
    questions.forEach((q, idx) => {
      if (answers[q.id] === q.correctAnswer) {
        correct++;
      }
    });
    return Math.round((correct / questions.length) * 100);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const finalScore = calculateScore();
      setScore(finalScore);
      setShowResults(true);

      // Save completion
      const token = localStorage.getItem('token');
      await fetch('/api/education/knowledge-check/complete', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          checkId,
          score: finalScore,
          answers,
          completedAt: new Date().toISOString()
        })
      });

      if (onComplete) {
        onComplete({ checkId, score: finalScore, answers });
      }
    } catch (err) {
      console.error('Error submitting knowledge check:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const handleReset = () => {
    setCurrentQuestion(0);
    setAnswers({});
    setShowResults(false);
    setScore(0);
  };

  if (!questions || questions.length === 0) {
    return (
      <div className="knowledge-check-empty">
        <p>No questions available for this knowledge check.</p>
      </div>
    );
  }

  const question = questions[currentQuestion];
  const progress = ((currentQuestion + 1) / questions.length) * 100;

  return (
    <div className="knowledge-check-container">
      <div className="check-header">
        <h2>{title}</h2>
        <p className="check-description">{description}</p>
        <div className="difficulty-badge" data-difficulty={difficulty}>
          {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
        </div>
      </div>

      {!showResults ? (
        <div className="check-content">
          <div className="progress-section">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }}></div>
            </div>
            <span className="progress-text">
              Question {currentQuestion + 1} of {questions.length}
            </span>
          </div>

          <div className="question-section">
            <h3 className="question-text">{question.question}</h3>
            
            <div className="options-list">
              {question.options.map((option, idx) => (
                <label key={idx} className="option-item">
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={option}
                    checked={answers[question.id] === option}
                    onChange={() => handleAnswerSelect(question.id, option)}
                  />
                  <span className="option-text">{option}</span>
                </label>
              ))}
            </div>

            {question.hint && (
              <div className="hint-section">
                <details>
                  <summary>💡 Hint</summary>
                  <p>{question.hint}</p>
                </details>
              </div>
            )}
          </div>

          <div className="navigation-buttons">
            <button
              onClick={handlePrevious}
              disabled={currentQuestion === 0}
              className="btn-secondary"
            >
              ← Previous
            </button>

            {currentQuestion === questions.length - 1 ? (
              <button
                onClick={handleSubmit}
                disabled={loading || Object.keys(answers).length < questions.length}
                className="btn-primary"
              >
                {loading ? 'Submitting...' : 'Submit Check'}
              </button>
            ) : (
              <button
                onClick={handleNext}
                disabled={!answers[question.id]}
                className="btn-primary"
              >
                Next →
              </button>
            )}
          </div>

          <div className="answered-indicator">
            {Object.keys(answers).length} of {questions.length} answered
          </div>
        </div>
      ) : (
        <div className="results-section">
          <div className="score-display">
            <div className="score-circle">
              <span className="score-value">{score}%</span>
            </div>
            <h3>
              {score >= 80 ? '🎉 Excellent!' : score >= 60 ? '👍 Good Job!' : '📚 Keep Learning'}
            </h3>
            <p className="score-message">
              {score >= 80 
                ? 'You have mastered this topic!' 
                : score >= 60 
                ? 'You understand the key concepts. Review the material to improve.' 
                : 'Review the material and try again to improve your score.'}
            </p>
          </div>

          <div className="results-breakdown">
            <h4>Results Breakdown</h4>
            <div className="breakdown-list">
              {questions.map((q, idx) => {
                const isCorrect = answers[q.id] === q.correctAnswer;
                return (
                  <div key={q.id} className={`breakdown-item ${isCorrect ? 'correct' : 'incorrect'}`}>
                    <span className="question-number">Q{idx + 1}</span>
                    <span className="question-preview">{q.question.substring(0, 50)}...</span>
                    <span className="result-icon">{isCorrect ? '✓' : '✗'}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="results-actions">
            <button onClick={handleReset} className="btn-secondary">
              Try Again
            </button>
            <button className="btn-primary">
              Continue Learning
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default KnowledgeCheck;
