export const PALETTE_GROUPS = [
  {
    id: 'contact',
    label: 'Contact',
    items: [
      { type: 'fullname', label: 'Full Name' },
      { type: 'email', label: 'Email' },
      { type: 'phone', label: 'Phone' },
      { type: 'address', label: 'Address' },
    ],
  },
  {
    id: 'input',
    label: 'Inputs',
    items: [
      { type: 'text', label: 'Short Text' },
      { type: 'textarea', label: 'Long Text' },
      { type: 'number', label: 'Number' },
      { type: 'dropdown', label: 'Dropdown' },
      { type: 'radio', label: 'Single Choice' },
      { type: 'checkbox_group', label: 'Multiple Choice' },
      { type: 'checkbox', label: 'Checkbox' },
      { type: 'date', label: 'Date' },
      { type: 'time', label: 'Time' },
      { type: 'file', label: 'File Upload' },
      { type: 'signature', label: 'Signature' },
    ],
  },
  {
    id: 'structure',
    label: 'Structure',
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
  checkbox: 'Checkbox',
  date: 'Date',
  time: 'Time',
  file: 'File Upload',
  signature: 'Signature',
  heading: 'Heading',
  paragraph: 'Paragraph',
  divider: 'Divider',
  page_break: 'Page Break',
};

export const VALIDATION_PRESETS = [
  { id: 'none', label: 'None' },
  { id: 'alphabetic', label: 'Alphabetic (letters only)' },
  { id: 'alphanumeric', label: 'Alphanumeric' },
  { id: 'numeric', label: 'Numeric' },
  { id: 'currency', label: 'Currency' },
  { id: 'email', label: 'Email address' },
  { id: 'url', label: 'Website URL' },
  { id: 'regex', label: 'Custom Regex' },
];

export const MASK_PRESETS = [
  { value: '', label: 'No mask' },
  { value: '#### ### ###', label: 'Australian Mobile (#### ### ###)' },
  { value: '####', label: 'Postcode (####)' },
  { value: '#########', label: 'NDIS Number (#########)' },
  { value: '##/##/####', label: 'Date (##/##/####)' },
  { value: '@@-####', label: 'Reference Code (@@-####)' },
];

export const FORM_TEMPLATES = {
  intake: {
    label: 'Client Intake',
    submitLabel: 'Submit Intake',
    layout: 'classic',
    fields: [
      { id: 't_h1', name: 'contact_heading', type: 'heading', label: 'Contact Details', shrink: 'full' },
      { id: 't_name', name: 'name', type: 'fullname', label: 'Full Name', required: true, shrink: 'full' },
      { id: 't_email', name: 'email', type: 'email', label: 'Email Address', placeholder: 'alex@company.com.au', required: true, shrink: 'half' },
      { id: 't_phone', name: 'phone', type: 'phone', label: 'Mobile Number', mask: '#### ### ###', placeholder: '0412 345 678', required: true, shrink: 'half' },
      { id: 't_addr', name: 'address', type: 'address', label: 'Address', required: false, shrink: 'full' },
      { id: 't_pb', name: 'step_2', type: 'page_break', label: 'Service Details' },
      { id: 't_fund', name: 'funding_type', type: 'radio', label: 'Funding Type', options: ['NDIS Plan Managed', 'NDIS Self Managed', 'Private Fee'], allowOther: true, required: true, shrink: 'full' },
      { id: 't_notes', name: 'notes', type: 'textarea', label: 'Support Notes', placeholder: 'Share key details...', required: true, shrink: 'full' },
      { id: 't_sig', name: 'signature', type: 'signature', label: 'Signature', required: true, shrink: 'full' },
    ],
  },
  quote: {
    label: 'Trade Quote (Card)',
    submitLabel: 'Request Quote',
    layout: 'card',
    fields: [
      { id: 'q_svc', name: 'service_type', type: 'dropdown', label: 'What do you need a quote for?', options: ['Emergency Repair', 'New Installation', 'Routine Maintenance'], required: true, shrink: 'full' },
      { id: 'q_post', name: 'postcode', type: 'text', label: 'Suburb Postcode', mask: '####', placeholder: '2010', required: true, shrink: 'full' },
      { id: 'q_name', name: 'name', type: 'fullname', label: 'Your Name', required: true, shrink: 'full' },
      { id: 'q_phone', name: 'phone', type: 'phone', label: 'Mobile Number', mask: '#### ### ###', required: true, shrink: 'full' },
      { id: 'q_email', name: 'email', type: 'email', label: 'Email Address', required: true, shrink: 'full' },
    ],
  },
  appointment: {
    label: 'Appointment Request',
    submitLabel: 'Request Booking',
    layout: 'classic',
    fields: [
      { id: 'a_name', name: 'name', type: 'fullname', label: 'Patient / Client Name', required: true, shrink: 'full' },
      { id: 'a_email', name: 'email', type: 'email', label: 'Email Address', required: true, shrink: 'half' },
      { id: 'a_phone', name: 'phone', type: 'phone', label: 'Phone Number', required: true, shrink: 'half' },
      { id: 'a_date', name: 'preferred_date', type: 'date', label: 'Preferred Date', required: true, shrink: 'half' },
      { id: 'a_time', name: 'preferred_time', type: 'time', label: 'Preferred Time', required: false, shrink: 'half' },
      { id: 'a_notes', name: 'notes', type: 'textarea', label: 'Reason for Visit', required: false, shrink: 'full' },
    ],
  },
  contact: {
    label: 'Simple Contact',
    submitLabel: 'Send Message',
    layout: 'classic',
    fields: [
      { id: 'c_name', name: 'name', type: 'fullname', label: 'Full Name', required: true, shrink: 'full' },
      { id: 'c_email', name: 'email', type: 'email', label: 'Email Address', required: true, shrink: 'half' },
      { id: 'c_phone', name: 'phone', type: 'phone', label: 'Phone Number', required: false, shrink: 'half' },
      { id: 'c_msg', name: 'message', type: 'textarea', label: 'How can we help?', required: true, shrink: 'full' },
    ],
  },
};

export const GOOGLE_SHEETS_APPS_SCRIPT = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(Object.keys(data));
  }
  sheet.appendRow(Object.keys(data).map(function(k) { return data[k]; }));
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}`;

export function buildNewField(type, idx = 1) {
  const defaults = {
    fullname: { label: 'Full Name', name: 'name', required: true, shrink: 'full' },
    email: { label: 'Email Address', name: 'email', placeholder: 'you@example.com.au', required: true, shrink: 'half', validation: { preset: 'email' } },
    phone: { label: 'Phone Number', name: 'phone', placeholder: '0400 000 000', shrink: 'half' },
    address: { label: 'Address', name: 'address', shrink: 'full' },
    text: { label: 'Short Answer', name: `question_${idx}`, placeholder: 'Type answer...', shrink: 'full' },
    textarea: { label: 'Details', name: `details_${idx}`, placeholder: 'Enter details...', shrink: 'full' },
    number: { label: 'Number', name: `number_${idx}`, placeholder: '0', shrink: 'half', validation: { preset: 'numeric' } },
    dropdown: { label: 'Select Option', name: `choice_${idx}`, options: ['Option 1', 'Option 2', 'Option 3'], shrink: 'full' },
    radio: { label: 'Choose One', name: `radio_${idx}`, options: ['Yes', 'No'], shrink: 'full' },
    checkbox_group: { label: 'Select All That Apply', name: `multi_${idx}`, options: ['Option A', 'Option B', 'Option C'], shrink: 'full' },
    checkbox: { label: 'I confirm the above details are accurate', name: `agree_${idx}`, shrink: 'full' },
    date: { label: 'Preferred Date', name: `date_${idx}`, shrink: 'half' },
    time: { label: 'Preferred Time', name: `time_${idx}`, shrink: 'half' },
    file: { label: 'Upload File', name: `file_${idx}`, fileMaxMb: 5, shrink: 'full' },
    signature: { label: 'Signature', name: `signature_${idx}`, shrink: 'full' },
    heading: { label: 'Section Heading', name: `heading_${idx}`, shrink: 'full' },
    paragraph: { label: 'Instructions', name: `paragraph_${idx}`, content: 'Add helpful context for visitors here.', shrink: 'full' },
    divider: { label: 'Divider', name: `divider_${idx}`, shrink: 'full' },
    page_break: { label: 'Next Page', name: `page_${idx}`, shrink: 'full' },
  };
  const d = defaults[type] || defaults.text;
  return {
    id: `fld_${Date.now().toString(36)}_${idx}`,
    name: d.name,
    type,
    label: d.label,
    sublabel: '',
    placeholder: d.placeholder || '',
    defaultValue: '',
    required: Boolean(d.required),
    readOnly: false,
    hidden: false,
    shrink: d.shrink || 'full',
    options: d.options ? [...d.options] : [],
    allowOther: false,
    validation: {
      preset: d.validation?.preset || 'none',
      pattern: '',
      minLength: null,
      maxLength: null,
      min: null,
      max: null,
    },
    mask: '',
    fileAccept: '',
    fileMaxMb: d.fileMaxMb || 5,
    content: d.content || '',
  };
}
