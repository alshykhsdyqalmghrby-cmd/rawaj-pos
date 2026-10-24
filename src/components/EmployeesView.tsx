/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from "react";
import { Users, UserPlus, Fingerprint, Calendar, Clock, HandCoins, Trash2, Edit, X, Smartphone, CheckCircle, Banknote, ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Employee, AttendanceLog, Debt } from "../types";
import { PinKeypad } from "./PinKeypad";
import { LanguageCode, getTranslatedCurrency } from "../translations";

interface EmployeesViewProps {
  employees: Employee[];
  attendance: AttendanceLog[];
  debts: Debt[];
  currency: string;
  onSaveEmployee: (id: number | null, data: Partial<Employee>) => void;
  onDeleteEmployee: (id: number) => void;
  onPunchAttendance: (pin: string) => void;
  onAddAdvanceAction: (empName: string) => void;
  onPaySalary?: (empName: string, amount: number) => void;
  currentLang?: LanguageCode;
  onNavigate?: (page: string) => void;
}

const LOCAL_TRANSLATIONS: Record<LanguageCode, {
  title: string;
  subTitle: string;
  addNewEmployee: string;
  totalEmployees: string;
  activeShift: string;
  estimatedWages: string;
  teamAdvances: string;
  biometricTerminal: string;
  secretPIN: string;
  simulatorTitle: string;
  simulatorPlaceholder: string;
  biometricsNotice: string;
  presentStaffTitle: string;
  activeIn: string;
  recentLogs: string;
  punchedIn: string;
  punchedOut: string;
  noRecords: string;
  emptyPresent: string;
  staffListing: string;
  payrollListing: string;
  tableName: string;
  tableRole: string;
  tableBase: string;
  tableBenefits: string;
  tableAttendance: string;
  tableGross: string;
  tableAdvances: string;
  tableNet: string;
  tableActions: string;
  editProfile: string;
  addProfile: string;
  assignedPin: string;
  daily: string;
  monthly: string;
  pNoStaff: string;
  modalSub: string;
  formFullName: string;
  formRoleLabel: string;
  formPINLabel: string;
  formPhoneLabel: string;
  formFixedMonthly: string;
  formDailyRate: string;
  formHousingLabel: string;
  formTransportLabel: string;
  formShiftStart: string;
  formShiftEnd: string;
  saveProfile: string;
  cancel: string;
  alertIncompletePIN: string;
  alertWriteName: string;
  alertWritePIN: string;
  biometricLoading: string;
  biometricSuccessPrefix: string;
  assignedRolePlaceholder: string;
  assignedRoleDefault: string;
}> = {
  ar: {
    title: "العمال والحضور وكشوفات الأجور",
    subTitle: "تسجيل الحضور الإلكتروني، الأجور، وتتبع السلف الممنوحة للفريق",
    addNewEmployee: "إضافة موظف جديد",
    totalEmployees: "إجمالي الموظفين",
    activeShift: "المتواجدون بالوردية الآن",
    estimatedWages: "إجمالي الأجور المستحقة",
    teamAdvances: "ذمم سُلف العمال",
    biometricTerminal: "جهاز البصمة والتحقق الحيوي",
    secretPIN: "سري",
    simulatorTitle: "⚙️ أداة محاكاة لمس جهاز البصمة (Plug & Play)",
    simulatorPlaceholder: "ضع بصمة إصبع موظف للتحقق الآلي...",
    biometricsNotice: "بمجرد وصل قارئ البصمة الحقيقي، يتعرف الضبط التلقائي على الموظف فور ملامسة الحساس.",
    presentStaffTitle: "📊 الكادر الفعلي المتواجد حالياً",
    activeIn: "نشط · حضور",
    recentLogs: "🕒 سجل المحاضر الأخيرة",
    punchedIn: "تسجيل حضور",
    punchedOut: "تسجيل انصراف",
    noRecords: "لا توجد سجلات بعد.",
    emptyPresent: "لا يتواجد أي موظف بالمتجر حالياً. يمكن للموظف الحضور بإدخال بوز البصمة.",
    staffListing: "👷 قائمة الموظفين والحسابات",
    payrollListing: "كشف مبيعات",
    tableName: "اسم الموظف",
    tableRole: "المنصب / الوردية",
    tableBase: "الراتب الأساسي",
    tableBenefits: "البدلات الشهرية",
    tableAttendance: "أيام الحضور",
    tableGross: "المستحقات",
    tableAdvances: "سلف جارية",
    tableNet: "صافي المقبوض",
    tableActions: "إجراءات",
    editProfile: "تعديل ملف الموظف",
    addProfile: "إضافة موظف للملاك",
    assignedPin: "الرقم السري الموقّع:",
    daily: "يومي",
    monthly: "شهري",
    pNoStaff: "لا يوجد كادر وظيفي مسجّل حالياً.",
    modalSub: "أدخل البيانات الأساسية، رقم البصمة ومعدلات الأجر اليومي والشهري",
    formFullName: "اسم الموظف الكامل *",
    formRoleLabel: "الوظيفة / الدور",
    formPINLabel: "الرمز السري للبصمة *",
    formPhoneLabel: "رقم الهاتف",
    formFixedMonthly: "أجر شهري ثابت",
    formDailyRate: "أو أجر باليومية",
    formHousingLabel: "بدل سكن شهري",
    formTransportLabel: "بدل مواصلات",
    formShiftStart: "وقت تسجيل الحضور",
    formShiftEnd: "وقت تسجيل الانصراف",
    saveProfile: "💾 حفظ تفاصيل الموظف",
    cancel: "إلغاء",
    alertIncompletePIN: "الطلب غير مكتمل: أدخل رقم سري صحيح المكون من 4 أرقام على الأقل للتحقق.",
    alertWriteName: "يرجى كتابة الاسم الكامل للموظف!",
    alertWritePIN: "الرجاء إدخال رقم سري مكون من 4 أرقام على الأقل!",
    biometricLoading: "جاري مطابقة المعرّف الحيوي ببصمة الإصبع...",
    biometricSuccessPrefix: "🔓 تم بنجاح تدوين البصمة للموظف: ",
    assignedRolePlaceholder: "مثال: كاشير باريستا",
    assignedRoleDefault: "كاشير"
  },
  en: {
    title: "Staff attendance, directory & payroll",
    subTitle: "Digital shift registration, base salaries, and team advances tracker",
    addNewEmployee: "Add New Employee",
    totalEmployees: "Total Employees",
    activeShift: "On Active Shift Now",
    estimatedWages: "Estimated Total Wages",
    teamAdvances: "Total Employee Advances",
    biometricTerminal: "Biometric Attendance Terminal",
    secretPIN: "SECRET",
    simulatorTitle: "⚙️ Biometric Touch Simulator Panel (Plug & Play)",
    simulatorPlaceholder: "Select employee fingerprint to touch sensor...",
    biometricsNotice: "Once physical scanner hardware is plugged, the driver auto-recognizes staff immediately on contact.",
    presentStaffTitle: "📊 Clocked-In Present Staff",
    activeIn: "Active · in at",
    recentLogs: "🕒 Live Entry Logs",
    punchedIn: "Punched In",
    punchedOut: "Punched Out",
    noRecords: "No records to display yet.",
    emptyPresent: "No employees are currently active on duty. Staff can clock-in using PIN keypad or biometrics.",
    staffListing: "👷 Staff Wages & Accounts Directory",
    payrollListing: "Payroll Listing",
    tableName: "Employee",
    tableRole: "Role / Shift",
    tableBase: "Base Payment",
    tableBenefits: "Benefits / Allowances",
    tableAttendance: "Attendance Days",
    tableGross: "Gross Salary",
    tableAdvances: "Pending Advances",
    tableNet: "Net Due Payoff",
    tableActions: "Actions",
    editProfile: "Edit Employee Profile",
    addProfile: "Add Employee to Staff",
    assignedPin: "Assigned PIN:",
    daily: "Daily",
    monthly: "Monthly",
    pNoStaff: "No registered staff members found.",
    modalSub: "Fill out basic credentials, index keys, housing, and fixed wages",
    formFullName: "Employee Name *",
    formRoleLabel: "Job Role / Title",
    formPINLabel: "Secret Biometric PIN *",
    formPhoneLabel: "Phone Call Number",
    formFixedMonthly: "Fixed Monthly Salary",
    formDailyRate: "Or Daily Salary Rate",
    formHousingLabel: "Monthly Housing",
    formTransportLabel: "Monthly Transport",
    formShiftStart: "Standard Shift Start",
    formShiftEnd: "Standard Shift End",
    saveProfile: "💾 Save Employee Profile",
    cancel: "Cancel",
    alertIncompletePIN: "Incomplete: Please enter a correct secret PIN of at least 4 digits to verify.",
    alertWriteName: "Please write the full name of the employee!",
    alertWritePIN: "Please enter a secret PIN of at least 4 digits!",
    biometricLoading: "Matching biometric fingerprint scanner...",
    biometricSuccessPrefix: "🔓 Biometric punch successful for: ",
    assignedRolePlaceholder: "e.g., Barista",
    assignedRoleDefault: "Cashier"
  },
  fr: {
    title: "Présences, répertoire et paie",
    subTitle: "Enregistrement numérique, salaires de base et suivi des acomptes",
    addNewEmployee: "Ajouter un nouvel employé",
    totalEmployees: "Total Salariés",
    activeShift: "En service actif",
    estimatedWages: "Salaires totaux estimés",
    teamAdvances: "Total des acomptes",
    biometricTerminal: "Terminal de présence biométrique",
    secretPIN: "CONFIDENTIEL",
    simulatorTitle: "⚙️ Simulateur biométrique tactile (Plug & Play)",
    simulatorPlaceholder: "Sélectionnez l'empreinte pour émuler...",
    biometricsNotice: "Dès que le scanner physique est branché, il reconnaît instantanément le personnel.",
    presentStaffTitle: "📊 Personnel présent",
    activeIn: "Actif · Entrée à",
    recentLogs: "🕒 Journaux d'entrées",
    punchedIn: "Entrée Enregistrée",
    punchedOut: "Sortie Enregistrée",
    noRecords: "Aucun enregistrement pour le moment.",
    emptyPresent: "Aucun employé n'est actuellement en service. Le personnel peut pointer via code PIN.",
    staffListing: "👷 Répertoire des salaires et comptes",
    payrollListing: "Régulations de paie",
    tableName: "Employé",
    tableRole: "Rôle / Shift",
    tableBase: "Salaire de base",
    tableBenefits: "Allocations",
    tableAttendance: "Jours de présence",
    tableGross: "Salaire Brut",
    tableAdvances: "Acomptes en cours",
    tableNet: "Net à payer",
    tableActions: "Actions",
    editProfile: "Modifier le profil",
    addProfile: "Ajouter au personnel",
    assignedPin: "Code PIN assigné:",
    daily: "Journalier",
    monthly: "Mensuel",
    pNoStaff: "Aucun membre du personnel enregistré.",
    modalSub: "Saisissez les informations pour le calcul automatique de la paie",
    formFullName: "Nom de l'employé *",
    formRoleLabel: "Poste / Rôle",
    formPINLabel: "Code PIN biométrique *",
    formPhoneLabel: "Téléphone",
    formFixedMonthly: "Salaire Mensuel Fixe",
    formDailyRate: "Ou tarif journalier",
    formHousingLabel: "Indemnité de logement",
    formTransportLabel: "Indemnité de transport",
    formShiftStart: "Heure de début",
    formShiftEnd: "Heure de fin",
    saveProfile: "💾 Enregistrer le profil",
    cancel: "Annuler",
    alertIncompletePIN: "Incomplet: Veuillez saisir un code PIN d'au moins 4 chiffres.",
    alertWriteName: "Veuillez écrire le nom complet de l'employé!",
    alertWritePIN: "Veuillez saisir un code PIN d'au moins 4 chiffres!",
    biometricLoading: "Correspondance du scanner biométrique...",
    biometricSuccessPrefix: "🔓 Pointage biométrique réussi pour: ",
    assignedRolePlaceholder: "Ex: Barista",
    assignedRoleDefault: "Caissier"
  },
  de: {
    title: "Personalverwaltung & Gehaltsabrechnung",
    subTitle: "Digitale Zeiterfassung, Grundgehälter und Vorschusskontrolle",
    addNewEmployee: "Mitarbeiter hinzufügen",
    totalEmployees: "Mitarbeiter Gesamt",
    activeShift: "Aktive Schicht",
    estimatedWages: "Geschätzte Gesamtgehälter",
    teamAdvances: "Mitarbeiter-Vorschüsse Gesamt",
    biometricTerminal: "Biometrische Zeiterfassung",
    secretPIN: "GEHEIM",
    simulatorTitle: "⚙️ Biometrisches Touch-Simulator-Panel (Plug & Play)",
    simulatorPlaceholder: "Fingerabdruck auswählen für Simulation...",
    biometricsNotice: "Sobald der Scanner angeschlossen ist, wird das Personal sofort erkannt.",
    presentStaffTitle: "📊 Anwesende Mitarbeiter",
    activeIn: "Aktiv · Anwesend seit",
    recentLogs: "🕒 Zeiterfassungs-Protokoll",
    punchedIn: "Eingestempelt",
    punchedOut: "Ausgestempelt",
    noRecords: "Noch keine Einträge vorhanden.",
    emptyPresent: "Derzeit sind keine Mitarbeiter im Dienst. Das Personal kann sich per PIN-Code stempeln.",
    staffListing: "👷 Mitarbeitergehälter & Kontoverzeichnis",
    payrollListing: "Gehaltsliste",
    tableName: "Mitarbeiter",
    tableRole: "Rolle / Schicht",
    tableBase: "Grundgehalt",
    tableBenefits: "Zulagen",
    tableAttendance: "Anwesenheitstage",
    tableGross: "Bruttogehalt",
    tableAdvances: "Laufende Vorschüsse",
    tableNet: "Nettogehalt",
    tableActions: "Aktionen",
    editProfile: "Mitarbeiterprofil bearbeiten",
    addProfile: "Mitarbeiter hinzufügen",
    assignedPin: "Zugeordneter PIN:",
    daily: "Täglich",
    monthly: "Monatlich",
    pNoStaff: "Keine angemeldeten Mitarbeiter gefunden.",
    modalSub: "Geben Sie die Daten ein, um Schichten und Löhne zu berechnen",
    formFullName: "Vollständiger Name *",
    formRoleLabel: "Berufsbezeichnung / Stelle",
    formPINLabel: "Geheimer biometrischer PIN *",
    formPhoneLabel: "Telefonnummer",
    formFixedMonthly: "Festes monatliches Gehalt",
    formDailyRate: "Oder Tagessatz",
    formHousingLabel: "Monatlicher Wohnungszuschuss",
    formTransportLabel: "Monatlicher Beförderungszuschuss",
    formShiftStart: "Schichtbeginn",
    formShiftEnd: "Schichtende",
    saveProfile: "💾 Profil speichern",
    cancel: "Abbrechen",
    alertIncompletePIN: "Unvollständig: Bitte geben Sie einen PIN mit mindestens 4 Ziffern ein.",
    alertWriteName: "Bitte schreiben Sie den vollständigen Namen des Mitarbeiters!",
    alertWritePIN: "Bitte geben Sie einen PIN mit mindestens 4 Ziffern ein!",
    biometricLoading: "Biometrische Daten werden abgeglichen...",
    biometricSuccessPrefix: "🔓 Biometrisches Einloggen erfolgreich für: ",
    assignedRolePlaceholder: "z.B. Barista",
    assignedRoleDefault: "Kassierer"
  },
  hi: {
    title: "कर्मचारी उपस्थिति और वेतन लेखा",
    subTitle: "डिजिटल शिफ्ट पंजीकरण, मूल वेतन और अग्रिम भुगतान ट्रैकर",
    addNewEmployee: "नया कर्मचारी जोड़ें",
    totalEmployees: "कुल कर्मचारी",
    activeShift: "वर्तमान सक्रिय शिफ्ट",
    estimatedWages: "अनुमानित कुल वेतन",
    teamAdvances: "कर्मचारियों के कुल अग्रिम",
    biometricTerminal: "बायोमेट्रिक उपस्थिति टर्मिनल",
    secretPIN: "गोपनीय",
    simulatorTitle: "⚙️ बायोमेट्रिक टच सिम्युलेटर पैनल (Plug & Play)",
    simulatorPlaceholder: "सत्यापन के लिए कर्मचारी का फिंगरप्रिंट चुनें...",
    biometricsNotice: "वास्तविक बायोमेट्रिक स्कैनर कनेक्ट होने पर, कर्मचारी की पहचान तुरंत हो जाएगी।",
    presentStaffTitle: "📊 उपस्थित कर्मचारी",
    activeIn: "सक्रिय · उपस्थिति",
    recentLogs: "🕒 हालिया प्रविष्टि लॉग",
    punchedIn: "उपस्थिति दर्ज की",
    punchedOut: "निकास दर्ज किया",
    noRecords: "अभी कोई रिकॉर्ड उपलब्ध नहीं है।",
    emptyPresent: "कोई भी कर्मचारी वर्तमान में ड्यूटी पर नहीं है। कर्मचारी पिन या बायोमेट्रिक से उपस्थिति दर्ज कर सकते हैं।",
    staffListing: "👷 कर्मचारियों के वेतन और खाते",
    payrollListing: "पेरोल सूची",
    tableName: "कर्मचारी",
    tableRole: "भूमिका / शिफ्ट",
    tableBase: "मूल वेतन",
    tableBenefits: "भत्ते",
    tableAttendance: "उपस्थिति के दिन",
    tableGross: "सकल वेतन",
    tableAdvances: "लंबित अग्रिम",
    tableNet: "शुद्ध देय राशि",
    tableActions: "कार्रवाई",
    editProfile: "कर्मचारी प्रोफ़ाइल संपादित करें",
    addProfile: "स्टाफ में कर्मचारी जोड़ें",
    assignedPin: "निर्धारित पिन:",
    daily: "दैनिक",
    monthly: "मासिक",
    pNoStaff: "कोई पंजीकृत कर्मचारी नहीं मिला।",
    modalSub: "स्वचालित शिफ्ट गणना और वेतन विवरण के लिए विवरण दर्ज करें",
    formFullName: "कर्मचारी का पूरा नाम *",
    formRoleLabel: "कार्य भूमिका / पद",
    formPINLabel: "बायोमेट्रिक पिन *",
    formPhoneLabel: "फ़ोन नंबर",
    formFixedMonthly: "निश्चित मासिक वेतन",
    formDailyRate: "या दैनिक वेतन दर",
    formHousingLabel: "मासिक आवास भत्ता",
    formTransportLabel: "मासिक परिवहन भत्ता",
    formShiftStart: "शिफ्ट शुरू होने का समय",
    formShiftEnd: "शिफ्ट समाप्त होने का समय",
    saveProfile: "💾 प्रोफाइल सहेजें",
    cancel: "रद्द करें",
    alertIncompletePIN: "अपूर्ण: सत्यापित करने के लिए कम से कम 4 अंकों का पिन दर्ज करें।",
    alertWriteName: "कृपया कर्मचारी का पूरा नाम लिखें!",
    alertWritePIN: "कृपया कम से कम 4 अंकों का पिन दर्ज करें!",
    biometricLoading: "बायोमेट्रिक मिलान किया जा रहा है...",
    biometricSuccessPrefix: "🔓 बायोमेट्रिक उपस्थिति दर्ज हुई: ",
    assignedRolePlaceholder: "उदा. बरिस्ता",
    assignedRoleDefault: "कैशियर"
  },
  es: {
    title: "Asistencia de empleados y nómina",
    subTitle: "Registro digital de turnos, salarios base y anticipos de empleados",
    addNewEmployee: "Agregar nuevo empleado",
    totalEmployees: "Total Empleados",
    activeShift: "En turno activo",
    estimatedWages: "Salarios totales estimados",
    teamAdvances: "Total de anticipos",
    biometricTerminal: "Terminal de asistencia biométrica",
    secretPIN: "SECRETO",
    simulatorTitle: "⚙️ Simulador táctil biométrico (Plug & Play)",
    simulatorPlaceholder: "Seleccione huella digital para emulación...",
    biometricsNotice: "Una vez conectado el escáner físico, el sistema reconoce al personal al instante.",
    presentStaffTitle: "📊 Personal presente",
    activeIn: "Activo · entrada a las",
    recentLogs: "🕒 Registro de entradas",
    punchedIn: "Entrada Registrada",
    punchedOut: "Salida Registrada",
    noRecords: "No hay registros para mostrar todavía.",
    emptyPresent: "No hay empleados activos en servicio. El personal puede registrarse con código PIN.",
    staffListing: "👷 Directorio de salarios y cuentas",
    payrollListing: "Lista de nóminas",
    tableName: "Empleado",
    tableRole: "Puesto / Turno",
    tableBase: "Pago base",
    tableBenefits: "Asignaciones",
    tableAttendance: "Días de asistencia",
    tableGross: "Salario bruto",
    tableAdvances: "Anticipos pendientes",
    tableNet: "Pago neto debido",
    tableActions: "Acciones",
    editProfile: "Editar perfil de empleado",
    addProfile: "Agregar a la plantilla",
    assignedPin: "PIN asignado:",
    daily: "Diario",
    monthly: "Mensual",
    pNoStaff: "No se encontraron miembros del personal.",
    modalSub: "Ingrese los datos para automatizar nóminas y deducciones",
    formFullName: "Nombre del empleado *",
    formRoleLabel: "Función / Cargo",
    formPINLabel: "PIN biométrico secreto *",
    formPhoneLabel: "Número de teléfono",
    formFixedMonthly: "Salario mensual fijo",
    formDailyRate: "O pago por día",
    formHousingLabel: "Subsidio de vivienda mensual",
    formTransportLabel: "Subsidio de transporte mensual",
    formShiftStart: "Inicio de turno",
    formShiftEnd: "Fin de turno",
    saveProfile: "💾 Guardar perfil",
    cancel: "Cancelar",
    alertIncompletePIN: "Incompleto: Ingrese un PIN de al menos 4 dígitos para verificar.",
    alertWriteName: "¡Por favor, escriba el nombre completo del empleado!",
    alertWritePIN: "¡Ingrese un PIN secreto de al menos 4 dígitos!",
    biometricLoading: "Coincidiendo escáner biométrico...",
    biometricSuccessPrefix: "🔓 Conexión biométrica exitosa para: ",
    assignedRolePlaceholder: "Ej: Barista",
    assignedRoleDefault: "Cajero"
  }
};

