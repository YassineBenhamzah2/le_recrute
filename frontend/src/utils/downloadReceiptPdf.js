import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

/**
 * Exporte un élément DOM (Récépissé Officiel) en PDF A4 parfaitement cadré et centré,
 * sans jamais rogner les bords droits ou bas.
 */
export const downloadReceiptPdf = async (targetRef, filename = 'recepisse-officiel.pdf') => {
  const source = targetRef?.current || targetRef;
  if (!source) {
    throw new Error('Référence du document introuvable pour la génération PDF.');
  }

  const canvas = await html2canvas(source, {
    scale: 2,
    useCORS: true,
    logging: false,
    backgroundColor: '#FFFFFF',
    windowWidth: source.scrollWidth || 794,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 6;
  const maxWidth = pageWidth - margin * 2;
  const maxHeight = pageHeight - margin * 2;

  const imgRatio = canvas.width / canvas.height;
  let renderWidth = maxWidth;
  let renderHeight = renderWidth / imgRatio;

  if (renderHeight > maxHeight) {
    renderHeight = maxHeight;
    renderWidth = renderHeight * imgRatio;
  }

  const x = (pageWidth - renderWidth) / 2;
  const y = margin;

  pdf.addImage(imgData, 'PNG', x, y, renderWidth, renderHeight, undefined, 'FAST');
  pdf.save(filename);
};

export default downloadReceiptPdf;
