import asyncHandler from 'express-async-handler';
import Formation from '../models/formationModel.js';
import { scopeFilter } from '../middleware/staffMiddleware.js';

const FIELDS = ['titre', 'theme', 'description', 'formateur', 'dureeHeures', 'modalite', 'entreprise'];
const SESSION_FIELDS = ['debut', 'fin', 'lieu', 'places', 'statut'];
const pick = (src, keys) => Object.fromEntries(keys.filter((k) => src[k] !== undefined).map((k) => [k, src[k]]));

const load = async (req, res) => {
  const f = await Formation.findOne({ _id: req.params.id, ...scopeFilter(req.user) });
  if (!f) {
    res.status(404);
    throw new Error('Formation introuvable.');
  }
  return f;
};
const sessionOf = (f, req, res) => {
  const s = f.sessions.id(req.params.sid);
  if (!s) {
    res.status(404);
    throw new Error('Session introuvable.');
  }
  return s;
};

// @route GET /api/formations
const getFormations = asyncHandler(async (req, res) => {
  const list = await Formation.find(scopeFilter(req.user)).populate('entreprise', 'nom sigle logo couleurPrimaire').sort({ createdAt: -1 });
  res.json(list);
});

// @route GET /api/formations/:id
const getFormation = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  await f.populate('entreprise', 'nom sigle logo couleurPrimaire');
  res.json(f);
});

// @route POST /api/formations
const createFormation = asyncHandler(async (req, res) => {
  const body = pick(req.body || {}, FIELDS);
  if (!body.titre || !String(body.titre).trim()) {
    res.status(400);
    throw new Error('Le titre de la formation est requis.');
  }
  if (!req.user.isAdmin && req.user.entreprise) body.entreprise = req.user.entreprise;
  const f = await Formation.create({ ...body, user: req.user._id });
  res.status(201).json(f);
});

// @route PUT /api/formations/:id
const updateFormation = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  const body = pick(req.body || {}, FIELDS);
  if (!req.user.isAdmin) delete body.entreprise;
  Object.assign(f, body);
  res.json(await f.save());
});

// @route DELETE /api/formations/:id
const deleteFormation = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  await f.deleteOne();
  res.json({ message: 'Formation supprimée.' });
});

// @route POST /api/formations/:id/sessions
const addSession = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  const body = pick(req.body || {}, SESSION_FIELDS);
  if (!body.debut) {
    res.status(400);
    throw new Error('Indiquez la date de début de la session.');
  }
  f.sessions.push(body);
  await f.save();
  res.status(201).json(f);
});

// @route PUT /api/formations/:id/sessions/:sid
const updateSession = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  Object.assign(sessionOf(f, req, res), pick(req.body || {}, SESSION_FIELDS));
  res.json(await f.save());
});

// @route DELETE /api/formations/:id/sessions/:sid
const deleteSession = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  sessionOf(f, req, res).remove(); // Mongoose 6 : un sous-document se retire par remove()
  res.json(await f.save());
});

// @route POST /api/formations/:id/sessions/:sid/participants
const addParticipant = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  const s = sessionOf(f, req, res);
  const nom = String(req.body?.nom || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!nom) {
    res.status(400);
    throw new Error('Indiquez le nom du participant.');
  }
  if (email && s.participants.some((p) => p.email === email)) {
    res.status(400);
    throw new Error('Cette personne est déjà inscrite à la session.');
  }
  if (s.participants.length >= s.places) {
    res.status(400);
    throw new Error('La session est complète.');
  }
  s.participants.push({ nom, email });
  res.status(201).json(await f.save());
});

// @route PUT /api/formations/:id/sessions/:sid/participants/:pid   (présence)
const updateParticipant = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  const p = sessionOf(f, req, res).participants.id(req.params.pid);
  if (!p) {
    res.status(404);
    throw new Error('Participant introuvable.');
  }
  if (req.body && 'present' in req.body) p.present = req.body.present === null ? null : !!req.body.present;
  if (req.body?.nom) p.nom = String(req.body.nom).trim();
  res.json(await f.save());
});

// @route DELETE /api/formations/:id/sessions/:sid/participants/:pid
const deleteParticipant = asyncHandler(async (req, res) => {
  const f = await load(req, res);
  const p = sessionOf(f, req, res).participants.id(req.params.pid);
  if (p) p.remove(); // Mongoose 6 : un sous-document se retire par remove()
  res.json(await f.save());
});

// @desc  Mes sessions (inscrit avec l'email de mon compte)
// @route GET /api/formations/mes-sessions
const mesSessions = asyncHandler(async (req, res) => {
  const email = String(req.user.email || '').toLowerCase();
  const list = await Formation.find({ 'sessions.participants.email': email }).populate('entreprise', 'nom sigle logo couleurPrimaire');
  const out = [];
  for (const f of list) {
    for (const s of f.sessions) {
      const p = s.participants.find((x) => x.email === email);
      if (p) out.push({ formation: { _id: f._id, titre: f.titre, theme: f.theme, formateur: f.formateur, dureeHeures: f.dureeHeures, modalite: f.modalite, entreprise: f.entreprise }, session: { _id: s._id, debut: s.debut, fin: s.fin, lieu: s.lieu, statut: s.statut }, participant: { _id: p._id, nom: p.nom, present: p.present } });
    }
  }
  out.sort((a, b) => new Date(a.session.debut) - new Date(b.session.debut));
  res.json(out);
});

export {
  getFormations, getFormation, createFormation, updateFormation, deleteFormation,
  addSession, updateSession, deleteSession, addParticipant, updateParticipant, deleteParticipant, mesSessions,
};
