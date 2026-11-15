import mongoose from 'mongoose';

// CMS : un document par bloc de contenu (« site », « accueil », « medias »…), données libres.
const contenuSchema = new mongoose.Schema(
  {
    cle: { type: String, required: true, unique: true, trim: true },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    majPar: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, minimize: false }
);

export default mongoose.model('Contenu', contenuSchema);
