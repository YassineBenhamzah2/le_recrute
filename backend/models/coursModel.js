import mongoose from 'mongoose';

// LMS : un cours en ligne = des leçons (texte, vidéo ou PDF) + un quiz final facultatif.
const leconSchema = new mongoose.Schema({
  titre: { type: String, required: true, trim: true },
  type: { type: String, enum: ['texte', 'video', 'pdf'], default: 'texte' },
  contenu: { type: String, default: '' },
  url: { type: String, default: '' },
  dureeMinutes: { type: Number, default: 10 },
});

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true },
  options: { type: [String], default: [] },
  bonne: { type: Number, default: 0 },
});

const coursSchema = new mongoose.Schema(
  {
    titre: { type: String, required: [true, 'Le titre du cours est requis'], trim: true },
    description: { type: String, default: '' },
    theme: { type: String, default: '' },
    couverture: { type: String, default: '' },
    publie: { type: Boolean, default: false },
    entreprise: { type: mongoose.Schema.Types.ObjectId, ref: 'Entreprise' },
    lecons: [leconSchema],
    quiz: {
      seuil: { type: Number, default: 70, min: 0, max: 100 },
      questions: [questionSchema],
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Cours', coursSchema);
