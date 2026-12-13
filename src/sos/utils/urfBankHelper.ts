import { jsPDF } from 'jspdf';
import {
  BANK_OPTIONS,
  BankCurrencyFilter,
  BankOption,
  PaymentRequestCurrency,
  buildBankSectionHtml,
  drawBankSectionPdf,
  formatBankCurrenciesTag,
} from './paymentRequestGenerator';

export { BANK_OPTIONS, formatBankCurrenciesTag };

export function buildBankSectionPdfOrDefault(
  bank: BankOption,
  selectedCurrency?: BankCurrencyFilter,
  isPaper = false
) {
  const highlightCurrency: PaymentRequestCurrency | undefined = Array.isArray(selectedCurrency)
    ? selectedCurrency.length === 1
      ? selectedCurrency[0]
      : 'ALL'
    : selectedCurrency;

  return {
    html: buildBankSectionHtml(bank, highlightCurrency, selectedCurrency),
    drawPdf: (
      doc: jsPDF,
      margin: number,
      contentW: number,
      startY: number,
      rowH: number
    ) =>
      drawBankSectionPdf(
        doc,
        bank,
        margin,
        contentW,
        startY,
        rowH,
        highlightCurrency,
        selectedCurrency,
        isPaper
      ),
  };
}
