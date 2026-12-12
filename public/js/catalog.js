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

export const TEMPLATE_INDUSTRIES = [
  { id: 'all', label: 'All Industries' },
  { id: 'trades', label: 'Trades & Field Services' },
  { id: 'health', label: 'Health, Allied Health & Care' },
  { id: 'beauty', label: 'Beauty, Wellness & Fitness' },
  { id: 'property', label: 'Real Estate & Property' },
  { id: 'events', label: 'Events, Photo & Hospitality' },
  { id: 'automotive', label: 'Automotive & Transport' },
  { id: 'professional', label: 'Professional Services' },
  { id: 'education', label: 'Education & Coaching' },
  { id: 'general', label: 'General Business & Feedback' },
];

export const FORM_TEMPLATES = {
  // 1. Trades & Field Services
  trades_quote: {
    industry: 'trades',
    label: 'Trade Quote & Job Request',
    description: 'For plumbers, electricians, builders & HVAC: urgency, suburb, photo upload, and callback window.',
    layout: 'classic',
    submitLabel: 'Request Quote',
    fields: [
      { name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', placeholder: '0412 345 678', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', placeholder: 'alex@example.com.au', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'address', type: 'address', label: 'Job site address / suburb', required: true, shrink: 'full' },
      { name: 'job_type', type: 'dropdown', label: 'Type of work', options: ['Repairs & Troubleshooting', 'New Installation', 'Safety Inspection / Compliance', 'Renovation / Upgrade', 'Emergency Callout'], required: true, shrink: 'half' },
      { name: 'urgency', type: 'radio', label: 'How urgent is this job?', options: ['Emergency (Today)', 'This Week', 'Within 2-4 Weeks', 'Just Gathering Quotes'], required: true, shrink: 'half' },
      { name: 'callback_time', type: 'dropdown', label: 'Best time to call you back', options: ['Morning (8am - 12pm)', 'Afternoon (12pm - 4pm)', 'Late Afternoon (4pm - 6pm)', 'Email / SMS preferred'], required: false, shrink: 'full' },
      { name: 'details', type: 'textarea', label: 'Describe the job or issue', placeholder: 'Include brand/model, access notes, or measurements...', required: true, shrink: 'full' },
      { name: 'site_photos', type: 'file', label: 'Upload photos of the area (optional)', fileAccept: '.jpg,.jpeg,.png,.webp,.pdf', fileMaxMb: 10, required: false, shrink: 'full' },
    ],
  },
  mobile_mechanic: {
    industry: 'trades',
    label: 'Mobile Mechanic Service & Quote',
    description: 'Vehicle rego, make/model, flat-fee servicing vs diagnostic callback quote, and preferred date.',
    layout: 'classic',
    submitLabel: 'Book Service or Quote',
    fields: [
      { name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', placeholder: '0412 345 678', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'vehicle', type: 'text', label: 'Vehicle Make, Model & Year', placeholder: 'e.g. 2019 Toyota Hilux SR5', required: true, shrink: 'half' },
      { name: 'rego', type: 'text', label: 'Registration / Plate', placeholder: 'e.g. ABC123', required: true, shrink: 'half' },
      { name: 'service_option', type: 'radio', label: 'Select service or request quote', options: ['Minor Logbook Service (Flat Fee)', 'Major Logbook Service (Flat Fee)', 'Pre-Purchase Inspection (Flat Fee)', 'Battery / Breakdown Replacement', 'Diagnostic / Custom Repair (Call for Quote)'], required: true, shrink: 'full' },
      { name: 'location', type: 'address', label: 'Where is the vehicle located?', required: true, shrink: 'full' },
      { name: 'preferred_date', type: 'date', label: 'Preferred date', required: false, shrink: 'half' },
      { name: 'callback_window', type: 'dropdown', label: 'Best time for callback', options: ['Morning (8am - 12pm)', 'Afternoon (12pm - 5pm)', 'Anytime'], required: false, shrink: 'half' },
      { name: 'notes', type: 'textarea', label: 'Symptoms or extra notes', placeholder: 'Warning lights, noises, odometer km...', required: false, shrink: 'full' },
    ],
  },
  lawn_cleaning: {
    industry: 'trades',
    label: 'Home Cleaning / Lawn Care Booking',
    description: 'Property size, recurring vs one-off schedule, add-on checklist, and access instructions.',
    layout: 'classic',
    submitLabel: 'Request Booking',
    fields: [
      { name: 'name', type: 'fullname', label: 'Your name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'address', type: 'address', label: 'Property address', required: true, shrink: 'full' },
      { name: 'property_size', type: 'dropdown', label: 'Property size', options: ['1-2 Bedrooms / Small Yard', '3 Bedrooms / Standard Yard', '4+ Bedrooms / Large Block', 'Commercial / Office'], required: true, shrink: 'half' },
      { name: 'frequency', type: 'radio', label: 'Service frequency', options: ['One-Off Clean / Tidy', 'Weekly', 'Fortnightly', 'Monthly', 'End of Lease / Bond'], required: true, shrink: 'half' },
      { name: 'extras', type: 'checkbox_group', label: 'Optional extras', options: ['Oven / Deep Kitchen', 'Interior Windows', 'Green Waste Removal', 'Hedge Trimming & Edging', 'Carpet Steam Clean'], spreadColumns: 2, required: false, shrink: 'full' },
      { name: 'preferred_date', type: 'date', label: 'Preferred start date', required: true, shrink: 'half' },
      { name: 'access_notes', type: 'textarea', label: 'Pets, parking, or gate access notes', placeholder: 'Lockbox code, side gate access, dogs on property...', required: false, shrink: 'full' },
    ],
  },
  job_signoff: {
    industry: 'trades',
    label: 'Site Completion & Client Sign-Off',
    description: 'Capture completed work notes, before/after photos, and client sign-off on site.',
    layout: 'classic',
    submitLabel: 'Complete Sign-Off',
    fields: [
      { name: 'job_ref', type: 'text', label: 'Job / Invoice Number', placeholder: 'e.g. JB-2048', required: true, shrink: 'half' },
      { name: 'completion_date', type: 'date', label: 'Completion date', required: true, shrink: 'half' },
      { name: 'client_name', type: 'fullname', label: 'Client full name', required: true, shrink: 'full' },
      { name: 'client_email', type: 'email', label: 'Client email (for PDF copy)', required: true, shrink: 'full', validation: { preset: 'email' } },
      { name: 'work_summary', type: 'textarea', label: 'Summary of works completed', required: true, shrink: 'full' },
      { name: 'photos', type: 'file', label: 'Attach completion photos', fileAccept: '.jpg,.jpeg,.png,.webp', fileMaxMb: 10, required: false, shrink: 'full' },
      { name: 'satisfaction', type: 'rating', label: 'Client satisfaction rating', required: false, shrink: 'full' },
      { name: 'approval', type: 'checkbox', label: 'I confirm the works described above have been completed to my satisfaction.', required: true, shrink: 'full' },
      { name: 'signature', type: 'signature', label: 'Client signature', required: true, shrink: 'full' },
    ],
  },

  // 2. Health, Allied Health & Care
  ndis: {
    industry: 'health',
    label: 'NDIS / Care Participant Intake',
    description: 'Funding type choice, NDIS number, plan upload, consent checkbox, and guardian signature.',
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
  patient_intake: {
    industry: 'health',
    label: 'New Patient / Allied Health Intake',
    description: 'For physio, chiro, dental & psychology clinics: health fund, history checklist, and consent.',
    layout: 'classic',
    submitLabel: 'Submit Patient Form',
    fields: [
      { name: 'patient_name', type: 'fullname', label: 'Patient full name', required: true, shrink: 'full' },
      { name: 'dob', type: 'date', label: 'Date of birth', required: true, shrink: 'half' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'health_fund', type: 'text', label: 'Private health fund (optional)', placeholder: 'e.g. Bupa, Medibank, HCF', required: false, shrink: 'half' },
      { name: 'reason', type: 'textarea', label: 'Main reason for visit / symptoms', placeholder: 'Describe location, duration, and goals...', required: true, shrink: 'full' },
      { name: 'history', type: 'checkbox_group', label: 'Relevant medical history (tick any that apply)', options: ['Current Medications', 'Known Allergies', 'Recent Surgery / Injury', 'High Blood Pressure', 'Pregnant / Postnatal', 'None of the above'], spreadColumns: 2, required: false, shrink: 'full' },
      { name: 'emergency_contact', type: 'text', label: 'Emergency contact name & phone', placeholder: 'Name - 04XX XXX XXX', required: true, shrink: 'full' },
      { name: 'consent', type: 'checkbox', label: 'I consent to assessment and treatment and confirm the information provided is accurate.', required: true, shrink: 'full' },
      { name: 'signature', type: 'signature', label: 'Patient signature', required: true, shrink: 'full' },
    ],
  },
  telehealth_booking: {
    industry: 'health',
    label: 'Clinic / Telehealth Booking (Card Flow)',
    description: 'Conversational one-question-at-a-time appointment request for clinics and practitioners.',
    layout: 'card',
    submitLabel: 'Request Appointment',
    fields: [
      { name: 'name', type: 'fullname', label: 'What is your full name?', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Best mobile number to confirm via SMS?', mask: '#### ### ###', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address for appointment confirmation', required: true, shrink: 'full', validation: { preset: 'email' } },
      { name: 'consult_type', type: 'radio', label: 'How would you like to attend?', options: ['In-Clinic Appointment', 'Video Telehealth', 'Phone Consultation'], required: true, shrink: 'full' },
      { name: 'preferred_date', type: 'date', label: 'Preferred date', required: true, shrink: 'full' },
      { name: 'notes', type: 'textarea', label: 'Any notes for your practitioner?', placeholder: 'Optional...', required: false, shrink: 'full' },
    ],
  },

  // 3. Beauty, Wellness & Fitness
  salon_consultation: {
    industry: 'beauty',
    label: 'Salon, Skin & Beauty Consultation',
    description: 'For hair, lashes, brows & aesthetics: treatment goals, allergy screening, and consent signature.',
    layout: 'classic',
    submitLabel: 'Submit Consultation Form',
    fields: [
      { name: 'client_name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'treatment', type: 'dropdown', label: 'Treatment booked / enquiring about', options: ['Hair Colour / Balayage', 'Skin Facial / Peel', 'Lash Extensions / Lift', 'Brow Sculpt / Lamination', 'Cosmetic Tattooing / Injectables', 'Massage / Body Treatment'], required: true, shrink: 'full' },
      { name: 'sensitivities', type: 'checkbox_group', label: 'Please tick any that apply to you', options: ['Sensitive skin / eczema', 'Known dye or adhesive allergies', 'Using retinol / prescription skincare', 'Recent sunburn or laser treatment', 'Pregnant or breastfeeding', 'None of the above'], spreadColumns: 2, required: false, shrink: 'full' },
      { name: 'goals', type: 'textarea', label: 'Treatment goals & inspiration notes', placeholder: 'Share what look or result you are hoping for...', required: false, shrink: 'full' },
      { name: 'consent', type: 'checkbox', label: 'I confirm I have disclosed all allergies and consent to proceed with my treatment.', required: true, shrink: 'full' },
      { name: 'signature', type: 'signature', label: 'Client signature', required: true, shrink: 'full' },
    ],
  },
  pt_onboarding: {
    industry: 'beauty',
    label: 'Personal Training & Gym PAR-Q Waiver',
    description: 'Fitness goals, training schedule, pre-exercise health screening, emergency contact, and waiver.',
    layout: 'classic',
    submitLabel: 'Complete Onboarding',
    fields: [
      { name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'dob', type: 'date', label: 'Date of birth', required: true, shrink: 'half' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'full', validation: { preset: 'email' } },
      { name: 'goals', type: 'checkbox_group', label: 'Primary fitness goals', options: ['Strength & Muscle', 'Fat Loss & Conditioning', 'Mobility & Injury Rehab', 'Sports Performance', 'General Health & Energy'], spreadColumns: 2, required: true, shrink: 'full' },
      { name: 'sessions_week', type: 'radio', label: 'Preferred sessions per week', options: ['1x per week', '2x per week', '3x per week', '4+ per week'], required: true, shrink: 'full' },
      { name: 'health_screen', type: 'checkbox_group', label: 'Pre-exercise health check (tick any that apply)', options: ['Heart condition or chest pain', 'Dizziness or fainting spells', 'Joint, back, or knee injury', 'Asthma or breathing condition', 'None — cleared for exercise'], spreadColumns: 2, required: true, shrink: 'full' },
      { name: 'emergency_contact', type: 'text', label: 'Emergency contact (name & phone)', required: true, shrink: 'full' },
      { name: 'waiver', type: 'checkbox', label: 'I acknowledge the risks of physical exercise and agree to the training liability waiver.', required: true, shrink: 'full' },
      { name: 'signature', type: 'signature', label: 'Participant signature', required: true, shrink: 'full' },
    ],
  },
  tattoo_consent: {
    industry: 'beauty',
    label: 'Tattoo / Piercing Release & Consent',
    description: 'Placement notes, reference upload, age/health declarations, and signed studio release.',
    layout: 'classic',
    submitLabel: 'Sign & Submit Waiver',
    fields: [
      { name: 'name', type: 'fullname', label: 'Legal full name', required: true, shrink: 'full' },
      { name: 'dob', type: 'date', label: 'Date of birth (18+ required)', required: true, shrink: 'half' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'full', validation: { preset: 'email' } },
      { name: 'service', type: 'radio', label: 'Procedure type', options: ['Tattoo', 'Body Piercing', 'Touch-Up / Cover-Up'], required: true, shrink: 'full' },
      { name: 'placement', type: 'text', label: 'Placement & approximate size', placeholder: 'e.g. Inner forearm, approx 12cm', required: true, shrink: 'full' },
      { name: 'reference', type: 'file', label: 'Upload design reference (optional)', fileAccept: '.jpg,.jpeg,.png,.webp,.pdf', fileMaxMb: 10, required: false, shrink: 'full' },
      { name: 'declarations', type: 'checkbox_group', label: 'Health & age declarations', options: ['I am 18 years or older', 'I am not under the influence of alcohol or drugs', 'I have disclosed any skin conditions or blood thinners', 'I understand aftercare instructions'], spreadColumns: 1, required: true, shrink: 'full' },
      { name: 'signature', type: 'signature', label: 'Client signature', required: true, shrink: 'full' },
    ],
  },

  // 4. Real Estate & Property
  maintenance_request: {
    industry: 'property',
    label: 'Tenant Maintenance & Repair Request',
    description: 'Property address, urgency level, issue category, photo upload, and tradesperson entry permission.',
    layout: 'classic',
    submitLabel: 'Submit Maintenance Request',
    fields: [
      { name: 'tenant_name', type: 'fullname', label: 'Tenant full name', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'property_address', type: 'address', label: 'Rental property address', required: true, shrink: 'full' },
      { name: 'category', type: 'dropdown', label: 'Issue category', options: ['Plumbing / Leak', 'Electrical / Lighting', 'Heating / Air Conditioning', 'Appliance Fault', 'Locks / Security', 'General Repair'], required: true, shrink: 'half' },
      { name: 'urgency', type: 'radio', label: 'Urgency', options: ['Urgent / Safety Issue', 'Standard Repair', 'Non-Urgent / Minor'], required: true, shrink: 'half' },
      { name: 'description', type: 'textarea', label: 'Describe the issue', placeholder: 'Include room location, appliance model, and when it started...', required: true, shrink: 'full' },
      { name: 'photos', type: 'file', label: 'Upload photos of the issue', fileAccept: '.jpg,.jpeg,.png,.webp', fileMaxMb: 10, required: false, shrink: 'full' },
      { name: 'entry_permission', type: 'radio', label: 'Permission for tradesperson to enter with agency keys?', options: ['Yes — may enter with agency keys', 'No — please arrange a time when I am home'], required: true, shrink: 'full' },
    ],
  },
  rental_appraisal: {
    industry: 'property',
    label: 'Property Appraisal Lead (Card Flow)',
    description: 'High-converting conversational Card flow for real estate sales and rental appraisals.',
    layout: 'card',
    submitLabel: 'Request Free Appraisal',
    fields: [
      { name: 'property_address', type: 'address', label: 'What is the property address?', required: true, shrink: 'full' },
      { name: 'appraisal_type', type: 'radio', label: 'What type of appraisal do you need?', options: ['Sales Valuation', 'Rental Appraisal', 'Both Sales & Rental'], required: true, shrink: 'full' },
      { name: 'timeline', type: 'dropdown', label: 'What is your ideal timeframe?', options: ['Ready Now (0-3 months)', 'Planning Ahead (3-6 months)', '6-12 Months', 'Just Curious About Value'], required: true, shrink: 'full' },
      { name: 'owner_name', type: 'fullname', label: 'Your full name', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Best phone number', mask: '#### ### ###', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address for your appraisal report', required: true, shrink: 'full', validation: { preset: 'email' } },
    ],
  },
  inspection_checkin: {
    industry: 'property',
    label: 'Open Home Inspection Check-In',
    description: 'Fast QR-code mobile check-in for real estate agents at open homes with buyer intent.',
    layout: 'classic',
    submitLabel: 'Check In',
    fields: [
      { name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'buyer_status', type: 'radio', label: 'Current buying position', options: ['Pre-Approved / Cash Buyer', 'Looking to Buy (3-6 months)', 'Need to Sell First', 'Investor', 'Neighbour / Just Looking'], required: true, shrink: 'full' },
      { name: 'send_contract', type: 'checkbox', label: 'Please email me the contract of sale and property brochure.', required: false, shrink: 'full' },
    ],
  },

  // 5. Events, Photography & Hospitality
  photography_enquiry: {
    industry: 'events',
    label: 'Wedding & Event Photography Enquiry',
    description: 'Event date, venue, package interest, coverage hours, and style notes for creatives.',
    layout: 'classic',
    submitLabel: 'Check Availability',
    fields: [
      { name: 'name', type: 'fullname', label: 'Your name(s)', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Phone number', mask: '#### ### ###', required: false, shrink: 'half' },
      { name: 'event_date', type: 'date', label: 'Event / Wedding date', required: true, shrink: 'half' },
      { name: 'event_type', type: 'dropdown', label: 'Session / Event type', options: ['Full-Day Wedding', 'Elopement / Micro Wedding', 'Corporate Event', 'Brand / Headshots', 'Family / Portrait Session'], required: true, shrink: 'half' },
      { name: 'venue', type: 'text', label: 'Venue or location', placeholder: 'Suburb or venue name', required: true, shrink: 'full' },
      { name: 'package_budget', type: 'dropdown', label: 'Estimated photography budget', options: ['Under $1,500', '$1,500 - $3,000', '$3,000 - $5,000', '$5,000+'], required: false, shrink: 'full' },
      { name: 'story', type: 'textarea', label: 'Tell me about your event & vision', placeholder: 'Guest count, vibe, must-have moments...', required: true, shrink: 'full' },
    ],
  },
  catering_quote: {
    industry: 'events',
    label: 'Catering & Private Event Quote',
    description: 'Event type, headcount, dietary checklist, date/time, and catering style for hospitality SMBs.',
    layout: 'classic',
    submitLabel: 'Request Catering Quote',
    fields: [
      { name: 'name', type: 'fullname', label: 'Contact name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'event_date', type: 'date', label: 'Event date', required: true, shrink: 'half' },
      { name: 'guest_count', type: 'number', label: 'Estimated guest count', placeholder: 'e.g. 60', required: true, shrink: 'half' },
      { name: 'catering_style', type: 'dropdown', label: 'Catering style', options: ['Grazing Table & Canapes', 'Buffet / Share Platters', 'Seated Plated Menu', 'Corporate Morning / Lunch Box', 'Food Truck / Pop-Up'], required: true, shrink: 'full' },
      { name: 'dietary', type: 'checkbox_group', label: 'Dietary requirements to cater for', options: ['Vegetarian', 'Vegan', 'Gluten Free', 'Dairy Free', 'Halal', 'Nut Free'], spreadColumns: 3, required: false, shrink: 'full' },
      { name: 'venue_notes', type: 'textarea', label: 'Venue location & menu notes', placeholder: 'Kitchen facilities on site, start time, budget...', required: false, shrink: 'full' },
    ],
  },
  event_rsvp: {
    industry: 'events',
    label: 'Workshop / Event Registration & RSVP',
    description: 'Attendee registration, session choice, dietary/accessibility needs, and confirmation.',
    layout: 'classic',
    submitLabel: 'Complete Registration',
    fields: [
      { name: 'name', type: 'fullname', label: 'Attendee full name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: false, shrink: 'half' },
      { name: 'company', type: 'text', label: 'Company / Organisation (optional)', required: false, shrink: 'full' },
      { name: 'session', type: 'radio', label: 'Which session are you attending?', options: ['Morning Session', 'Afternoon Session', 'Full-Day Pass', 'Online Livestream'], required: true, shrink: 'full' },
      { name: 'dietary_notes', type: 'text', label: 'Dietary or accessibility requirements', placeholder: 'Leave blank if none', required: false, shrink: 'full' },
      { name: 'photo_consent', type: 'checkbox', label: 'I am comfortable appearing in event photos or recap videos.', required: false, shrink: 'full' },
    ],
  },

  // 6. Automotive & Transport
  detailing_booking: {
    industry: 'automotive',
    label: 'Car Detailing & Ceramic Coating Booking',
    description: 'Vehicle size, detailing package, optional add-ons, and preferred drop-off date.',
    layout: 'classic',
    submitLabel: 'Request Detailing Booking',
    fields: [
      { name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'vehicle_type', type: 'dropdown', label: 'Vehicle size', options: ['Hatch / Sedan / Coupe', 'Small - Medium SUV', 'Large SUV / 4WD / Ute', 'Van / Commercial'], required: true, shrink: 'half' },
      { name: 'vehicle_model', type: 'text', label: 'Make & model', placeholder: 'e.g. Mazda CX-5', required: true, shrink: 'half' },
      { name: 'package', type: 'radio', label: 'Detailing package', options: ['Express Interior & Exterior', 'Full Interior Deep Clean', 'Paint Correction & Polish', 'Ceramic Coating Protection', 'Pre-Sale Full Detail'], required: true, shrink: 'full' },
      { name: 'addons', type: 'checkbox_group', label: 'Optional add-ons', options: ['Pet Hair Removal', 'Headlight Restoration', 'Engine Bay Clean', 'Leather Conditioning'], spreadColumns: 2, required: false, shrink: 'full' },
      { name: 'preferred_date', type: 'date', label: 'Preferred booking date', required: true, shrink: 'half' },
    ],
  },
  removalist_quote: {
    industry: 'automotive',
    label: 'Removalist & Moving Quote',
    description: 'Pickup & drop-off addresses, home size, heavy items checklist, and preferred move date.',
    layout: 'classic',
    submitLabel: 'Get Moving Quote',
    fields: [
      { name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'pickup_address', type: 'address', label: 'Pickup address', required: true, shrink: 'full' },
      { name: 'dropoff_address', type: 'address', label: 'Delivery address', required: true, shrink: 'full' },
      { name: 'move_date', type: 'date', label: 'Preferred move date', required: true, shrink: 'half' },
      { name: 'home_size', type: 'dropdown', label: 'Property size', options: ['Single Item / Studio', '1-2 Bedroom Apartment', '3 Bedroom House', '4+ Bedroom House', 'Office Relocation'], required: true, shrink: 'half' },
      { name: 'special_items', type: 'checkbox_group', label: 'Access & special items', options: ['Stairs (No Lift)', 'Piano / Pool Table', 'Double-Door Fridge', 'Packing Boxes Needed', 'Furniture Disassembly'], spreadColumns: 2, required: false, shrink: 'full' },
      { name: 'notes', type: 'textarea', label: 'Inventory or parking notes', required: false, shrink: 'full' },
    ],
  },

  // 7. Professional Services & Agencies
  multistep: {
    industry: 'professional',
    label: 'Multi-Step Client Project Onboarding',
    description: 'Split across pages with Page Break divider, project scope, budget, and authorised sign-off.',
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
  accounting_intake: {
    industry: 'professional',
    label: 'Tax & Bookkeeping Client Intake',
    description: 'For accountants & bookkeepers: entity structure, ABN, services needed, and document upload.',
    layout: 'classic',
    submitLabel: 'Submit Client Intake',
    fields: [
      { name: 'name', type: 'fullname', label: 'Primary contact name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Phone number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'entity_type', type: 'dropdown', label: 'Entity structure', options: ['Individual / Personal Tax', 'Sole Trader', 'Pty Ltd Company', 'Family / Unit Trust', 'SMSF'], required: true, shrink: 'half' },
      { name: 'abn', type: 'text', label: 'ABN (if applicable)', placeholder: '11 digits', required: false, shrink: 'half' },
      { name: 'services', type: 'checkbox_group', label: 'Services required', options: ['Annual Tax Return', 'BAS / GST Lodgement', 'Ongoing Bookkeeping (Xero / MYOB)', 'Payroll & Super', 'Business Advisory / Setup'], spreadColumns: 2, required: true, shrink: 'full' },
      { name: 'documents', type: 'file', label: 'Upload prior tax return or ID (optional)', fileAccept: '.pdf,.jpg,.png,.xlsx,.csv', fileMaxMb: 10, required: false, shrink: 'full' },
      { name: 'notes', type: 'textarea', label: 'Anything else we should know?', required: false, shrink: 'full' },
    ],
  },
  legal_consult: {
    industry: 'professional',
    label: 'Initial Legal / Advisory Consultation',
    description: 'Matter category, urgency, conflict-check party name, and preferred callback window.',
    layout: 'classic',
    submitLabel: 'Request Consultation',
    fields: [
      { name: 'name', type: 'fullname', label: 'Your full name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Best phone number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'matter_type', type: 'dropdown', label: 'Area of enquiry', options: ['Commercial / Contracts', 'Conveyancing / Property', 'Employment Law', 'Family Law', 'Wills & Estate Planning', 'Dispute Resolution'], required: true, shrink: 'half' },
      { name: 'callback_time', type: 'dropdown', label: 'Preferred callback time', options: ['Morning (9am - 12pm)', 'Afternoon (12pm - 5pm)', 'Urgent — Earliest Available'], required: true, shrink: 'half' },
      { name: 'other_party', type: 'text', label: 'Other party name (for conflict check, optional)', required: false, shrink: 'full' },
      { name: 'summary', type: 'textarea', label: 'Brief summary of your matter', placeholder: 'Please avoid sharing highly sensitive details until engaged...', required: true, shrink: 'full' },
    ],
  },

  // 8. Education & Coaching
  tutoring_enrolment: {
    industry: 'education',
    label: 'Tutoring & Coaching Enrolment',
    description: 'Student year level, subjects, learning goals, preferred days, and parent/guardian contact.',
    layout: 'classic',
    submitLabel: 'Submit Enrolment Enquiry',
    fields: [
      { name: 'guardian_name', type: 'fullname', label: 'Parent / Guardian or Student name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'student_level', type: 'dropdown', label: 'Student year level', options: ['Primary (Years K-6)', 'Junior High (Years 7-10)', 'Senior / HSC / VCE (Years 11-12)', 'University / Adult Learner'], required: true, shrink: 'half' },
      { name: 'format', type: 'radio', label: 'Preferred format', options: ['Online (Zoom)', 'In-Person', 'Either'], required: true, shrink: 'half' },
      { name: 'subjects', type: 'checkbox_group', label: 'Subjects needed', options: ['Mathematics', 'English / Essay Writing', 'Science / Chemistry / Physics', 'Exam Prep & Study Skills', 'Music / Creative Arts'], spreadColumns: 2, required: true, shrink: 'full' },
      { name: 'goals', type: 'textarea', label: 'Learning goals & availability', placeholder: 'Preferred after-school days, upcoming exams...', required: false, shrink: 'full' },
    ],
  },
  course_application: {
    industry: 'education',
    label: 'Mentorship / Program Application (Card)',
    description: 'Conversational Card flow for business coaches, workshops, and cohort applications.',
    layout: 'card',
    submitLabel: 'Submit Application',
    fields: [
      { name: 'name', type: 'fullname', label: 'What is your full name?', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Best email to reach you', required: true, shrink: 'full', validation: { preset: 'email' } },
      { name: 'current_stage', type: 'radio', label: 'Where are you at right now?', options: ['Just Getting Started', 'Growing & Scaling', 'Established & Optimising'], required: true, shrink: 'full' },
      { name: 'biggest_goal', type: 'textarea', label: 'What is your #1 goal for the next 90 days?', required: true, shrink: 'full' },
      { name: 'readiness', type: 'scale', label: 'How committed are you to taking action right now?', required: true, shrink: 'full', scaleMax: 10, scaleMinLabel: 'Exploring', scaleMaxLabel: 'All In' },
    ],
  },

  // 9. General Business & Feedback
  contact: {
    industry: 'general',
    label: 'Website Contact & Quote Request',
    description: 'Two-column contact details, service dropdown, and project notes for any business website.',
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
  booking: {
    industry: 'general',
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
    industry: 'general',
    label: 'Client Feedback & NPS Survey',
    description: 'Star rating, 1-10 recommendation scale, highlights, and open feedback comments.',
    layout: 'classic',
    submitLabel: 'Submit Feedback',
    fields: [
      { name: 'overall_rating', type: 'rating', label: 'How would you rate your experience overall?', required: true, shrink: 'full' },
      { name: 'recommend_score', type: 'scale', label: 'How likely are you to recommend us to a colleague?', required: true, shrink: 'full', scaleMax: 10, scaleMinLabel: 'Not at all likely', scaleMaxLabel: 'Extremely likely' },
      { name: 'highlight', type: 'checkbox_group', label: 'What stood out most?', options: ['Speed of service', 'Communication', 'Quality of work', 'Fair pricing'], spreadColumns: 2, required: false, shrink: 'full' },
      { name: 'feedback', type: 'textarea', label: 'Additional comments or suggestions', placeholder: 'Tell us how we can improve...', required: false, shrink: 'full' },
    ],
  },
  job_application: {
    industry: 'general',
    label: 'Staff & Subcontractor Application',
    description: 'Hiring form with role selection, availability, licence/ticket checklist, and resume upload.',
    layout: 'classic',
    submitLabel: 'Submit Application',
    fields: [
      { name: 'name', type: 'fullname', label: 'Full name', required: true, shrink: 'full' },
      { name: 'email', type: 'email', label: 'Email address', required: true, shrink: 'half', validation: { preset: 'email' } },
      { name: 'phone', type: 'phone', label: 'Mobile number', mask: '#### ### ###', required: true, shrink: 'half' },
      { name: 'role', type: 'text', label: 'Position / Trade applied for', placeholder: 'e.g. Apprentice, Admin Assistant, Subcontractor', required: true, shrink: 'half' },
      { name: 'availability', type: 'dropdown', label: 'Availability', options: ['Full-Time', 'Part-Time', 'Casual', 'Subcontractor / ABN'], required: true, shrink: 'half' },
      { name: 'tickets', type: 'checkbox_group', label: 'Current licences & checks (if applicable)', options: ['Driver Licence', 'White Card', 'Police Check', 'WWCC / Blue Card', 'Own Vehicle / Tools'], spreadColumns: 2, required: false, shrink: 'full' },
      { name: 'resume', type: 'file', label: 'Upload Resume / CV', fileAccept: '.pdf,.doc,.docx', fileMaxMb: 10, required: true, shrink: 'full' },
      { name: 'cover_note', type: 'textarea', label: 'Short intro & experience', required: false, shrink: 'full' },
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
