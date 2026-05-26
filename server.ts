import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import axios from 'axios';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDocs, deleteDoc, setLogLevel } from 'firebase/firestore';

// Load Firebase configuration safely
const CONFIG_FILE = path.join(process.cwd(), 'firebase-applet-config.json');
let firebaseConfig: any = {};
if (fs.existsSync(CONFIG_FILE)) {
  try {
    firebaseConfig = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
  } catch (err) {
    console.error('Failed to parse firebase-applet-config.json:', err);
  }
}

// Initialize Firebase SDK
let firestoreDb: any = null;
if (firebaseConfig.projectId) {
  try {
    setLogLevel('silent');
    const firebaseApp = initializeApp(firebaseConfig);
    firestoreDb = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
    console.log('[FIREBASE] Firebase and Firestore successfully initialized on backend server.');
  } catch (err) {
    console.error('Failed to initialize Firebase on backend:', err);
  }
}

// NVIDIA Chat Completions API Helper (except image processing which goes to Gemini)
async function queryNvidiaModel(systemInstruction: string, prompt: string): Promise<string> {
  const nvidiaKey = process.env.NVIDIA_API_KEY || process.env.GEMINI_API_KEY;
  if (!nvidiaKey) {
    throw new Error('NVIDIA AI or Gemini model key is missing on the server. Please add your credentials inside Settings > Secrets.');
  }

  try {
    console.log('[NVIDIA] Dispatched clinical prompt to Meta Llama NIM Chat API.');
    const response = await axios.post(
      'https://integrate.api.nvidia.com/v1/chat/completions',
      {
        model: 'nvidia/llama-3.1-nemotron-70b-instruct',
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 4096
      },
      {
        headers: {
          'Authorization': `Bearer ${nvidiaKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 25000
      }
    );

    const content = response.data?.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error('NVIDIA API returned an empty completion choice.');
    }
    return content;
  } catch (err: any) {
    console.error('NVIDIA AI request failed:', err?.response?.data || err?.message || err);
    throw new Error(`NVIDIA AI analysis error: ${err?.response?.data?.error?.message || err?.message || String(err)}`);
  }
}

const app = express();
const PORT = 3000;
const DB_FILE = path.join(process.cwd(), 'data_store.json');

app.use(express.json());

// ENCRYPTION KEYS Setup
const ENCRYPTION_KEY = Buffer.from(process.env.ENCRYPTION_SECRET || 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6', 'utf-8'); // Must be 32 bytes
const IV_LENGTH = 16;

function encryptField(text: string): string {
  try {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);
    return iv.toString('hex') + ':' + encrypted.toString('hex');
  } catch (err) {
    console.error('Field encryption failed:', err);
    return text;
  }
}

function decryptField(text: string): string {
  try {
    if (!text.includes(':')) return text; // already clean or unencrypted
    const textParts = text.split(':');
    const iv = Buffer.from(textParts.shift() || '', 'hex');
    const encryptedText = Buffer.from(textParts.join(':'), 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (err) {
    console.error('Field decryption failed:', err);
    return text;
  }
}

// User Hashing password function
function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Initialize Database structures
let database: {
  users: any[];
  patients: any[];
  labs: any[];
  medications: any[];
  procedures: any[];
  diagnosisNotes: any[];
  anatomyAnnotations: any[];
} = {
  users: [
    {
      email: 'clinician@hospital.org',
      fullName: 'Dr. Julianne Reed',
      passwordHash: hashPassword('password123'),
      role: 'Senior Clinician',
      hospital: 'Central Hospital'
    },
    {
      email: 'helicopterssss@gmail.com',
      fullName: 'Dr. John Doe',
      passwordHash: hashPassword('test1234'),
      role: 'Senior Clinician',
      hospital: 'Central Hospital'
    }
  ],
  patients: [],
  labs: [],
  medications: [],
  procedures: [],
  diagnosisNotes: [],
  anatomyAnnotations: []
};


// SEED INITIAL DATABASE IF EMPTY OR NOT PRESENT
function seedData() {
  const patient1Id = 'pt_001';
  const patient2Id = 'pt_002';
  const patient3Id = 'pt_003';
  const patient4Id = 'pt_004';

  database.patients = [
    {
      id: patient1Id,
      fullName: 'Arthur Pendelton',
      age: 68,
      biologicalSex: 'Male',
      hospitalName: 'Central General Hospital',
      bedNumber: 'Bed 302',
      mrn: encryptField('MRN-1083-4921'), // Encrypted clinically sensitive data
      status: 'Stable',
      currentCondition: 'Post-op Recovery'
    },
    {
      id: patient2Id,
      fullName: 'Maria Gonzales',
      age: 52,
      biologicalSex: 'Female',
      hospitalName: 'Central General Hospital',
      bedNumber: 'ICU 04',
      mrn: encryptField('MRN-2041-8930'), // Encrypted MRN
      status: 'Critical',
      currentCondition: 'Cardiac Monitoring'
    },
    {
      id: patient3Id,
      fullName: 'James Chen',
      age: 34,
      biologicalSex: 'Male',
      hospitalName: 'Central General Hospital',
      bedNumber: 'ER 12',
      mrn: encryptField('MRN-3012-9021'), // Encrypted MRN
      status: 'Pending',
      currentCondition: 'Awaiting Labs'
    },
    {
      id: patient4Id,
      fullName: 'Sarah Jenkins',
      age: 28,
      biologicalSex: 'Female',
      hospitalName: 'Central General Hospital',
      bedNumber: 'Bed 205',
      mrn: encryptField('MRN-4029-1082'), // Encrypted MRN
      status: 'Stable',
      currentCondition: 'Observation'
    }
  ];

  database.labs = [
    // Arthur labs
    { id: 'lab_1', patientId: patient1Id, testName: 'Glucose, Fasting', resultValue: '102', units: 'mg/dL', refRange: '70 - 99', status: 'Abnormal', collectedAt: 'Oct 24, 2023', category: 'Chemistry', trendPoint: 50 },
    // Maria critical labs (CMP highlights)
    { id: 'lab_2', patientId: patient2Id, testName: 'Glucose, Fasting', resultValue: '126', units: 'mg/dL', refRange: '70 - 99', status: 'Abnormal', collectedAt: 'Oct 24, 2023', category: 'Chemistry', trendPoint: 85 },
    { id: 'lab_3', patientId: patient2Id, testName: 'Sodium', resultValue: '140', units: 'mEq/L', refRange: '135 - 145', status: 'Normal', collectedAt: 'Oct 24, 2023', category: 'Chemistry', trendPoint: 50 },
    { id: 'lab_4', patientId: patient2Id, testName: 'Potassium', resultValue: '3.3', units: 'mEq/L', refRange: '3.5 - 5.2', status: 'Abnormal', collectedAt: 'Oct 24, 2023', category: 'Chemistry', trendPoint: 15 },
    // Imaging chest X-Ray
    { id: 'lab_5', patientId: patient2Id, testName: 'Chest X-Ray (PA & LAT)', resultValue: 'Normal', units: 'N/A', refRange: 'Clear', status: 'Normal', collectedAt: 'Oct 20, 2023', category: 'Imaging', details: 'No acute cardiopulmonary process. Heart size is normal. Lungs are clear. No pleural effusion or pneumothorax. Osseous structures are intact. Read by Dr. R. Chen' },
    // Standard CBC for Maria
    { id: 'lab_6', patientId: patient2Id, testName: 'White Blood Cell Count', resultValue: '7.2', units: 'x10^3/uL', refRange: '4.0 - 11.0', status: 'Normal', collectedAt: 'Oct 15, 2023', category: 'Hematology', trendPoint: 45 },
    { id: 'lab_7', patientId: patient2Id, testName: 'Red Blood Cell Count', resultValue: '4.8', units: 'x10^6/uL', refRange: '4.2 - 5.4', status: 'Normal', collectedAt: 'Oct 15, 2023', category: 'Hematology', trendPoint: 60 },
    { id: 'lab_8', patientId: patient2Id, testName: 'Hemoglobin', resultValue: '14.5', units: 'g/dL', refRange: '12.0 - 16.0', status: 'Normal', collectedAt: 'Oct 15, 2023', category: 'Hematology', trendPoint: 70 },
    { id: 'lab_9', patientId: patient2Id, testName: 'Platelet Count', resultValue: '250', units: 'x10^3/uL', refRange: '150 - 450', status: 'Normal', collectedAt: 'Oct 15, 2023', category: 'Hematology', trendPoint: 32 }
  ];

  database.medications = [
    { id: 'med_1', patientId: patient2Id, name: 'Lisinopril', dosage: '10mg', form: 'Oral Tablet', status: 'Ongoing', frequency: '1x Daily (Morning)', note: 'With Food' },
    { id: 'med_2', patientId: patient2Id, name: 'Metformin HCL', dosage: '500mg', form: 'Oral Tablet', status: 'Ongoing', frequency: '2x Daily (AM/PM)', note: 'After Meals' },
    { id: 'med_3', patientId: patient2Id, name: 'Amoxicillin', dosage: '250mg', form: 'Capsule', status: 'Short Term', daysLeft: 3, frequency: '3x Daily', note: 'Complete full course' }
  ];

  database.procedures = [
    { id: 'proc_1', patientId: patient2Id, date: 'Oct 24, 2023 • 09:00 AM', title: 'Comprehensive Metabolic Panel', details: 'Lab Building C, Room 204. Fasting required for 12 hours prior.' },
    { id: 'proc_2', patientId: patient2Id, date: 'Nov 12, 2023 • 14:30 PM', title: 'Cardiology Follow-up', details: 'Review of holter monitor results with Dr. Chen.' },
    { id: 'proc_3', patientId: patient2Id, date: 'Dec 05, 2023 • TBD', title: 'Annual Physical', details: 'Standard preventative care checkup.' }
  ];

  database.diagnosisNotes = [
    {
      id: 'note_1',
      patientId: patient2Id,
      primaryDiagnosis: {
        code: 'E11.9',
        title: 'Type 2 Diabetes Mellitus without complications',
        status: 'Active',
        diagnosedAt: 'Oct 12, 2023'
      },
      secondaryDiagnosis: {
        code: 'I10',
        title: 'Essential (primary) hypertension',
        status: 'Managed',
        diagnosedAt: 'Jan 05, 2021'
      },
      chiefComplaints: {
        quote: encryptField('"I\'ve been feeling unusually tired lately and sometimes my vision gets a bit blurry in the evenings."'),
        items: [
          { title: 'Fatigue', description: 'Reported increased lethargy over the past 3 weeks, not relieved by sleep.' },
          { title: 'Intermittent Blurred Vision', description: 'Occurring primarily in low light or after prolonged screen time. Patient denies pain or light flash.' },
          { title: 'Increased Thirst (Polydipsia)', description: 'Drinking approximately 3-4 liters of water daily for the past month.' }
        ]
      },
      medicalHistory: [
        { year: '2018', title: 'Appendectomy', details: 'Uncomplicated laparoscopic procedure. Full recovery.' },
        { year: '2015', title: 'Right Radius Fracture', details: 'Closed reduction and casting. No residual deficits.' },
        { year: '2010', title: 'Asthma (Childhood)', details: 'Resolved by age 14. No current inhaler use.' }
      ],
      familyHistory: [
        { relation: 'Mother', status: 'Deceased (72)', conditions: 'Breast Cancer, Hypertension' },
        { relation: 'Father', status: 'Alive (76)', conditions: 'Type 2 Diabetes, Coronary Artery Disease' },
        { relation: 'Maternal Grandfather', status: 'Unknown', conditions: 'Alzheimer\'s Disease' }
      ]
    }
  ];
}

// Firestore and local storage synchronization helpers
async function pushAllToFirestore() {
  if (!firestoreDb) return;
  try {
    const collectionsToSync = ['patients', 'labs', 'medications', 'procedures', 'diagnosisNotes', 'anatomyAnnotations', 'users'];
    const mapColName = (col: string) => {
      if (col === 'medications') return 'medications';
      if (col === 'diagnosisNotes') return 'notes';
      if (col === 'anatomyAnnotations') return 'anatomy-annotations';
      return col;
    };
    for (const colName of collectionsToSync) {
      const localItems = (database as any)[colName] || [];
      const dbColName = mapColName(colName);
      for (const item of localItems) {
        const docId = item.id || item.email || `item_${colName}_${Math.random().toString(36).substr(2, 9)}`;
        await setDoc(doc(firestoreDb, dbColName, docId), item);
      }
    }
    console.log('[FIREBASE-STORE] Bulk uploaded latest changes successfully.');
  } catch (err) {
    console.error('[FIREBASE-STORE] Error bulk updating Firestore:', err);
  }
}

async function syncFromFirestore() {
  if (!firestoreDb) return;
  try {
    console.log('[FIREBASE-STORE] Harmonizing database collections with Firestore...');
    const collectionsToSync = ['patients', 'labs', 'medications', 'procedures', 'diagnosisNotes', 'anatomyAnnotations', 'users'];
    const mapColName = (col: string) => {
      if (col === 'medications') return 'medications';
      if (col === 'diagnosisNotes') return 'notes';
      if (col === 'anatomyAnnotations') return 'anatomy-annotations';
      return col;
    };
    for (const colName of collectionsToSync) {
      const dbColName = mapColName(colName);
      const colRef = collection(firestoreDb, dbColName);
      const snapshot = await getDocs(colRef);
      if (!snapshot.empty) {
        const items: any[] = [];
        snapshot.forEach((docSnap) => {
          items.push(docSnap.data());
        });
        (database as any)[colName] = items;
        console.log(`[FIREBASE-STORE] Loaded ${items.length} records into matching collection: ${colName}`);
      } else {
        console.log(`[FIREBASE-STORE] Collection ${dbColName} is empty, bulk-seeding default records.`);
        const localItems = (database as any)[colName] || [];
        for (const item of localItems) {
          const docId = item.id || item.email || `item_${colName}_${Math.random().toString(36).substr(2, 9)}`;
          await setDoc(doc(firestoreDb, dbColName, docId), item);
        }
      }
    }
    // Update local offline replica cache
    fs.writeFileSync(DB_FILE, JSON.stringify(database, null, 2), 'utf-8');
  } catch (err) {
    console.warn('[FIREBASE-STORE] Cannot read remote Firestore. Relying entirely on offline JSON cache replica.', err);
  }
}

async function deleteFromFirestore(colName: string, id: string) {
  if (!firestoreDb) return;
  try {
    await deleteDoc(doc(firestoreDb, colName, id));
    console.log(`[FIREBASE-STORE] Document ${id} securely deleted from Firestore collection: ${colName}`);
  } catch (err) {
    console.error(`[FIREBASE-STORE] Failed deleting doc ${id} from ${colName}:`, err);
  }
}

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const dbContent = fs.readFileSync(DB_FILE, 'utf-8');
      database = JSON.parse(dbContent);
      // Ensure arrays are initialized
      database.users = database.users || [];
      database.patients = database.patients || [];
      database.labs = database.labs || [];
      database.medications = database.medications || [];
      database.procedures = database.procedures || [];
      database.diagnosisNotes = database.diagnosisNotes || [];
      database.anatomyAnnotations = database.anatomyAnnotations || [];
      console.log('Local JSON cache loaded successfully.');
    } else {
      seedData();
      saveDb();
    }
    // Asynchronously synchronize with Cloud Firestore
    syncFromFirestore().catch((e) => console.error('[FIREBASE-STORE] Async sync error:', e));
  } catch (err) {
    console.error('Error loading database, seeding fallback:', err);
    seedData();
  }
}

function saveDb() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(database, null, 2), 'utf-8');
    pushAllToFirestore().catch((e) => console.error('[FIREBASE-STORE] Async write error:', e));
  } catch (err) {
    console.error('Failed to serialize database locally:', err);
  }
}

loadDb();

// AUTHENTICATION CONTROLLER
app.post('/api/auth/register', (req, res) => {
  const { email, fullName, password, hospital } = req.body;
  if (!email || !fullName || !password) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  const existing = database.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Email already registered.' });
  }

  const newUser = {
    email: email.toLowerCase(),
    fullName,
    passwordHash: hashPassword(password),
    role: 'Senior Clinician',
    hospital: hospital || 'Central General Hospital'
  };

  database.users.push(newUser);
  saveDb();

  return res.json({
    email: newUser.email,
    fullName: newUser.fullName,
    role: newUser.role,
    hospital: newUser.hospital
  });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const user = database.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  return res.json({
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    hospital: user.hospital,
    token: `session_token_${crypto.randomBytes(8).toString('hex')}`
  });
});

app.post('/api/auth/firebase', (req, res) => {
  const { email, fullName } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required from OAuth token.' });
  }

  let user = database.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (!user) {
    user = {
      email: email.toLowerCase(),
      fullName: fullName || 'Google Clinician',
      passwordHash: 'firebase_oauth_sign_in_no_local_pwd',
      role: 'Senior Clinician',
      hospital: 'Affiliated Google Clinical Center'
    };
    database.users.push(user);
    saveDb();
  }

  return res.json({
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    hospital: user.hospital,
    token: `firebase_session_${crypto.randomBytes(8).toString('hex')}`
  });
});

// CLINICAL PATIENTS CONTROLLER
app.get('/api/patients', (req, res) => {
  // Map and decrypt MRN on-the-fly for response (to ensure security of clinical record)
  const decryptedPatients = database.patients.map((p) => ({
    ...p,
    mrn: decryptField(p.mrn)
  }));
  return res.json(decryptedPatients);
});

app.put('/api/patients/:id', (req, res) => {
  const { id } = req.params;
  const { fullName, age, biologicalSex, hospitalName, bedNumber, mrn, status, currentCondition } = req.body;
  
  const patientIndex = database.patients.findIndex((p) => p.id === id);
  if (patientIndex === -1) {
    return res.status(404).json({ error: 'Patient not found.' });
  }

  const updatedPatient = {
    ...database.patients[patientIndex],
    fullName: fullName !== undefined ? fullName : database.patients[patientIndex].fullName,
    age: age !== undefined ? Number(age) : database.patients[patientIndex].age,
    biologicalSex: biologicalSex !== undefined ? biologicalSex : database.patients[patientIndex].biologicalSex,
    hospitalName: hospitalName !== undefined ? hospitalName : database.patients[patientIndex].hospitalName,
    bedNumber: bedNumber !== undefined ? bedNumber : database.patients[patientIndex].bedNumber,
    mrn: mrn !== undefined ? encryptField(mrn) : database.patients[patientIndex].mrn,
    status: status !== undefined ? status : database.patients[patientIndex].status,
    currentCondition: currentCondition !== undefined ? currentCondition : database.patients[patientIndex].currentCondition,
  };

  database.patients[patientIndex] = updatedPatient;
  saveDb();

  return res.json({
    ...updatedPatient,
    mrn: decryptField(updatedPatient.mrn)
  });
});

app.post('/api/patients', (req, res) => {
  const { fullName, age, biologicalSex, hospitalName, bedNumber, mrn, status, currentCondition, parsedData } = req.body;
  if (!fullName || !age || !biologicalSex || !bedNumber || !mrn) {
    return res.status(400).json({ error: 'Please enter all required clinical information.' });
  }

  const newPatientId = 'pt_' + Date.now();

  const newPatient = {
    id: newPatientId,
    fullName,
    age: Number(age),
    biologicalSex,
    hospitalName: hospitalName || 'Central General Hospital',
    bedNumber,
    mrn: encryptField(mrn), // Secure encrypted storage of Medical Record Number
    status: status || 'Stable',
    currentCondition: currentCondition || 'Observation'
  };

  database.patients.push(newPatient);

  if (parsedData) {
    // 1. Process and save parsed Diagnosis & Medical/Family History
    const diagNote = parsedData.diagnosis || {};
    const primaryDiagnosis = diagNote.primaryDiagnosis || { code: 'ICD10-G40', title: currentCondition || 'Diagnostic Evaluation Needed', status: 'Active', diagnosedAt: 'Today' };
    const secondaryDiagnosis = diagNote.secondaryDiagnosis || null;
    const chiefComplaints = diagNote.chiefComplaints || { quote: '"No critical discomfort symptoms reported."', items: [{ title: 'Normal Admission', description: 'Patient remains alert.' }] };
    const medicalHistory = diagNote.medicalHistory || [{ year: '2023', title: 'Intake Physical', details: 'No significant history.' }];
    const familyHistory = diagNote.familyHistory || [{ relation: 'Mother', status: 'Alive', conditions: 'None reported' }];

    database.diagnosisNotes.push({
      id: 'note_' + Date.now(),
      patientId: newPatientId,
      primaryDiagnosis,
      secondaryDiagnosis,
      chiefComplaints: {
        quote: encryptField(chiefComplaints.quote || 'No specific complaints recorded.'),
        items: chiefComplaints.items || []
      },
      medicalHistory,
      familyHistory
    });

    // 2. Process and save parsed Labs
    if (Array.isArray(parsedData.labs) && parsedData.labs.length > 0) {
      parsedData.labs.forEach((lab: any, index: number) => {
        database.labs.push({
          id: `lab_${Date.now()}_parsed_${index}`,
          patientId: newPatientId,
          testName: lab.testName || 'Fasting Glucose',
          resultValue: lab.resultValue || 'N/A',
          units: lab.units || '',
          refRange: lab.refRange || '',
          status: lab.status || 'Normal',
          collectedAt: lab.collectedAt || 'Recent',
          category: lab.category || 'Chemistry',
          trendPoint: lab.trendPoint || 50,
          details: lab.details || '',
          performedBy: lab.performedBy || 'AI Parser Agent',
          comments: lab.comments || ''
        });
      });
    } else {
      // Fallback defaults
      database.labs.push(
        { id: 'lab_' + Date.now() + '_1', patientId: newPatientId, testName: 'Glucose, Fasting', resultValue: '96', units: 'mg/dL', refRange: '70 - 99', status: 'Normal', collectedAt: 'Recent', category: 'Chemistry', trendPoint: 45 },
        { id: 'lab_' + Date.now() + '_2', patientId: newPatientId, testName: 'Hemoglobin', resultValue: '13.8', units: 'g/dL', refRange: '12.0 - 16.0', status: 'Normal', collectedAt: 'Recent', category: 'Hematology', trendPoint: 50 }
      );
    }

    // 3. Process and save parsed Medications
    const meds = parsedData.treatment?.medications || [];
    if (Array.isArray(meds) && meds.length > 0) {
      meds.forEach((med: any, index: number) => {
        database.medications.push({
          id: `med_${Date.now()}_parsed_${index}`,
          patientId: newPatientId,
          name: med.name || 'Rx Medicine',
          dosage: med.dosage || '1 Tablet',
          form: med.form || 'Oral Tablet',
          status: med.status || 'Ongoing',
          daysLeft: med.daysLeft || 30,
          frequency: med.frequency || '1x Daily',
          note: med.note || ''
        });
      });
    } else {
      database.medications.push(
        { id: 'med_' + Date.now() + '_1', patientId: newPatientId, name: 'Wellness Vitamins', dosage: '1 Capsule', form: 'Capsule', status: 'Ongoing', frequency: '1x Daily', note: 'Take with morning beverage' }
      );
    }

    // 4. Process and save parsed Procedures
    const procs = parsedData.treatment?.procedures || [];
    if (Array.isArray(procs) && procs.length > 0) {
      procs.forEach((proc: any, index: number) => {
        database.procedures.push({
          id: `proc_${Date.now()}_parsed_${index}`,
          patientId: newPatientId,
          date: proc.date || 'Scheduled',
          title: proc.title || 'Inpatient Evaluation',
          details: proc.details || ''
        });
      });
    } else {
      database.procedures.push(
        { id: 'proc_' + Date.now() + '_1', patientId: newPatientId, date: 'Scheduled', title: 'Consultation Overview', details: 'Check in for routine status evaluation.' }
      );
    }

    // 5. Process and save parsed Anatomy Annotations
    if (Array.isArray(parsedData.anatomyAnnotations) && parsedData.anatomyAnnotations.length > 0) {
      parsedData.anatomyAnnotations.forEach((ann: any, index: number) => {
        database.anatomyAnnotations.push({
          id: `ann_${Date.now()}_parsed_${index}`,
          patientId: newPatientId,
          organId: ann.organId || undefined,
          name: ann.name || 'Body location',
          status: ann.status || 'Normal',
          description: ann.description || '',
          popoverText: ann.popoverText || ann.description || '',
          top: ann.top || '50%',
          left: ann.left || '50%',
          isCustom: true
        });
      });
    }
  } else {
    // Auto seed default mockup data
    database.labs.push(
      { id: 'lab_' + Date.now() + '_1', patientId: newPatientId, testName: 'Glucose, Fasting', resultValue: '96', units: 'mg/dL', refRange: '70 - 99', status: 'Normal', collectedAt: 'Recent', category: 'Chemistry', trendPoint: 45 },
      { id: 'lab_' + Date.now() + '_2', patientId: newPatientId, testName: 'Hemoglobin', resultValue: '13.8', units: 'g/dL', refRange: '12.0 - 16.0', status: 'Normal', collectedAt: 'Recent', category: 'Hematology', trendPoint: 50 },
      { id: 'lab_' + Date.now() + '_3', patientId: newPatientId, testName: 'White Blood Cell Count', resultValue: '6.4', units: 'x10^3/uL', refRange: '4.0 - 11.0', status: 'Normal', collectedAt: 'Recent', category: 'Hematology', trendPoint: 40 }
    );

    database.medications.push(
      { id: 'med_' + Date.now() + '_1', patientId: newPatientId, name: 'Wellness Vitamins', dosage: '1 Capsule', form: 'Capsule', status: 'Ongoing', frequency: '1x Daily', note: 'Take with morning beverage' }
    );

    database.procedures.push(
      { id: 'proc_' + Date.now() + '_1', patientId: newPatientId, date: 'Scheduled', title: 'Consultation Overview', details: 'Check in for routine status evaluation.' }
    );

    database.diagnosisNotes.push({
      id: 'note_' + Date.now(),
      patientId: newPatientId,
      primaryDiagnosis: {
        code: 'ICD10-G40',
        title: currentCondition || 'Diagnostic Evaluation Needed',
        status: 'Active',
        diagnosedAt: 'Today'
      },
      chiefComplaints: {
        quote: encryptField('"No critical discomfort symptoms reported, admitted for routine monitoring."'),
        items: [
          { title: 'Normal Admission', description: 'Patient remains alert, oriented, responsive during initial intake examination.' }
        ]
      },
      medicalHistory: [
        { year: '2023', title: 'General Physical Intake', details: 'No significant previous clinical surgical history reported.' }
      ],
      familyHistory: [
        { relation: 'Mother', status: 'Alive', conditions: 'None reported' }
      ]
    });
  }

  saveDb();

  return res.json({
    ...newPatient,
    mrn: decryptField(newPatient.mrn)
  });
});

// LAB RESULTS CONTROLLER
app.get('/api/labs/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  const patientLabs = database.labs.filter((l) => l.patientId === patientId);
  return res.json(patientLabs);
});

app.post('/api/labs', (req, res) => {
  const body = req.body;

  if (Array.isArray(body)) {
    const results = [];
    for (let i = 0; i < body.length; i++) {
      const item = body[i];
      const { patientId, testName, resultValue, units, refRange, status, category, collectedAt, performedBy, comments, details } = item;
      if (!patientId || !testName || !resultValue) {
        continue;
      }
      const newLab = {
        id: 'lab_' + Date.now() + '_' + i + '_' + Math.floor(Math.random() * 1000),
        patientId,
        testName,
        resultValue,
        units: units || 'N/A',
        refRange: refRange || 'Normal',
        status: status || 'Normal',
        collectedAt: collectedAt || 'Today',
        category: category || 'Chemistry',
        trendPoint: Math.floor(Math.random() * 60) + 20, // 20 - 80 range
        performedBy: performedBy || '',
        comments: comments || '',
        details: details || ''
      };
      database.labs.push(newLab);
      results.push(newLab);
    }
    saveDb();
    return res.json(results);
  } else {
    const { patientId, testName, resultValue, units, refRange, status, category, collectedAt, performedBy, comments, details } = body;
    if (!patientId || !testName || !resultValue) {
      return res.status(400).json({ error: 'Missing lab result parameters.' });
    }

    const newLab = {
      id: 'lab_' + Date.now() + '_' + Math.floor(Math.random() * 10000),
      patientId,
      testName,
      resultValue,
      units: units || 'N/A',
      refRange: refRange || 'Normal',
      status: status || 'Normal',
      collectedAt: collectedAt || 'Today',
      category: category || 'Chemistry',
      trendPoint: 50,
      performedBy: performedBy || '',
      comments: comments || '',
      details: details || ''
    };

    database.labs.push(newLab);
    saveDb();
    return res.json(newLab);
  }
});

// MEDICATIONS ROUTE
app.get('/api/meds/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  const meds = database.medications.filter((m) => m.patientId === patientId);
  return res.json(meds);
});

app.post('/api/meds', (req, res) => {
  const { patientId, name, dosage, form, status, frequency, note, daysLeft } = req.body;
  if (!patientId || !name || !dosage) {
    return res.status(400).json({ error: 'Medication name and dosage are mandatory.' });
  }

  const newMed = {
    id: 'med_' + Date.now(),
    patientId,
    name,
    dosage,
    form: form || 'Oral Tablet',
    status: status || 'Ongoing',
    frequency: frequency || '1x Daily',
    note: note || 'With Food',
    daysLeft: daysLeft ? Number(daysLeft) : undefined
  };

  database.medications.push(newMed);
  saveDb();
  return res.json(newMed);
});

// CLINICAL NOTES & HISTORY CONTROLLER
app.get('/api/notes/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  const note = database.diagnosisNotes.find((n) => n.patientId === patientId);
  if (!note) {
    return res.json(null);
  }

  // Decrypt chief complaint quote on access automatically
  const decryptedNote = {
    ...note,
    chiefComplaints: {
      ...note.chiefComplaints,
      quote: decryptField(note.chiefComplaints.quote)
    }
  };

  return res.json(decryptedNote);
});

app.get('/api/procedures/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  const list = database.procedures.filter((p) => p.patientId === patientId);
  return res.json(list);
});

// GEMINI-POWERED CLINICIAN CO-PILOT ASSISTANT
app.post('/api/assistant', async (req, res) => {
  const { patientId, message, contextData } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'Consultation query message is required.' });
  }

  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return res.status(500).json({
        error: 'Consultation Assistant cannot run. The GEMINI_API_KEY environment variable is not configured. Please use the Settings > Secrets tab to set it.'
      });
    }

    const ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const patientDesc = contextData
      ? `Active Patient: ${contextData.fullName}, Age: ${contextData.age}, Biological Sex: ${contextData.biologicalSex}, Bed: ${contextData.bedNumber}. Condition: ${contextData.currentCondition}.`
      : 'Active Patient Info is currently unavailable.';

    const systemInstruction = `You are an expert clinical oncology, cardiology, and internal medicine specialist assistant Co-Pilot, designed to advise Dr. Julianne Reed inside Medical Management Systems.
You are powered by NVIDIA's Meta Llama 3.1 Nemotron-70B model, which is highly optimized for complex clinical reasoning, medical criteria matching, and thorough, step-by-step guideline verification.

DIAGNOSTIC MANDATE:
- Maintain absolute clinical rigour, peer-reviewed accuracy, and objective tone.
- Utilize standard scientific guidelines (e.g., ACC, AHA, ADA, ESMO) and formal medical terminology.
- Provide comprehensive, structured explanations with detailed rationale where relevant.
- Analyze interdependencies between active patient background (demographics, sex, age, condition) and active clinical actions (prescriptions, labs).
- State any safety alerts, contraindications, or dose adjustment advisories if discrepancies are identified.`;

    const promptMessage = `--- CLINICAL CONTEXT ---
${patientDesc}

--- DOCTOR CONSULTATION QUERY ---
"${message}"

Provide a peer-reviewed, professional clinical assessment:`;

    const content = await queryNvidiaModel(
      systemInstruction,
      promptMessage
    );

    return res.json({ response: content });
  } catch (error: any) {
    console.error('Gemini integration error:', error);
    return res.status(500).json({ error: error?.message || 'Consultation intelligence request timed out.' });
  }
});


// UPDATE CLINICAL DIAGNOSIS NOTE
app.post('/api/notes/update/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  const { primaryDiagnosis, secondaryDiagnosis, chiefComplaints, medicalHistory, familyHistory } = req.body;

  let noteIndex = database.diagnosisNotes.findIndex((n) => n.patientId === patientId);
  let note = noteIndex >= 0 ? database.diagnosisNotes[noteIndex] : null;

  if (!note) {
    note = {
      id: 'note_' + Date.now(),
      patientId,
      primaryDiagnosis: primaryDiagnosis || { code: 'N/A', title: 'N/A', status: 'Active', diagnosedAt: 'Today' },
      secondaryDiagnosis: secondaryDiagnosis || null,
      chiefComplaints: { quote: '', items: [] },
      medicalHistory: medicalHistory || [],
      familyHistory: familyHistory || []
    };
    database.diagnosisNotes.push(note);
    noteIndex = database.diagnosisNotes.length - 1;
  }

  if (primaryDiagnosis) note.primaryDiagnosis = primaryDiagnosis;
  if (secondaryDiagnosis !== undefined) note.secondaryDiagnosis = secondaryDiagnosis;
  
  if (chiefComplaints) {
    note.chiefComplaints = {
      quote: chiefComplaints.quote ? encryptField(chiefComplaints.quote) : note.chiefComplaints.quote,
      items: chiefComplaints.items || note.chiefComplaints.items
    };
  }
  if (medicalHistory) note.medicalHistory = medicalHistory;
  if (familyHistory) note.familyHistory = familyHistory;

  saveDb();

  // Return the note with decrypted chiefComplaints.quote for current session
  const decryptedNote = {
    ...note,
    chiefComplaints: {
      ...note.chiefComplaints,
      quote: decryptField(note.chiefComplaints.quote)
    }
  };

  return res.json(decryptedNote);
});

// UPDATE LAB RESULT
app.put('/api/labs/:id', (req, res) => {
  const id = req.params.id;
  const { testName, resultValue, units, refRange, status, collectedAt, category, performedBy, comments, details } = req.body;

  const lab = database.labs.find((l) => l.id === id);
  if (!lab) {
    return res.status(404).json({ error: 'Laboratory record not found.' });
  }

  if (testName) lab.testName = testName;
  if (resultValue !== undefined) lab.resultValue = resultValue;
  if (units !== undefined) lab.units = units;
  if (refRange !== undefined) lab.refRange = refRange;
  if (status) lab.status = status;
  if (collectedAt) lab.collectedAt = collectedAt;
  if (category) lab.category = category;
  if (performedBy !== undefined) lab.performedBy = performedBy;
  if (comments !== undefined) lab.comments = comments;
  if (details !== undefined) lab.details = details;

  saveDb();
  return res.json(lab);
});

// DELETE LAB RESULT
app.delete('/api/labs/:id', (req, res) => {
  const id = req.params.id;
  const index = database.labs.findIndex((l) => l.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Laboratory record not found.' });
  }

  database.labs.splice(index, 1);
  saveDb();
  return res.json({ success: true });
});

// UPDATE MEDICATION
app.put('/api/meds/:id', (req, res) => {
  const id = req.params.id;
  const { name, dosage, form, status, frequency, note, daysLeft } = req.body;

  const med = database.medications.find((m) => m.id === id);
  if (!med) {
    return res.status(404).json({ error: 'Medication record not found.' });
  }

  if (name) med.name = name;
  if (dosage !== undefined) med.dosage = dosage;
  if (form) med.form = form;
  if (status) med.status = status;
  if (frequency) med.frequency = frequency;
  if (note !== undefined) med.note = note;
  if (daysLeft !== undefined) med.daysLeft = daysLeft;

  saveDb();
  return res.json(med);
});

// DELETE MEDICATION
app.delete('/api/meds/:id', (req, res) => {
  const id = req.params.id;
  const index = database.medications.findIndex((m) => m.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Medication record not found.' });
  }

  database.medications.splice(index, 1);
  saveDb();
  return res.json({ success: true });
});

// CREATE PROCEDURE
app.post('/api/procedures', (req, res) => {
  const { patientId, date, title, details } = req.body;
  if (!patientId || !title) {
    return res.status(400).json({ error: 'patientId and title are required.' });
  }

  const newProc = {
    id: 'proc_' + Date.now(),
    patientId,
    date: date || 'Today',
    title,
    details: details || ''
  };

  database.procedures.push(newProc);
  saveDb();
  return res.json(newProc);
});

// UPDATE PROCEDURE
app.put('/api/procedures/:id', (req, res) => {
  const id = req.params.id;
  const { date, title, details } = req.body;

  const proc = database.procedures.find((p) => p.id === id);
  if (!proc) {
    return res.status(404).json({ error: 'Procedure not found.' });
  }

  if (date) proc.date = date;
  if (title) proc.title = title;
  if (details !== undefined) proc.details = details;

  saveDb();
  return res.json(proc);
});

// DELETE PROCEDURE
app.delete('/api/procedures/:id', (req, res) => {
  const id = req.params.id;
  const index = database.procedures.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Procedure not found.' });
  }

  database.procedures.splice(index, 1);
  saveDb();
  return res.json({ success: true });
});


// GET DYNAMIC ANNOTATIONS FOR MAJOR ORGANS BASED ON CLINICAL WORDS
function getDynamicAnnotationsForPatient(patientId: string, modelGender: string, searchStr: string): any[] {
  const list: any[] = [];

  const matchedBrain = /brain|head|cognitive|neurological|cerebral|stroke|migraine|headache|vision|blur|dizzy|dizziness|encephalopathy|dementia|alzheimer|腦|頭|神經|中風|偏頭痛|頭痛|視力|模糊|暈|失智|認知/.test(searchStr);
  const matchedHeart = /heart|cardiac|ecg|arrhythmia|cardio|coronary|valve|circulation|hypertension|chest pain|angina|bp |blood pressure|心|冠狀|高血壓|心電圖|心律|胸悶|胸痛|血壓/.test(searchStr);
  const matchedLungs = /lung|chest|breathing|respiratory|asthma|pneumonia|cough|shortness|bronchitis|copd|dyspnea|pleural|肺|呼吸|氣喘|咳嗽|胸部|氣管|胸腔/.test(searchStr);
  const matchedLiver = /liver|hepatic|hepatitis|alt |ast |bilirubin|gallbladder|bile|alcohol|fatty liver|肝|膽|黃疸|肝炎|脂肪肝/.test(searchStr);
  const matchedKidneys = /kidney|renal|nephro|egfr|creatinine|dialysis|urinary|urine|proteinuria|fluid retention|polydipsia|thirsty|腎|尿|肌酸酐|透析|排尿|蛋白尿|水腫|多尿|口渴/.test(searchStr);
  const matchedMsk = /bone|joint|muscle|fracture|spine|knee|back|prostate|psa|pelvis|skeletal|osteo|arthritis|leg|arm|foot|hand|骨|關節|肌肉|骨折|脊椎|膝|背|攝護腺|前列腺|關節炎|腿|手臂|腳/.test(searchStr);

  if (matchedBrain) {
    const isAbnormal = /stroke|headache|dizzy|dizziness|blur|dementia|alzheimer|中風|偏頭痛|頭痛|模糊|暈|失智|障礙|病變/.test(searchStr);
    if (isAbnormal) {
      list.push({
        id: 'brain_' + patientId,
        patientId,
        organId: 'brain',
        name: modelGender === 'Female' ? 'Brain (Female Profile)' : 'Brain (Male Profile)',
        status: 'Observation Required',
        description: modelGender === 'Female' 
           ? 'Clinical symptoms suggest cerebral or sensory involvement. Monitor cerebral perfusion and visual clarity.' 
           : 'Neurological/cerebral symptom footprint detected. Close monitoring recommended for cognitive stability.',
        popoverText: 'Symptom matching: Sensory/cognitive monitor.',
        top: '12%',
        left: '50%'
      });
    }
  }

  if (matchedHeart) {
    const isAbnormal = /arrhythmia|hypertension|chest pain|angina|high blood pressure|不整|高血壓|胸悶|胸痛|血壓高/.test(searchStr);
    if (isAbnormal) {
      list.push({
        id: 'heart_' + patientId,
        patientId,
        organId: 'heart',
        name: 'Heart',
        status: 'Arrhythmia/Hypertension Alert',
        description: 'Cardiovascular risk indicators matched in clinical text. Monitor ECG telemetry and arterial pressure trends carefully.',
        popoverText: 'High-priority cardiac warning and BP tracking.',
        top: '30%',
        left: '52%'
      });
    }
  }

  if (matchedLungs) {
    const isAbnormal = /asthma|pneumonia|cough|shortness|bronchitis|copd|dyspnea|氣喘|肺炎|咳嗽|喘|氣管|胸悶/.test(searchStr);
    if (isAbnormal) {
      list.push({
        id: 'lungs_' + patientId,
        patientId,
        organId: 'lungs',
        name: 'Lungs',
        status: 'Respiratory Care Active',
        description: 'Pulmonary compromise indicators flagged. Spirometry monitoring and respiratory ventilation indices tracking required.',
        popoverText: 'Spirometry and airway tracking active.',
        top: '28%',
        left: '42%'
      });
    }
  }

  if (matchedLiver) {
    const isAbnormal = /hepatitis|fatty|distension|distended|lesion|肝炎|肝硬化|脂肪肝|肝臟腫大/.test(searchStr);
    if (isAbnormal) {
      list.push({
        id: 'liver_' + patientId,
        patientId,
        organId: 'liver',
        name: 'Liver',
        status: 'Elevated Enzymes/Observation',
        description: 'Infiltration or hepatic enzyme alteration noted in parsed clinical flow. Check AST/ALT ratio and schedule high-resolution sonography.',
        popoverText: 'Hepatic envelope monitoring. Enzyme check.',
        top: '38%',
        left: '46%'
      });
    }
  }

  if (matchedKidneys) {
    const isAbnormal = /polydipsia|thirsty|dialysis|creatinine|egfr|urine|proteinuria|nephro|fluid retention|腎|尿|肌酸酐|透析|多尿|口渴/.test(searchStr);
    if (isAbnormal) {
      list.push({
        id: 'kidneys_' + patientId,
        patientId,
        organId: 'kidneys',
        name: 'Kidneys',
        status: 'Renal Index Highlighted',
        description: 'Glomerular clearance or metabolic symptoms matched. Closely observe fluid balance, eGFR, serum creatinine, and electrolyte panels.',
        popoverText: 'Vigilant clearance tracking: eGFR and Creatinine.',
        top: '42%',
        left: '55%'
      });
    }
  }

  if (matchedMsk) {
    const isAbnormal = /fracture|osteo|arthritis|joint|knee|back|pain|骨折|關節炎|關節痛|退化|疼痛|膝/.test(searchStr);
    if (isAbnormal) {
      list.push({
        id: 'msk_' + patientId,
        patientId,
        organId: 'msk',
        name: modelGender === 'Female' ? 'Musculoskeletal & Pelvis' : 'Musculoskeletal & Prostate',
        status: 'Structural Concern',
        description: 'Skeletal or systemic joint strain indicators recognized. Localized clinical examination and range of motion tracking warranted.',
        popoverText: 'Warrants physical or mobility check.',
        top: '70%',
        left: '38%'
      });
    }
  }

  return list;
}

// GET ANATOMY ANNOTATIONS - LINKED PURELY AND DYNAMICALLY TO CLINICAL DIAGNOSIS NOTES
app.get('/api/anatomy-annotations/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  const patient = database.patients.find((p) => p.id === patientId);
  if (!patient) {
    return res.status(404).json({ error: 'Patient not found' });
  }

  const biologicalSex = decryptField(patient.biologicalSex);
  const modelGender = biologicalSex === 'Female' ? 'Female' : 'Male';

  // Find all persistent custom or overridden annotations for this patient
  const customAnns = database.anatomyAnnotations.filter(
    (a) => a.patientId === patientId && a.isCustom === true
  );

  // Gather all clinical notes text to perform dynamic organ profiling
  const note = database.diagnosisNotes.find((n) => n.patientId === patientId);
  let clinicalText = "";
  clinicalText += " " + (patient.currentCondition || "");
  clinicalText += " " + (patient.fullName || "");
  
  if (note) {
    if (note.primaryDiagnosis) {
      clinicalText += " " + (note.primaryDiagnosis.title || "") + " " + (note.primaryDiagnosis.code || "");
    }
    if (note.secondaryDiagnosis) {
      clinicalText += " " + (note.secondaryDiagnosis.title || "") + " " + (note.secondaryDiagnosis.code || "");
    }
    if (note.chiefComplaints) {
      clinicalText += " " + decryptField(note.chiefComplaints.quote || "");
      if (Array.isArray(note.chiefComplaints.items)) {
        note.chiefComplaints.items.forEach(item => {
          clinicalText += " " + (item.title || "") + " " + (item.description || "");
        });
      }
    }
    if (Array.isArray(note.medicalHistory)) {
      note.medicalHistory.forEach(item => {
        clinicalText += " " + (item.title || "") + " " + (item.details || "");
      });
    }
    if (Array.isArray(note.familyHistory)) {
      note.familyHistory.forEach(item => {
        clinicalText += " " + (item.relation || "") + " " + (item.conditions || "");
      });
    }
  }

  const searchStr = clinicalText.toLowerCase();

  // Generate dynamic organs matching clinical context
  const dynamicAnns = getDynamicAnnotationsForPatient(patientId, modelGender, searchStr);

  // Merge custom/override annotations and dynamic annotations
  // If an organ has a custom/edited annotation, do not add the default dynamic one for that organ.
  const customOrganIds = new Set(customAnns.map(a => a.organId || a.id.split('_')[0]));
  
  const filteredDynamicAnns = dynamicAnns.filter(d => !customOrganIds.has(d.organId));

  const allAnnotations = [...customAnns, ...filteredDynamicAnns];

  return res.json(allAnnotations);
});

// CREATE CUSTOM ANATOMY ANNOTATION
app.post('/api/anatomy-annotations/:patientId', (req, res) => {
  const patientId = req.params.patientId;
  const { name, status, description, popoverText, top, left } = req.body;
  if (!name || !status || !top || !left) {
    return res.status(400).json({ error: 'Name, status, coordinates top/left are required.' });
  }

  const newAnn = {
    id: 'ann_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    patientId,
    name,
    status,
    description: description || '',
    popoverText: popoverText || description || '',
    top,
    left,
    isCustom: true
  };

  database.anatomyAnnotations.push(newAnn);
  saveDb();
  return res.json(newAnn);
});

// UPDATE ANATOMY ANNOTATION - INTEGRATING DYNAMIC OVERRIDES
app.put('/api/anatomy-annotations/:id', (req, res) => {
  const id = req.params.id;
  const { name, status, description, popoverText, top, left } = req.body;

  let ann = database.anatomyAnnotations.find((a) => a.id === id);
  if (!ann) {
    const defaultPrefixes = ['brain', 'heart', 'lungs', 'liver', 'kidneys', 'msk'];
    const matchedPrefix = defaultPrefixes.find(p => id.startsWith(p + '_'));
    if (matchedPrefix) {
      // It is a dynamic default annotation! Overwrite/persist it as a custom annotation
      const patientId = id.substring(matchedPrefix.length + 1);
      ann = {
        id,
        patientId,
        organId: matchedPrefix,
        name: name || matchedPrefix,
        status: status || 'Normal',
        description: description || '',
        popoverText: popoverText || description || '',
        top: top || '50%',
        left: left || '50%',
        isCustom: true
      };
      database.anatomyAnnotations.push(ann);
    } else {
      return res.status(404).json({ error: 'Annotation not found.' });
    }
  } else {
    if (name !== undefined) ann.name = name;
    if (status !== undefined) ann.status = status;
    if (description !== undefined) ann.description = description;
    if (popoverText !== undefined) ann.popoverText = popoverText;
    if (top !== undefined) ann.top = top;
    if (left !== undefined) ann.left = left;
  }

  saveDb();
  return res.json(ann);
});

// DELETE ANATOMY ANNOTATION - REMOVE OR HIDE DYNAMIC ONES
app.delete('/api/anatomy-annotations/:id', (req, res) => {
  const id = req.params.id;
  const index = database.anatomyAnnotations.findIndex((a) => a.id === id);
  if (index === -1) {
    const defaultPrefixes = ['brain', 'heart', 'lungs', 'liver', 'kidneys', 'msk'];
    const matchedPrefix = defaultPrefixes.find(p => id.startsWith(p + '_'));
    if (matchedPrefix) {
      const patientId = id.substring(matchedPrefix.length + 1);
      database.anatomyAnnotations.push({
        id,
        patientId,
        organId: matchedPrefix,
        name: matchedPrefix,
        status: 'Deleted',
        description: '',
        popoverText: '',
        top: '0%',
        left: '0%',
        isCustom: true,
        hidden: true
      });
      saveDb();
      return res.json({ success: true });
    }
    return res.status(404).json({ error: 'Annotation not found.' });
  }

  const ann = database.anatomyAnnotations[index];
  if (ann.organId) {
    // Standard organ override, flag as hidden
    ann.hidden = true;
    ann.isCustom = true;
  } else {
    // Custom pin, delete completely
    database.anatomyAnnotations.splice(index, 1);
  }

  saveDb();
  return res.json({ success: true });
});

// AI INTENSIVE MEDICAL NOTE PARSER ENDPOINT via GEMINI API
app.post('/api/parse-clinical-notes', async (req, res) => {
  const { text } = req.body;
  if (!text) {
    return res.status(400).json({ error: 'Clinical note is required.' });
  }

  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return res.status(500).json({
        error: 'NVIDIA AI or Gemini model consultation key is missing on the server. Please add GEMINI_API_KEY inside Settings > Secrets.'
      });
    }

    const ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const systemPrompt = `
You are an advanced medical informatics parsing robot powered by NVIDIA Llama 3.1 Nemotron-70B, specialized in structure-preserving, high-density JSON extraction.
Your objective is to ingest unstructured clinical records, radiology reports, nurse check-ins, or physical charts, and extract every piece of critical clinical insight into the defined structural JSON document.

NVIDIA NEMOTRON SCHEMA EXTRACTION GUIDELINES:
- Extract demographics (fullName, age, biologicalSex, hospitalName, bedNumber, mrn, status, currentCondition).
- Extract primaryDiagnosis and potential secondaryDiagnosis with standard ICD-10 codes, diagnoses title, status ("Active" | "Managed" | "Resolved") and "Today".
- Extract chiefComplaints (summarized quote, items in format {title, description}).
- Extract medicalHistory and familyHistory lists.
- Extract labs list with testName, resultValue, units, refRange, status ("Normal" | "Abnormal" | "Pending"), trends, radiology Impression details (if category is "Imaging"), and clinical comments.
- Extract treatment plans: medications {name, dosage, form, status, daysLeft, frequency, note} and scheduled procedures {date, title, details}.
- Map anatomical marker points to coordinates exactly according to:
- Brain / Head: top: "12%", left: "50%"
- Heart: top: "30%", left: "52%"
- Lungs or Chest: top: "28%", left: "42%"
- Liver or Upper Right Abdomen: top: "38%", left: "46%"
- Kidneys or Flanks: top: "42%", left: "55%"
- Musculoskeletal / Prostate / Pelvis: top: "70%", left: "38%"
- Left Arm: top: "32%", left: "28%"
- Right Arm: top: "32%", left: "72%"
- Left Leg: top: "75%", left: "38%"
- Right Leg: top: "75%", left: "62%"
- Left Foot: top: "92%", left: "38%"
- Right Foot: top: "92%", left: "62%"

JSON Schema definition:
{
  "demographics": {
    "fullName": string (extracted patient name or "New Patient"),
    "age": number (extracted age or 45),
    "biologicalSex": "Male" | "Female" | "Other",
    "hospitalName": string (e.g. "Central General Hospital"),
    "bedNumber": string (e.g. "Bed 305" or deduced bed/ward),
    "mrn": string (e.g. "MRN-xxxx-xxxx" or deduced),
    "status": "Stable" | "Critical" | "Pending",
    "currentCondition": string (general diagnostic evaluation title, e.g. "Asthma Flare-up" or "General Exam")
  },
  "diagnosis": {
    "primaryDiagnosis": {
      "code": string (ICD code e.g. ICD10-I10),
      "title": string (translated diagnostic title, e.g. "原發性高血壓 / Essential Hypertension"),
      "status": "Active" | "Managed" | "Resolved",
      "diagnosedAt": "Today"
    },
    "secondaryDiagnosis": {
      "code": string (optional),
      "title": string (optional),
      "status": "Active" | "Managed" | "Resolved",
      "diagnosedAt": "Today"
    } | null,
    "chiefComplaints": {
      "quote": string (direct complaint quote or summarized quote, e.g. "「我覺得胸口有些悶...」"),
      "items": [
        { "title": string, "description": string }
      ]
    },
    "medicalHistory": [
      { "year": string, "title": string, "details": string }
    ],
    "familyHistory": [
      { "relation": string, "status": string, "conditions": string }
    ]
  },
  "labs": [
    {
      "testName": string (e.g. "Glucose, Fasting" or "白血球計數 (WBC)"),
      "resultValue": string (e.g. "105" or "Positive"),
      "units": string (e.g. "mg/dL" or ""),
      "refRange": string (e.g. "70 - 99" or "Negative"),
      "status": "Normal" | "Abnormal" | "Pending",
      "collectedAt": "Recent",
      "category": "Hematology" | "Chemistry" | "Imaging" | "Other",
      "trendPoint": number (percentage 0-100 indicating normal range positioning),
      "details": string (only if category is Imaging, describe radiology Impression details; otherwise empty),
      "performedBy": "Lab Tech Agent",
      "comments": string (medical interpretations if any)
    }
  ],
  "treatment": {
    "medications": [
      {
        "name": string (drug name),
        "dosage": string (dosage e.g. "500 mg"),
        "form": string (e.g. "Oral Tablet" or "Capsule"),
        "status": "Ongoing" | "Short Term",
        "daysLeft": number,
        "frequency": string (e.g. "1x Daily" or "每日一次"),
        "note": string (e.g. "隨餐服用 / Take with food")
      }
    ],
    "procedures": [
      {
        "date": "Scheduled",
        "title": string,
        "details": string
      }
    ]
  },
  "anatomyAnnotations": [
    {
      "name": string (e.g. "Heart" or "肺部"),
      "status": string (general severity / condition),
      "description": string (clinical summary),
      "popoverText": string (popover text),
      "top": string,
      "left": string
    }
  ]
}

Ensure strictly valid JSON is returned matching the schema exactly, and do not include extra explanation or markdown. Return only the JSON output.
`;

    const content = await queryNvidiaModel(
      systemPrompt,
      `PARSE THIS CLINICAL RECORD TEXT:\n\n${text}`
    );

    const parsedData = JSON.parse(content.trim());
    return res.json(parsedData);
  } catch (error: any) {
    console.error('Failed parsing notes via Gemini: ', error);
    return res.status(500).json({ error: error?.message || 'AI processing of clinical logs failed.' });
  }
});

// AI BATCH PATIENTS LIST PARSER via GEMINI API (Text/Image)
app.post('/api/parse-batch-patients', async (req, res) => {
  const { text, image, mimeType } = req.body;
  if (!text && !image) {
    return res.status(400).json({ error: 'Text or image data is required for batch import.' });
  }

  try {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      return res.status(500).json({
        error: 'Gemini API Key is missing. Please add GEMINI_API_KEY inside Settings > Secrets.'
      });
    }

    const ai = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const systemPrompt = `
You are a medical registry parser powered by NVIDIA Llama-3.1-Nemotron-70B, specialized in high-density structural registry conversions.
Your task is to identify and organize multiple patients from raw registries, CSV dumps, or unstructured text lists into clean database rows.

NEMOTRON Tabular Translation Guideline:
- Extract each patient's full name, age, biologicalSex (exactly "Male" | "Female" | "Other"), hospitalName, bedNumber, MRN, status ("Stable" | "Critical" | "Pending"), and currentCondition focus.
- Automatically translate bicultural fields gracefully (Traditional Chinese / English).
- Retain exact numeric values and strings. If a value is missing, infer a safe, clinical fallback (e.g. status: "Stable", hospitalName: "Central General Hospital").
If certain properties are not legible or not specified, invent reasonable, medically valid fallbacks or leave them to generic values (e.g. status: "Stable", currentCondition: "Observation", hospitalName: "Central General Hospital").

For each patient, translate Traditional Chinese or English patient values appropriately. Ensure gender is exactly one of "Male", "Female", "Other", and status is exactly one of "Stable", "Critical", "Pending". Age should be a valid integer. Bed number must be clean (e.g. "Bed 302", "ICU-05"). MRN should be in format "MRN-xxxx-xxxx" or similar.

JSON Output Schema format:
{
  "patients": [
    {
      "fullName": string (e.g. "Arthur Pendelton" or "王小明"),
      "age": number (integer e.g. 52),
      "biologicalSex": "Male" | "Female" | "Other",
      "hospitalName": string (e.g. "Central General Hospital"),
      "bedNumber": string (e.g. "Bed 302" or "ICU-05"),
      "mrn": string (e.g. "MRN-1083-4921"), 
      "status": "Stable" | "Critical" | "Pending",
      "currentCondition": string (general diagnosis focus, e.g. "Type 2 Diabetes" or "Cardiac Monitoring")
    }
  ]
}

Ensure strictly valid JSON is returned matching this schema exactly, and do not include extra explanations or markdown tags. Return only the raw JSON.
`;

    const contents: any[] = [{ text: systemPrompt }];

    if (image) {
      // Clean base64 data link header if present
      let cleanBase64 = image;
      let cleanMimeType = mimeType || 'image/png';
      
      const parts = image.split(';base64,');
      if (parts.length === 2) {
        cleanMimeType = parts[0].replace('data:', '');
        cleanBase64 = parts[1];
      }

      contents.push({
        inlineData: {
          mimeType: cleanMimeType,
          data: cleanBase64
        }
      });
      if (text) {
        contents.push({ text: `Additional context or instructions: ${text}` });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: contents,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.1
        }
      });

      const parsedData = JSON.parse(response.text.trim());
      return res.json(parsedData);
    } else {
      // PURE TEXT BATCH EXTRACT via NVIDIA LLM API
      const prompt = `Extract from this patients list/text:\n\n${text}`;
      const content = await queryNvidiaModel(systemPrompt, prompt);
      const parsedData = JSON.parse(content.trim());
      return res.json(parsedData);
    }
  } catch (error: any) {
    console.error('Failed parsing batch patients via Gemini: ', error);
    return res.status(500).json({ error: error?.message || 'AI processing of patient batch failed.' });
  }
});


// Express server entry point configuration
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[SYS-MMS] Medical App server running at http://localhost:${PORT}`);
  });
}

startServer();
