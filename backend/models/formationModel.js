import mongoose from 'mongoose';

// TMS : une formation, ses sessions planifiées, et les participants de chaque session.
const participantSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    present: { type: Boolean, default: null },
  },
  { timestamps: true }
);

const sessionSchema = new mongoose.Schema(
  {
    debut: { type: Date, required: true },
    fin: { type: Date },
    lieu: { type: String, default: '' },
    places: { type: Number, default: 20, min: 1 },
    statut: { type: String, enum: ['Planifiée', 'Terminée', 'Annulée'], default: 'Planifiée' },
    participants: [participantSchema],
  },
  { timestamps: true }
);

const formationSchema = new mongoose.Schema(
  {
    titre: { type: String, required: [true, 'Le titre de la formation est requis'], trim: true },
    theme: { type: String, default: '' },
    description: { type: String, default: '' },
    formateur: { type: String, default: '' },
    dureeHeures: { type: Number, default: 7 },
    modalite: { type: String, enum: ['Présentiel', 'À distance', 'Hybride'], default: 'Présentiel' },
    entreprise: { type: mongoose.Schema.Types.ObjectId, ref: 'Entreprise' },
    sessions: [sessionSchema],
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Formation', formationSchema);
