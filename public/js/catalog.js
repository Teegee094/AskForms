export const PALETTE_GROUPS = [
  {
    id: 'ready',
    label: 'Ready-to-Use',
    items: [
      { type: 'fullname', label: 'Full Name' },
      { type: 'email', label: 'Email' },
      { type: 'phone', label: 'Phone' },
      { type: 'address', label: 'Address' },
      { type: 'date', label: 'Appointment / Date' },
      { type: 'time', label: 'Time Picker' },
    ],
  },
  {
    id: 'core',
    label: 'Core Inputs',
    items: [
      { type: 'text', label: 'Short Text' },
      { type: 'textarea', label: 'Long Text' },
      { type: 'number', label: 'Number' },
      { type: 'dropdown', label: 'Dropdown' },
      { type: 'radio', label: 'Single Choice' },
      { type: 'checkbox_group', label: 'Multiple Choice' },
      { type: 'checkbox', label: 'Consent Checkbox' },
      { type: 'file', label: 'File Upload' },
      { type: 'signature', label: 'Signature Pad' },
    ],
  },
  {
    id: 'survey',
    label: 'Survey',
    items: [
      { type: 'rating', label: 'Star Rating' },
      { type: 'scale', label: 'Scale Rating' },
    ],
  },
  {
    id: 'structure',
    label: 'Page Structure',
    items: [
      { type: 'heading', label: 'Heading' },
      { type: 'paragraph', label: 'Paragraph' },
      { type: 'divider', label: 'Divider' },
      { type: 'page_break', label: 'Page Break' },
    ],
  },
];

export const FIELD_TYPE_LABELS = {
  fullname: 'Full Name',
  email: 'Email',
  phone: 'Phone',
  address: 'Address',
  text: 'Short Text',
  textarea: 'Long Text',
  number: 'Number',
  dropdown: 'Dropdown',
  radio: 'Single Choice',
  checkbox_group: 'Multiple Choice',
  checkbox: 'Consent Checkbox',
  date: 'Date',
  time: 'Time',
  file: 'File Upload',
  signature: 'Signature Pad',
  rating: 'Star Rating',
  scale: 'Scale Rating',
  heading: 'Heading',
  paragraph: 'Paragraph',
  divider: 'Divider',
  page_break: 'Page Break',
};

export const PREDEFINED_OPTION_SETS = [
  { id: 'yes_no', label: 'Yes / No', options: ['Yes', 'No'] },
  { id: 'yes_no_maybe', label: 'Yes / No / Not Sure', options: ['Yes', 'No', 'Not sure'] },
  { id: 'satisfaction', label: '1-5 Satisfaction', options: ['Very Satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very Dissatisfied'] },
  { id: 'days', label: 'Days of Week', options: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] },
  { id: 'months', label: 'Months', options: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] },
  { id: 'au_states', label: 'Australian States', options: ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'] },
];

export const DESIGN_THEME_PRESETS = [
  { id: 'petrol', label: 'Petrol & Mint', bgColor: '#eef4f6', surfaceColor: '#ffffff', accentColor: '#14383e', accentTextColor: '#ffffff', fontPreset: 'minimal', radiusPreset: 'balanced' },
  { id: 'teal', label: 'Ocean Teal', bgColor: '#f0fdfa', surfaceColor: '#ffffff', accentColor: '#0f766e', accentTextColor: '#ffffff', fontPreset: 'modern', radiusPreset: 'balanced' },
  { id: 'slate', label: 'Nordic Slate', bgColor: '#f1f5f9', surfaceColor: '#ffffff', accentColor: '#1e293b', accentTextColor: '#ffffff', fontPreset: 'minimal', radiusPreset: 'sharp' },
  { id: 'sand', label: 'Warm Editorial', bgColor: '#faf7f2', surfaceColor: '#ffffff', accentColor: '#3d2c1e', accentTextColor: '#ffffff', fontPreset: 'editorial', radiusPreset: 'soft' },
  { id: 'clinical', label: 'Medical Clean', bgColor: '#f4f8fb', surfaceColor: '#ffffff', accentColor: '#0c4a6e', accentTextColor: '#ffffff', fontPreset: 'modern', radiusPreset: 'balanced' },
  { id: 'contrast', label: 'High Contrast', bgColor: '#ffffff', surfaceColor: '#ffffff', accentColor: '#111827', accentTextColor: '#ffffff', fontPreset: 'minimal', radiusPreset: 'sharp' },
];

