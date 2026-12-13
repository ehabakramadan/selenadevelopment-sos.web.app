import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import {
  LetterheadOutputMode,
  buildBrandHeaderFooterCss,
  renderBrandFooterLineHtml,
  renderBrandHeaderInnerHtml,
} from './letterhead';
import { toDmy, toRtlDmy } from './contractGenerator';

export type PartnerAgreementVariant = 'agency' | 'ambassador';

export interface PartnerAgreementData {
  variant: PartnerAgreementVariant;
  /** DD/MM/YYYY or YYYY-MM-DD */
  agreementDate: string;
  refCode: string;
  termMonths: number;
  commissionPercent: number;
  minDownPaymentPercent: number;
  leadProtectionDays: number;
  payoutBusinessDays: number;

  // Partner / Second Party identity
  partnerNameEn: string;
  partnerNameAr: string;
  /** Agency only: Commercial Registration No. */
  commercialRegNo: string;
  /** Agency only: Tax Card No. */
  taxCardNo: string;
  /** Agency only: Authorized signatory name & title */
  repNameEn: string;
  repNameAr: string;
  repTitleEn: string;
  repTitleAr: string;
  /** Ambassador (or signatory) nationality & ID */
  nationalityEn: string;
  nationalityAr: string;
  idType: 'National ID' | 'Passport';
  idNumber: string;
  /** Optional Veranda unit owned by Ambassador */
  ownedUnitNo: string;

  addressEn: string;
  addressAr: string;
  phone: string;
  email: string;

  // Bank payout details
  bankName: string;
  beneficiaryName: string;
  accountNumber: string;
  iban: string;
  swiftCode: string;
  accountCurrency: string;
}

export function createDefaultPartnerAgreementData(
  variant: PartnerAgreementVariant
): PartnerAgreementData {
  const todayIso = new Date().toISOString().slice(0, 10);
  const year = todayIso.slice(0, 4);
  return {
    variant,
    agreementDate: toDmy(todayIso),
    refCode: variant === 'agency' ? `BRK-${year}-001` : `AMB-${year}-001`,
    termMonths: 12,
    commissionPercent: variant === 'agency' ? 5 : 2.5,
    minDownPaymentPercent: 15,
    leadProtectionDays: 60,
    payoutBusinessDays: variant === 'agency' ? 30 : 15,
    partnerNameEn: '',
    partnerNameAr: '',
    commercialRegNo: '',
    taxCardNo: '',
    repNameEn: '',
    repNameAr: '',
    repTitleEn: variant === 'agency' ? 'Managing Director' : '',
    repTitleAr: variant === 'agency' ? 'المدير المسؤول' : '',
    nationalityEn: '',
    nationalityAr: '',
    idType: 'Passport',
    idNumber: '',
    ownedUnitNo: '',
    addressEn: '',
    addressAr: '',
    phone: '',
    email: '',
    bankName: '',
    beneficiaryName: '',
    accountNumber: '',
    iban: '',
    swiftCode: '',
    accountCurrency: 'EGP',
  };
}

const esc = (s: string) =>
  (s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function arSafe(escapedHtml: string): string {
  return escapedHtml.replace(
    /\(([A-Za-z0-9%]+(?:[-./\s][A-Za-z0-9%]+)*)\)/g,
    '<span class="ar-paren-lock">(<bdi class="ltr-in-ar" dir="ltr">$1</bdi>)</span>'
  );
}

const WEEKDAYS_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const WEEKDAYS_AR = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

function parseDateMeta(raw: string): {
  dateEn: string;
  dateAr: string;
  weekdayEn: string;
  weekdayAr: string;
} {
  const dmy = toDmy(raw || '');
  const m = dmy.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (m) {
    const dt = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]), 12, 0, 0);
    const wd = Number.isNaN(dt.getTime()) ? 1 : dt.getDay();
    return {
      dateEn: dmy,
      dateAr: toRtlDmy(dmy),
      weekdayEn: WEEKDAYS_EN[wd] || 'Monday',
      weekdayAr: WEEKDAYS_AR[wd] || 'الاثنين',
    };
  }
  const fallbackIso = new Date().toISOString().slice(0, 10);
  const fbDmy = toDmy(fallbackIso);
  const fbDt = new Date(`${fallbackIso}T12:00:00`);
  return {
    dateEn: fbDmy,
    dateAr: toRtlDmy(fbDmy),
    weekdayEn: WEEKDAYS_EN[fbDt.getDay()] || 'Monday',
    weekdayAr: WEEKDAYS_AR[fbDt.getDay()] || 'الاثنين',
  };
}

interface BilingualClauseRow {
  section: 'parties' | 'articles';
  kind: 'head' | 'prose' | 'span';
  enHtml?: string;
  arHtml?: string;
  spanHtml?: string;
}

const BLANK_EN = '____________________________';
const BLANK_AR = '____________________________';

function dualQuadRow(
  lblEn: string,
  valEn: string,
  valAr: string,
  lblAr: string,
  isMono = false
): string {
  const safeEn = valEn.trim() ? esc(valEn.trim()) : BLANK_EN;
  const safeAr = valAr.trim()
    ? isMono
      ? `<span class="ltr-in-ar" dir="ltr">${esc(valAr.trim())}</span>`
      : arSafe(esc(valAr.trim()))
    : BLANK_AR;
  return `
    <tr>
      <th class="q-lbl-en" dir="ltr">${esc(lblEn)}</th>
      <td class="q-val-en${isMono ? ' mono' : ''}" dir="ltr">${safeEn}</td>
      <td class="q-val-ar ${isMono ? 'mono' : 'ar'}" dir="rtl">${safeAr}</td>
      <th class="q-lbl-ar ar" dir="rtl">${arSafe(esc(lblAr))}</th>
    </tr>`;
}

function midQuadRow(lblEn: string, codeVal: string, lblAr: string): string {
  const safeVal = codeVal.trim() ? esc(codeVal.trim()) : BLANK_EN;
  return `
    <tr>
      <th class="q-lbl-en" dir="ltr">${esc(lblEn)}</th>
      <td colspan="2" class="q-val-mid mono" dir="ltr">${safeVal}</td>
      <th class="q-lbl-ar ar" dir="rtl">${arSafe(esc(lblAr))}</th>
    </tr>`;
}