export const EmployeesView: React.FC<EmployeesViewProps> = ({
  employees,
  attendance,
  debts,
  currency,
  onSaveEmployee,
  onDeleteEmployee,
  onPunchAttendance,
  onAddAdvanceAction,
  onPaySalary,
  currentLang = "ar",
  onNavigate
}) => {
  const t = LOCAL_TRANSLATIONS[currentLang] || LOCAL_TRANSLATIONS.ar;
  const translatedCurrency = getTranslatedCurrency(currency, currentLang);
  const [pin, setPin] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Biometric USB hardware simulation & automatic plug-and-play tracking states
  const [biometricConnected, setBiometricConnected] = useState(true);
  const [selectedDemoEmp, setSelectedDemoEmp] = useState("");
  const [isSimulatingPunch, setIsSimulatingPunch] = useState(false);
  const [punchFeedback, setPunchFeedback] = useState<string | null>(null);

  // Secure PIN visibility states - prevents exposing secret employee PINs to bystanders
  const [revealedPins, setRevealedPins] = useState<Record<number, boolean>>({});
  const [showModalPin, setShowModalPin] = useState(false);

  const togglePinVisibility = (empId: number) => {
    setRevealedPins(prev => ({ ...prev, [empId]: !prev[empId] }));
  };

  const triggerBiometricBeep = (isSuccess: boolean) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = "sine";
      if (isSuccess) {
        osc.frequency.setValueAtTime(1000, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.08);

        setTimeout(() => {
          const osc2 = audioCtx.createOscillator();
          const gain2 = audioCtx.createGain();
          osc2.connect(gain2);
          gain2.connect(audioCtx.destination);
          osc2.type = "sine";
          osc2.frequency.setValueAtTime(1200, audioCtx.currentTime);
          gain2.gain.setValueAtTime(0.08, audioCtx.currentTime);
          osc2.start();
          osc2.stop(audioCtx.currentTime + 0.08);
        }, 120);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.25);
      }
    } catch (e) {
      console.warn("Biometric audio blocked/unsupported", e);
    }
  };

  const handleSimulateFingerprint = (empIdStr: string) => {
    if (!empIdStr) return;
    const targetEmp = employees.find(e => String(e.id) === empIdStr);
    if (!targetEmp) return;

    setIsSimulatingPunch(true);
    setPunchFeedback(
      currentLang === "ar"
        ? "جاري مطابقة المعرّف الحيوي ببصمة الإصبع..."
        : "Matching biometric fingerprint scanner..."
    );
    triggerBiometricBeep(true);

    setTimeout(() => {
      onPunchAttendance(targetEmp.pin);
      setIsSimulatingPunch(false);
      setPunchFeedback(
        currentLang === "ar"
          ? `🔓 تم بنجاح تدوين البصمة للموظف: ${targetEmp.name}`
          : `🔓 Biometric punch successful for: ${targetEmp.name}`
      );
      setSelectedDemoEmp("");
      setTimeout(() => setPunchFeedback(null), 4000);
    }, 1200);
  };

  // Keyboard wedge listener mimicking physical connected hardware biometric scanner inputs
  useEffect(() => {
    let tempInput = "";
    let lastTime = Date.now();

    const handleGlobalAttendanceKey = (e: KeyboardEvent) => {
      if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) {
        return;
      }
      const now = Date.now();
      if (now - lastTime > 150) {
        tempInput = "";
      }
      lastTime = now;

      if (e.key === "Enter") {
        if (tempInput.length >= 4) {
          e.preventDefault();
          onPunchAttendance(tempInput);
          triggerBiometricBeep(true);
          tempInput = "";
        }
      } else if (e.key.length === 1 && /[0-9]/.test(e.key)) {
        tempInput += e.key;
      }
    };

    window.addEventListener("keydown", handleGlobalAttendanceKey);
    return () => window.removeEventListener("keydown", handleGlobalAttendanceKey);
  }, [employees]);

  // Form Fields
  const [formName, setFormName] = useState("");
  const [formRole, setFormRole] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formPin, setFormPin] = useState("");
  const [formMonthly, setFormMonthly] = useState("");
  const [formDaily, setFormDaily] = useState("");
  const [formHousing, setFormHousing] = useState("");
  const [formTransport, setFormTransport] = useState("");
  const [formStart, setFormStart] = useState("08:00");
  const [formEnd, setFormEnd] = useState("17:00");
  const [formGrace, setFormGrace] = useState("15");
  const [formDays, setFormDays] = useState("5");
  const [formNotes, setFormNotes] = useState("");

  const activeMonthStr = useMemo(() => {
    return new Date().toISOString().slice(0, 7); // e.g. "2026-05"
  }, []);

  const getPunchedDays = (empId: number) => {
    const list = attendance.filter((a) => {
      if (a.empId !== empId) return false;
      return a.time.slice(0, 7) === activeMonthStr && a.type === "in";
    });
    const uniqueDays = new Set(list.map((a) => new Date(a.time).toDateString()));
    return uniqueDays.size;
  };

  const presentNow = useMemo(() => {
    const todayStr = new Date().toDateString();
    return employees.filter((e) => {
      const todayLogs = attendance.filter((a) => a.empId === e.id && new Date(a.time).toDateString() === todayStr);
      return todayLogs.length > 0 && todayLogs[todayLogs.length - 1].type === "in";
    });
  }, [employees, attendance]);

  const stats = useMemo(() => {
    const total = employees.length;
    const present = presentNow.length;
    const advances = debts.filter((d) => d.type === "employee" && d.status !== "paid").reduce((sum, d) => sum + (d.amount - d.paid), 0);
    
    // Total salary payout estimated for the current workspace
    const salaryEst = employees.reduce((sum, e) => {
      const days = getPunchedDays(e.id);
      const base = e.dailySalary ? days * e.dailySalary : e.monthlySalary || 0;
      return sum + base + (e.housing || 0) + (e.transport || 0);
    }, 0);

    return { total, present, salaryEst, advances };
  }, [employees, presentNow, debts, attendance, activeMonthStr]);

  const handleKeyPress = (num: string | number) => {
    if (pin.length < 6) {
      setPin((prev) => prev + String(num));
    }
  };

  const handleClear = () => {
    setPin("");
  };

  const handleConfirm = () => {
    if (pin.length < 4) {
      alert(t.alertIncompletePIN);
      return;
    }
    onPunchAttendance(pin);
    setPin("");
  };

  const openAdd = () => {
    setEditingId(null);
    setFormName("");
    setFormRole("");
    setFormPhone("");
    setFormPin("");
    setFormMonthly("");
    setFormDaily("");
    setFormHousing("");
    setFormTransport("");
    setFormStart("08:00");
    setFormEnd("17:00");
    setFormGrace("15");
    setFormDays("5");
    setFormNotes("");
    setIsModalOpen(true);
  };

  const openEdit = (e: Employee) => {
    setEditingId(e.id);
    setFormName(e.name);
    setFormRole(e.role || "");
    setFormPhone(e.phone || "");
    setFormPin(e.pin);
    setFormMonthly(e.monthlySalary ? String(e.monthlySalary) : "");
    setFormDaily(e.dailySalary ? String(e.dailySalary) : "");
    setFormHousing(e.housing ? String(e.housing) : "");
    setFormTransport(e.transport ? String(e.transport) : "");
    setFormStart(e.shiftStart || "08:00");
    setFormEnd(e.shiftEnd || "17:00");
    setFormGrace(String(e.grace || 15));
    setFormDays(e.workDays || "5");
    setFormNotes(e.notes || "");
    setIsModalOpen(true);
  };

  const handleSave = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!formName.trim()) {
      alert(t.alertWriteName);
      return;
    }
    if (formPin.length < 4) {
      alert(t.alertWritePIN);
      return;
    }

    const payload: Partial<Employee> = {
      name: formName,
      pin: formPin,
      role: formRole.trim() || undefined,
      phone: formPhone.trim() || undefined,
      monthlySalary: parseFloat(formMonthly) || undefined,
      dailySalary: parseFloat(formDaily) || undefined,
      housing: parseFloat(formHousing) || undefined,
      transport: parseFloat(formTransport) || undefined,
      shiftStart: formStart,
      shiftEnd: formEnd,
      workDays: formDays,
      grace: parseInt(formGrace) || 15,
      notes: formNotes
    };

    onSaveEmployee(editingId, payload);
    setIsModalOpen(false);
  };

  return (
    <div 
      className={`p-6 min-h-full flex flex-col space-y-5 overflow-y-auto select-none pb-24 ${currentLang === "ar" ? "text-right" : "text-left"}`}
      dir={currentLang === "ar" ? "rtl" : "ltr"}
    >
      
      {/* Title block */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-xl font-black bg-gradient-to-l from-white to-neutral-250 bg-clip-text text-transparent">
            {t.title}
          </h2>
          <p className="text-[11px] text-neutral-500 mt-1">
            {t.subTitle}
          </p>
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
            onClick={openAdd}
            className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-650 text-white font-black px-4 py-2.5 rounded-xl text-xs hover:brightness-105 active:scale-97 cursor-pointer transition-all"
          >
            <UserPlus size={14} />
            <span>{t.addNewEmployee}</span>
          </button>
        </div>
      </div>

      {/* Stats row list */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <div className="bg-bg-card border border-neutral-900 duration-150 p-4 rounded-2xl">
          <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">
            {t.totalEmployees}
          </span>
          <span className="text-2xl font-black text-amber-500">
            {stats.total} <span className="text-xs text-neutral-500">{currentLang === "ar" ? "مورّد" : "Staff"}</span>
          </span>
        </div>
        
        <div className="bg-bg-card border border-neutral-900 duration-150 p-4 rounded-2xl">
          <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">
            {t.activeShift}
          </span>
          <span className="text-2xl font-black text-brand-emerald">
            {stats.present} <span className="text-xs text-neutral-500">{currentLang === "ar" ? "حاضر" : "On duty"}</span>
          </span>
        </div>

        <div className="bg-bg-card border border-neutral-900 duration-150 p-4 rounded-2xl">
          <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">
            {t.estimatedWages}
          </span>
          <span className="text-2xl font-black text-brand-gold">
            {stats.salaryEst.toFixed(0)} <span className="text-xs">{translatedCurrency}</span>
          </span>
        </div>

        <div className="bg-bg-card border border-neutral-900 duration-150 p-4 rounded-2xl">
          <span className="text-[10px] text-neutral-500 block mb-0.5 font-bold">
            {t.teamAdvances}
          </span>
          <span className="text-2xl font-black text-brand-coral">
            {stats.advances.toFixed(0)} <span className="text-xs">{translatedCurrency}</span>
          </span>
        </div>
      </div>

      {/* Attendance terminal block & clock-in card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 shrink-0">
        
        {/* Visual numerical Pin checking terminal block */}
        <div className="bg-bg-card border-2 border-amber-500/10 rounded-2xl p-5 flex flex-col items-center justify-between">
          <div className="text-center w-full">
            <span className="text-xs font-black text-amber-400 block mb-2 flex items-center justify-center gap-1.5 animate-pulse">
              <Fingerprint size={16} />
              <span>{t.biometricTerminal}</span>
            </span>

            {/* USB plug indicator */}
            <div className="text-[9px] font-bold py-1 px-2.5 mb-3 bg-[#0d1512] border border-brand-emerald/10 rounded-lg inline-flex items-center gap-1.5 justify-center">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-brand-emerald font-bold font-mono">USB BIOMETRICS DEVICE: ACTIVE</span>
            </div>
            
            <div className="bg-bg-deep border-2 border-amber-500/20 rounded-xl px-5 py-3 w-full text-center max-w-[200px] mx-auto mb-4 relative overflow-hidden">
              <div className={`absolute top-1 text-[8px] text-neutral-500 tracking-wider ${currentLang === "ar" ? "right-2" : "left-2"}`}>
                {t.secretPIN}
              </div>
              <div className="font-mono text-2xl font-bold tracking-widest text-amber-400">
                {pin ? "●".repeat(pin.length) : "____"}
              </div>
            </div>

            {/* Quick Fingerprint Simulation Dropdown */}
            <div className={`mb-4 w-full ${currentLang === "ar" ? "text-right" : "text-left"}`}>
              <label className="text-[9px] font-bold text-neutral-500 block mb-1">
                {t.simulatorTitle}
              </label>
              <select
                value={selectedDemoEmp}
                onChange={(e) => {
                  setSelectedDemoEmp(e.target.value);
                  handleSimulateFingerprint(e.target.value);
                }}
                disabled={isSimulatingPunch || employees.length === 0}
                className={`w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2 py-1.5 text-[10px] text-neutral-300 focus:outline-none cursor-pointer font-bold ${currentLang === "ar" ? "text-right" : "text-left"}`}
              >
                <option value="" className="text-neutral-500 font-bold">
                  {t.simulatorPlaceholder}
                </option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    👤 {e.name} — {e.role || t.assignedRoleDefault}
                  </option>
                ))}
              </select>
              <p className="text-[8px] text-neutral-500 mt-1 leading-normal">
                {t.biometricsNotice}
              </p>
            </div>

            {punchFeedback && (
              <div className="mb-3 text-[10px] font-bold text-amber-400 bg-amber-500/5 border border-amber-500/10 rounded-lg p-2 text-center animate-pulse leading-normal">
                {punchFeedback}
              </div>
            )}
          </div>

          <PinKeypad 
            onKeyPress={handleKeyPress}
            onClear={handleClear}
            onConfirm={handleConfirm}
          />
        </div>

        {/* Present team members listing checklist panel */}
        <div className="bg-bg-card border border-neutral-900 p-5 rounded-2xl flex flex-col overflow-hidden max-h-[340px]">
          <span className="text-xs font-bold text-neutral-300 block mb-3.5 pb-2 border-b border-neutral-900">
            {t.presentStaffTitle}
          </span>
          <div className="flex-grow overflow-y-auto space-y-2.5">
            {presentNow.map((e) => (
              <div key={e.id} className="flex items-center gap-3 p-2 bg-brand-emerald/5 border border-brand-emerald/10 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center font-black text-white text-sm">
                  {e.name.charAt(0)}
                </div>
                <div className="flex-grow min-w-0">
                  <div className="text-xs font-extrabold text-neutral-100 truncate">{e.name}</div>
                  <div className="text-[10px] text-brand-emerald font-bold">
                    {t.activeIn} {e.shiftStart}
                  </div>
                </div>
              </div>
            ))}
            {presentNow.length === 0 && (
              <div className="text-center py-12 text-neutral-500 text-[11px] leading-relaxed">
                {t.emptyPresent}
              </div>
            )}
          </div>
        </div>

        {/* Recent logs registry list */}
        <div className="bg-bg-card border border-neutral-900 p-5 rounded-2xl flex flex-col overflow-hidden max-h-[340px]">
          <span className="text-xs font-bold text-neutral-300 block mb-3.5 pb-2 border-b border-neutral-900">
            {t.recentLogs}
          </span>
          <div className="flex-grow overflow-y-auto space-y-2 pr-1">
            {attendance.slice(-10).reverse().map((a, i) => {
              const isIn = a.type === "in";
              const time = new Date(a.time);
              return (
                <div key={i} className={`flex items-center justify-between p-2 rounded-xl text-xs border ${
                  isIn ? "bg-emerald-500/5 border-emerald-500/10 text-emerald-400" : "bg-neutral-800/10 border-neutral-800 text-neutral-400"
                }`}>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm shrink-0">{isIn ? "✅" : "👋"}</span>
                    <div className="truncate">
                      <div className="font-extrabold text-neutral-200 truncate">{a.empName}</div>
                      <div className="text-[9px] text-neutral-500">
                        {isIn ? t.punchedIn : t.punchedOut}
                      </div>
                    </div>
                  </div>
                  <span className="font-bold shrink-0">
                    {time.toLocaleTimeString(currentLang === "ar" ? "ar-SA" : "en-US", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              );
            })}
            {attendance.length === 0 && (
              <div className="text-center py-12 text-neutral-500 text-[11px]">
                {t.noRecords}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Main Staff accounts payroll table list container */}
      <div className="flex-grow bg-bg-card border border-neutral-900 rounded-2xl overflow-hidden flex flex-col min-h-[400px] lg:h-[500px] shrink-0">
        <div className="p-4 border-b border-neutral-900 flex justify-between bg-neutral-950/20 shrink-0">
          <span className="text-xs font-black text-white">
            {t.staffListing}
          </span>
          <span className="text-[10px] text-neutral-500 font-bold">
            {activeMonthStr} {t.payrollListing}
          </span>
        </div>

        <div className="flex-grow overflow-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-bg-input text-neutral-500 text-[10px] border-b border-neutral-900 font-bold">
                <th className={`p-3 ${currentLang === "ar" ? "text-right" : "text-left"}`}>{t.tableName}</th>
                <th className={`p-3 ${currentLang === "ar" ? "text-right" : "text-left"}`}>{t.tableRole}</th>
                <th className="p-3 text-center">{t.tableBase}</th>
                <th className="p-3 text-center">{t.tableBenefits}</th>
                <th className="p-3 text-center">{t.tableAttendance}</th>
                <th className="p-3 text-center">{t.tableGross}</th>
                <th className="p-3 text-center">{t.tableAdvances}</th>
                <th className="p-3 text-center">{t.tableNet}</th>
                <th className="p-3 text-center">{t.tableActions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-900/60 font-medium">
              {employees.map((e) => {
                const punchedDays = getPunchedDays(e.id);
                const salaryBase = e.dailySalary ? punchedDays * e.dailySalary : e.monthlySalary || 0;
                const allowances = (e.housing || 0) + (e.transport || 0);
                const totalGross = salaryBase + allowances;
                
                const advances = debts.filter((d) => d.type === "employee" && d.debtorName === e.name && d.status !== "paid").reduce((sum, d) => sum + (d.amount - d.paid), 0);
                const finalNet = Math.max(0, totalGross - advances);

                return (
                  <tr key={e.id} className="hover:bg-bg-card-hover transition-colors">
                    <td className={`p-3 text-white ${currentLang === "ar" ? "text-right" : "text-left"}`}>
                      <div className="font-extrabold">{e.name}</div>
                      <div className="text-[10px] text-neutral-500 font-bold flex items-center gap-1.5 mt-0.5">
                        <span>{currentLang === "ar" ? "الرقم السري:" : "PIN:"}</span>
                        <span className="font-mono tracking-widest text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                          {revealedPins[e.id] ? e.pin : "••••"}
                        </span>
                        <button
                          type="button"
                          onClick={() => togglePinVisibility(e.id)}
                          className="text-neutral-400 hover:text-slate-700 p-0.5 cursor-pointer transition-colors"
                          title={revealedPins[e.id] ? "إخفاء الرمز" : "إظهار الرمز"}
                        >
                          {revealedPins[e.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                        </button>
                      </div>
                    </td>

                    <td className={`p-3 text-neutral-300 ${currentLang === "ar" ? "text-right" : "text-left"}`}>
                      <div className="font-bold">{e.role || t.assignedRoleDefault}</div>
                      <div className="text-[10px] text-neutral-500 flex items-center gap-1">
                        <Clock size={10} />
                        <span>{e.shiftStart} — {e.shiftEnd}</span>
                      </div>
                    </td>

                    <td className="p-3 text-center text-amber-500 font-bold font-mono">
                      {e.dailySalary 
                        ? `${e.dailySalary} / ${t.daily}` 
                        : `${e.monthlySalary} / ${t.monthly}`}
                    </td>

                    <td className="p-3 text-center">
                      <div className="font-bold text-neutral-200">{allowances.toFixed(0)} {translatedCurrency}</div>
                      {allowances > 0 && (
                        <div className="text-[9px] text-neutral-500 font-bold">🏠{e.housing || 0} 🚗{e.transport || 0}</div>
                      )}
                    </td>

                    <td className="p-3 text-center font-black text-yellow-500 text-sm font-mono">{punchedDays}</td>
                    
                    <td className="p-3 text-center font-bold text-brand-emerald font-mono">{totalGross.toFixed(0)} {translatedCurrency}</td>
                    <td className="p-3 text-center font-bold text-brand-coral font-mono">{advances > 0 ? `-${advances.toFixed(0)} ${translatedCurrency}` : "—"}</td>
                    <td className="p-3 text-center font-black text-brand-primary text-sm font-mono">{finalNet.toFixed(0)} {translatedCurrency}</td>

                    <td className="p-3 text-center">
                      <div className="flex gap-1 justify-center">
                        <button
                          onClick={() => openEdit(e)}
                          className="p-1.5 rounded-lg border border-neutral-850 text-neutral-400 hover:text-brand-primary bg-bg-input/20 cursor-pointer"
                          title={t.editProfile}
                        >
                          <Edit size={11} />
                        </button>
                        
                        <button
                          onClick={() => onAddAdvanceAction(e.name)}
                          className="p-1.5 rounded-lg border border-neutral-850 text-neutral-400 hover:text-brand-gold bg-bg-input/20 cursor-pointer"
                          title={currentLang === "ar" ? "تسجيل سلفة مالية" : "Record Salary Advance"}
                        >
                          <HandCoins size={11} />
                        </button>

                        {onPaySalary && (
                          <button
                            onClick={() => {
                              if (window.confirm(currentLang === "ar" ? `هل أنت متأكد من صرف الراتب الصافي بقيمة ${finalNet.toFixed(0)} ${translatedCurrency} للموظف ${e.name}؟ سيتم تسجيل الحركة في الصندوق والمصروفات فوراً.` : `Are you sure you want to pay net salary of ${finalNet.toFixed(0)} ${translatedCurrency} to ${e.name}? This will be registered as a cash outflow immediately.`)) {
                                onPaySalary(e.name, finalNet);
                              }
                            }}
                            className="p-1.5 rounded-lg border border-neutral-850 text-neutral-400 hover:text-brand-emerald bg-bg-input/20 cursor-pointer"
                            title={currentLang === "ar" ? "صرف الراتب الصافي" : "Disburse Net Salary"}
                          >
                            <Banknote size={11} />
                          </button>
                        )}

                        <button
                          onClick={() => onDeleteEmployee(e.id)}
                          className="p-1.5 rounded-lg border border-neutral-850 text-neutral-400 hover:text-brand-coral bg-bg-input/20 cursor-pointer"
                          title={currentLang === "ar" ? "إزالة موظف" : "Remove Employee"}
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-6 text-center text-neutral-500 font-bold">
                    {t.pNoStaff}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT EMPLOYEE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9900] bg-black/85 flex items-center justify-center p-3 animate-fade-in">
          <form 
            onSubmit={handleSave} 
            className="bg-bg-card border-2 border-neutral-800 rounded-3xl w-full max-w-sm overflow-hidden flex flex-col shadow-2xl shrink-0"
            dir={currentLang === "ar" ? "rtl" : "ltr"}
          >
            
            <div className={`p-5 border-b border-neutral-900 flex items-center gap-3 bg-neutral-950/20 ${currentLang === "ar" ? "flex-row" : "flex-row-reverse"}`}>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center shrink-0">
                <Users size={18} />
              </div>
              <div className={`flex-grow ${currentLang === "ar" ? "text-right" : "text-left"}`}>
                <h3 className="font-black text-white text-sm">
                  {editingId ? t.editProfile : t.addProfile}
                </h3>
                <p className="text-[10px] text-neutral-500">
                  {t.modalSub}
                </p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-neutral-500 hover:text-white shrink-0">
                <X size={16} />
              </button>
            </div>

            <div className={`p-5 space-y-3 max-h-[60vh] overflow-y-auto text-xs ${currentLang === "ar" ? "text-right" : "text-left"}`}>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">{t.formFullName}</label>
                  <input
                    type="text"
                    required
                    placeholder={currentLang === "ar" ? "الاسم الكامل" : "John Doe"}
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${currentLang === "ar" ? "text-right" : "text-left"}`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">{t.formRoleLabel}</label>
                  <input
                    type="text"
                    placeholder={t.assignedRolePlaceholder}
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value)}
                    className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${currentLang === "ar" ? "text-right" : "text-left"}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-bold text-neutral-400 block">{t.formPINLabel}</label>
                    <button
                      type="button"
                      onClick={() => setShowModalPin(!showModalPin)}
                      className="text-neutral-400 hover:text-slate-600 text-[10px] flex items-center gap-1 cursor-pointer font-bold"
                    >
                      {showModalPin ? <EyeOff size={11} /> : <Eye size={11} />}
                      <span>{showModalPin ? "إخفاء" : "إظهار"}</span>
                    </button>
                  </div>
                  <input
                    type={showModalPin ? "text" : "password"}
                    required
                    maxLength={6}
                    placeholder={currentLang === "ar" ? "••••••" : "••••••"}
                    value={formPin}
                    onChange={(e) => setFormPin(e.target.value.replace(/[^0-9]/g, ""))}
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-center font-bold tracking-widest text-brand-primary font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">{t.formPhoneLabel}</label>
                  <input
                    type="text"
                    placeholder="05XXXXXXXX"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white font-mono ${currentLang === "ar" ? "text-right" : "text-left"}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-neutral-950/15 p-2 rounded-xl border border-neutral-900">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">{t.formFixedMonthly}</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={formMonthly}
                    onChange={(e) => setFormMonthly(e.target.value)}
                    className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${currentLang === "ar" ? "text-right" : "text-left"}`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">{t.formDailyRate}</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={formDaily}
                    onChange={(e) => setFormDaily(e.target.value)}
                    className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${currentLang === "ar" ? "text-right" : "text-left"}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">{t.formHousingLabel}</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={formHousing}
                    onChange={(e) => setFormHousing(e.target.value)}
                    className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${currentLang === "ar" ? "text-right" : "text-left"}`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-neutral-400 block">{t.formTransportLabel}</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={formTransport}
                    onChange={(e) => setFormTransport(e.target.value)}
                    className={`w-full bg-bg-input border border-neutral-850 px-3 py-2 rounded-xl text-xs text-white ${currentLang === "ar" ? "text-right" : "text-left"}`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 bg-amber-500/5 p-2.5 rounded-xl border border-amber-500/10">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-400 block">{t.formShiftStart}</label>
                  <input
                    type="time"
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-1.5 rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-400 block">{t.formShiftEnd}</label>
                  <input
                    type="time"
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                    className="w-full bg-bg-input border border-neutral-850 px-3 py-1.5 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            <div className={`p-4 border-t border-neutral-900 bg-neutral-950/40 flex gap-2 ${currentLang === "ar" ? "flex-row" : "flex-row-reverse"}`}>
              <button
                type="submit"
                className="flex-grow py-3 bg-gradient-to-r from-amber-500 to-orange-605 text-white font-black text-xs rounded-xl shadow-lg hover:brightness-105 active:scale-97 transition-all cursor-pointer"
              >
                {t.saveProfile}
              </button>
              
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-3 bg-neutral-900 border border-neutral-850 text-neutral-400 font-bold rounded-xl text-[11px] cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>

          </form>
        </div>
      )}

    </div>
  );
};