export const VALIDATION_PRESETS = [
  { id: 'none', label: 'None' },
  { id: 'email', label: 'Email format' },
  { id: 'url', label: 'Web URL (https://)' },
  { id: 'numeric', label: 'Numbers only' },
  { id: 'alphabetic', label: 'Letters & spaces only' },
  { id: 'alphanumeric', label: 'Alphanumeric' },
  { id: 'currency', label: 'Currency amount (e.g. 149.00)' },
  { id: 'regex', label: 'Custom Regex' },
];

export const MASK_PRESETS = [
  { label: 'No mask', value: '' },
  { label: 'AU Mobile (#### ### ###)', value: '#### ### ###' },
  { label: 'US Phone ((###) ###-####)', value: '(###) ###-####' },
  { label: 'Postcode (####)', value: '####' },
  { label: 'Date (##/##/####)', value: '##/##/####' },
  { label: 'Invoice / Ref (@@-####)', value: '@@-####' },
];

export const FORM_TEMPLATES = {
  contact: {
    label: 'Website Contact & Quote Request',
    description: 'Two-column contact details, service dropdown, and urgent notes.',
    layout: 'classic',
    submitLabel: 'Send Quote Request',
    fields: [
      { name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', placeholder: 'alex@company.com.au', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Phone number', mask: '#### ### ###', placeholder: '0412 345 678', required: false, shrink: 'half' },
      { name: 'service_type', type: 'dropdown', label: 'Service required', options: ['General Consultation', 'New Installation', 'Emergency Callout', 'Ongoing Maintenance'], required: true, shrink: 'full' },
      { name: 'details', type: 'textarea', label: 'Project details', placeholder: 'Share timing, suburb, and scope...', required: true, shrink: 'full' },
    ],
  },
  ndis: {
    label: 'NDIS / Care Participant Intake',
    description: 'Funding type choice, conditional NDIS number, files, and consent signature.',
    layout: 'classic',
    submitLabel: 'Submit Participant Intake',
    fields: [
      { name: 'participant_name', type: 'fullname', label: 'Participant full name', required: true, shrink: 'full' },
      { name: 'dob', type: 'date', label: 'Date of birth', required: true, shrink: 'half' },
      { name: 'phone', type: 'phone', label: 'Contact number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'address', type: 'address', label: 'Residential address', required: true, shrink: 'full' },
      { name: 'funding_type', type: 'radio', label: 'Funding arrangement', options: ['NDIS Plan Managed', 'NDIS Self Managed', 'NDIA Managed', 'Private Fee'], allowOther: true, required: true, shrink: 'full' },
      { name: 'ndis_number', type: 'text', label: 'NDIS participant number', mask: '#########', placeholder: '9 digits', required: false, shrink: 'full' },
      { name: 'care_plan', type: 'file', label: 'Upload NDIS plan or referral (optional)', fileAccept: '.pdf,.jpg,.png', fileMaxMb: 10, required: false, shrink: 'full' },
      { name: 'consent', type: 'checkbox', label: 'I confirm consent for this referral to be processed.', required: true, shrink: 'full' },
      { name: 'signature', type: 'signature', label: 'Applicant or guardian signature', required: true, shrink: 'full' },
    ],
  },
  booking: {
    label: 'Appointment Booking (Card Flow)',
    description: 'One-question-at-a-time conversational flow for appointments and consults.',
    layout: 'card',
    submitLabel: 'Confirm Booking',
    fields: [
      { name: 'name', type: 'fullname', label: 'What is your full name?', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Where should we send your confirmation?', placeholder: 'you@example.com', required: true, shrink: 'full', validation: { preset: 'email' } },
      { name: 'preferred_date', type: 'date', label: 'Pick a preferred date', required: true, shrink: 'full' },
      { name: 'preferred_time', type: 'time', label: 'Preferred arrival window', required: false, shrink: 'full' },
      { name: 'notes', type: 'textarea', label: 'Anything else we should know?', placeholder: 'Optional notes...', required: false, shrink: 'full' },
    ],
  },
  survey: {
    label: 'Client Feedback & NPS Survey',
    description: 'Star rating, 1-10 recommendation scale, and open feedback comments.',
    layout: 'classic',
    submitLabel: 'Submit Feedback',
    fields: [
      { name: 'overall_rating', type: 'rating', label: 'How would you rate your experience overall?', required: true, shrink: 'full' },
      { name: 'recommend_score', type: 'scale', label: 'How likely are you to recommend us to a colleague?', required: true, shrink: 'full', scaleMax: 10, scaleMinLabel: 'Not at all likely', scaleMaxLabel: 'Extremely likely' },
      { name: 'highlight', type: 'checkbox_group', label: 'What stood out most?', options: ['Speed of service', 'Communication', 'Quality of work', 'Fair pricing'], spreadColumns: 2, required: false, shrink: 'full' },
      { name: 'feedback', type: 'textarea', label: 'Additional comments or suggestions', placeholder: 'Tell us how we can improve...', required: false, shrink: 'full' },
    ],
  },
  multistep: {
    label: 'Multi-Step Service Onboarding',
    description: 'Split across pages with Page Break divider and conditional routing.',
    layout: 'classic',
    submitLabel: 'Finish Onboarding',
    fields: [
      { name: 'intro_heading', type: 'heading', label: 'Step 1: Contact Information', shrink: 'full' },
      { name: 'name', type: 'fullname', label: 'Your name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Work email', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Direct phone', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'page_2_break', type: 'page_break', label: 'Project Scope', shrink: 'full' },
      { name: 'scope_heading', type: 'heading', label: 'Step 2: Scope & Timeline', shrink: 'full' },
      { name: 'budget', type: 'dropdown', label: 'Estimated budget range', options: ['Under $2,000', '$2,000 to $10,000', '$10,000 to $25,000', '$25,000+'], required: true, shrink: 'full' },
      { name: 'brief', type: 'textarea', label: 'Project summary', required: true, shrink: 'full' },
      { name: 'signoff', type: 'signature', label: 'Authorised signature', required: true, shrink: 'full' },
    ],
  },
};

export const GOOGLE_SHEETS_APPS_SCRIPT = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var payload = JSON.parse(e.postData.contents);
  var data = payload.fields || {};
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Timestamp', 'Submission ID', 'Form Name'].concat(Object.keys(data)));
  }
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var row = headers.map(function (h) {
    if (h === 'Timestamp') return payload.createdAt || new Date().toISOString();
    if (h === 'Submission ID') return payload.submissionId || '';
    if (h === 'Form Name') return payload.formName || '';
    var val = data[h];
    return Array.isArray(val) ? val.join(', ') : (val || '');
  });
  sheet.appendRow(row);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}`;

export function buildNewField(type, idx = 0, existingNames = []) {
  const taken = new Set(existingNames);
  const label = FIELD_TYPE_LABELS[type] || 'Field';
  let base = type.replace(/[^a-z0-9_]/g, '_') || 'field';
  if (type === 'fullname') base = 'full_name';
  if (type === 'page_break') base = `page_break_${idx + 1}`;
  if (type === 'divider') base = `divider_${idx + 1}`;
  if (type === 'heading') base = `heading_${idx + 1}`;
  if (type === 'paragraph') base = `note_${idx + 1}`;

  let name = base;
  let suffix = 2;
  while (taken.has(name)) {
    name = `${base}_${suffix}`;
    suffix += 1;
  }

  const hasOpts = type === 'dropdown' || type === 'radio' || type === 'checkbox_group';
  return {
    id: `fld_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name,
    type,
    label: type === 'paragraph' ? 'Helpful context for respondents.' : type === 'scale' ? 'How likely are you to recommend us?' : label,
    sublabel: '',
    placeholder: type === 'email' ? 'you@company.com' : type === 'phone' ? '0412 345 678' : '',
    defaultValue: '',
    hoverText: '',
    required: false,
    readOnly: false,
    hidden: false,
    shrink: 'full',
    options: hasOpts ? ['Option 1', 'Option 2', 'Option 3'] : [],
    allowOther: false,
    spreadColumns: 1,
    scaleMax: type === 'scale' ? 10 : 5,
    scaleMinLabel: 'Not at all',
    scaleMaxLabel: 'Extremely',
    validation: { preset: type === 'email' ? 'email' : 'none', pattern: '', minLength: null, maxLength: null, min: null, max: null },
    mask: type === 'phone' ? '#### ### ###' : '',
    fileAccept: type === 'file' ? '.pdf,.png,.jpg' : '',
    fileMaxMb: 5,
    content: type === 'paragraph' ? 'Helpful context for respondents.' : '',
  };
}