function buildSecondPartyTableHtml(data: PartnerAgreementData): string {
  const isAgency = data.variant === 'agency';
  const idLabelEn = data.idType === 'National ID' ? 'National ID No.:' : 'Passport No.:';
  const idLabelAr = data.idType === 'National ID' ? 'بطاقة رقم قومي:' : 'جواز سفر رقم:';

  const rows: string[] = [];
  if (isAgency) {
    rows.push(
      dualQuadRow(
        'Company / Agency:',
        data.partnerNameEn || data.partnerNameAr,
        data.partnerNameAr || data.partnerNameEn,
        'اسم الشركة / الوكالة:'
      ),
      midQuadRow('Commercial Reg. No.:', data.commercialRegNo, 'سجل تجاري رقم:'),
      midQuadRow('Tax Card No.:', data.taxCardNo, 'بطاقة ضريبية رقم:'),
      dualQuadRow(
        'Represented By:',
        data.repNameEn || data.repNameAr,
        data.repNameAr || data.repNameEn,
        'يمثلها قانوناً:'
      ),
      dualQuadRow(
        'Capacity / Title:',
        data.repTitleEn || 'Authorized Signatory',
        data.repTitleAr || 'المفوض بالتوقيع',
        'الصفة:'
      ),
      midQuadRow(idLabelEn, data.idNumber, idLabelAr),
      dualQuadRow(
        'Headquarters:',
        data.addressEn || data.addressAr,
        data.addressAr || data.addressEn,
        'المقر الرئيسي:'
      ),
      midQuadRow('Telephone:', data.phone, 'هاتف رقم:'),
      midQuadRow('Official Email:', data.email, 'البريد الإلكتروني:')
    );
  } else {
    rows.push(
      dualQuadRow(
        'Ambassador Name:',
        data.partnerNameEn || data.partnerNameAr,
        data.partnerNameAr || data.partnerNameEn,
        'اسم السفير:'
      ),
      dualQuadRow(
        'Nationality:',
        data.nationalityEn || data.nationalityAr,
        data.nationalityAr || data.nationalityEn,
        'الجنسية:'
      ),
      midQuadRow(idLabelEn, data.idNumber, idLabelAr),
      ...(data.ownedUnitNo.trim()
        ? [midQuadRow('Veranda Unit No.:', data.ownedUnitNo, 'رقم الوحدة بقرية فيراندا:')]
        : []),
      dualQuadRow(
        'Address:',
        data.addressEn || data.addressAr,
        data.addressAr || data.addressEn,
        'العنوان المختار:'
      ),
      midQuadRow('Telephone:', data.phone, 'هاتف رقم:'),
      midQuadRow('Email:', data.email, 'البريد الإلكتروني:')
    );
  }

  return `
    <table class="quad-tbl">
      <colgroup>
        <col style="width:21%" />
        <col style="width:29%" />
        <col style="width:29%" />
        <col style="width:21%" />
      </colgroup>
      <tbody>
        ${rows.join('\n')}
      </tbody>
    </table>`;
}

function hasBankDetails(data: PartnerAgreementData): boolean {
  return Boolean(
    (data.bankName || '').trim() ||
      (data.accountNumber || '').trim() ||
      (data.iban || '').trim() ||
      (data.swiftCode || '').trim()
  );
}

function buildBankTableHtml(data: PartnerAgreementData): string {
  if (!hasBankDetails(data)) return '';
  const rows = [
    dualQuadRow('Bank Name:', data.bankName, data.bankName, 'اسم البنك:'),
    dualQuadRow(
      'Beneficiary Name:',
      data.beneficiaryName || data.partnerNameEn,
      data.beneficiaryName || data.partnerNameAr || data.partnerNameEn,
      'اسم المستفيد:'
    ),
    midQuadRow('Account Currency:', data.accountCurrency || 'EGP', 'عملة الحساب:'),
    midQuadRow('Account Number:', data.accountNumber, 'رقم الحساب:'),
    midQuadRow('IBAN:', data.iban, 'رقم الآيبان (IBAN):'),
    midQuadRow('SWIFT / BIC Code:', data.swiftCode, 'سويفت كود (SWIFT):'),
  ];

  return `
    <table class="quad-tbl bank-quad">
      <colgroup>
        <col style="width:21%" />
        <col style="width:29%" />
        <col style="width:29%" />
        <col style="width:21%" />
      </colgroup>
      <tbody>
        ${rows.join('\n')}
      </tbody>
    </table>`;
}

