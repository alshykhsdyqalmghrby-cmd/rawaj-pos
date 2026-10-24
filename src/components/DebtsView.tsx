/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { HandCoins, PlusCircle, Search, X, Check, ArrowRightLeft, Calendar, Trash2, ArrowLeft, ArrowRight } from "lucide-react";
import { Debt } from "../types";
import { LanguageCode, getTranslatedCurrency } from "../translations";

const t: Record<LanguageCode, {
  title: string;
  subtitle: string;
  addNewDebt: string;
  totalOutstanding: string;
  customerDues: string;
  staffAdvances: string;
  supplierDues: string;
  searchDebtor: string;
  allTypes: string;
  allStatuses: string;
  pendingOpenOverdue: string;
  partiallyPaid: string;
  fullyPaid: string;
  repaymentProgress: string;
  principal: string;
  paid: string;
  remaining: string;
  dueLabel: string;
  openTerm: string;
  payInstallment: string;
  noDebtsFound: string;
  registerInstallmentTitle: string;
  registerInstallmentSub: string;
  debtorNameLabel: string;
  totalRemainingLabel: string;
  receivedAmountLabel: string;
  installmentNoteLabel: string;
  installmentNotePlaceholder: string;
  saveReceiptBtn: string;
  cancelBtn: string;
  registerDebtTitle: string;
  registerDebtSub: string;
  debtorTypeLabel: string;
  localCustomer: string;
  shopEmployeeAdvance: string;
  supplierDebt: string;
  fullNameLabel: string;
  debtorNamePlaceholder: string;
  claimAmountLabel: string;
  dueDateLabel: string;
  contactPhoneLabel: string;
  purposeLabel: string;
  purposePlaceholder: string;
  saveDebtBtn: string;
  alertWriteDebtorName: string;
  alertInvalidAmount: string;
  alertInvalidInstallmentAmount: string;
  alertInstallmentTooLarge: string;
  alertInstallmentSuccess: string;
  paidStatus: string;
  partialStatus: string;
  pendingStatus: string;
}> = {
  ar: {
    title: "الديون والذمم والمدفوعات الآجلة",
    subtitle: "تتبع مستحقات العملاء، سلف الموظفين، وأقساط فواتير الشراء",
    addNewDebt: "تسجيل دين جديد",
    totalOutstanding: "إجمالي المطالبات القائمة",
    customerDues: "ذمم العملاء",
    staffAdvances: "سلف العمال",
    supplierDues: "مستحقات الموردين",
    searchDebtor: "بحث باسم المدين...",
    allTypes: "كل أنواع الذمم",
    allStatuses: "كل الحالات",
    pendingOpenOverdue: "قائم / معلق (Pending / Open / Overdue)",
    partiallyPaid: "قيد السداد (Partial Payment)",
    fullyPaid: "مسدد بالكامل (Fully Paid)",
    repaymentProgress: "نسبة سداد الدين",
    principal: "الأصلي",
    paid: "المدفوع",
    remaining: "المتبقي",
    dueLabel: "استحقاق",
    openTerm: "مفتوح",
    payInstallment: "دفع قسط",
    noDebtsFound: "لا توجد ذمم معلقة للأولويات والمصافي المختارة.",
    registerInstallmentTitle: "تسجيل قسط / دفعة مالية",
    registerInstallmentSub: "تسجيل المقبوضات من المدين وتقليص التزامه بالدفاتر",
    debtorNameLabel: "اسم المدين",
    totalRemainingLabel: "المتبقي الكلي:",
    receivedAmountLabel: "مبلغ الدفعة العينية المستلمة",
    installmentNoteLabel: "البيان / ملاحظة القسط",
    installmentNotePlaceholder: "مثال: دفعة نقدية مستلمة بالمحل",
    saveReceiptBtn: "إقرار استلام السداد وقيد الدفتر",
    cancelBtn: "إلغاء",
    registerDebtTitle: "تسجيل وعاء مديونية جديد",
    registerDebtSub: "تقييد الدين في الدفاتر وضمان قيده ضد الهوية المحددة",
    debtorTypeLabel: "نوع المدين والذمة *",
    localCustomer: "عميل محلي",
    shopEmployeeAdvance: "موظف بالمتجر (سلفة)",
    supplierDebt: "مورد (دين توريد)",
    fullNameLabel: "الاسم الكامل *",
    debtorNamePlaceholder: "اسم المدين",
    claimAmountLabel: "مبلغ المطالبة",
    dueDateLabel: "تاريخ الاستحقاق المحتمل",
    contactPhoneLabel: "رقم الاتصال هاتف",
    purposeLabel: "البيان والسبب (ملاحظة)",
    purposePlaceholder: "مثال: فاتورة توريد طاولات قهوة",
    saveDebtBtn: "تسجيل وحفظ مستند الدين",
    alertWriteDebtorName: "يرجى كتابة اسم المدين الملتزم!",
    alertInvalidAmount: "الرجاء تحديد مبلغ التزام التزام صحيح أكبر من 0",
    alertInvalidInstallmentAmount: "ادخل مبلغ دفعة صحيح",
    alertInstallmentTooLarge: "الدفعة كبيرة! المتبقي المتبقي الفعلي المأخوذ هو",
    alertInstallmentSuccess: "✅ تم قيد الدفعة الحركية بنجاح وموازنة البيانات!",
    paidStatus: "مسدد",
    partialStatus: "سداد جزئي",
    pendingStatus: "قائم",
  },
  en: {
    title: "Debts, Liabilities & Accounts Receivable",
    subtitle: "Track customer balances, employee advances, and supply invoice payment plans",
    addNewDebt: "Register New Debt",
    totalOutstanding: "Total Outstanding Demands",
    customerDues: "Customer Receivables",
    staffAdvances: "Staff Advances",
    supplierDues: "Supplier Payables",
    searchDebtor: "Search debtor name...",
    allTypes: "All Asset Types",
    allStatuses: "All Statuses",
    pendingOpenOverdue: "Pending / Open / Overdue Status",
    partiallyPaid: "Partially Paid (Installments begun)",
    fullyPaid: "Fully Settled & Closed",
    repaymentProgress: "Repayment Progress Ratio",
    principal: "Principal",
    paid: "Settled Paid",
    remaining: "Out Balance",
    dueLabel: "Due date",
    openTerm: "Open Term",
    payInstallment: "Add Repayment",
    noDebtsFound: "No liabilities match your criteria currently.",
    registerInstallmentTitle: "Record Installment Receipt",
    registerInstallmentSub: "Settle direct client cash and offset physical ledger immediately",
    debtorNameLabel: "Debtor Name",
    totalRemainingLabel: "Outstanding balance:",
    receivedAmountLabel: "Received Installment Cash",
    installmentNoteLabel: "Installment Journal Memo",
    installmentNotePlaceholder: "e.g., Cash installment dropped at cashier counter",
    saveReceiptBtn: "Post Settlement Receipt",
    cancelBtn: "Cancel",
    registerDebtTitle: "Register New Outstanding Liability",
    registerDebtSub: "Bind debt records in balance registries secure in real-time database",
    debtorTypeLabel: "Classify Debtor and Asset type *",
    localCustomer: "Local Customer",
    shopEmployeeAdvance: "Shop Staff Advance",
    supplierDebt: "Vendor / Supplier Invoice",
    fullNameLabel: "Authorized Name *",
    debtorNamePlaceholder: "Legal Name",
    claimAmountLabel: "Accrued Principal",
    dueDateLabel: "Agreed Payment Due Date",
    contactPhoneLabel: "Mobile / Phone Contact",
    purposeLabel: "Liability Reason (Description)",
    purposePlaceholder: "e.g., Supply plan of luxury coffee bean sacks",
    saveDebtBtn: "Save & Lock Liability Deed",
    alertWriteDebtorName: "Please write the committed debtor's full name!",
    alertInvalidAmount: "Please specify an original liability claim greater than 0",
    alertInvalidInstallmentAmount: "Please set a correct positive installment amount",
    alertInstallmentTooLarge: "Repayment exceeds remaining limit! Maximum balance outstanding is",
    alertInstallmentSuccess: "✅ Repayment successfully logged and accounts reconciled!",
    paidStatus: "Settled",
    partialStatus: "Partial",
    pendingStatus: "Pending",
  },
  fr: {
    title: "Dettes, Créances & Restants Dûs",
    subtitle: "Suivi des comptes clients, avances sur salaires et traites fournisseurs",
    addNewDebt: "Enregistrer une créance",
    totalOutstanding: "Total des créances actives",
    customerDues: "Créances Clients",
    staffAdvances: "Avances Employés",
    supplierDues: "Dettes Fournisseurs",
    searchDebtor: "Rechercher un débiteur...",
    allTypes: "Tous les types",
    allStatuses: "Tous les états",
    pendingOpenOverdue: "Impayé / En suspens / Échu",
    partiallyPaid: "Paiement partiel",
    fullyPaid: "Totalement soldé",
    repaymentProgress: "Progression du remboursement",
    principal: "Montant Initial",
    paid: "Déjà payé",
    remaining: "Solde Restant",
    dueLabel: "Échéance",
    openTerm: "Sans limite",
    payInstallment: "Encaisser un acompte",
    noDebtsFound: "Aucune dette enregistrée ne correspond à vos filtres.",
    registerInstallmentTitle: "Enregistrer un versement",
    registerInstallmentSub: "Saisir les encaissements pour réduire le passif",
    debtorNameLabel: "Nom du débiteur",
    totalRemainingLabel: "Solde restant dû :",
    receivedAmountLabel: "Montant de l'acompte perçu",
    installmentNoteLabel: "Référence ou mémo du paiement",
    installmentNotePlaceholder: "Ex: Acompte remis en main propre",
    saveReceiptBtn: "Valider et inscrire le versement",
    cancelBtn: "Annuler",
    registerDebtTitle: "Inscrire une nouvelle créance",
    registerDebtSub: "Consigner un solde dû dans les écritures de l'exercice",
    debtorTypeLabel: "Type de tiers / compte *",
    localCustomer: "Client local",
    shopEmployeeAdvance: "Acompte sur salaire",
    supplierDebt: "Facture fournisseur échue",
    fullNameLabel: "Nom du tiers concerné *",
    debtorNamePlaceholder: "Nom complet",
    claimAmountLabel: "Montant de la créance",
    dueDateLabel: "Date d'échéance convenue",
    contactPhoneLabel: "Numéro de téléphone",
    purposeLabel: "Justification de la créance (Note)",
    purposePlaceholder: "Ex: Facture de livraison mobilier",
    saveDebtBtn: "Enregistrer la créance",
    alertWriteDebtorName: "Veuillez saisir le nom complet du débiteur !",
    alertInvalidAmount: "Veuillez saisir un montant de créance initial supérieur à 0 !",
    alertInvalidInstallmentAmount: "Veuillez entrer un montant de versement valide !",
    alertInstallmentTooLarge: "Versement trop élevé ! Le solde restant exact est de",
    alertInstallmentSuccess: "✅ Versement enregistré avec succès et écritures mises à jour !",
    paidStatus: "Soldé",
    partialStatus: "Partiel",
    pendingStatus: "Dû",
  },
  de: {
    title: "Außenstände & Schuldbuch",
    subtitle: "Umsatzforderungen, Gehaltsvorschüsse für Mitarbeiter und Lieferantenverbindlichkeiten",
    addNewDebt: "Forderung buchen",
    totalOutstanding: "Gesamte offene Beträge",
    customerDues: "Kundenforderungen",
    staffAdvances: "Mitarbeiter-Vorschüsse",
    supplierDues: "Lieferantenverbindlichkeiten",
    searchDebtor: "Schuldner suchen...",
    allTypes: "Alle Kontoklassen",
    allStatuses: "Alle Zustände",
    pendingOpenOverdue: "Ausstehend / Offen / Überfällig",
    partiallyPaid: "Teilweise beglichen",
    fullyPaid: "Vollständig ausgeglichen",
    repaymentProgress: "Zahlungsfortschritt",
    principal: "Nennbetrag",
    paid: "Abgezahlt",
    remaining: "Offener Restsaldo",
    dueLabel: "Fälligkeit",
    openTerm: "Unbefristet",
    payInstallment: "Rate buchen",
    noDebtsFound: "Keine übereinstimmenden Einträge für gewählte Filter gefunden.",
    registerInstallmentTitle: "Ratenzahlung erfassen",
    registerInstallmentSub: "Eingehende Zahlungen direkt verbuchen und Kontostand korrigieren",
    debtorNameLabel: "Name des Schuldners",
    totalRemainingLabel: "Offene Gesamtschuld:",
    receivedAmountLabel: "Erhaltene Rate",
    installmentNoteLabel: "Buchungsvermerk / Notiz",
    installmentNotePlaceholder: "Z.B. Barzahlung im Ladenlokal",
    saveReceiptBtn: "Zahlung verbuchen",
    cancelBtn: "Abbrechen",
    registerDebtTitle: "Neue Forderung einbuchen",
    registerDebtSub: "Erfassen Sie einen offenen Posten zur sicheren fortlaufenden Abstimmung",
    debtorTypeLabel: "Art des Schuldnerkontos *",
    localCustomer: "Lokaler Kunde",
    shopEmployeeAdvance: "Vorschuss an Mitarbeiter",
    supplierDebt: "Wareneingangsschulden Lieferant",
    fullNameLabel: "Vollständiger Name des Schuldners *",
    debtorNamePlaceholder: "Name",
    claimAmountLabel: "Forderungsbetrag",
    dueDateLabel: "Voraussichtlicher Fälligkeitstermin",
    contactPhoneLabel: "Telefonnummer",
    purposeLabel: "Zweck oder Beleggrund (Kommentar)",
    purposePlaceholder: "Z.B. Rechnung über Kaffeemaschinenlieferung",
    saveDebtBtn: "Forderungsbeleg speichern",
    alertWriteDebtorName: "Bitte geben Sie den Namen des Schuldners an!",
    alertInvalidAmount: "Bitte geben Sie einen gültigen Betrag größer als 0 an!",
    alertInvalidInstallmentAmount: "Bitte geben Sie einen gültigen Zahlungsbetrag ein!",
    alertInstallmentTooLarge: "Überzahlung! Der offene Restsaldo beträgt maximal",
    alertInstallmentSuccess: "✅ Zahlung erfolgreich verbucht und Saldo abgeglichen!",
    paidStatus: "Beglichen",
    partialStatus: "Teilweise",
    pendingStatus: "Offen",
  },
  es: {
    title: "Cuentas por Cobrar, Deudas y Liquidaciones",
    subtitle: "Historial de saldos a favor con clientes, adelantos a colaboradores y plazos de proveedores",
    addNewDebt: "Emitir Deuda Nueva",
    totalOutstanding: "Total de Reclamaciones Pendientes",
    customerDues: "Saldos de Clientes",
    staffAdvances: "Adelantos de Personal",
    supplierDues: "Cuentas de Proveedores",
    searchDebtor: "Buscar deudor...",
    allTypes: "Todos los Tipos de Cuenta",
    allStatuses: "Todos los Estados",
    pendingOpenOverdue: "Pendiente / Activa / Vencida",
    partiallyPaid: "Pago Parcial en Curso",
    fullyPaid: "Totalmente Liquidada & Cerrada",
    repaymentProgress: "Progreso de Amortización",
    principal: "Principal Original",
    paid: "Monto Abonado",
    remaining: "Saldo Restante",
    dueLabel: "Vencimiento",
    openTerm: "Plazo Abierto",
    payInstallment: "Registrar Abono",
    noDebtsFound: "No existen registros de deuda con las condiciones seleccionadas.",
    registerInstallmentTitle: "Registrar Abono o Cuota",
    registerInstallmentSub: "Sellar entregas de efectivo directo y reducir deuda en el libro diario",
    debtorNameLabel: "Nombre del Deudor",
    totalRemainingLabel: "Saldo insoluto actual:",
    receivedAmountLabel: "Monto del Abono Recibido",
    installmentNoteLabel: "Comentario o Concepto del Abono",
    installmentNotePlaceholder: "Ej: Entrega de parcialidad en ventanilla",
    saveReceiptBtn: "Validar Pago & Conciliar Libro",
    cancelBtn: "Cancelar",
    registerDebtTitle: "Abarcar Nuevo Registro de Deuda",
    registerDebtSub: "Grabar deuda en los registros financieros con asignación de identidad formal",
    debtorTypeLabel: "Tipo de deudor y activo correspondidos *",
    localCustomer: "Cliente Local",
    shopEmployeeAdvance: "Adelanto a Empleado",
    supplierDebt: "Factura de Compra / Proveedor",
    fullNameLabel: "Nombre Autorizado Completo *",
    debtorNamePlaceholder: "Nombre",
    claimAmountLabel: "Importe Nominal",
    dueDateLabel: "Fecha Límite Acordada",
    contactPhoneLabel: "Teléfono de Contacto",
    purposeLabel: "Detalle / Causa del Saldo (Glosa)",
    purposePlaceholder: "Ej: Convenio de suministro sacos de granos",
    saveDebtBtn: "Emitir Deuda Definitiva",
    alertWriteDebtorName: "¡Por favor, escriba el nombre completo del deudor!",
    alertInvalidAmount: "¡Introduzca un saldo original nominal mayor que 0!",
    alertInvalidInstallmentAmount: "¡Ingrese un monto de abono correcto y positivo!",
    alertInstallmentTooLarge: "¡El abono excede el saldo restante! El importe insoluto real es de",
    alertInstallmentSuccess: "¡✅ Abono procesado con éxito y cuentas cuadradas en caja!",
    paidStatus: "Pagado",
    partialStatus: "Parcial",
    pendingStatus: "Activa",
  },
  hi: {
    title: "ऋण, उधारी और भुगतान ट्रैकिंग",
    subtitle: "ग्राहकों के खातों, कर्मचारियों के अग्रिम भुगतानों और आपूर्तिकर्ताओं की किस्तों का ट्रैक रखें",
    addNewDebt: "नई उधारी दर्ज करें",
    totalOutstanding: "कुल बकाया मांग",
    customerDues: "ग्राहक उधारी",
    staffAdvances: "स्टाफ अग्रिम",
    supplierDues: "आपूर्तिकर्ता देय राशि",
    searchDebtor: "देनदार खोजें...",
    allTypes: "उधारी के सभी प्रकार",
    allStatuses: "सभी स्थितियाँ",
    pendingOpenOverdue: "लंबित / खुली / अतिदेय",
    partiallyPaid: "आंशिक भुगतान (Partial Payment)",
    fullyPaid: "पूर्ण भुगतान (Fully Settled)",
    repaymentProgress: "उधारी भुगतान प्रगति दर",
    principal: "मूल राशि",
    paid: "चुकाया गया",
    remaining: "शेष राशि",
    dueLabel: "देय तिथि",
    openTerm: "कोई सीमा नहीं",
    payInstallment: "किस्त चुकाएं",
    noDebtsFound: "चयनित फिल्टर से मेल खाता कोई ऋण नहीं मिला।",
    registerInstallmentTitle: "किस्त रसीद दर्ज करें",
    registerInstallmentSub: "प्राप्त नकद भुगतानों को बहीखाता में दर्ज करके शेष राशि घटाएं",
    debtorNameLabel: "देनदार का नाम",
    totalRemainingLabel: "कुल बकाया राशि:",
    receivedAmountLabel: "प्राप्त किस्त राशि",
    installmentNoteLabel: "किस्त विवरण मेमो",
    installmentNotePlaceholder: "उदा: दुकान पर काउंटर पर नकद दिया गया",
    saveReceiptBtn: "भुगतान रसीद पोस्ट करें",
    cancelBtn: "रद्द करें",
    registerDebtTitle: "नया उधारी खाता दर्ज करें",
    registerDebtSub: "सुरक्षित डेटाबेस बही खातों में नई उधारी या देनदारी विवरण सुरक्षित करें",
    debtorTypeLabel: "देनدار और उधारी प्रकार चुनें *",
    localCustomer: "स्थानीय ग्राहक",
    shopEmployeeAdvance: "स्टाफ एडवांस",
    supplierDebt: "आपूर्तिकर्ता आपूर्ति बिल",
    fullNameLabel: "अधिकृत नाम *",
    debtorNamePlaceholder: "पूरा नाम",
    claimAmountLabel: "उधारी राशि",
    dueDateLabel: "सहमति भुगतान देय तिथि",
    contactPhoneLabel: "संपर्क मोबाइल नंबर",
    purposeLabel: "उधारी लेने का कारण / विवरण",
    purposePlaceholder: "उदा: कॉफी बीन्स की आपूर्ति का बिल",
    saveDebtBtn: "उधारी दस्तावेज सुरक्षित करें",
    alertWriteDebtorName: "कृपया देनदार का सही पूरा नाम लिखें!",
    alertInvalidAmount: "कृपया 0 से अधिक की सही उधारी राशि दर्ज करें!",
    alertInvalidInstallmentAmount: "कृपया एक सही किस्त राशि भरें!",
    alertInstallmentTooLarge: "किस्त वास्तविक बकाया से अधिक है! वर्तमान अधिकतम बकाया राशि है",
    alertInstallmentSuccess: "✅ किस्त भुगतान बहीखाते में सफलतापूर्वक दर्ज कर लिया गया है!",
    paidStatus: "पूर्ण सशुल्क",
    partialStatus: "आंशिक",
    pendingStatus: "लंबित",
  }
};

