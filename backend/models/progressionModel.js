import mongoose from 'mongoose';

// LMS : l'avancement d'une personne dans un cours.
const progressionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    cours: { type: mongoose.Schema.Types.ObjectId, ref: 'Cours', required: true },
    leconsTerminees: [{ type: mongoose.Schema.Types.ObjectId }],
    quizScore: { type: Number, default: null },
    quizTentatives: { type: Number, default: 0 },
    termineLe: { type: Date, default: null },
  },
  { timestamps: true }
);
progressionSchema.index({ user: 1, cours: 1 }, { unique: true });

export default mongoose.model('Progression', progressionSchema);