function buildAgencyArticles(
  data: PartnerAgreementData,
  pctStr: string,
  dpStr: string,
  protDays: number,
  payDays: number,
  termMonths: number
): BilingualClauseRow[] {
  return [
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>First Article | Preamble &amp; Scope of Appointment</h2>',
      arHtml: '<h2>البند الأول | التمهيد ونطاق التعيين</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>1.1 Al Selena Hotels and Development L.L.C. (the “First Party” or “Developer”) is developing and marketing residential and touristic units in the “Veranda Sahl Hasheesh” resort in Hurghada – Red Sea. Pursuant to this Agreement, the Developer appoints the Second Party (“Agency”) on a non-exclusive basis to introduce prospective buyers and market available units in Veranda Sahl Hasheesh in accordance with the terms and conditions set forth herein.</p>`,
      arHtml: `<p>1.1 تقوم شركة السيلينا للفنادق والتطوير العقاري ذ.م.م ("الطرف الأول" أو "المطور") بتطوير وتسويق الوحدات السكنية والسياحية بمشروع "فيراندا سهل حشيش" بمدينة الغردقة – البحر الأحمر. وبموجب هذه الاتفاقية، يعين المطورُ الطرفَ الثاني ("شركة الوساطة") بصفة غير حصرية لتعريف وترشيح المشترين المحتملين وتسويق الوحدات المتاحة بالمشروع وفقاً للشروط والأحكام الواردة بهذه الاتفاقية.</p>`,
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>1.2 The Second Party acts strictly as an independent real estate brokerage firm and is neither an employee, partner, nor legal representative of the First Party. The Second Party has no authority to sign reservation forms or sale contracts, grant discounts, modify payment terms, or collect any cash, checks, or transfers from clients on behalf of the First Party; all payments shall be made directly by buyers into the Developer’s official bank accounts.</p>`,
      arHtml: `<p>1.2 يعمل الطرف الثاني بصفته شركة وساطة عقارية مستقلة تماماً، ولا يعتبر موظفاً أو شريكاً أو ممثلاً قانونياً للطرف الأول. ولا يحق للطرف الثاني توقيع استمارات الحجز أو عقود البيع، أو منح أي خصومات، أو تعديل شروط السداد، أو تحصيل أية مبالغ نقدية أو شيكات أو تحويلات من العملاء نيابةً عن الطرف الأول، وتُسدَّد كافة المدفوعات من المشترين مباشرةً إلى الحسابات البنكية الرسمية للمطور.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Second Article | Client Registration &amp; Lead Protection</h2>',
      arHtml: '<h2>البند الثاني | تسجيل العملاء وحماية الترشيحات</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>2.1 Prior to any site visit, meeting, or direct communication with the Developer’s sales team, the Second Party must formally register the prospective client’s full name, nationality, and telephone number with the First Party’s Sales Department / CRM and obtain written confirmation of lead acceptance.</p>`,
      arHtml: `<p>2.1 يلتزم الطرف الثاني، قبل إجراء أي معاينة ميدانية أو اجتماع أو تواصل مباشر مع فريق مبيعات المطور، بتسجيل الاسم الكامل للعميل المرشح وجنسيته ورقم هاتفه رسمياً لدى إدارة المبيعات ونظام خدمة العملاء (CRM) بالطرف الأول والحصول على تأكيد كتابي بقبول التسجيل.</p>`,
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>2.2 Accepted new leads not previously recorded in the First Party’s CRM database or introduced by another channel shall be protected in favor of the Second Party for a period of (${protDays}) calendar days from the confirmed registration date (renewable upon active site inspection or documented negotiation).</p>`,
      arHtml: `<p>2.2 تتمتع الترشيحات الجديدة المقبولة وغير المسجلة مسبقاً بقاعدة بيانات الطرف الأول أو عبر قناة بيعية أخرى بفترة حماية لصالح الطرف الثاني مدتها (${protDays}) يوماً ميلادياً من تاريخ تأكيد التسجيل، وتكون قابلة للتمديد في حال إتمام معاينة فعلية للموقع أو وجود تفاوض موثق.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Third Article | Pricing, Collateral &amp; Brand Standards</h2>',
      arHtml: '<h2>البند الثالث | التسعير والمواد التسويقية ومعايير العلامة</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>3.1 The Second Party undertakes to quote only the official live inventory prices, unit areas, delivery schedules, and approved payment plans issued by the First Party through its official Sales Operations System (SOS), and shall refrain from publishing misleading advertisements, unauthorized price rebates, or unapproved renderings.</p>`,
      arHtml: `<p>3.1 يلتزم الطرف الثاني بالالتزام التام بأسعار الوحدات الرسمية المحدثة والمساحات ومواعيد التسليم وخطط السداد المعتمدة الصادرة عن الطرف الأول عبر نظام عمليات المبيعات الرسمي (SOS)، ويمتنع عن نشر أية إعلانات مضللة أو عروض خصم غير مصرح بها أو تصميمات غير معتمدة.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Fourth Article | Commission Rate &amp; Entitlement</h2>',
      arHtml: '<h2>البند الرابع | نسبة العمولة وشروط استحقاقها</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>4.1 In consideration of its successful brokerage services resulting in a closed sale to a duly registered and protected client, the Second Party shall be entitled to a brokerage commission equal to (${esc(pctStr)}%) of the Net Unit Sale Price stated in the executed Unit Sale Contract (excluding maintenance deposit, administrative fees, taxes, and real estate transfer charges).</p>`,
      arHtml: `<p>4.1 مقابل خدمات الوساطة الناجحة التي تثمر عن إتمام عملية بيع لعميل مسجل ومشمول بالحماية أصولاً، يستحق الطرف الثاني عمولة وساطة عقارية قدرها (${arSafe(esc(pctStr))}%) من صافي ثمن بيع الوحدة الثابت بعقد البيع المبرم (دون وديعة الصيانة أو المصاريف الإدارية أو الضرائب أو رسوم التسجيل والتصرفات).</p>`,
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>4.2 Commission entitlement is strictly contingent upon the cumulative fulfillment of both conditions: (a) execution of the final Unit Sale Contract by both Buyer and Developer, and (b) actual collection and clearance in the Developer’s bank account of at least (${esc(dpStr)}%) of the total Unit Sale Price as contract down payment. Reservation deposits alone do not create commission entitlement if the sale fails to proceed to contracting.</p>`,
      arHtml: `<p>4.2 يتوقف استحقاق العمولة حصراً على تحقق الشرطين التاليين مجتمعين: (أ) توقيع عقد البيع النهائي للوحدة من كلٍّ من المشتري والمطور، و(ب) التحصيل الفعلي والمقاصة البنكية في حساب المطور لما لا يقل عن (${arSafe(esc(dpStr))}%) من إجمالي ثمن بيع الوحدة كدفعة تعاقد. ولا يرتب سداد عربون الحجز وحده أي حق في العمولة إذا لم يُستكمل التعاقد.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Fifth Article | Invoicing, Taxes &amp; Commission Payout</h2>',
      arHtml: '<h2>البند الخامس | الفواتير والضرائب وصرف العمولة</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: hasBankDetails(data)
        ? `<p>5.1 Following fulfillment of Article 4.2 and submission of an official compliant tax invoice by the Second Party, the First Party shall disburse the earned commission within (${payDays}) business days by bank transfer to the Second Party’s designated account below, subject to statutory tax deductions applicable under Egyptian law:</p>`
        : `<p>5.1 Following fulfillment of Article 4.2 and submission of an official compliant tax invoice by the Second Party, the First Party shall disburse the earned commission within (${payDays}) business days by bank transfer to the Second Party’s designated bank account, subject to statutory tax deductions applicable under Egyptian law.</p>`,
      arHtml: hasBankDetails(data)
        ? `<p>5.1 عقب استيفاء شروط البند (4.2) وتقديم الطرف الثاني فاتورة ضريبية رسمية مستوفاة، يقوم الطرف الأول بصرف العمولة المستحقة خلال (${payDays}) يوم عمل بموجب تحويل بنكي إلى حساب الطرف الثاني المبين أدناه، وذلك مع مراعاة الخصومات والاستقطاعات الضريبية المقررة قانوناً بجمهورية مصر العربية:</p>`
        : `<p>5.1 عقب استيفاء شروط البند (4.2) وتقديم الطرف الثاني فاتورة ضريبية رسمية مستوفاة، يقوم الطرف الأول بصرف العمولة المستحقة خلال (${payDays}) يوم عمل بموجب تحويل بنكي إلى الحساب البنكي المعتمد للطرف الثاني، وذلك مع مراعاة الخصومات والاستقطاعات الضريبية المقررة قانوناً بجمهورية مصر العربية.</p>`,
    },
    ...(hasBankDetails(data)
      ? [
          {
            section: 'articles' as const,
            kind: 'span' as const,
            spanHtml: buildBankTableHtml(data),
          },
        ]
      : []),
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Sixth Article | Confidentiality, Term &amp; Termination</h2>',
      arHtml: '<h2>البند السادس | السرية ومدة الاتفاقية والإنهاء</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>6.1 All price lists, inventory sheets, commission terms, and client records are confidential. This Agreement enters into force on its signing date for a term of (${termMonths}) months and renews automatically for similar periods unless either party notifies the other in writing at least (15) days prior to termination. Termination shall not prejudice commissions earned on registered clients whose Sale Contracts and (${esc(dpStr)}%) down payments are completed within their active protection window.</p>`,
      arHtml: `<p>6.1 تُعد كافة قوائم الأسعار وبيانات المخزون ونسب العمولات وبيانات العملاء سرية للغاية. تسري هذه الاتفاقية من تاريخ توقيعها لمدة (${termMonths}) شهراً وتتجدد تلقائياً لمدد مماثلة ما لم يُخطر أحد الطرفين الآخر كتابةً برغبته في الإنهاء قبل (15) يوماً على الأقل، دون المساس بالعمولات المستحقة عن العملاء المسجلين الذين تُبرم عقودهم وتُحصَّل دفعات تعاقدهم (${arSafe(esc(dpStr))}%) خلال فترة الحماية السارية.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Seventh Article | Governing Law, Jurisdiction &amp; Counterparts</h2>',
      arHtml: '<h2>البند السابع | القانون الواجب التطبيق والاختصاص والنسخ</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>7.1 This Agreement is governed by the laws of the Arab Republic of Egypt, and the courts of the Red Sea Governorate shall have exclusive jurisdiction over any dispute arising herefrom. In case of discrepancy between the English and Arabic texts, the Arabic text shall prevail. Executed in two original counterparts, one delivered to each party to act accordingly.</p>`,
      arHtml: `<p>7.1 تخضع هذه الاتفاقية لأحكام قوانين جمهورية مصر العربية، وتختص محاكم محافظة البحر الأحمر دون غيرها بنظر أي نزاع ينشأ عنها، وفي حالة وجود أي تعارض بين النصين العربي والإنجليزي تكون الحجية والأولوية للنص العربي. حُررت هذه الاتفاقية من نسختين أصليتين بيد كل طرف نسخة للعمل بموجبها.</p>`,
    },
  ];
}

