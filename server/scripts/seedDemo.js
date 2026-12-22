import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { evaluateQuizSubmission } from '../services/quizEvaluationService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const seedDemo = async () => {
  await connectDB();

  // Ensure demo host
  let host = await User.findOne({ email: 'host@quizify.local' });
  if (!host) {
    host = await User.create({
      name: 'Prof. Sarah Jenkins',
      email: 'host@quizify.local',
      password: 'Password123!',
      role: 'host',
      institution: 'MIT Open Learning',
      bio: 'Computer Science Educator & Full-Stack Quiz Author'
    });
  }

  // Ensure demo students
  let student1 = await User.findOne({ email: 'student@quizify.local' });
  if (!student1) {
    student1 = await User.create({
      name: 'Alex Rivera',
      email: 'student@quizify.local',
      password: 'Password123!',
      role: 'student',
      institution: 'State University',
      bio: 'CS Undergraduate exploring MERN & Algorithms'
    });
  }

  let student2 = await User.findOne({ email: 'maya@quizify.local' });
  if (!student2) {
    student2 = await User.create({
      name: 'Maya Patel',
      email: 'maya@quizify.local',
      password: 'Password123!',
      role: 'student',
      institution: 'Tech Institute',
      bio: 'Full-Stack Developer & Competitive Learner'
    });
  }

  const existingCount = await Quiz.countDocuments({ createdBy: host._id });
  if (existingCount === 0) {
    const sampleQuizzes = [
      {
        title: 'Modern React & Hooks Mastery',
        description: 'Assess your understanding of React 18 functional components, hooks lifecycle, state batching, and performance optimization.',
        subject: 'Web Development',
        category: 'Frontend Engineering',
        difficulty: 'Medium',
        duration: 15,
        questionTimeLimit: 25,
        instructions: 'Answer all 5 multiple-choice questions carefully. Each question carries 2 marks.',
        allowReview: true,
        isPublished: true,
        createdBy: host._id,
        questions: [
          {
            questionText: 'Which hook should be used to memoize an expensive calculation across re-renders?',
            options: ['useEffect', 'useMemo', 'useRef', 'useReducer'],
            correctAnswer: 1,
            marks: 2,
            explanation: 'useMemo caches the computed value between renders until its dependencies change.'
          },
          {
            questionText: 'What happens when you update a useRef.current value in React?',
            options: [
              'It triggers an immediate component re-render',
              'It throws an immutability warning in StrictMode',
              'It mutates the ref without causing a re-render',
              'It resets all child component states'
            ],
            correctAnswer: 2,
            marks: 2,
            explanation: 'Mutating ref.current persists across renders and does not schedule a re-render.'
          },
          {
            questionText: 'In React Router v6, which component replaces <Switch> for route matching?',
            options: ['<Router>', '<Routes>', '<Outlet>', '<Navigate>'],
            correctAnswer: 1,
            marks: 2,
            explanation: '<Routes> replaced <Switch> in React Router v6 with relative route ranking.'
          },
          {
            questionText: 'Why should list items have a stable, unique key prop?',
            options: [
              'To encrypt component props',
              'To help React reconcile added, updated, or removed elements',
              'To enable CSS Grid layout automatically',
              'To prevent Axios interceptors from duplicating calls'
            ],
            correctAnswer: 1,
            marks: 2,
            explanation: 'Keys give React a stable identity per element during virtual DOM diffing.'
          },
          {
            questionText: 'Which hook is ideal for managing complex state transitions with a reducer function?',
            options: ['useCallback', 'useLayoutEffect', 'useReducer', 'useId'],
            correctAnswer: 2,
            marks: 2,
            explanation: 'useReducer centralizes state transitions via dispatched actions.'
          }
        ]
      },
      {
        title: 'MongoDB & Mongoose Schema Design',
        description: 'Test your knowledge of document modeling, indexing strategies, aggregation pipelines, and Mongoose middleware.',
        subject: 'Databases',
        category: 'Backend & Data',
        difficulty: 'Medium',
        duration: 12,
        questionTimeLimit: 25,
        instructions: 'Choose the most accurate option for each database architecture question.',
        allowReview: true,
        isPublished: true,
        createdBy: host._id,
        questions: [
          {
            questionText: 'Which Mongoose schema option excludes a field like password from default query results?',
            options: ['hidden: true', 'select: false', 'private: true', 'exclude: true'],
            correctAnswer: 1,
            marks: 2,
            explanation: 'Setting select: false hides the field unless explicitly requested via .select("+password").'
          },
          {
            questionText: 'Which aggregation stage joins documents from another collection in MongoDB?',
            options: ['$project', '$match', '$lookup', '$unwind'],
            correctAnswer: 2,
            marks: 2,
            explanation: '$lookup performs a left outer join to another collection in the same database.'
          },
          {
            questionText: 'What does a compound index { studentId: 1, completedAt: -1 } optimize?',
            options: [
              'Queries filtering by studentId and sorting by most recent completedAt',
              'Full-text search on student names',
              'Automatic password hashing',
              'Socket.IO heartbeat intervals'
            ],
            correctAnswer: 0,
            marks: 2,
            explanation: 'Compound indexes support equality filters followed by range or sort fields.'
          },
          {
            questionText: 'In Mongoose, when does a pre("save") hook execute?',
            options: [
              'Only during Model.findByIdAndUpdate()',
              'Before document validation fails',
              'Before doc.save() or Model.create() writes to MongoDB',
              'After the HTTP response is sent'
            ],
            correctAnswer: 2,
            marks: 2,
            explanation: 'pre("save") runs when .save() or .create() is invoked, not on findOneAndUpdate.'
          }
        ]
      },
      {
        title: 'Data Structures & Algorithms Essentials',
        description: 'Core time complexity, graph traversal, hash tables, and sorting fundamentals for technical interviews.',
        subject: 'Computer Science',
        category: 'Algorithms',
        difficulty: 'Hard',
        duration: 20,
        questionTimeLimit: 30,
        instructions: 'Evaluate worst-case and average-case complexities carefully.',
        allowReview: true,
        isPublished: true,
        createdBy: host._id,
        questions: [
          {
            questionText: 'What is the worst-case time complexity of searching in a balanced Binary Search Tree (AVL)?',
            options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
            correctAnswer: 1,
            marks: 3,
            explanation: 'An AVL tree maintains height O(log n), guaranteeing O(log n) search.'
          },
          {
            questionText: 'Which graph traversal algorithm uses a Queue (FIFO) and finds shortest paths in unweighted graphs?',
            options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Kruskal’s Algorithm', 'Topological Sort'],
            correctAnswer: 1,
            marks: 3,
            explanation: 'BFS explores vertices layer by layer using a queue.'
          },
          {
            questionText: 'Which sorting algorithm guarantees O(n log n) worst-case time complexity?',
            options: ['Quick Sort', 'Insertion Sort', 'Merge Sort', 'Bubble Sort'],
            correctAnswer: 2,
            marks: 3,
            explanation: 'Merge Sort always divides the array in half and merges in linear time.'
          },
          {
            questionText: 'What is the average-case lookup time complexity in a well-sized hash table?',
            options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'],
            correctAnswer: 0,
            marks: 3,
            explanation: 'With a good hash function and low load factor, hash table lookups are O(1) on average.'
          }
        ]
      },
      {
        title: 'Web Security & JWT Authentication',
        description: 'Fundamentals of bcrypt password hashing, JWT verification, CORS, rate limiting, and RBAC.',
        subject: 'Cybersecurity',
        category: 'Backend & Security',
        difficulty: 'Easy',
        duration: 10,
        questionTimeLimit: 20,
        instructions: 'Select the best security practice for each scenario.',
        allowReview: true,
        isPublished: true,
        createdBy: host._id,
        questions: [
          {
            questionText: 'Why is bcrypt preferred over plain SHA-256 for storing user passwords?',
            options: [
              'bcrypt is reversible so admins can recover passwords',
              'bcrypt includes salting and configurable work factor to slow brute-force attacks',
              'SHA-256 cannot hash strings longer than 8 characters',
              'bcrypt compresses database storage by 90%'
            ],
            correctAnswer: 1,
            marks: 1,
            explanation: 'bcrypt is intentionally slow and salts each password automatically.'
          },
          {
            questionText: 'Where should quiz answer evaluation happen to prevent score tampering?',
            options: [
              'In React local component state',
              'In browser localStorage',
              'On the backend server against stored answer keys',
              'Inside CSS data attributes'
            ],
            correctAnswer: 2,
            marks: 1,
            explanation: 'Answer keys must stay on the server and grading must be executed server-side.'
          },
          {
            questionText: 'What HTTP status code indicates an authenticated user lacks permission for an admin route?',
            options: ['200 OK', '400 Bad Request', '403 Forbidden', '404 Not Found'],
            correctAnswer: 2,
            marks: 1,
            explanation: '403 Forbidden indicates valid credentials without sufficient role permissions.'
          },
          {
            questionText: 'Which middleware helps mitigate brute-force login attempts on REST endpoints?',
            options: ['express-rate-limit', 'multer', 'nodemon', 'morgan'],
            correctAnswer: 0,
            marks: 1,
            explanation: 'express-rate-limit restricts repeated requests from an IP within a time window.'
          }
        ]
      }
    ];

    const createdQuizzes = [];
    for (const qData of sampleQuizzes) {
      const q = await Quiz.create(qData);
      createdQuizzes.push(q);
    }

    // Seed realistic student attempts so analytics & leaderboard look populated immediately
    const seedAttempt = async (student, quiz, selectedIndices, timeTakenSeconds) => {
      const submittedAnswers = quiz.questions.map((question, idx) => ({
        questionId: question._id,
        selectedOption: selectedIndices[idx] ?? null
      }));
      const evaluation = evaluateQuizSubmission({ quiz, submittedAnswers });
      const prevCount = await QuizAttempt.countDocuments({ studentId: student._id, quizId: quiz._id });
      await QuizAttempt.create({
        studentId: student._id,
        quizId: quiz._id,
        attemptNumber: prevCount + 1,
        ...evaluation,
        timeTakenSeconds,
        completedAt: new Date(Date.now() - Math.floor(Math.random() * 5) * 86400000)
      });
      await Quiz.findByIdAndUpdate(quiz._id, { $inc: { attemptCount: 1 } });
    };

    await seedAttempt(student1, createdQuizzes[0], [1, 2, 1, 1, 2], 145);
    await seedAttempt(student1, createdQuizzes[1], [1, 2, 0, 1], 190);
    await seedAttempt(student1, createdQuizzes[3], [1, 2, 2, 0], 95);

    await seedAttempt(student2, createdQuizzes[0], [1, 2, 1, 0, 2], 130);
    await seedAttempt(student2, createdQuizzes[2], [1, 1, 2, 0], 280);
    await seedAttempt(student2, createdQuizzes[3], [1, 2, 2, 0], 80);

    console.log(`Seeded ${createdQuizzes.length} demo quizzes and sample student attempts.`);
  } else {
    console.log('Demo quizzes already present; skipping duplicate seed.');
  }

  console.log('Demo accounts ready:');
  console.log('  Host:    host@quizify.local / Password123!');
  console.log('  Student: student@quizify.local / Password123!');
  console.log('  Student: maya@quizify.local / Password123!');

  await mongoose.disconnect();
};

seedDemo()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Demo seed failed:', err);
    process.exit(1);
  });
