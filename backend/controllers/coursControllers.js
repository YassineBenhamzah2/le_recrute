import asyncHandler from 'express-async-handler';
import Cours from '../models/coursModel.js';
import Progression from '../models/progressionModel.js';
import { isStaff, scopeFilter } from '../middleware/staffMiddleware.js';

const FIELDS = ['titre', 'description', 'theme', 'couverture', 'publie', 'entreprise', 'lecons', 'quiz'];
const pick = (src, keys) => Object.fromEntries(keys.filter((k) => src[k] !== undefined).map((k) => [k, src[k]]));

// Pour un apprenant : on ne divulgue jamais la bonne réponse du quiz.
const forLearner = (c) => {
  const o = c.toObject();
  o.quiz = { seuil: o.quiz?.seuil ?? 70, questions: (o.quiz?.questions || []).map(({ _id, question, options }) => ({ _id, question, options })) };
  return o;
};

const findCours = async (req, res) => {
  const filter = isStaff(req.user) ? { _id: req.params.id, ...scopeFilter(req.user) } : { _id: req.params.id, publie: true };
  const c = await Cours.findOne(filter);
  if (!c) {
    res.status(404);
    throw new Error('Cours introuvable.');
  }
  return c;
};

const isDone = (c, p) => {
  const ids = new Set(p.leconsTerminees.map(String));
  const allLessons = c.lecons.every((l) => ids.has(String(l._id)));
  const quizOk = !c.quiz?.questions?.length || (p.quizScore !== null && p.quizScore >= (c.quiz.seuil ?? 70));
  return allLessons && quizOk;
};

// @route GET /api/cours   (équipe : tous ; autres : publiés)
const getCours = asyncHandler(async (req, res) => {
  const staff = isStaff(req.user);
  const list = await Cours.find(staff ? scopeFilter(req.user) : { publie: true })
    .populate('entreprise', 'nom sigle logo couleurPrimaire')
    .sort({ createdAt: -1 });
  res.json(staff ? list : list.map(forLearner));
});

// @route GET /api/cours/:id
const getCoursById = asyncHandler(async (req, res) => {
  const c = await findCours(req, res);
  await c.populate('entreprise', 'nom sigle logo couleurPrimaire');
  res.json(isStaff(req.user) ? c : forLearner(c));
});

// @route POST /api/cours
const createCours = asyncHandler(async (req, res) => {
  const body = pick(req.body || {}, FIELDS);
  if (!body.titre || !String(body.titre).trim()) {
    res.status(400);
    throw new Error('Le titre du cours est requis.');
  }
  if (!req.user.isAdmin && req.user.entreprise) body.entreprise = req.user.entreprise;
  res.status(201).json(await Cours.create({ ...body, user: req.user._id }));
});

// @route PUT /api/cours/:id
const updateCours = asyncHandler(async (req, res) => {
  const c = await findCours(req, res);
  const body = pick(req.body || {}, FIELDS);
  if (!req.user.isAdmin) delete body.entreprise;
  Object.assign(c, body);
  res.json(await c.save());
});

// @route DELETE /api/cours/:id
const deleteCours = asyncHandler(async (req, res) => {
  const c = await findCours(req, res);
  await Progression.deleteMany({ cours: c._id });
  await c.deleteOne();
  res.json({ message: 'Cours supprimé.' });
});

const myProgress = async (req, c) =>
  (await Progression.findOne({ user: req.user._id, cours: c._id })) || new Progression({ user: req.user._id, cours: c._id });

// @route GET /api/cours/:id/progression
const getMaProgression = asyncHandler(async (req, res) => {
  const c = await findCours(req, res);
  res.json(await myProgress(req, c));
});

// @route POST /api/cours/:id/lecons/:lid/terminer
const terminerLecon = asyncHandler(async (req, res) => {
  const c = await findCours(req, res);
  if (!c.lecons.id(req.params.lid)) {
    res.status(404);
    throw new Error('Leçon introuvable.');
  }
  const p = await myProgress(req, c);
  if (!p.leconsTerminees.map(String).includes(req.params.lid)) p.leconsTerminees.push(req.params.lid);
  if (!p.termineLe && isDone(c, p)) p.termineLe = new Date();
  res.json(await p.save());
});

// @route POST /api/cours/:id/quiz   { reponses: [index, …] }
const passerQuiz = asyncHandler(async (req, res) => {
  const c = await findCours(req, res);
  const qs = c.quiz?.questions || [];
  if (!qs.length) {
    res.status(400);
    throw new Error('Ce cours n’a pas de quiz.');
  }
  const rep = Array.isArray(req.body?.reponses) ? req.body.reponses : [];
  const bonnes = qs.reduce((n, q, i) => n + (Number(rep[i]) === q.bonne ? 1 : 0), 0);
  const score = Math.round((bonnes / qs.length) * 100);
  const p = await myProgress(req, c);
  p.quizTentatives += 1;
  p.quizScore = Math.max(p.quizScore ?? 0, score);
  if (!p.termineLe && isDone(c, p)) p.termineLe = new Date();
  await p.save();
  res.json({ score, bonnes, total: qs.length, seuil: c.quiz.seuil ?? 70, reussi: score >= (c.quiz.seuil ?? 70), progression: p });
});

// @route GET /api/cours/mes-progressions
const mesProgressions = asyncHandler(async (req, res) => {
  res.json(await Progression.find({ user: req.user._id }));
});

// @desc  Suivi : qui suit quoi, et où en est chacun (équipe)
// @route GET /api/cours/suivi
const suivi = asyncHandler(async (req, res) => {
  const cours = await Cours.find(scopeFilter(req.user)).select('titre lecons quiz publie');
  const ids = cours.map((c) => c._id);
  const progs = await Progression.find({ cours: { $in: ids } }).populate('user', 'prenom nom email');
  const out = progs.map((p) => {
    const c = cours.find((x) => String(x._id) === String(p.cours));
    const n = c.lecons.length || 1;
    const pct = Math.round((Math.min(p.leconsTerminees.length, n) / n) * 100);
    return { _id: p._id, cours: { _id: c._id, titre: c.titre }, user: p.user, pourcentage: pct, quizScore: p.quizScore, termineLe: p.termineLe, majLe: p.updatedAt };
  });
  res.json(out);
});

export { getCours, getCoursById, createCours, updateCours, deleteCours, getMaProgression, terminerLecon, passerQuiz, mesProgressions, suivi };