function buildAmbassadorArticles(
  data: PartnerAgreementData,
  pctStr: string,
  dpStr: string,
  protDays: number,
  payDays: number,
  termMonths: number
): BilingualClauseRow[] {
  return [
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>First Article | Purpose &amp; Brand Ambassador Enrollment</h2>',
      arHtml: '<h2>البند الأول | الغرض والانضمام لبرنامج السفراء</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>1.1 Al Selena Hotels and Development L.L.C. (the “First Party” or “Developer”), developer of “Veranda Sahl Hasheesh” in Hurghada – Red Sea, hereby enrolls the Second Party (“Ambassador”) in its official Brand Ambassador &amp; Client Referral Program, authorizing the Ambassador on a non-exclusive basis to refer prospective purchasers from their personal and professional network to the Developer’s Relationship Management team.</p>`,
      arHtml: `<p>1.1 تضم شركة السيلينا للفنادق والتطوير العقاري ذ.م.م ("الطرف الأول" أو "المطور")، المطور العقاري لمشروع "فيراندا سهل حشيش" بالغردقة – البحر الأحمر، الطرفَ الثاني ("السفير") إلى برنامج سفراء العلامة التجارية وإحالة العملاء الرسمي، وتخوله بصفة غير حصرية ترشيح وتعريف المشترين المحتملين من دائرة معارفه وعلاقاته الشخصية والمهنية إلى فريق إدارة علاقات العملاء لدى المطور.</p>`,
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>1.2 The Ambassador participates in an independent personal referral capacity and is not an employee, commercial agent, or legal representative of the First Party. All property presentations, unit pricing, payment plans, reservations, and sale contracts are conducted exclusively by the Developer’s authorized sales team, and the Ambassador shall never collect any funds from referred prospects.</p>`,
      arHtml: `<p>1.2 يشارك السفير بصفته الشخصية المستقلة كمرشِّح للعملاء، ولا يُعد موظفاً أو وكيلاً تجارياً أو ممثلاً قانونياً للطرف الأول. ويتولى فريق المبيعات المعتمد لدى المطور حصرياً تقديم العروض والتسعير وخطط السداد وإجراءات الحجز والتعاقد، ويمتنع السفير تماماً عن تحصيل أية مبالغ مالية من العملاء المرشحين.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Second Article | Referral Registration &amp; Protection Window</h2>',
      arHtml: '<h2>البند الثاني | آلية تسجيل الإحالة وفترة الحماية</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>2.1 To qualify a referral, the Ambassador must submit the prospective buyer’s full name and contact details in writing to their designated Selena Salesperson prior to the prospect’s first inquiry or visit. Provided the prospect is not already registered in the Developer’s CRM database within the preceding six months, the referral shall be protected in the Ambassador’s name for (${protDays}) calendar days from written confirmation.</p>`,
      arHtml: `<p>2.1 لاعتماد الإحالة، يقوم السفير بإرسال الاسم الكامل للعميل المرشح وبيانات التواصل معه كتابةً إلى مدير علاقات العملاء المختص لدى سيلينا قبل أول تواصل أو زيارة للعميل. وبشرط عدم سابقة تسجيل العميل بقاعدة بيانات المطور (CRM) خلال الأشهر الستة السابقة، تُحفظ الإحالة باسم السفير لمدة (${protDays}) يوماً ميلادياً من تاريخ التأكيد الكتابي.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Third Article | Ambassador Reward &amp; Entitlement</h2>',
      arHtml: '<h2>البند الثالث | مكافأة السفير وشروط استحقاقها</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>3.1 For each protected referral that results in a completed unit purchase at Veranda Sahl Hasheesh, the Ambassador shall earn a referral reward equal to (${esc(pctStr)}%) of the Net Unit Sale Price set forth in the signed Unit Sale Contract (excluding maintenance deposit, taxes, and administrative fees).</p>`,
      arHtml: `<p>3.1 عن كل إحالة محمية تثمر عن إتمام شراء وحدة بمشروع فيراندا سهل حشيش، يستحق السفير مكافأة إحالة تعادل (${arSafe(esc(pctStr))}%) من صافي ثمن بيع الوحدة الثابت بعقد البيع الموقع (دون وديعة الصيانة والضرائب والمصاريف الإدارية).</p>`,
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>3.2 The referral reward becomes due and payable strictly upon fulfillment of both: (a) signature of the final Unit Sale Contract by the referred Buyer and the Developer, and (b) actual receipt and clearance in the Developer’s bank account of at least (${esc(dpStr)}%) of the total Unit Sale Price as down payment.</p>`,
      arHtml: `<p>3.2 تستحق مكافأة الإحالة وتصبح واجبة الصرف حصراً فور تحقق الشرطين معاً: (أ) توقيع عقد البيع النهائي للوحدة من المشتري المرشح والمطور، و(ب) التحصيل الفعلي في الحساب البنكي للمطور لما لا يقل عن (${arSafe(esc(dpStr))}%) من إجمالي ثمن الوحدة كدفعة تعاقد.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Fourth Article | Payout Method &amp; Designated Account</h2>',
      arHtml: '<h2>البند الرابع | آلية الصرف والحساب البنكي المعتمد</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: hasBankDetails(data)
        ? `<p>4.1 Within (${payDays}) business days of satisfying Article 3.2, the First Party shall transfer the net earned reward (after any statutory withholding required under Egyptian law) to the Ambassador’s bank account specified below—or, upon the Ambassador’s written request if an existing Veranda homeowner, credit the amount directly toward upcoming unit installments or maintenance dues:</p>`
        : `<p>4.1 Within (${payDays}) business days of satisfying Article 3.2, the First Party shall transfer the net earned reward (after any statutory withholding required under Egyptian law) to the Ambassador’s designated bank account—or, upon the Ambassador’s written request if an existing Veranda homeowner, credit the amount directly toward upcoming unit installments or maintenance dues.</p>`,
      arHtml: hasBankDetails(data)
        ? `<p>4.1 خلال (${payDays}) يوم عمل من استيفاء شروط البند (3.2)، يقوم الطرف الأول بتحويل صافي المكافأة المستحقة (بعد خصم أية استقطاعات ضريبية مقررة قانوناً) إلى الحساب البنكي للسفير الموضح أدناه، أو خصمها مباشرةً من الأقساط أو مستحقات الصيانة الخاصة بوحدته في فيراندا بناءً على طلب كتابي منه:</p>`
        : `<p>4.1 خلال (${payDays}) يوم عمل من استيفاء شروط البند (3.2)، يقوم الطرف الأول بتحويل صافي المكافأة المستحقة (بعد خصم أية استقطاعات ضريبية مقررة قانوناً) إلى الحساب البنكي المعتمد للسفير، أو خصمها مباشرةً من الأقساط أو مستحقات الصيانة الخاصة بوحدته في فيراندا بناءً على طلب كتابي منه.</p>`,
    },
    ...(hasBankDetails(data)
      ? [
          {
            section: 'articles' as const,
            kind: 'span' as const,
            spanHtml: buildBankTableHtml(data),
          },
        ]
      : []),
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Fifth Article | Brand Integrity &amp; Confidentiality</h2>',
      arHtml: '<h2>البند الخامس | سمعة العلامة التجارية والسرية</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>5.1 The Ambassador undertakes to uphold the prestige and reputation of Veranda Sahl Hasheesh and Selena Development, refrain from running paid advertisements impersonating official Developer channels or quoting unapproved prices, and maintain strict confidentiality regarding referral terms and buyer transactions.</p>`,
      arHtml: `<p>5.1 يلتزم السفير بالحفاظ على مكانة وسمعة مشروع فيراندا سهل حشيش وشركة سيلينا للتطوير العقاري، والامتناع عن إطلاق إعلانات ممولة تنتحل صفة القنوات الرسمية للمطور أو تقديم وعود سعرية غير معتمدة، مع الالتزام بالسرية التامة لشروط البرنامج ومعاملات المشترين.</p>`,
    },
    {
      section: 'articles',
      kind: 'head',
      enHtml: '<h2>Sixth Article | Term, Governing Law &amp; Counterparts</h2>',
      arHtml: '<h2>البند السادس | المدة والقانون الواجب التطبيق والنسخ</h2>',
    },
    {
      section: 'articles',
      kind: 'prose',
      enHtml: `<p>6.1 This Agreement is valid for (${termMonths}) months from its signing date and renews automatically unless terminated by either party upon (15) days’ written notice, without affecting rewards earned on active protected referrals. Governed by Egyptian law under the jurisdiction of the Red Sea Courts, with the Arabic text prevailing. Executed in two original counterparts, one per party.</p>`,
      arHtml: `<p>6.1 تسري هذه الاتفاقية لمدة (${termMonths}) شهراً من تاريخ التوقيع وتتجدد تلقائياً ما لم ينهها أحد الطرفين بإخطار كتابي قبل (15) يوماً، دون الإخلال بالمكافآت المستحقة عن الإحالات المحمية النشطة. تخضع هذه الاتفاقية للقانون المصري واختصاص محاكم البحر الأحمر، ويسود النص العربي عند التعارض، وحُررت من نسختين أصليتين بيد كل طرف نسخة.</p>`,
    },
  ];
}