interface DebtsViewProps {
  debts: Debt[];
  currency: string;
  onSaveDebt: (id: number | null, data: Partial<Debt>) => void;
  onDeleteDebt: (id: number) => void;
  onPayDebtInstallment: (id: number, amount: number, note: string) => void;
  currentLang?: LanguageCode;
  onNavigate?: (page: string) => void;
}

export const DebtsView: React.FC<DebtsViewProps> = ({
  debts,
  currency,
  onSaveDebt,
  onDeleteDebt,
  onPayDebtInstallment,
  currentLang = "ar",
  onNavigate
}) => {
  const activeLang: LanguageCode = currentLang && t[currentLang as LanguageCode] ? (currentLang as LanguageCode) : "ar";
  const currentT = t[activeLang];
  const translatedCurrency = getTranslatedCurrency(currency, activeLang);
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Quick Repayment states
  const [focusedDebt, setFocusedDebt] = useState<Debt | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");

  // Registration modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formType, setFormType] = useState<"customer" | "employee" | "supplier">("customer");
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formDue, setFormDue] = useState("");

  const filteredDebts = useMemo(() => {
    return debts.filter((d) => {
      const matchSearch =
        !q ||
        d.debtorName.toLowerCase().includes(q.toLowerCase()) ||
        (d.desc || "").toLowerCase().includes(q.toLowerCase());
      
      const matchType = !typeFilter || d.type === typeFilter;
      
      // Support flexible status filtering combining technical & user-facing aliases
      const matchStatus = (() => {
        if (!statusFilter) return true;
        
        const term = statusFilter.toLowerCase();
        const dStatus = d.status.toLowerCase();
        
        if (term === "pending" || term === "open" || term === "overdue") {
          return dStatus === "pending" || dStatus === "open" || dStatus === "overdue";
        }
        if (term === "partial") {
          return dStatus === "partial" || dStatus === "partially";
        }
        if (term === "paid") {
          return dStatus === "paid" || dStatus === "completed";
        }
        return dStatus === term;
      })();

      return matchSearch && matchType && matchStatus;
    });
  }, [debts, q, typeFilter, statusFilter]);

  const stats = useMemo(() => {
    // Aggregation per debt category
    const customerSum = debts.filter((d) => d.type === "customer" && d.status !== "paid").reduce((sum, d) => sum + (d.amount - d.paid), 0);
    const employeeSum = debts.filter((d) => d.type === "employee" && d.status !== "paid").reduce((sum, d) => sum + (d.amount - d.paid), 0);
    const supplierSum = debts.filter((d) => d.type === "supplier" && d.status !== "paid").reduce((sum, d) => sum + (d.amount - d.paid), 0);
    
    // Explicit mathematical consolidation formula:
    // إجمالي المطالبات = مستحقات الموردين + ذمم العملاء + سلف العمال
    const totalOutstanding = supplierSum + customerSum + employeeSum;

    // DATABASE/SUPABASE DESIGN NOTE:
    // Ensure the debt database table structure contains a `debt_type` categorizing key (supplier, customer, employee)
    // for performant index lookup and GROUP BY aggregation operations on the backend:
    // SELECT debt_type, SUM(amount - paid) as outstanding FROM debts WHERE status != 'paid' GROUP BY debt_type;

    return { totalOutstanding, customerSum, employeeSum, supplierSum };
  }, [debts]);

  const handleRegisterDebt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert(currentT.alertWriteDebtorName);
      return;
    }
    const amt = parseFloat(formAmount);
    if (isNaN(amt) || amt <= 0) {
      alert(currentT.alertInvalidAmount);
      return;
    }

    onSaveDebt(null, {
      type: formType,
      debtorName: formName,
      phone: formPhone,
      amount: amt,
      paid: 0,
      desc: formDesc,
      dueDate: formDue || undefined,
      status: "pending",
      date: new Date().toISOString(),
      payments: []
    });

    setIsModalOpen(false);
    setFormName("");
    setFormPhone("");
    setFormAmount("");
    setFormDesc("");
    setFormDue("");
  };

  const handleRepayInstallmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!focusedDebt) return;
    const val = parseFloat(payAmount);
    const balance = focusedDebt.amount - focusedDebt.paid;
    if (isNaN(val) || val <= 0) {
      alert(currentT.alertInvalidInstallmentAmount);
      return;
    }
    if (val > balance) {
      alert(`${currentT.alertInstallmentTooLarge} ${balance} ${translatedCurrency}`);
      return;
    }

    onPayDebtInstallment(focusedDebt.id, val, payNote || (activeLang === "ar" ? "دفعة نقدية مسجلة" : "Recorded cash payment"));
    setPayAmount("");
    setPayNote("");
    setFocusedDebt(null);
    alert(currentT.alertInstallmentSuccess);
  };

  return (
    <div 
      className={`p-6 min-h-full flex flex-col space-y-5 overflow-y-auto select-none pb-24 ${activeLang === "ar" ? "text-right" : "text-left"}`}
      dir={activeLang === "ar" ? "rtl" : "ltr"}
    >
      
      {/* Title */}
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0 ${activeLang === "ar" ? "text-right" : "text-left"}`}>
        <div>
          <h2 className="text-xl font-black bg-gradient-to-l from-white to-neutral-250 bg-clip-text text-transparent">
            {currentT.title}
          </h2>
          <p className="text-[11px] text-neutral-500 mt-1">{currentT.subtitle}</p>
        </div>
        
        <div className="flex gap-2 shrink-0">
          {onNavigate && (
            <button
              onClick={() => onNavigate("pos")}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-neutral-900 hover:bg-neutral-850 border border-neutral-850 rounded-xl text-xs text-neutral-350 cursor-pointer transition-all active:scale-95"
            >
              {currentLang === "ar" ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
              <span>{currentLang === "ar" ? "الرجوع للرئيسية" : "Back to Home"}</span>
            </button>
          )}

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black px-4 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all shrink-0"
          >
            <PlusCircle size={14} />
            <span>{currentT.addNewDebt}</span>
          </button>
        </div>
      </div>

      {/* Stats metrics */}
      <div className={`grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0 ${activeLang === "ar" ? "text-right" : "text-left"}`}>
        <div className="bg-bg-card border border-neutral-900 p-4 rounded-2xl">
          <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">{currentT.totalOutstanding}</span>
          <span className="text-2xl font-black text-brand-primary">{stats.totalOutstanding.toFixed(0)} <span className="text-xs">{translatedCurrency}</span></span>
        </div>
        
        <div className="bg-bg-card border border-neutral-900 p-4 rounded-2xl">
          <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">👤 {currentT.customerDues}</span>
          <span className="text-2xl font-black text-brand-gold">{stats.customerSum.toFixed(0)} <span className="text-xs">{translatedCurrency}</span></span>
        </div>

        <div className="bg-bg-card border border-neutral-900 p-4 rounded-2xl">
          <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">👷 {currentT.staffAdvances}</span>
          <span className="text-2xl font-black text-brand-secondary">{stats.employeeSum.toFixed(0)} <span className="text-xs">{translatedCurrency}</span></span>
        </div>

        <div className="bg-bg-card border border-neutral-900 p-4 rounded-2xl">
          <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">🏭 {currentT.supplierDues}</span>
          <span className="text-2xl font-black text-brand-coral">{stats.supplierSum.toFixed(0)} <span className="text-xs">{translatedCurrency}</span></span>
        </div>
      </div>

      {/* Filters Area */}
      <div className="bg-bg-card/40 border border-neutral-900/60 p-4 rounded-2xl flex flex-wrap gap-3 items-center shrink-0">
        <div className="relative flex-grow max-w-xs">
          <input
            type="text"
            placeholder={currentT.searchDebtor}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className={`w-full bg-bg-input border border-neutral-850 py-2 rounded-xl text-xs text-neutral-250 outline-none ${
              activeLang === "ar" ? "pr-8 pl-3 text-right" : "pl-8 pr-3 text-left"
            }`}
          />
          <Search size={13} className={`absolute top-1/2 -translate-y-1/2 text-neutral-550 ${
            activeLang === "ar" ? "right-2.5" : "left-2.5"
          }`} />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={`bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs font-bold text-neutral-300 pointer-events-auto cursor-pointer ${
            activeLang === "ar" ? "text-right" : "text-left"
          }`}
        >
          <option value="">{currentT.allTypes}</option>
          <option value="customer">👤 {currentT.customerDues}</option>
          <option value="employee">👷 {currentT.staffAdvances}</option>
          <option value="supplier">🏭 {currentT.supplierDues}</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={`bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs font-bold text-neutral-300 pointer-events-auto cursor-pointer ${
            activeLang === "ar" ? "text-right" : "text-left"
          }`}
        >
          <option value="">{currentT.allStatuses}</option>
          <option value="pending">🔴 {currentT.pendingOpenOverdue}</option>
          <option value="partial">🟡 {currentT.partiallyPaid}</option>
          <option value="paid">🟢 {currentT.fullyPaid}</option>
        </select>
      </div>

      {/* Scrollable listing grid */}
      <div className="flex-grow overflow-y-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pb-10">
          {filteredDebts.map((d) => {
            const balance = d.amount - d.paid;
            const pct = d.amount > 0 ? Math.min(100, Math.round((d.paid / d.amount) * 100)) : 0;
            const isPaid = d.status === "paid";
            const tc = d.type === "supplier" ? "#ff4757" : d.type === "employee" ? "#ff7c2a" : "#00d4ff";

            return (
              <div 
                key={d.id}
                className="bg-bg-card border border-neutral-900 rounded-2xl p-4 flex flex-col justify-between space-y-3 relative overflow-hidden transition-all hover:border-neutral-800"
              >
                <div className="absolute top-0 right-0 w-1 h-full" style={{ backgroundColor: isPaid ? "#00e676" : tc }} />

                <div className="flex justify-between items-start gap-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">
                      {d.type === "customer" ? "👤" : d.type === "employee" ? "👷" : "🏭"}
                    </span>
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-white text-xs truncate">{d.debtorName}</h4>
                      {d.desc && <p className="text-[10px] text-neutral-450 truncate">{d.desc}</p>}
                    </div>
                  </div>

                  <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-extrabold shrink-0 ${
                    isPaid ? "bg-brand-emerald/10 text-brand-emerald" : d.status === "partial" ? "bg-brand-gold/10 text-brand-gold" : "bg-brand-coral/10 text-brand-coral"
                  }`}>
                    {isPaid ? currentT.paidStatus : d.status === "partial" ? currentT.partialStatus : currentT.pendingStatus}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[9px] text-neutral-400 font-bold">
                    <span>{currentT.repaymentProgress}</span>
                    <span className={pct >= 100 ? "text-brand-emerald" : "text-neutral-300"}>{pct}%</span>
                  </div>
                  <div className="h-2 bg-neutral-950 rounded-full overflow-hidden border border-neutral-900/40">
                    <div 
                      className={`h-full transition-all duration-500 ease-in-out ${
                        pct >= 100 
                          ? "bg-gradient-to-l from-brand-emerald to-emerald-400" 
                          : pct >= 50 
                            ? "bg-gradient-to-l from-brand-gold to-yellow-400" 
                            : "bg-gradient-to-l from-brand-coral to-rose-400"
                      }`} 
                      style={{ width: `${pct}%` }} 
                    />
                  </div>
                </div>

                {/* Small stats summary */}
                <div className="grid grid-cols-3 gap-2 bg-neutral-950/20 p-2 rounded-xl text-center text-[10px] font-bold text-neutral-450">
                  <div>
                    <span>{currentT.principal}</span>
                    <span className="block text-xs font-black text-white font-mono">{d.amount.toFixed(0)}</span>
                  </div>
                  <div>
                    <span>{currentT.paid}</span>
                    <span className="block text-xs font-black text-brand-emerald font-mono">{d.paid.toFixed(0)}</span>
                  </div>
                  <div>
                    <span>{currentT.remaining}</span>
                    <span className={`block text-xs font-black font-mono ${balance > 0 ? "text-brand-coral" : "text-brand-emerald"}`}>{balance.toFixed(0)}</span>
                  </div>
                </div>

                {/* Repayment buttons */}
                <div className="flex justify-between items-center pt-2 border-t border-neutral-900/60 text-[10px] text-neutral-500">
                  <span>⏰ {currentT.dueLabel}: {d.dueDate || currentT.openTerm}</span>
                  <div className="flex gap-2">
                    {!isPaid && (
                      <button
                        onClick={() => {
                          setFocusedDebt(d);
                          setPayAmount(String(balance));
                        }}
                        className="px-2.5 py-1 rounded bg-brand-primary/10 border border-brand-primary/20 hover:bg-brand-primary/15 text-brand-primary font-bold cursor-pointer"
                      >
                        {currentT.payInstallment}
                      </button>
                    )}
                    <button onClick={() => onDeleteDebt(d.id)} className="text-neutral-600 hover:text-brand-coral shrink-0"><Trash2 size={13} /></button>
                  </div>
                </div>

              </div>
            );
          })}
          {filteredDebts.length === 0 && (
            <div className="col-span-full py-16 bg-bg-card/40 border border-neutral-900 rounded-2xl text-center text-xs text-neutral-500">
              {currentT.noDebtsFound}
            </div>
          )}
        </div>
      </div>

      {/* QUICK INSTALLEMENT PAYMENT MODAL */}
      {focusedDebt && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 animate-fade-in no-print" dir={activeLang === "ar" ? "rtl" : "ltr"}>
          <form onSubmit={handleRepayInstallmentSubmit} className={`bg-bg-card border-2 border-neutral-800 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl shrink-0 ${activeLang === "ar" ? "text-right" : "text-left"}`}>
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-neutral-950/20">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary border border-brand-primary/20 flex items-center justify-center">
                <HandCoins size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">{currentT.registerInstallmentTitle}</h3>
                <p className="text-[10px] text-neutral-500">{currentT.registerInstallmentSub}</p>
              </div>
              <button type="button" onClick={() => setFocusedDebt(null)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto text-xs">
              <div className="bg-bg-float/40 border border-neutral-850 p-3 rounded-xl leading-relaxed">
                <span className="text-[10px] text-neutral-500 block mb-0.5">{currentT.debtorNameLabel}</span>
                <span className="font-extrabold text-white text-xs block mb-2">{focusedDebt.debtorName}</span>
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="text-neutral-450">{currentT.totalRemainingLabel}</span>
                  <span className="text-brand-coral">{(focusedDebt.amount - focusedDebt.paid).toFixed(2)} {translatedCurrency}</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">{currentT.receivedAmountLabel} ({translatedCurrency}) *</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="0.00"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full bg-bg-input border border-neutral-850 px-3 py-2.5 rounded-xl text-center text-sm font-black tracking-wider text-brand-emerald focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">{currentT.installmentNoteLabel}</label>
                <input
                  type="text"
                  placeholder={currentT.installmentNotePlaceholder}
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white"
                />
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer">{currentT.saveReceiptBtn}</button>
              <button type="button" onClick={() => setFocusedDebt(null)} className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer">{currentT.cancelBtn}</button>
            </div>
          </form>
        </div>
      )}

      {/* NEW DEBT REGISTRATION MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 animate-fade-in no-print" dir={activeLang === "ar" ? "rtl" : "ltr"}>
          <form onSubmit={handleRegisterDebt} className={`bg-bg-card border-2 border-neutral-800 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl shrink-0 ${activeLang === "ar" ? "text-right" : "text-left"}`}>
            <div className="p-5 border-b border-neutral-900 flex items-center gap-3 bg-neutral-950/20">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 text-brand-primary border border-brand-primary/20 flex items-center justify-center">
                <PlusCircle size={18} />
              </div>
              <div className="flex-grow">
                <h3 className="font-black text-white text-sm">{currentT.registerDebtTitle}</h3>
                <p className="text-[10px] text-neutral-500">{currentT.registerDebtSub}</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-neutral-500 hover:text-white"><X size={16} /></button>
            </div>

            <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentT.debtorTypeLabel}</label>
                  <select value={formType} onChange={(e) => setFormType(e.target.value as any)} className="w-full bg-bg-input border border-neutral-850 px-2 py-2 rounded-xl text-xs font-bold text-neutral-100">
                    <option value="customer">👤 {currentT.localCustomer}</option>
                    <option value="employee">👷 {currentT.shopEmployeeAdvance}</option>
                    <option value="supplier">🏭 {currentT.supplierDebt}</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentT.fullNameLabel}</label>
                  <input type="text" required placeholder={currentT.debtorNamePlaceholder} value={formName} onChange={(e) => setFormName(e.target.value)} className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${activeLang === "ar" ? "text-right" : "text-left"}`} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentT.claimAmountLabel} ({translatedCurrency}) *</label>
                  <input type="number" step="0.01" required placeholder="0.00" value={formAmount} onChange={(e) => setFormAmount(e.target.value)} className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white font-mono ${activeLang === "ar" ? "text-right" : "text-left"}`} />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-450 block">{currentT.dueDateLabel}</label>
                  <input type="date" value={formDue} onChange={(e) => setFormDue(e.target.value)} className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${activeLang === "ar" ? "text-right" : "text-left"}`} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">{currentT.contactPhoneLabel}</label>
                <input type="text" placeholder="05xxxxxxxx" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${activeLang === "ar" ? "text-right" : "text-left"}`} />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-neutral-450 block">{currentT.purposeLabel}</label>
                <input type="text" required placeholder={currentT.purposePlaceholder} value={formDesc} onChange={(e) => setFormDesc(e.target.value)} className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${activeLang === "ar" ? "text-right" : "text-left"}`} />
              </div>
            </div>

            <div className="p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2">
              <button type="submit" className="flex-grow py-3 bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 transition-all cursor-pointer">{currentT.saveDebtBtn}</button>
              <button type="button" onClick={() => setIsModalOpen(false)} className={`px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-450 font-bold rounded-xl text-[11px] cursor-pointer`}>{currentT.cancelBtn}</button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};
