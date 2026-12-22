import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, HelpCircle, Award, User, ArrowRight } from 'lucide-react';
import Badge from './Badge';
import Button from './Button';
import { getDifficultyVariant } from '../utils/formatters';

const QuizCard = ({ quiz }) => {
  return (
    <div className="glass rounded-2xl p-5 flex flex-col justify-between hover:border-indigo-500/40 hover:-translate-y-0.5 transition-all duration-200 shadow-lg">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="primary">{quiz.subject}</Badge>
            <Badge variant="secondary">{quiz.category}</Badge>
          </div>
          <Badge variant={getDifficultyVariant(quiz.difficulty)}>{quiz.difficulty}</Badge>
        </div>

        <h3 className="text-lg font-bold text-slate-100 line-clamp-2 mb-2">{quiz.title}</h3>
        <p className="text-sm text-slate-400 line-clamp-2 mb-4 leading-relaxed">
          {quiz.description}
        </p>
      </div>

      <div className="space-y-4 pt-3 border-t border-slate-800/80">
        <div className="grid grid-cols-3 gap-2 text-xs text-slate-300">
          <div className="flex items-center space-x-1.5">
            <HelpCircle size={14} className="text-indigo-400 shrink-0" />
            <span>{quiz.totalQuestions} Qs</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Award size={14} className="text-violet-400 shrink-0" />
            <span>{quiz.totalMarks} Marks</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Clock size={14} className="text-sky-400 shrink-0" />
            <span>{quiz.duration}m</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-1.5 text-xs text-slate-400 truncate">
            <User size={13} className="shrink-0" />
            <span className="truncate">{quiz.createdBy?.name || 'Quizify Host'}</span>
          </div>
          <Link to={`/quizzes/${quiz._id}`}>
            <Button size="sm" className="space-x-1">
              <span>View Quiz</span>
              <ArrowRight size={14} />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default QuizCard;