export function getPartnerAgreementFilename(
  data: PartnerAgreementData,
  mode: LetterheadOutputMode = 'pdf'
): string {
  const slug = (data.partnerNameEn || data.partnerNameAr || data.refCode || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  const base =
    data.variant === 'agency'
      ? 'Selena_Broker_Agency_Agreement'
      : 'Selena_Ambassador_Agreement';
  const suffix =
    mode === 'customer'
      ? ' - Partner Copy'
      : mode === 'paper'
      ? ' - Plain'
      : ' - Branded';
  return `${base}${slug ? '_' + slug : ''}${suffix}.pdf`;
}

export function buildPartnerAgreementHtml(
  data: PartnerAgreementData,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): string {
  const isAgency = data.variant === 'agency';
  const isCustomer = mode === 'customer';
  const isPaper = mode === 'paper' || isCustomer;
  const dm = parseDateMeta(data.agreementDate);

  const pctNum = Number.isFinite(data.commissionPercent) ? data.commissionPercent : isAgency ? 5 : 2.5;
  const pctStr = Number(pctNum.toFixed(2)).toString();
  const dpNum = Number.isFinite(data.minDownPaymentPercent) ? data.minDownPaymentPercent : 15;
  const dpStr = Number(dpNum.toFixed(1)).toString();
  const protDays = Math.max(1, Math.round(data.leadProtectionDays || 60));
  const payDays = Math.max(1, Math.round(data.payoutBusinessDays || (isAgency ? 30 : 15)));
  const termMonths = Math.max(1, Math.round(data.termMonths || 12));

  const docTitleEn = isAgency
    ? 'Non-Exclusive Agency Agreement'
    : 'Brand Ambassador Agreement';
  const docTitleAr = isAgency
    ? 'اتفاقية وساطة غير حصرية'
    : 'اتفاقية سفير العلامة التجارية';

  const secondRoleEn = isAgency ? 'Second Party / Agency' : 'Second Party / Ambassador';
  const secondRoleAr = isAgency ? 'الطرف الثاني / شركة الوساطة' : 'الطرف الثاني / السفير';

  const summaryCommercialHtml = `
    <table class="quad-tbl summary-quad">
      <colgroup>
        <col style="width:21%" />
        <col style="width:29%" />
        <col style="width:29%" />
        <col style="width:21%" />
      </colgroup>
      <tbody>
        ${dualQuadRow(
          isAgency ? 'Commission Rate:' : 'Referral Reward:',
          `${pctStr}% of Net Unit Price`,
          `${pctStr}% من صافي ثمن الوحدة`,
          isAgency ? 'نسبة العمولة:' : 'نسبة المكافأة:'
        )}
        ${dualQuadRow(
          'Entitlement Trigger:',
          `Signed Contract + ${dpStr}% D/P`,
          `توقيع العقد + سداد ${dpStr}% مقدم`,
          'شرط الاستحقاق:'
        )}
        ${dualQuadRow(
          'Lead Protection:',
          `${protDays} Calendar Days`,
          `${protDays} يوماً ميلادياً`,
          'فترة حماية العميل:'
        )}
        ${dualQuadRow(
          'Agreement Term:',
          `${termMonths} Months (Renewable)`,
          `${termMonths} شهراً (تجدد تلقائياً)`,
          'مدة الاتفاقية:'
        )}
      </tbody>
    </table>`;

  const partyRows: BilingualClauseRow[] = [
    {
      section: 'parties',
      kind: 'prose',
      enHtml: `<p>On ${esc(dm.weekdayEn)}, dated ${esc(dm.dateEn)}, this Agreement was concluded by and between:</p>`,
      arHtml: `<p>إنه في يوم ${esc(dm.weekdayAr)} الموافق ${esc(dm.dateAr)} تحررت هذه الاتفاقية بين كلٍّ من:</p>`,
    },
    {
      section: 'parties',
      kind: 'head',
      enHtml: '<h2 class="party">First Party (Developer):</h2>',
      arHtml: '<h2 class="party">أولاً (المطور العقاري):</h2>',
    },
    {
      section: 'parties',
      kind: 'prose',
      enHtml: `<p>Al Selena Hotels and Development – L.L.C. – incorporated pursuant to Law No. 72 of the year 2017 and its executive regulations, C.R. No. 226893 issued by Cairo Investment Commercial Registry Office, represented by Mr. Shirwan Khalil Hassan in his capacity as Chairman, headquartered at Villa 3 – First Floor – Selena Bay Resort – North Al Ahyaa – Hurghada – Red Sea, developer of “Veranda Sahl Hasheesh Resort”.</p>`,
      arHtml: `<p>شركة السيلينا للفنادق والتطوير العقاري – ذ.م.م. – المؤسسة وفقاً لأحكام القانون رقم 72 لسنة 2017 ولائحته التنفيذية، سجل تجاري رقم 226893 مكتب سجل تجاري استثمار القاهرة، ويمثلها السيد/ شيروان خليل ابراهيم بصفته رئيس مجلس الإدارة، ومقرها فيلا رقم 3 – الدور الأول – قرية سيلينا باي – شمال الأحياء – الغردقة – البحر الأحمر، المطور لمشروع "منتجع فيراندا سهل حشيش".</p>`,
    },
    {
      section: 'parties',
      kind: 'prose',
      enHtml: `<p class="note">(Hereinafter referred to in this Agreement as the “First Party” or the “Developer”)</p>`,
      arHtml: `<p class="note">(يشار إليها في هذه الاتفاقية بـ "الطرف الأول" أو "المطور")</p>`,
    },
    {
      section: 'parties',
      kind: 'head',
      enHtml: `<h2 class="party">${isAgency ? 'Second Party (Brokerage Agency):' : 'Second Party (Brand Ambassador):'}</h2>`,
      arHtml: `<h2 class="party">${isAgency ? 'ثانياً (شركة الوساطة العقارية):' : 'ثانياً (سفير العلامة التجارية):'}</h2>`,
    },
    {
      section: 'parties',
      kind: 'span',
      spanHtml: buildSecondPartyTableHtml(data),
    },
    {
      section: 'parties',
      kind: 'prose',
      enHtml: `<p class="note">(Hereinafter referred to as the “Second Party” or the “${isAgency ? 'Agency' : 'Ambassador'}”)</p>`,
      arHtml: `<p class="note">(يشار إليه في هذه الاتفاقية بـ "الطرف الثاني" أو "${isAgency ? 'شركة الوساطة' : 'السفير'}")</p>`,
    },
    {
      section: 'parties',
      kind: 'head',
      enHtml: '<h2 class="party">Key Commercial Summary:</h2>',
      arHtml: '<h2 class="party">ملخص الشروط التجارية الأساسية:</h2>',
    },
    {
      section: 'parties',
      kind: 'span',
      spanHtml: summaryCommercialHtml,
    },
  ];

  const articleRows = isAgency
    ? buildAgencyArticles(data, pctStr, dpStr, protDays, payDays, termMonths)
    : buildAmbassadorArticles(data, pctStr, dpStr, protDays, payDays, termMonths);

  const allClauseRows = [...partyRows, ...articleRows];

  const stagingRowsHtml = allClauseRows
    .map((r) => {
      if (r.kind === 'head') {
        return `
          <tr class="bi-row head-row" data-section="${r.section}">
            <td colspan="2" class="head-span-cell">
              <div class="bi-head-pair">
                <div class="bi-head-col en" dir="ltr">${r.enHtml || ''}</div>
                <div class="bi-head-col ar" dir="rtl">${r.arHtml || ''}</div>
              </div>
            </td>
          </tr>`;
      }
      if (r.kind === 'span') {
        return `
          <tr class="bi-row span-row" data-section="${r.section}">
            <td colspan="2" class="span-cell">${r.spanHtml || ''}</td>
          </tr>`;
      }
      return `
        <tr class="bi-row" data-section="${r.section}">
          <td class="col-en" dir="ltr">${r.enHtml || ''}</td>
          <td class="col-ar ar" dir="rtl">${r.arHtml || ''}</td>
        </tr>`;
    })
    .join('\n');

  const letterheadTopHtml = `<div class="lh-top" dir="ltr" style="visibility:${
    isPaper ? 'hidden' : 'visible'
  }">${renderBrandHeaderInnerHtml(origin)}</div>`;

  const refEn = data.refCode.trim() ? `<br />Ref: ${esc(data.refCode.trim())}` : '';
  const refAr = data.refCode.trim()
    ? `<br />مرجع: <span class="ltr-in-ar" dir="ltr">${esc(data.refCode.trim())}</span>`
    : '';

  const page1MastheadHtml = `
    <div class="doc-masthead">
      <div class="mh-row mh-title-row">
        <h1 class="mh-en" dir="ltr">${esc(docTitleEn)}</h1>
        <h1 class="mh-ar ar" dir="rtl">${arSafe(esc(docTitleAr))}</h1>
      </div>
      <div class="mh-row mh-sub-row">
        <div class="mh-en hsub" dir="ltr"><b>Veranda Sahl Hasheesh</b> · Date: ${esc(dm.dateEn)}${refEn}</div>
        <div class="mh-ar hsub ar" dir="rtl"><b>فيراندا سهل حشيش</b> · التاريخ: ${esc(dm.dateAr)}${refAr}</div>
      </div>
    </div>
    <div class="rule"></div>
  `;

  const signaturesBlockHtml = `
    <div class="sig-grid">
      <div class="sig-box">
        <div class="sig-blank-area"></div>
        <div class="sig-line"></div>
        <div class="sig-sub">
          <b dir="ltr">${esc(secondRoleEn)}</b>
          <b class="ar sig-ar-lbl" dir="rtl" lang="ar">${arSafe(esc(secondRoleAr))}</b>
        </div>
      </div>
      <div class="sig-box">
        <div class="sig-blank-area"></div>
        <div class="sig-line"></div>
        <div class="sig-sub">
          <b dir="ltr">First Party / Developer</b>
          <b class="ar sig-ar-lbl" dir="rtl" lang="ar">${arSafe('الطرف الأول / المطور')}</b>
        </div>
      </div>
    </div>
  `;

  const brandFootHtml = renderBrandFooterLineHtml(
    `Selena Development · Veranda Sahl Hasheesh · ${isAgency ? 'Non-Exclusive Agency Agreement' : 'Ambassador Agreement'} · <span class="pg-en"></span>`,
    `سيلينا للتطوير العقاري · فيراندا سهل حشيش · ${isAgency ? 'اتفاقية وساطة غير حصرية' : 'اتفاقية سفير العلامة'} · <span class="pg-ar"></span>`
  );

  const pageBottomTemplateHtml = `
    <div class="page-bottom">
      ${signaturesBlockHtml}
      <div class="lh-foot-contract">
        ${brandFootHtml}
      </div>
    </div>`;

  const bleedLeft = isCustomer ? '38.1mm' : '25.4mm';

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${esc(docTitleEn)}${data.partnerNameEn ? ' — ' + esc(data.partnerNameEn) : ''}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" />
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td, th { vertical-align: middle; }
  html, body {
    margin: 0;
    padding: 0;
    background: #fff;
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    color: ${isPaper ? '#000000' : '#09090b'};
    font-size: 14px;
    line-height: 1.4;
  }
  ${buildBrandHeaderFooterCss()}
  ${isPaper ? `body.paper-mode, body.paper-mode * { color: #000000 !important; }` : ''}
  .ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 12.6px;
    line-height: 1.48;
  }
  .mono {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-variant-numeric: tabular-nums;
  }
  .ar-paren-lock {
    white-space: nowrap;
    display: inline-block;
  }
  .ltr-in-ar {
    font-family: Calibri, 'Carlito', 'IBM Plex Sans Arabic', Arial, Helvetica, sans-serif;
    direction: ltr;
    unicode-bidi: isolate;
    display: inline;
  }
  .a4-page {
    --lh-bleed-left: ${bleedLeft};
    width: 210mm;
    height: 297mm;
    margin: 0 auto;
    padding: ${
      isCustomer
        ? '20mm 12.7mm 10.5mm 38.1mm'
        : isPaper
        ? '20mm 25.4mm 10.5mm 25.4mm'
        : '15mm 25.4mm 10.5mm 25.4mm'
    };
    background: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .a4-page:last-of-type {
    page-break-after: auto;
    break-after: auto;
  }
  .page-top { flex-shrink: 0; }
  .page-body { flex: 1 1 auto; min-height: 0; overflow: hidden; }
  .page-bottom { flex-shrink: 0; padding-top: 4.5mm; }

  .lh-top {
    display: flex;
    min-height: 10mm;
    align-items: center;
    justify-content: space-between;
    /* Branded: 15.0mm top + 10.0mm logo + 10.0mm gap = 35.0mm | Plain: 40.0mm */
    margin-bottom: 10mm;
  }
  .lh-top img,
  .lh-brand-logo,
  .lh-logo {
    height: 10mm !important;
    width: auto !important;
    max-width: 52mm !important;
    object-fit: contain !important;
    display: block !important;
  }
  .lh-foot-contract {
    margin-top: ${isPaper ? '4.8mm' : '3.5mm'};
    padding-top: 1mm;
  }
  body.paper-mode .lh-brand-foot-line {
    display: none !important;
  }
  body.paper-mode .lh-brand-foot-meta {
    margin-top: 2.5mm !important;
  }

  .doc-masthead {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-bottom: 1.6mm;
  }
  .mh-row {
    display: table;
    width: 100%;
    table-layout: fixed;
  }
  .mh-row > .mh-en,
  .mh-row > .mh-ar {
    display: table-cell;
    width: 50%;
    vertical-align: baseline;
  }
  .mh-title-row { margin-bottom: 2px; }
  .mh-en { text-align: left; padding-right: 6px; }
  .mh-ar { text-align: right; padding-left: 6px; padding-right: 2px; }
  h1,
  .doc-masthead h1.mh-en {
    font-family: Calibri, 'Carlito', Arial, Helvetica, sans-serif;
    font-size: 17px !important;
    font-weight: 700 !important;
    margin: 0;
    color: ${isPaper ? '#000000' : '#09090b'};
    line-height: 22px !important;
  }
  h1.mh-ar,
  .doc-masthead h1.mh-ar {
    font-family: 'IBM Plex Sans Arabic', Calibri, Arial, Helvetica, sans-serif;
    font-size: 17px !important;
    font-weight: 700 !important;
    line-height: 22px !important;
    color: ${isPaper ? '#000000' : '#09090b'};
    position: relative;
    top: 1.5px;
  }
  .hsub,
  .doc-masthead .hsub.mh-en {
    color: ${isPaper ? '#000000' : '#52525b'};
    font-size: 13.5px !important;
    line-height: 18.5px !important;
    margin: 0;
  }
  .hsub b { color: ${isPaper ? '#000000' : '#09090b'}; font-weight: 700; }
  .hsub.mh-ar,
  .doc-masthead .hsub.mh-ar {
    font-size: 12.8px !important;
    line-height: 18.5px !important;
    position: relative;
    top: 0.5px;
  }
  .rule {
    height: 0.9px;
    background: ${isPaper ? '#000000' : '#27272a'};
    margin: 0 0 2.2mm;
  }

  table.bi-grid {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  table.bi-grid td.col-en {
    vertical-align: top;
    padding: 3px 10px 7px 1px;
    border-right: 0.6px solid #e4e4e7;
    text-align: justify;
  }
  table.bi-grid td.col-ar {
    vertical-align: top;
    padding: 3px 2px 7px 10px;
    text-align: justify;
  }
  table.bi-grid td.span-cell { padding: 2px 0 6px; }
  table.bi-grid td.head-span-cell { padding: 8px 0 3px; }
  table.bi-grid tbody tr.head-row:first-child td.head-span-cell { padding-top: 2px; }
  .bi-head-pair {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: baseline;
  }
  .bi-head-col.en {
    padding-right: 10px;
    border-right: 0.6px solid #e4e4e7;
  }
  .bi-head-col.ar {
    padding-left: 10px;
  }

  h2 {
    margin: 0;
    padding: 3px 0 2px;
    font-size: 14px;
    font-weight: 700;
    line-height: 1.3;
    color: ${isPaper ? '#000000' : '#09090b'};
    text-align: left;
  }
  .ar h2, td.col-ar h2, .bi-head-col.ar h2 {
    font-size: 12.6px;
    line-height: 1.35;
    text-align: right;
  }
  p { margin: 0; text-align: justify; }
  p.note { color: ${isPaper ? '#000000' : '#3f3f46'}; font-size: 13px; }
  td.col-ar p.note { font-size: 11.7px; }

  table.quad-tbl {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 13.2px;
    margin: 1px 0 2px;
  }
  table.quad-tbl th,
  table.quad-tbl td {
    border: none;
    border-bottom: 0.6px solid #eceff3;
    padding: 2.5px 4px;
    vertical-align: middle;
    line-height: 1.25;
    word-break: break-word;
  }
  table.quad-tbl th.q-lbl-en {
    font-weight: 700;
    text-align: left;
    color: ${isPaper ? '#000000' : '#18181b'};
  }
  table.quad-tbl th.q-lbl-ar {
    font-weight: 600;
    text-align: right;
    font-size: 11.4px;
    color: ${isPaper ? '#000000' : '#18181b'};
  }
  table.quad-tbl td.q-val-en { text-align: left; }
  table.quad-tbl td.q-val-mid { text-align: center; font-weight: 600; }
  table.quad-tbl td.q-val-ar { text-align: right; font-size: 11.6px; }
  table.quad-tbl td.q-val-ar.mono { font-size: 13px; }

  /* Page 1: Keep Full 14px/12.6px Scale With Tighter Vertical Spacing + 20mm Signature Zone */
  .partner-page-1 .lh-top {
    margin-bottom: 10mm;
  }
  .partner-page-1 .doc-masthead {
    padding-bottom: 1.2mm;
  }
  .partner-page-1 .rule {
    margin-bottom: 1.6mm;
  }
  .partner-page-1 .sig-blank-area {
    min-height: 20mm;
  }
  .partner-page-1 .page-body {
    font-size: 14px;
    line-height: 1.24;
  }
  .partner-page-1 .page-body .ar {
    font-size: 12.6px;
    line-height: 1.32;
  }
  .partner-page-1 table.bi-grid td.col-en {
    padding: 1.5px 10px 3px 1px;
  }
  .partner-page-1 table.bi-grid td.col-ar {
    padding: 1.5px 2px 3px 10px;
  }
  .partner-page-1 table.bi-grid td.head-span-cell {
    padding: 3.5px 0 1.5px;
  }
  .partner-page-1 table.quad-tbl th,
  .partner-page-1 table.quad-tbl td {
    padding: 1.6px 4px;
    line-height: 1.2;
  }

  .sig-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 24px;
    align-items: end;
  }
  .sig-box {
    padding: 4px 2px 2px;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
  }
  .sig-blank-area {
    flex: 1 1 auto;
    min-height: 18px;
  }
  .sig-line {
    border-bottom: 0.8px solid ${isPaper ? '#000000' : '#52525b'};
    margin-bottom: 4px;
    width: 100%;
  }
  .sig-sub {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    line-height: 1.22;
    font-size: 11.2px;
  }
  .sig-sub b { font-weight: 700; font-size: 11px; white-space: nowrap; }
  .sig-sub b.sig-ar-lbl { font-weight: 600 !important; font-size: 9.8px !important; }

  .page-num-row {
    display: flex;
    align-items: baseline;
    justify-content: center;
    gap: 5px;
    margin-top: 2.4mm;
    font-size: 9.6px;
    line-height: 1.15;
    color: ${isPaper ? '#000000' : '#52525b'};
    font-weight: 600;
  }
  .page-num-row.page-num-under { margin-top: 0.9mm; }
  .page-num-row .pg-ar { font-size: 9px !important; font-weight: 600 !important; }
  .page-num-row .pg-dot { color: ${isPaper ? '#000000' : '#a1a1aa'}; }

  #partner-staging {
    position: absolute;
    left: -9999px;
    top: 0;
    width: 159.2mm;
    visibility: hidden;
  }

  @media screen {
    html, body { background: #52525b; padding: 4mm 0; }
    .a4-page { margin: 5mm auto; box-shadow: 0 6px 28px rgba(0, 0, 0, 0.28); }
  }
  @media print {
    html, body { background: #fff; padding: 0; }
    .a4-page { margin: 0; box-shadow: none; }
  }
</style>
</head>
<body class="${isPaper ? 'paper-mode' : ''}">
  <div id="partner-staging">
    <table>
      <tbody id="partner-staging-tbody">
        ${stagingRowsHtml}
      </tbody>
    </table>
  </div>

  <div id="partner-pages-root"></div>

  <script>
  (function paginatePartnerAgreement() {
    var root = document.getElementById('partner-pages-root');
    var stagingBody = document.getElementById('partner-staging-tbody');
    var stagingWrap = document.getElementById('partner-staging');
    if (!root || !stagingBody) return;

    var lhHtml = ${JSON.stringify(letterheadTopHtml)};
    var mastheadHtml = ${JSON.stringify(page1MastheadHtml)};
    var bottomHtml = ${JSON.stringify(pageBottomTemplateHtml)};

    function makePage(isFirst) {
      var page = document.createElement('div');
      page.className = 'a4-page' + (isFirst ? ' partner-page-1' : '');
      page.innerHTML =
        '<div class="page-top">' + lhHtml + (isFirst ? mastheadHtml : '') + '</div>' +
        '<div class="page-body"><table class="bi-grid"><colgroup><col style="width:50%"/><col style="width:50%"/></colgroup><tbody></tbody></table></div>' +
        bottomHtml;
      root.appendChild(page);
      return page;
    }

    var allRows = Array.prototype.slice.call(stagingBody.children);
    var partyRows = [];
    var articleRows = [];
    for (var i = 0; i < allRows.length; i++) {
      if (allRows[i].getAttribute('data-section') === 'parties') {
        partyRows.push(allRows[i]);
      } else {
        articleRows.push(allRows[i]);
      }
    }

    var p1 = makePage(true);
    var p1Tbody = p1.querySelector('tbody');
    for (var k = 0; k < partyRows.length; k++) {
      p1Tbody.appendChild(partyRows[k]);
    }

    if (articleRows.length > 0) {
      var curPage = makePage(false);
      var curTbody = curPage.querySelector('tbody');
      var curBody = curPage.querySelector('.page-body');

      for (var a = 0; a < articleRows.length; a++) {
        var row = articleRows[a];
        curTbody.appendChild(row);
        if (curTbody.children.length > 1 && curBody.scrollHeight > curBody.clientHeight + 1) {
          curTbody.removeChild(row);
          var carryHead = null;
          var lastEl = curTbody.lastElementChild;
          if (lastEl && lastEl.classList.contains('head-row') && curTbody.children.length > 1) {
            carryHead = lastEl;
            curTbody.removeChild(carryHead);
          }
          curPage = makePage(false);
          curTbody = curPage.querySelector('tbody');
          curBody = curPage.querySelector('.page-body');
          if (carryHead) curTbody.appendChild(carryHead);
          curTbody.appendChild(row);
        }
      }
    }

    if (stagingWrap && stagingWrap.parentNode) {
      stagingWrap.parentNode.removeChild(stagingWrap);
    }

    var p1Body = p1.querySelector('.page-body');
    if (p1Body && p1Body.scrollHeight > p1Body.clientHeight + 1) {
      var ratio = (p1Body.clientHeight - 2) / p1Body.scrollHeight;
      if (ratio < 1 && ratio > 0.78) {
        var inner = document.createElement('div');
        while (p1Body.firstChild) inner.appendChild(p1Body.firstChild);
        inner.style.transformOrigin = 'top center';
        inner.style.transform = 'scale(' + ratio.toFixed(4) + ')';
        inner.style.width = (100 / ratio).toFixed(2) + '%';
        inner.style.marginLeft = (((1 - 1 / ratio) * 50)).toFixed(2) + '%';
        p1Body.appendChild(inner);
      }
    }

    var pages = Array.prototype.slice.call(document.querySelectorAll('.a4-page'));
    for (var idx = 0; idx < pages.length; idx++) {
      var enS = pages[idx].querySelector('.pg-en');
      var arS = pages[idx].querySelector('.pg-ar');
      if (enS) enS.textContent = 'Page ' + (idx + 1) + ' of ' + pages.length;
      if (arS) arS.textContent = 'صفحة ' + (idx + 1) + ' من ' + pages.length;
    }
  })();
  </script>
</body>
</html>`;
}

export async function buildPartnerAgreementPdfBlob(
  data: PartnerAgreementData,
  origin = typeof window !== 'undefined' ? window.location.origin : '',
  mode: LetterheadOutputMode = 'pdf'
): Promise<{ blob: Blob; filename: string }> {
  const html = buildPartnerAgreementHtml(data, origin, mode);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = '220mm';
  iframe.style.height = '310mm';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    await new Promise<void>((resolve) => {
      iframe.onload = () => resolve();
      iframe.srcdoc = html;
    });

    const idoc = iframe.contentDocument;
    if (!idoc) throw new Error('Could not initialize Partner Agreement PDF renderer.');

    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
      await Promise.race([
        Promise.all([
          document.fonts.load('400 14px Carlito'),
          document.fonts.load('700 14px Carlito'),
          document.fonts.load('400 14px "IBM Plex Sans Arabic"'),
          document.fonts.load('700 14px "IBM Plex Sans Arabic"'),
          document.fonts.ready,
        ]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    }
    if (idoc.fonts && idoc.fonts.ready) {
      await Promise.race([
        Promise.all([
          idoc.fonts.load ? idoc.fonts.load('400 14px Carlito') : Promise.resolve(),
          idoc.fonts.load ? idoc.fonts.load('700 14px Carlito') : Promise.resolve(),
          idoc.fonts.load ? idoc.fonts.load('400 14px "IBM Plex Sans Arabic"') : Promise.resolve(),
          idoc.fonts.load ? idoc.fonts.load('700 14px "IBM Plex Sans Arabic"') : Promise.resolve(),
          idoc.fonts.ready,
        ]),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
    }

    const imgs = Array.from(idoc.querySelectorAll('img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((res) => {
              img.onload = () => res();
              img.onerror = () => res();
            })
      )
    );
    await new Promise((r) => setTimeout(r, 120));

    const h2cFixStyle = idoc.createElement('style');
    h2cFixStyle.textContent = `
      .page-body { overflow: visible !important; }
      table.quad-tbl th, table.quad-tbl td { padding-top: 1.5px !important; padding-bottom: 3px !important; }
      .partner-page-1 table.quad-tbl th, .partner-page-1 table.quad-tbl td { padding-top: 1px !important; padding-bottom: 2px !important; }
      .sig-sub { position: relative; top: -1px; }
    `;
    idoc.head.appendChild(h2cFixStyle);

    const pages = Array.from(idoc.querySelectorAll<HTMLElement>('.a4-page'));
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

    for (let i = 0; i < pages.length; i++) {
      if (i > 0) doc.addPage('a4', 'portrait');
      const pageEl = pages[i];
      pageEl.style.boxShadow = 'none';
      pageEl.style.margin = '0';
      const canvas = await html2canvas(pageEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });
      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      doc.addImage(imgData, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
    }

    return {
      blob: doc.output('blob'),
      filename: getPartnerAgreementFilename(data, mode),
    };
  } finally {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }
}
