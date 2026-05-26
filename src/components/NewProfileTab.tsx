import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { callParseClinicalNotes, callParseBatchPatients } from '../services/aiService';
import * as XLSX from 'xlsx';
import { 
  Building2, 
  Bed, 
  Tag, 
  User, 
  Save, 
  XCircle, 
  HeartHandshake,
  Sparkles,
  ClipboardList,
  Activity,
  Calendar,
  Layers,
  FileSpreadsheet,
  AlertCircle,
  HelpCircle,
  Plus,
  Trash2,
  Edit
} from 'lucide-react';
import { Patient, PatientStatus } from '../types';
import { LanguageType } from '../translations';
import { translateClinical } from '../clinicalTranslations';

interface NewProfileTabProps {
  onAddSuccess: (newPatient: Patient) => void;
  onCancel: () => void;
  language?: LanguageType;
  editingPatient?: Patient | null;
  onUpdateSuccess?: (updatedPatient: Patient) => void;
  onBatchSuccess?: () => void;
}

export default function NewProfileTab({ 
  onAddSuccess, 
  onCancel, 
  language = 'en',
  editingPatient = null,
  onUpdateSuccess,
  onBatchSuccess
}: NewProfileTabProps) {
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [biologicalSex, setBiologicalSex] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [hospitalName, setHospitalName] = useState('Central General Hospital');
  const [bedNumber, setBedNumber] = useState('');
  const [mrn, setMrn] = useState('');
  const [status, setStatus] = useState<PatientStatus>('Stable');
  const [currentCondition, setCurrentCondition] = useState('Observation');
  
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // AI Parser Specific States (Single Patient Mode)
  const [pastedText, setPastedText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parsedResult, setParsedResult] = useState<any | null>(null);
  const [parseError, setParseError] = useState('');

  // States for live editing parsed lab items pre-save
  const [showAddLabItem, setShowAddLabItem] = useState(false);
  const [editingLabItemIdx, setEditingLabItemIdx] = useState<number | null>(null);
  const [tempLabName, setTempLabName] = useState('');
  const [tempLabValue, setTempLabValue] = useState('');
  const [tempLabUnits, setTempLabUnits] = useState('');
  const [tempLabStatus, setTempLabStatus] = useState<'Normal' | 'Abnormal' | 'Pending'>('Normal');
  const [tempLabCategory, setTempLabCategory] = useState<'Chemistry' | 'Hematology' | 'Imaging' | 'Other'>('Chemistry');
  const [tempLabRef, setTempLabRef] = useState('');

  const handleAddNewLabItem = () => {
    if (!tempLabName.trim() || !tempLabValue.trim()) {
      alert(language === 'zh' ? '請填寫項目名稱與對應結果數值！' : 'Please provide a test name and a result value.');
      return;
    }
    const newLab = {
      testName: tempLabName,
      resultValue: tempLabValue,
      units: tempLabUnits || 'N/A',
      status: tempLabStatus,
      category: tempLabCategory,
      refRange: tempLabRef || 'Normal',
      collectedAt: 'Today'
    };
    
    // Ensure parsedResult structure has a labs list
    const labsList = [...(parsedResult?.labs || [])];
    labsList.push(newLab);
    
    setParsedResult({
      ...parsedResult,
      labs: labsList
    });
    
    // reset
    setTempLabName('');
    setTempLabValue('');
    setTempLabUnits('');
    setTempLabStatus('Normal');
    setTempLabCategory('Chemistry');
    setTempLabRef('');
    setShowAddLabItem(false);
  };

  const handleSaveEditedLabItem = () => {
    if (editingLabItemIdx === null) return;
    if (!tempLabName.trim() || !tempLabValue.trim()) {
      alert(language === 'zh' ? '請填寫項目名稱與對應結果數值！' : 'Please provide a test name and a result value.');
      return;
    }
    
    const labsList = [...(parsedResult?.labs || [])];
    labsList[editingLabItemIdx] = {
      ...labsList[editingLabItemIdx],
      testName: tempLabName,
      resultValue: tempLabValue,
      units: tempLabUnits || 'N/A',
      status: tempLabStatus,
      category: tempLabCategory,
      refRange: tempLabRef || 'Normal'
    };
    
    setParsedResult({
      ...parsedResult,
      labs: labsList
    });
    
    // reset
    setTempLabName('');
    setTempLabValue('');
    setTempLabUnits('');
    setTempLabStatus('Normal');
    setTempLabCategory('Chemistry');
    setTempLabRef('');
    setEditingLabItemIdx(null);
  };

  const handleDeleteLabItem = (idx: number) => {
    const labsList = (parsedResult?.labs || []).filter((_: any, i: number) => i !== idx);
    setParsedResult({
      ...parsedResult,
      labs: labsList
    });
  };

  const startEditLabItem = (idx: number, lab: any) => {
    setEditingLabItemIdx(idx);
    setTempLabName(lab.testName || '');
    setTempLabValue(lab.resultValue || '');
    setTempLabUnits(lab.units || '');
    setTempLabStatus(lab.status || 'Normal');
    setTempLabCategory(lab.category || 'Chemistry');
    setTempLabRef(lab.refRange || '');
  };

  // Mode and Batch States
  const [activeMode, setActiveMode] = useState<'single' | 'batch'>('single');
  const [excelPreviewRows, setExcelPreviewRows] = useState<any[]>([]);
  const [aiImportedRows, setAiImportedRows] = useState<any[]>([]);
  const [uploadMode, setUploadMode] = useState<'excel' | 'image' | null>(null);
  const [batchParsing, setBatchParsing] = useState(false);
  const [uploadingImageName, setUploadingImageName] = useState('');
  const [imageBase64, setImageBase64] = useState('');

  // Initialize form state when editing patient changes
  useEffect(() => {
    if (editingPatient) {
      setFullName(editingPatient.fullName || '');
      setAge(editingPatient.age?.toString() || '');
      setBiologicalSex(editingPatient.biologicalSex || 'Male');
      setHospitalName(editingPatient.hospitalName || 'Central General Hospital');
      setBedNumber(editingPatient.bedNumber || '');
      setMrn(editingPatient.mrn || '');
      setStatus(editingPatient.status || 'Stable');
      setCurrentCondition(editingPatient.currentCondition || 'Observation');
      setActiveMode('single'); // default to single edit
    } else {
      setFullName('');
      setAge('');
      setBiologicalSex('Male');
      setHospitalName('Central General Hospital');
      setBedNumber('');
      setMrn('');
      setStatus('Stable');
      setCurrentCondition('Observation');
      setExcelPreviewRows([]);
      setAiImportedRows([]);
      setUploadMode(null);
    }
  }, [editingPatient]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!fullName || !age || !bedNumber || !mrn) {
      setError(
        language === 'zh'
          ? '請填寫所有必要的個人資料與臨床資訊。'
          : 'Please provide all mandatory demographics information.'
      );
      return;
    }

    setSubmitting(true);

    try {
      if (editingPatient) {
        // Edit Mode: PUT request to server
        const res = await axios.put(`/api/patients/${editingPatient.id}`, {
          fullName,
          age: Number(age),
          biologicalSex,
          hospitalName,
          bedNumber,
          mrn,
          status,
          currentCondition
        });
        if (onUpdateSuccess) {
          onUpdateSuccess(res.data);
        } else {
          onAddSuccess(res.data);
        }
      } else {
        // Create Mode: POST request to server
        const res = await axios.post('/api/patients', {
          fullName,
          age: Number(age),
          biologicalSex,
          hospitalName,
          bedNumber,
          mrn,
          status,
          currentCondition,
          parsedData: parsedResult // Sync extracted clinical notes to server db
        });

        onAddSuccess(res.data);
      }
    } catch (err: any) {
      console.error('Error adding/updating patient profile:', err);
      setError(
        err?.response?.data?.error ||
          (language === 'zh'
            ? '提交臨床病歷失敗。請重試。'
            : 'Failed to submit clinical record. Try again.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleAiParse = async () => {
    if (!pastedText.trim()) {
      setParseError(
        language === 'zh' 
          ? '請先貼上病歷文字、檢驗報告或醫囑處方紀錄。' 
          : 'Please paste clinical record notes, lab logs, or prescription guidelines.'
      );
      return;
    }

    setParsing(true);
    setParseError('');
    setParsedResult(null);

    try {
      const data = await callParseClinicalNotes(pastedText);
      setParsedResult(data);

      // Auto-infill demographics form fields to save time!
      if (data.demographics) {
        const demo = data.demographics;
        if (demo.fullName) setFullName(demo.fullName);
        if (demo.age) setAge(demo.age.toString());
        if (demo.biologicalSex) setBiologicalSex(demo.biologicalSex);
        if (demo.bedNumber) setBedNumber(demo.bedNumber);
        if (demo.mrn) setMrn(demo.mrn);
        if (demo.status) setStatus(demo.status);
        if (demo.currentCondition) setCurrentCondition(demo.currentCondition);
      }
    } catch (err: any) {
      console.error('AI parser request clinical error:', err);
      setParseError(
        err?.response?.data?.error ||
        (language === 'zh'
          ? 'AI 醫事智慧辨識發生錯誤，請前往「系統設置(Settings)」確認是否已設定有效之 GEMINI_API_KEY。'
          : 'Failed to complete case recognition. Please check your GEMINI_API_KEY settings.')
      );
    } finally {
      setParsing(false);
    }
  };

  // Excel upload and parsing logic
  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json<any>(worksheet);

        if (data.length === 0) {
          setError(language === 'zh' ? 'Excel 檔案內沒有患者資料。' : 'No patient data found in the Excel sheet.');
          return;
        }

        // Map keys loosely to support Chinese & English headings
        const importedPatients = data.map((row: any) => {
          const nameKey = Object.keys(row).find(k => k.toLowerCase().includes('name') || k.includes('姓名') || k.includes('患者') || k.includes('病人')) || '';
          const ageKey = Object.keys(row).find(k => k.toLowerCase().includes('age') || k.includes('年齡') || k.includes('歲')) || '';
          const sexKey = Object.keys(row).find(k => k.toLowerCase().includes('sex') || k.toLowerCase().includes('gender') || k.includes('性別')) || '';
          const bedKey = Object.keys(row).find(k => k.toLowerCase().includes('bed') || k.includes('床') || k.includes('床位') || k.includes('房')) || '';
          const mrnKey = Object.keys(row).find(k => k.toLowerCase().includes('mrn') || k.toLowerCase().includes('id') || k.includes('病歷') || k.includes('病歷號') || k.includes('編號')) || '';
          const statusKey = Object.keys(row).find(k => k.toLowerCase().includes('status') || k.includes('狀態') || k.includes('病況')) || '';
          const conditionKey = Object.keys(row).find(k => k.toLowerCase().includes('condition') || k.toLowerCase().includes('diagnosis') || k.includes('診斷') || k.includes('病因') || k.includes('主訴')) || '';
          const hospKey = Object.keys(row).find(k => k.toLowerCase().includes('hospital') || k.includes('醫院') || k.includes('院區')) || '';

          let gender: 'Male' | 'Female' | 'Other' = 'Male';
          const gVal = String(row[sexKey] || '').toLowerCase();
          if (gVal.includes('f') || gVal.includes('女') || gVal.includes('female')) gender = 'Female';
          else if (gVal.includes('o') || gVal.includes('其') || gVal.includes('other')) gender = 'Other';

          let statusVal: 'Stable' | 'Critical' | 'Pending' = 'Stable';
          const sVal = String(row[statusKey] || '').toLowerCase();
          if (sVal.includes('crit') || sVal.includes('急') || sVal.includes('重') || sVal.includes('危')) statusVal = 'Critical';
          else if (sVal.includes('pend') || sVal.includes('待') || sVal.includes('等')) statusVal = 'Pending';

          return {
            fullName: String(row[nameKey] || 'New Patient'),
            age: parseInt(row[ageKey]) || 45,
            biologicalSex: gender,
            bedNumber: String(row[bedKey] || 'Bed TBD'),
            mrn: String(row[mrnKey] || ('MRN-' + Math.floor(1000 + Math.random() * 9000))),
            status: statusVal,
            currentCondition: String(row[conditionKey] || 'Routine Admission'),
            hospitalName: String(row[hospKey] || 'Central General Hospital')
          };
        });

        setExcelPreviewRows(importedPatients);
        setUploadMode('excel');
      } catch (err: any) {
        console.error('Failed to parse excel:', err);
        setError(language === 'zh' ? '解析 Excel 失敗，請確保是有效的試算表。' : 'Parsing Excel file failed.');
      }
    };
    reader.readAsBinaryString(file);
  };

  // Image batch upload with base64 conversion & Gemini-powered parsing
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingImageName(file.name);
    setError('');
    setBatchParsing(true);
    setAiImportedRows([]);

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64String = reader.result as string;
      setImageBase64(base64String);

      try {
        const data = await callParseBatchPatients(
          'Parse all patient rows/fields from this patient board list view or roster. Retain fullnames, ages, genders, mrns, bed numbers, hospitalName, statuses, and conditions.',
          base64String
        );

        if (data && Array.isArray(data.patients)) {
          setAiImportedRows(data.patients);
          setUploadMode('image');
        } else {
          throw new Error('Could not identify a clear patients array in the analyzed results.');
        }
      } catch (err: any) {
        console.error('Batch image parsing error:', err);
        setError(
          err?.response?.data?.error || 
          (language === 'zh' 
            ? '圖片智慧辨識發生錯誤。請確認系統設置中已設定有效的 GEMINI_API_KEY。' 
            : 'Gemini multi-intelligence recognition failed. Please verify API key setup.')
        );
      } finally {
        setBatchParsing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Batch import save execution to loop and index multiple database patient entries
  const handleBatchImportSave = async () => {
    setSubmitting(true);
    setError('');
    
    const listToImport = uploadMode === 'excel' ? excelPreviewRows : aiImportedRows;
    if (listToImport.length === 0) {
      setError(language === 'zh' ? '查無可匯入的患者行。' : 'No patients list present to import.');
      setSubmitting(false);
      return;
    }

    let successCount = 0;
    try {
      for (const pat of listToImport) {
        await axios.post('/api/patients', {
          fullName: pat.fullName,
          age: Number(pat.age || 45),
          biologicalSex: pat.biologicalSex || 'Male',
          hospitalName: pat.hospitalName || 'Central General Hospital',
          bedNumber: pat.bedNumber || 'TBD',
          mrn: pat.mrn || ('MRN-' + Math.floor(1000 + Math.random() * 9000)),
          status: pat.status || 'Stable',
          currentCondition: pat.currentCondition || 'Observation'
        });
        successCount++;
      }

      if (onBatchSuccess) {
        onBatchSuccess();
      } else {
        onCancel();
      }
    } catch (err: any) {
      console.error('Error importing patient batch record:', err);
      setError(language === 'zh' ? '部分或全部患者批次匯入失敗。' : 'Batch import processed with errors.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 font-sans">
      <div className="border-b border-gray-100 pb-3 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {editingPatient 
              ? (language === 'zh' ? '編輯患者病歷檔案' : 'Edit Patient Profile')
              : (language === 'zh' ? '新增住院病歷檔案' : 'Patient Profile Setup')}
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            {language === 'zh'
              ? '在此註冊或編輯患者的臨床特徵、個人檔案與住院床位行政管理紀錄。'
              : 'Establish or modify clinical demographics and administrative inpatient location records.'}
          </p>
        </div>
      </div>

      {/* Mode switcher tabs (only available if we are not editing an existing patient) */}
      {!editingPatient && (
        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-inner max-w-sm select-none">
          <button
            type="button"
            onClick={() => {
              setActiveMode('single');
              setError('');
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 text-center py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeMode === 'single'
                ? 'bg-white text-clinical-blue shadow-md font-bold'
                : 'text-gray-500 hover:text-gray-850'
            }`}
          >
            <User className="w-4 h-4 text-clinical-blue" />
            {language === 'zh' ? '單一病歷登錄' : 'Single Patient'}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveMode('batch');
              setError('');
            }}
            className={`flex-1 flex items-center justify-center gap-1.5 text-center py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeMode === 'batch'
                ? 'bg-white text-clinical-blue shadow-md font-bold'
                : 'text-gray-500 hover:text-gray-805'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            {language === 'zh' ? '批次多重匯入' : 'Batch Import'}
          </button>
        </div>
      )}

      {activeMode === 'single' && (
        <>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <form onSubmit={handleSubmit} className="p-6 space-y-8">
          {error && (
            <div className="bg-clinical-red-container text-clinical-red p-3.5 rounded-xl text-xs font-semibold border border-clinical-red/20 flex items-center gap-2">
              <span className="w-2 h-2 bg-clinical-red rounded-full animate-ping" />
              {error}
            </div>
          )}

          {/* Location & Administrative Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5">
              <Building2 className="w-5 h-5 text-clinical-blue" />
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                {language === 'zh' ? '床位位置與行政管理設定' : 'Location & Administrative Setup'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {language === 'zh' ? '醫療機構名稱' : 'Hospital Name'}{' '}
                  <span className="text-clinical-red">*</span>
                </label>
                <input
                  type="text"
                  required
                  className="block w-full px-4 py-3 border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                  placeholder={language === 'zh' ? '例如 台北總醫院' : 'e.g. Central General Hospital'}
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {language === 'zh' ? '指派床位 / 房號' : 'Assign Bed / Room Number'}{' '}
                  <span className="text-clinical-red">*</span>
                </label>
                <input
                  type="text"
                  required
                  className="block w-full px-4 py-3 border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                  placeholder={language === 'zh' ? '例如 ICU-04' : 'e.g. ICU-04'}
                  value={bedNumber}
                  onChange={(e) => setBedNumber(e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {language === 'zh' ? '患者病歷號 (MRN)' : 'Medical Record Number (MRN)'}{' '}
                  <span className="text-clinical-red">*</span>
                </label>
                <div className="relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                    <Tag className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    required
                    className="block w-full pl-9 pr-3 py-3 border border-gray-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900 font-bold"
                    placeholder="MRN-XXXX-XXXX"
                    value={mrn}
                    onChange={(e) => setMrn(e.target.value)}
                  />
                </div>
                <p className="text-[11px] text-gray-400 mt-1.5 font-medium leading-normal">
                  {language === 'zh'
                    ? '系統將在資料寫入儲存區之前，自動執行符合隱私規範的密碼學代理雜湊加密。'
                    : 'Secure cryptographic hashing proxy encrypts the record number automatically prior to storage.'}
                </p>
              </div>
            </div>
          </div>

          {/* Demographics Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-gray-100 pb-2.5">
              <User className="w-5 h-5 text-clinical-blue" />
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                {language === 'zh' ? '患者一般基本資料' : 'Patient Demographics'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {language === 'zh' ? '患者法定全名' : 'Full Legal Name'}{' '}
                  <span className="text-clinical-red">*</span>
                </label>
                <input
                  type="text"
                  required
                  className="block w-full px-4 py-3 border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                  placeholder={language === 'zh' ? '姓氏，名字' : 'Last Name, First Name'}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {language === 'zh' ? '年齡' : 'Age'}{' '}
                  <span className="text-clinical-red">*</span>
                </label>
                <div className="relative rounded-md shadow-sm">
                  <input
                    type="number"
                    required
                    min="0"
                    max="150"
                    className="block w-full pr-12 pl-4 py-3 border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                    placeholder="e.g. 52"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400 text-xs font-semibold">
                    {language === 'zh' ? '歲' : 'Years'}
                  </div>
                </div>
              </div>

              {/* Segmented biological sex control */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {language === 'zh' ? '生理性別' : 'Biological Sex'}{' '}
                  <span className="text-clinical-red">*</span>
                </label>
                <div className="flex bg-gray-100 p-1 rounded-xl border border-gray-200 select-none">
                  <button
                    type="button"
                    onClick={() => setBiologicalSex('Male')}
                    className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      biologicalSex === 'Male'
                        ? 'bg-white text-clinical-blue shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {language === 'zh' ? '男 / Male' : 'Male'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBiologicalSex('Female')}
                    className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      biologicalSex === 'Female'
                        ? 'bg-white text-clinical-blue shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {language === 'zh' ? '女 / Female' : 'Female'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBiologicalSex('Other')}
                    className={`flex-1 text-center py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      biologicalSex === 'Other'
                        ? 'bg-white text-clinical-blue shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {language === 'zh' ? '其他 / Other' : 'Other'}
                  </button>
                </div>
              </div>

              {/* Admitting Conditions and prioritization */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {language === 'zh' ? '入院病況分流狀態' : 'Admitting Priority Status'}{' '}
                  <span className="text-clinical-red">*</span>
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PatientStatus)}
                  className="block w-full px-4 py-3 border border-gray-200 rounded-lg text-sm bg-white font-semibold focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all text-slate-900"
                >
                  <option value="Stable">{language === 'zh' ? '病況穩定 (Stable)' : 'Stable'}</option>
                  <option value="Critical">{language === 'zh' ? '病況危急 (Critical)' : 'Critical'}</option>
                  <option value="Pending">
                    {language === 'zh' ? '待安排檢驗 (Pending)' : 'Pending Diagnostics'}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {language === 'zh' ? '預計入住病房 / 診斷主訴' : 'Admitting Diagnosed Unit / Condition'}{' '}
                  <span className="text-clinical-red">*</span>
                </label>
                <input
                  type="text"
                  required
                  className="block w-full px-4 py-3 border border-gray-200 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-clinical-blue focus:border-clinical-blue transition-all bg-white text-slate-900"
                  placeholder={
                    language === 'zh'
                      ? '例如 手術後調養、心臟體徵監測'
                      : 'e.g. Post-op Recovery, Cardiac Monitoring'
                  }
                  value={currentCondition}
                  onChange={(e) => setCurrentCondition(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <XCircle className="w-4 h-4 text-gray-400" /> {language === 'zh' ? '取消' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-clinical-blue hover:bg-clinical-blue-hover text-white rounded-lg text-xs font-bold transition-all flex items-center gap-1 shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <span>{language === 'zh' ? '正在註冊登記...' : 'Registering...'}</span>
              ) : (
                <span className="flex items-center gap-1">
                  <Save className="w-4 h-4" />{' '}
                  {language === 'zh' ? '儲存病歷檔案' : 'Save Profile'}
                </span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* ========================================================= */}
      {/* NVIDIA BIO-NEMO / GEMINI AI CLINICAL CASE LOG PARSER PANEL */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden text-xs">
        <div className="bg-slate-900 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white select-none">
            <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
            <div>
              <h3 className="font-bold text-sm tracking-wide">
                {language === 'zh' ? 'Gemini AI 臨床病歷智慧辨識系統' : 'Gemini AI Intelligent Clinical Note Parser'}
              </h3>
              <p className="text-[10px] text-slate-400">
                {language === 'zh' ? '提取貼上之病歷、生化檢驗報告與醫囑，並同步寫入病歷各欄位與視覺化定位' : 'Extract diagnosis, history, labs, meds and visual localization automatically'}
              </p>
            </div>
          </div>
          <span className="text-[9px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded border border-slate-700 font-mono">
            NVIDIA BioNeMo / Gemini Co-Pilot
          </span>
        </div>

        <div className="p-6 space-y-5">
          {parseError && (
            <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-100 flex items-start gap-2.5 font-bold">
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="leading-relaxed">{parseError}</p>
            </div>
          )}

          <div className="space-y-1.5 animate-pulse-none">
            <label className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider flex items-center gap-1">
              <span>📋 {language === 'zh' ? '貼上患者的 unstructured 原始臨床病歷 / 醫囑文字' : 'Paste Unstructured Case Notes / Prescription Guidelines'}</span>
              <span className="text-red-500 font-bold">*</span>
            </label>
            <textarea
              rows={6}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder={
                language === 'zh'
                  ? `【範例臨床文字】
患者 Arthur Pendelton, 68 歲，男性，收治 ICU-04 床。診斷為原發性高血壓 (ICD10-I10)。
病史：2023年曾有慢性骨關節痛，骨盆對齊良好。
主訴：主訴近日有輕微心律不整、心悸現象。
生化檢驗：Fasting Glucose 為 105 mg/dL (Abnormal, ref range 70-99)。
醫囑治療計畫：每日給予 Lisinopril 10mg 口服錠劑 (Ongoing, 隨餐服用)。`
                  : `Example Case Note:
Patient Arthur Pendelton, 68y, Male, Bed ICU-04. Primary diagnosis is Essential Hypertension (ICD10-I10).
WBC count is 6.4 x10^3/uL (Normal). Glucose is 105 mg/dL (Abnormal).
Medication Rx: Lisinopril 10mg Oral once daily (Ongoing).`
              }
              className="w-full bg-slate-50 border border-gray-200 text-slate-900 text-xs p-4 rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-1 focus:indigo-500 font-mono leading-relaxed"
            />
          </div>

          <div className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-slate-100 select-none">
            <span className="text-[11px] text-slate-500 font-semibold">{language === 'zh' ? '※ 智慧模型將自動填入上面的基本資料，並在儲存時寫入病歷各面板' : '* AI will auto-fill form above and synchronize child structures on save'}</span>
            <button
              type="button"
              disabled={parsing}
              onClick={handleAiParse}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold tracking-wide shadow transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4 text-indigo-400" />
              {parsing ? (
                <span>{language === 'zh' ? 'AI 臨床模型分析中...' : 'AI Analyzing...'}</span>
              ) : (
                <span>{language === 'zh' ? '臨床特徵 AI 智慧辨識' : 'Run AI Clinic Parse'}</span>
              )}
            </button>
          </div>

          {/* Parsing Successful Preview Section */}
          {parsedResult && (
            <div className="border border-slate-200/80 rounded-2xl p-5 bg-slate-50/50 space-y-4 animation-fade-in text-[11px] font-semibold text-slate-600 select-none">
              <div className="flex items-center gap-1.5 border-b border-indigo-100 pb-2 mb-2 text-slate-900">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <h4 className="text-xs font-bold font-mono uppercase tracking-wider">{language === 'zh' ? 'AI 辨識結果即時預覽 / AI Structured Preview' : 'AI Analysis Results Preview'}</h4>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 border-emerald-200 border px-2 py-0.5 rounded-md ml-auto font-bold uppercase">
                  ✓ {language === 'zh' ? '已填入基本資料表單' : 'Infilled to Form'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Panel 1: Diagnosis & Symptoms */}
                <div className="bg-white border border-slate-150 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center gap-1.5 text-slate-900 border-b border-slate-50 pb-1.5">
                    <ClipboardList className="w-4 h-4 text-indigo-500" />
                    <span className="font-bold text-xs">{language === 'zh' ? '臨床診斷與病史欄位' : 'Clinical Diagnosis & History'}</span>
                  </div>
                  <div className="space-y-1">
                    <p><span className="text-slate-400">{language === 'zh' ? '主診斷' : 'Primary'}:</span> <strong className="text-slate-800 font-bold">{parsedResult.diagnosis?.primaryDiagnosis?.title || 'N/A'} ({parsedResult.diagnosis?.primaryDiagnosis?.code || 'N/A'})</strong></p>
                    <p><span className="text-slate-400">{language === 'zh' ? '主訴' : 'Chief Compl'}:</span> <strong className="text-slate-800 italic">{parsedResult.diagnosis?.chiefComplaints?.quote || 'N/A'}</strong></p>
                    <p><span className="text-slate-400">{language === 'zh' ? '過往病史' : 'Past Histories'}:</span> <span className="text-slate-700">{(parsedResult.diagnosis?.medicalHistory || []).map((h: any) => `${h.year}: ${h.title}`).join(', ') || 'N/A'}</span></p>
                  </div>
                </div>

                {/* Panel 2: Laboratory records */}
                <div className="bg-white border border-slate-150 rounded-xl p-3.5 space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
                    <div className="flex items-center gap-1.5 text-slate-900">
                      <Activity className="w-4 h-4 text-emerald-500" />
                      <span className="font-bold text-xs">{language === 'zh' ? '隨附實驗室檢查報告' : 'Extracted Laboratory Results'}</span>
                    </div>
                    {!showAddLabItem && editingLabItemIdx === null && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddLabItem(true);
                          setTempLabName('');
                          setTempLabValue('');
                          setTempLabUnits('');
                          setTempLabRef('');
                          setTempLabStatus('Normal');
                          setTempLabCategory('Chemistry');
                        }}
                        className="text-[10px] bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold px-2 py-0.5 rounded flex items-center gap-0.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        {language === 'zh' ? '新增項目' : 'Add Item'}
                      </button>
                    )}
                  </div>
                  
                  {/* Inline New Lab Item Form */}
                  {showAddLabItem && (
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-2 font-sans mb-2">
                      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        {language === 'zh' ? '新增自訂檢驗報告項目' : 'Add Custom Lab Parameter'}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          placeholder={language === 'zh' ? '項目名稱 (如 Glucose)' : 'Name (e.g. Glucose)'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs bg-white text-slate-900 font-semibold focus:ring-1 focus:ring-clinical-blue"
                          value={tempLabName}
                          onChange={(e) => setTempLabName(e.target.value)}
                        />
                        <input
                          type="text"
                          required
                          placeholder={language === 'zh' ? '結果數值 (如 110)' : 'Value (e.g. 110)'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs bg-white text-slate-900 font-semibold focus:ring-1 focus:ring-clinical-blue"
                          value={tempLabValue}
                          onChange={(e) => setTempLabValue(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="text"
                          placeholder={language === 'zh' ? '單位 (如 mg/dL)' : 'Units (e.g. mg/dL)'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-[11px] bg-white text-slate-900"
                          value={tempLabUnits}
                          onChange={(e) => setTempLabUnits(e.target.value)}
                        />
                        <input
                          type="text"
                          placeholder={language === 'zh' ? '參考區間 (70-99)' : 'Ref Range (70-99)'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-[11px] bg-white text-slate-900"
                          value={tempLabRef}
                          onChange={(e) => setTempLabRef(e.target.value)}
                        />
                        <select
                          className="w-full px-1 py-1.5 border border-slate-200 rounded text-[11px] bg-white text-slate-900 font-semibold"
                          value={tempLabStatus}
                          onChange={(e) => setTempLabStatus(e.target.value as any)}
                        >
                          <option value="Normal">{language === 'zh' ? '正常 / Normal' : 'Normal'}</option>
                          <option value="Abnormal">{language === 'zh' ? '異常 / Abnormal' : 'Abnormal'}</option>
                          <option value="Pending">{language === 'zh' ? '待處理 / Pending' : 'Pending'}</option>
                        </select>
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setShowAddLabItem(false);
                            setTempLabName('');
                            setTempLabValue('');
                            setTempLabUnits('');
                            setTempLabRef('');
                          }}
                          className="px-2.5 py-1 text-[10px] bg-white text-slate-600 border border-slate-200 rounded hover:bg-slate-50 font-bold cursor-pointer"
                        >
                          {language === 'zh' ? '取消' : 'Cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={handleAddNewLabItem}
                          className="px-3 py-1 text-[10px] bg-clinical-blue hover:bg-clinical-blue-hover text-white rounded font-bold cursor-pointer"
                        >
                          {language === 'zh' ? '儲存項目' : 'Save'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Edit Form */}
                  {editingLabItemIdx !== null && (
                    <div className="p-2.5 bg-indigo-50 border border-indigo-200 rounded-lg space-y-2 font-sans mb-2">
                      <div className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider mb-1">
                        {language === 'zh' ? '編輯檢驗項目' : 'Edit Lab Parameter'}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          placeholder={language === 'zh' ? '項目名稱' : 'Name'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs bg-white text-slate-900 font-semibold"
                          value={tempLabName}
                          onChange={(e) => setTempLabName(e.target.value)}
                        />
                        <input
                          type="text"
                          required
                          placeholder={language === 'zh' ? '結果數值' : 'Value'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-xs bg-white text-slate-900 font-semibold"
                          value={tempLabValue}
                          onChange={(e) => setTempLabValue(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <input
                          type="text"
                          placeholder={language === 'zh' ? '單位' : 'Units'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-[11px] bg-white text-slate-900"
                          value={tempLabUnits}
                          onChange={(e) => setTempLabUnits(e.target.value)}
                        />
                        <input
                          type="text"
                          placeholder={language === 'zh' ? '參考區間' : 'Ref Range'}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded text-[11px] bg-white text-slate-900"
                          value={tempLabRef}
                          onChange={(e) => setTempLabRef(e.target.value)}
                        />
                        <select
                          className="w-full px-1 py-1.5 border border-slate-200 rounded text-[11px] bg-white text-slate-900 font-semibold"
                          value={tempLabStatus}
                          onChange={(e) => setTempLabStatus(e.target.value as any)}
                        >
                          <option value="Normal">{language === 'zh' ? '正常 / Normal' : 'Normal'}</option>
                          <option value="Abnormal">{language === 'zh' ? '異常 / Abnormal' : 'Abnormal'}</option>
                          <option value="Pending">{language === 'zh' ? '待處理 / Pending' : 'Pending'}</option>
                        </select>
                      </div>
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingLabItemIdx(null)}
                          className="px-2.5 py-1 text-[10px] bg-white text-slate-600 border border-slate-200 rounded hover:bg-slate-50 font-bold cursor-pointer"
                        >
                          {language === 'zh' ? '取消' : 'Cancel'}
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveEditedLabItem}
                          className="px-3 py-1 text-[10px] bg-indigo-600 hover:bg-indigo-750 text-white rounded font-bold cursor-pointer"
                        >
                          {language === 'zh' ? '更新項目' : 'Update'}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1 max-h-44 overflow-y-auto custom-scrollbar pr-1">
                    {parsedResult.labs && parsedResult.labs.length > 0 ? (
                      parsedResult.labs.map((lab: any, i: number) => (
                        <div key={i} className="flex justify-between items-center py-1 border-b border-slate-50 last:border-0 group">
                          <div className="flex items-center gap-1">
                            <span className="text-slate-700 font-semibold">{lab.testName}</span>
                            <span className="text-[10px] text-slate-400">({lab.refRange || 'Normal'})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`font-mono font-bold ${lab.status === 'Abnormal' ? 'text-clinical-red' : 'text-slate-600'}`}>
                              {lab.resultValue} {lab.units !== 'N/A' ? lab.units : ''} ({translateClinical(lab.status, language)})
                            </span>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => startEditLabItem(i, lab)}
                                className="text-slate-400 hover:text-indigo-600 p-0.5 rounded hover:bg-slate-100 transition-all cursor-pointer"
                                title={language === 'zh' ? '編輯此項目' : 'Edit item'}
                              >
                                <Edit className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteLabItem(i)}
                                className="text-slate-400 hover:text-clinical-red p-0.5 rounded hover:bg-slate-100 transition-all cursor-pointer"
                                title={language === 'zh' ? '刪除此項目' : 'Delete item'}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 italic">No lab indicators identified.</p>
                    )}
                  </div>
                </div>

                {/* Panel 3: Medication plan orders */}
                <div className="bg-white border border-slate-150 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center gap-1.5 text-slate-900 border-b border-slate-50 pb-1.5">
                    <Layers className="w-4 h-4 text-teal-500" />
                    <span className="font-bold text-xs">{language === 'zh' ? '藥物處方與治療計畫' : 'Treatment & Medication Orders'}</span>
                  </div>
                  <div className="space-y-1.5 xl:max-h-24 overflow-y-auto custom-scrollbar">
                    {parsedResult.treatment?.medications && parsedResult.treatment.medications.length > 0 ? (
                      parsedResult.treatment.medications.map((med: any, i: number) => (
                        <div key={i} className="py-0.5">
                          <span className="text-slate-800 font-bold">💊 {med.name} ({med.dosage})</span>
                          <span className="text-slate-400 text-[10px] ml-1.5">[{med.frequency} - {med.note || 'None'}]</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 italic">No medication plan recorded.</p>
                    )}
                  </div>
                </div>

                {/* Panel 4: Anatomical landmarks pinpoint */}
                <div className="bg-white border border-slate-150 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center gap-1.5 text-slate-900 border-b border-slate-50 pb-1.5">
                    <Building2 className="w-4 h-4 text-purple-500" />
                    <span className="font-bold text-xs">{language === 'zh' ? '同步寫置視覺化定位' : 'Synchronized Visual Localization'}</span>
                  </div>
                  <div className="space-y-1.5 xl:max-h-24 overflow-y-auto custom-scrollbar">
                    {parsedResult.anatomyAnnotations && parsedResult.anatomyAnnotations.length > 0 ? (
                      parsedResult.anatomyAnnotations.map((ann: any, i: number) => (
                        <div key={i} className="flex justify-between items-center border-b border-slate-50 last:border-0 pb-1">
                          <div>
                            <span className="text-slate-800 font-bold">📍 {ann.name}</span>
                            <span className="text-[10px] text-slate-400 block">{ann.description}</span>
                          </div>
                          <span className="text-[9px] text-indigo-700 bg-indigo-50 border border-indigo-100 rounded px-1 font-mono">
                            {ann.left}, {ann.top}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-slate-400 italic">No localization pins parsed.</p>
                    )}
                  </div>
                </div>

              </div>
              <p className="text-[10px] text-slate-400 font-semibold bg-white p-2 border border-slate-150 rounded-md">
                💡 <strong className="text-slate-600 font-bold">{language === 'zh' ? '同步機制運作良好：' : 'Sync Active:'}</strong>
                {language === 'zh' 
                  ? '本預覽在您點擊上方的「儲存病歷檔案」後，即會整合寫入系統各個記錄面板中。' 
                  : 'This structured preview will be processed and integrated into corresponding clinical panels (History, Labs, Meds, and Anatomy canvas) on saving patient.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  )}

      {/* Batch Import View Block */}
      {activeMode === 'batch' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden p-6 space-y-6 animate-fade-in text-xs">
            <div className="flex items-center gap-3 border-b border-gray-100 pb-4">
              <Sparkles className="w-6 h-6 text-indigo-500 animate-pulse" />
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {language === 'zh' ? '批次多重患者匯入工作坊' : 'Batch Multi-Patient Import Workshop'}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  {language === 'zh' 
                    ? '上傳 Excel (.xlsx) / CSV 試算表，或透過 Gemini AI 圖面辨識患者清單以自動完成批次匯入' 
                    : 'Upload an Excel (.xlsx) / CSV, or run intelligent Gemini analysis on screenshots to batch register rows.'}
                </p>
              </div>
            </div>

            {error && (
              <div className="bg-clinical-red-container text-clinical-red p-3.5 text-xs font-semibold rounded-xl border border-clinical-red/20 flex items-center gap-2">
                <span className="w-2 h-2 bg-clinical-red rounded-full animate-ping" />
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-2">
              {/* Card 1: Excel Import */}
              <div className="border-2 border-dashed border-gray-205 hover:border-emerald-500 rounded-2xl p-6 transition-all bg-slate-50 relative flex flex-col items-center justify-center text-center group cursor-pointer min-h-[160px]">
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleExcelUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                />
                <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center border border-emerald-100 mb-4 group-hover:scale-110 transition-transform">
                  <FileSpreadsheet className="w-6 h-6 text-emerald-600" />
                </div>
                <h3 className="font-bold text-sm text-gray-900 mb-1">
                  {language === 'zh' ? '試算表匯入 (.xlsx / .xls / .csv)' : 'Spreadsheet Import'}
                </h3>
                <p className="text-xs text-slate-400 max-w-xs leading-normal">
                  {language === 'zh' 
                    ? '拖曳或選取包含「姓名、年齡、性別、病歷號(MRN)、床位」之試算表檔案自動填入。' 
                    : 'Click or drop system files with columns: Name, Age, Gender, MRN, Bed.'}
                </p>
              </div>

              {/* Card 2: Image recognition (Gemini AI) */}
              <div className="border-2 border-dashed border-gray-205 hover:border-indigo-500 rounded-2xl p-6 transition-all bg-slate-50 relative flex flex-col items-center justify-center text-center group cursor-pointer min-h-[160px]">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={batchParsing}
                  className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
                />
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center border border-indigo-100 mb-4 group-hover:scale-110 transition-transform">
                  <Sparkles className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="font-bold text-sm text-gray-900 mb-1">
                  {language === 'zh' ? 'Gemini AI 圖片自動辨識' : 'Gemini AI Image Auto-Recognition'}
                </h3>
                <p className="text-xs text-slate-400 max-w-xs leading-normal">
                  {language === 'zh' 
                    ? '選取含有患者列表的螢幕截圖、紙本清單相片。Gemini 將會自適應辨識表層項目並匯出。' 
                    : 'Upload medical roster screenshot or whiteboard grids with list items.'}
                </p>
              </div>
            </div>

            {/* Loading skeleton */}
            {batchParsing && (
              <div className="bg-slate-900 text-white rounded-xl p-6 space-y-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-5 h-5 text-indigo-400 animate-spin" />
                  <div>
                    <span className="font-bold text-sm">{language === 'zh' ? 'Gemini AI 正在解析圖片資訊...' : 'Gemini API analyzing roster image...'}</span>
                    <p className="text-[10px] text-slate-400 mt-0.5">{language === 'zh' ? '正在轉譯視覺表單之臨床實體...' : 'Converting visual table items'}</p>
                  </div>
                </div>
                <div className="h-2 bg-slate-800 rounded-full w-full"></div>
                <div className="h-2 bg-slate-800 rounded-full w-4/5"></div>
              </div>
            )}

            {/* Uploaded and preview lists */}
            {uploadMode && !batchParsing && (
              <div className="space-y-4 pt-2">
                <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-sans">
                    <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse inline-block" />
                    {uploadMode === 'excel' 
                      ? (language === 'zh' ? `已辨識 Excel 內容：共 ${excelPreviewRows.length} 位患者` : `Parsed Excel: ${excelPreviewRows.length} Patients`)
                      : (language === 'zh' ? `AI 辨識圖片結果：共 ${aiImportedRows.length} 位患者 (檔案：${uploadingImageName})` : `Gemini Identified: ${aiImportedRows.length} Patients (${uploadingImageName})`)
                    }
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setExcelPreviewRows([]);
                      setAiImportedRows([]);
                      setUploadMode(null);
                    }}
                    className="text-xs font-bold text-red-500 hover:text-red-700 underline"
                  >
                    {language === 'zh' ? '清除重設' : 'Reset'}
                  </button>
                </div>

                {/* Table representation of extracted rows */}
                <div className="border border-slate-150 rounded-xl overflow-hidden shadow-inner max-h-96 overflow-y-auto custom-scrollbar bg-white">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-150 font-bold text-slate-700">
                        <th className="p-3">{language === 'zh' ? '姓名' : 'Name'}</th>
                        <th className="p-3">{language === 'zh' ? '年齡 / 性別' : 'Age/Sex'}</th>
                        <th className="p-3">{language === 'zh' ? '病歷號 (MRN)' : 'MRN'}</th>
                        <th className="p-3">{language === 'zh' ? '床位' : 'Bed'}</th>
                        <th className="p-3">{language === 'zh' ? '狀態' : 'Status'}</th>
                        <th className="p-3">{language === 'zh' ? '預計診斷條件' : 'Condition'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {(uploadMode === 'excel' ? excelPreviewRows : aiImportedRows).map((pat, idx) => (
                        <tr key={idx} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 font-bold text-slate-900">{pat.fullName}</td>
                          <td className="p-3 font-medium">
                            {pat.age} 歲 /{' '}
                            <span className="text-slate-500 pr-1">
                              {pat.biologicalSex === 'Male' 
                                ? (language === 'zh' ? '男' : 'M') 
                                : pat.biologicalSex === 'Female' 
                                ? (language === 'zh' ? '女' : 'F') 
                                : (language === 'zh' ? '其他' : 'O')}
                            </span>
                          </td>
                          <td className="p-3 font-mono text-xs font-bold">{pat.mrn}</td>
                          <td className="p-3 font-semibold text-slate-600">{pat.bedNumber}</td>
                          <td className="p-3">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                              pat.status === 'Critical' 
                                ? 'bg-red-50 text-red-600 font-extrabold border border-red-100' 
                                : pat.status === 'Pending' 
                                ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                                : 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            }`}>
                              {pat.status === 'Critical' 
                                ? (language === 'zh' ? '危急' : 'Critical') 
                                : pat.status === 'Pending' 
                                ? (language === 'zh' ? '待檢' : 'Pending') 
                                : (language === 'zh' ? '穩定' : 'Stable')}
                            </span>
                          </td>
                          <td className="p-3 font-medium max-w-[200px] truncate">{pat.currentCondition}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Confirm import option */}
                <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onCancel}
                    className="px-5 py-2.5 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    {language === 'zh' ? '取消' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleBatchImportSave}
                    className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-750 text-white rounded-lg text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? (
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 animate-spin" />
                        {language === 'zh' ? '正在匯入中...' : 'Registering Patients...'}
                      </span>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        <span>
                          {language === 'zh' 
                            ? `確認匯入 ${uploadMode === 'excel' ? excelPreviewRows.length : aiImportedRows.length} 位患者至照護名冊` 
                            : `Acknowledge & Save ${uploadMode === 'excel' ? excelPreviewRows.length : aiImportedRows.length} Patients`
                          }
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-clinical-blue-fixed/15 rounded-2xl p-4 border border-clinical-blue/10 flex gap-3 items-center">
        <HeartHandshake className="w-6 h-6 text-clinical-blue flex-shrink-0" />
        <p className="text-xs text-clinical-blue font-medium leading-relaxed">
          <strong>
            {language === 'zh'
              ? '醫療機構安全照護合規：'
              : 'Institutional Care Compliance:'}
          </strong>{' '}
          {language === 'zh'
            ? '在此工作站處理的所有入院登記細節均符合醫院嚴格的防護合規指引。系統自動進行最高級別的權限稽核與主資料安全傳輸安全控制。'
            : 'All admissions details processed on this station log are secured inline with hospital guidelines. High key audits tracking credentials automatically monitor demographics entries.'}
        </p>
      </div>
    </div>
  );
}
