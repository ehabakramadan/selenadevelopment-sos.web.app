// Lightweight stub for unused client-side raster PDF helpers; all templates render directly as crisp vector A4 HTML/Print PDFs.
export class jsPDF {
  constructor(_opts?: unknown) {}
  addPage() { return this; }
  addImage() { return this; }
  output() { return new Blob(); }
  save() {}
}
export default async function html2canvas(_el?: unknown, _opts?: unknown) {
  return document.createElement('canvas');
}
