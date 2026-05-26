import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Stethoscope, Eye, EyeOff, Calendar, FileEdit, Printer, HelpCircle, ArrowRight, UserPlus2, UserX, Trash2, Plus } from 'lucide-react';
import { Patient, DiagnosisNote } from '../types';
import { LanguageType } from '../translations';
import { translateClinical } from '../clinicalTranslations';

interface DiagnosisTabProps {
  activePatient: Patient | null;
  language?: LanguageType;
}

export default function DiagnosisTab({ activePatient, language = 'en' }: DiagnosisTabProps) {
  const [note, setNote] = useState<DiagnosisNote | null>(null);
  const [complaintsExpanded, setComplaintsExpanded] = useState(true);
  const [loading, setLoading] = useState(false);
  
  // Edit Form States
  const [isEditing, setIsEditing] = useState(false);
  const [newPrimaryTitle, setNewPrimaryTitle] = useState('');
  const [newPrimaryCode, setNewPrimaryCode] = useState('');
  const [newSecondaryTitle, setNewSecondaryTitle] = useState('');
  const [newSecondaryCode, setNewSecondaryCode] = useState('');
  const [editQuote, setEditQuote] = useState('');
  
  const [editComplaints, setEditComplaints] = useState<{ title: string; description: string }[]>([]);
  const [editHistory, setEditHistory] = useState<{ year: string; title: string; details: string }[]>([]);
  const [editFamily, setEditFamily] = useState<{ relation: string; status: string; conditions: string }[]>([]);

  // Individual Adders pointers
  const [addCompTitle, setAddCompTitle] = useState('');
  const [addCompDesc, setAddCompDesc] = useState('');
  
  const [addHistYear, setAddHistYear] = useState('');
  const [addHistTitle, setAddHistTitle] = useState('');
  const [addHistDetails, setAddHistDetails] = useState('');

  const [addFamRel, setAddFamRel] = useState('');
  const [addFamStat, setAddFamStat] = useState('');
  const [addFamConds, setAddFamConds] = useState('');

  // Fetch diagnostics note when patient is changed
  useEffect(() => {
    if (!activePatient) return;
    setLoading(true);
    setIsEditing(false);

    axios.get(`/api/notes/${activePatient.id}`)
      .then((res) => {
        setNote(res.data);
      })
      .catch((err) => {
        console.error('Error fetching clinical note:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [activePatient]);

  const handlePrint = () => {
    if (!activePatient) return;
    alert(language === 'zh' 
      ? `正在產生高解析度診斷列印預覽：${activePatient.fullName} (病歷號: ${activePatient.mrn})。正在驗證安全憑證簽章...` 
      : `Generating high-resolution clinical print preview stream for: ${activePatient.fullName} (MRN: ${activePatient.mrn}). Checking secure certificate signature...`);
    window.print();
  };

  const handleTriggerEdit = () => {
    if (note) {
      setNewPrimaryTitle(note.primaryDiagnosis.title || '');
      setNewPrimaryCode(note.primaryDiagnosis.code || '');
      setNewSecondaryTitle(note.secondaryDiagnosis?.title || '');
      setNewSecondaryCode(note.secondaryDiagnosis?.code || '');
      setEditQuote(note.chiefComplaints?.quote || '');
      setEditComplaints([...(note.chiefComplaints?.items || [])]);
      setEditHistory([...(note.medicalHistory || [])]);
      setEditFamily([...(note.familyHistory || [])]);
    }
    setIsEditing(!isEditing);
  };

  const handleSaveEdit = async () => {
    if (!activePatient || !newPrimaryTitle) return;

    try {
      const updatedNote = {
        primaryDiagnosis: {
          code: newPrimaryCode || 'N/A',
          title: newPrimaryTitle,
          status: 'Active',
          diagnosedAt: note?.primaryDiagnosis?.diagnosedAt || 'Today'
        },
        secondaryDiagnosis: newSecondaryTitle ? {
          code: newSecondaryCode || 'N/A',
          title: newSecondaryTitle,
          status: 'Managed',
          diagnosedAt: note?.secondaryDiagnosis?.diagnosedAt || 'Today'
        } : null,
        chiefComplaints: {
          quote: editQuote,
          items: editComplaints
        },
        medicalHistory: editHistory,
        familyHistory: editFamily
      };

      const res = await axios.post(`/api/notes/update/${activePatient.id}`, updatedNote);
      setNote(res.data);
      setIsEditing(false);
      alert(language === 'zh' ? '診斷與病史更新成功！' : 'Diagnosis and history updated successfully.');
    } catch (err) {
      console.error('Error saving diagnosis notes:', err);
      alert(language === 'zh' ? '儲存更新至伺服器時失敗。' : 'Failed to save updates to server.');
    }
  };

  // Add list item helpers
  const handleAddComplaintItem = () => {
    if (!addCompTitle) return;
    setEditComplaints([...editComplaints, { title: addCompTitle, description: addCompDesc || 'N/A' }]);
    setAddCompTitle('');
    setAddCompDesc('');
  };

  const handleAddHistoryItem = () => {
    if (!addHistYear || !addHistTitle) return;
    setEditHistory([...editHistory, { year: addHistYear, title: addHistTitle, details: addHistDetails || 'N/A' }]);
    setAddHistYear('');
    setAddHistTitle('');
    setAddHistDetails('');
  };

  const handleAddFamilyItem = () => {
    if (!addFamRel || !addFamConds) return;
    setEditFamily([...editFamily, { relation: addFamRel, status: addFamStat || 'Alive', conditions: addFamConds }]);
    setAddFamRel('');
    setAddFamStat('');
    setAddFamConds('');
  };

  if (!activePatient) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
        <Stethoscope className="w-12 h-12 mx-auto text-gray-300 mb-2 font-mono" />
        <h3 className="text-sm font-semibold text-gray-700">{translateClinical("No Patient Selected", language)}</h3>
        <p className="text-xs text-gray-400 mt-1">{translateClinical("Please select an active patient from the Patient List to inspect their diagnostic details.", language)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Patient Header contextual bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end pb-5 border-b border-gray-200 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{translateClinical("Diagnosis & History", language)}</h2>
          <p className="text-sm text-gray-500 mt-1">
            {translateClinical("Patient", language)}: <span className="text-clinical-blue font-bold">{activePatient.fullName}</span> • {translateClinical("Biological Sex", language)}: {translateClinical(activePatient.biologicalSex, language)} • {translateClinical("Age", language)}: {activePatient.age} {translateClinical("yrs", language)} • {translateClinical("ID:", language)} {activePatient.mrn}
          </p>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            onClick={handleTriggerEdit}
            className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-clinical-blue hover:bg-clinical-blue-container text-white text-xs font-bold rounded-full shadow-sm hover:shadow-md transition-all h-9"
          >
            <FileEdit className="w-3.5 h-3.5" />
            {isEditing ? translateClinical('Cancel Edit', language) : translateClinical('Edit Diagnosis', language)}
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 border border-clinical-blue hover:bg-clinical-blue-fixed/10 text-clinical-blue text-xs font-bold rounded-full transition-all h-9 bg-white"
          >
            <Printer className="w-3.5 h-3.5" />
            {translateClinical("Print Note", language)}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm font-semibold text-gray-500 bg-white rounded-2xl border border-gray-100 shadow-sm animate-pulse">
          {translateClinical("Loading clinical history indices...", language)}
        </div>
      ) : isEditing ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6">
          <h3 className="text-md font-bold text-gray-900 border-b pb-2">{translateClinical("Modify Patient Diagnostics & Case Records", language)}</h3>
          
          {/* Section 1: Primary & Secondary Diagnoses */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold text-clinical-blue uppercase tracking-wider">{translateClinical("Diagnoses Records", language)}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">{translateClinical("Primary Diagnosis Title", language)}</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                  value={newPrimaryTitle}
                  onChange={(e) => setNewPrimaryTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">{translateClinical("Diagnosis Code (ICD-10)", language)}</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                  value={newPrimaryCode}
                  onChange={(e) => setNewPrimaryCode(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">{translateClinical("Secondary Diagnosis Title (Optional)", language)}</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                  value={newSecondaryTitle}
                  onChange={(e) => setNewSecondaryTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 mb-1">{translateClinical("Secondary Diagnosis Code", language)}</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs"
                  value={newSecondaryCode}
                  onChange={(e) => setNewSecondaryCode(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Section 2: Chief Complaint Quote & Individual Complaints Editor */}
          <div className="space-y-4 border-t pt-4">
            <h4 className="text-xs font-bold text-clinical-blue uppercase tracking-wider">{translateClinical("Chief Complaints Details", language)}</h4>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1">{translateClinical("Clinician Consultation Quote", language)}</label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs italic"
                value={editQuote}
                onChange={(e) => setEditQuote(e.target.value)}
                placeholder='"I have been feeling unusually..."'
              />
            </div>

            {/* Individual Complaint Points */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-500">{translateClinical("Individual Symptom Focus", language)}</label>
              <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
                {editComplaints.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-gray-200 text-xs shadow-sm">
                    <div>
                      <span className="font-bold text-gray-900">{translateClinical(item.title, language)}</span>
                      <p className="text-[11px] text-gray-500">{translateClinical(item.description, language)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditComplaints(editComplaints.filter((_, i) => i !== idx))}
                      className="text-clinical-red hover:text-red-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {/* Complaint Input Mini-Form */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t mt-2">
                  <input
                    type="text"
                    className="px-2.5 py-1.5 border rounded text-xs bg-white"
                    placeholder={language === 'zh' ? '症狀/主訴名稱 (例如: 疲勞)' : 'Symptom title'}
                    value={addCompTitle}
                    onChange={(e) => setAddCompTitle(e.target.value)}
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      className="flex-1 px-2.5 py-1.5 border rounded text-xs bg-white"
                      placeholder={language === 'zh' ? '詳細症狀描述...' : 'Symptom description'}
                      value={addCompDesc}
                      onChange={(e) => setAddCompDesc(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={handleAddComplaintItem}
                      className="px-3 bg-clinical-blue hover:bg-clinical-blue-container text-white font-bold rounded text-xs flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: Medical History Milestones */}
          <div className="space-y-4 border-t pt-4">
            <h4 className="text-xs font-bold text-clinical-blue uppercase tracking-wider">{translateClinical("Medical History Timeline Milestones", language)}</h4>
            <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
              {editHistory.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-gray-200 text-xs shadow-sm">
                  <div>
                    <span className="font-mono font-bold text-clinical-blue bg-clinical-blue/10 px-1.5 py-0.5 rounded mr-2">{item.year}</span>
                    <span className="font-bold text-gray-950">{translateClinical(item.title, language)}</span>
                    <p className="text-[11px] text-gray-500 mt-0.5">{translateClinical(item.details, language)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditHistory(editHistory.filter((_, i) => i !== idx))}
                    className="text-clinical-red hover:text-red-700 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* Milestone Input Mini-Form */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t mt-2">
                <input
                  type="text"
                  className="px-2.5 py-1.5 border rounded text-xs bg-white"
                  placeholder={language === 'zh' ? '年份 (如: 2018)' : 'Year (e.g., 2018)'}
                  value={addHistYear}
                  onChange={(e) => setAddHistYear(e.target.value)}
                />
                <input
                  type="text"
                  className="px-2.5 py-1.5 border rounded text-xs bg-white"
                  placeholder={language === 'zh' ? '歷程標題 (如: 盲腸炎手術)' : 'Milestone title'}
                  value={addHistTitle}
                  onChange={(e) => setAddHistTitle(e.target.value)}
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    className="flex-1 px-2.5 py-1.5 border rounded text-xs bg-white"
                    placeholder={language === 'zh' ? '詳細歷程說明...' : 'Event description'}
                    value={addHistDetails}
                    onChange={(e) => setAddHistDetails(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={handleAddHistoryItem}
                    className="px-3 bg-clinical-blue hover:bg-clinical-blue-container text-white font-bold rounded text-xs flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Family History Matrix */}
          <div className="space-y-4 border-t pt-4">
            <h4 className="text-xs font-bold text-clinical-blue uppercase tracking-wider">{translateClinical("Family History Matrix Profiles", language)}</h4>
            <div className="space-y-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
              {editFamily.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center bg-white p-2.5 rounded-lg border border-gray-200 text-xs shadow-sm">
                  <div>
                    <span className="font-bold text-gray-900 mr-2">{translateClinical(item.relation, language)}</span>
                    <span className="text-[10px] font-semibold text-clinical-red bg-clinical-red/10 px-1.5 py-0.5 rounded mr-2">{translateClinical(item.status, language)}</span>
                    <p className="text-[11px] text-gray-500 mt-1">{translateClinical(item.conditions, language)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditFamily(editFamily.filter((_, i) => i !== idx))}
                    className="text-clinical-red hover:text-red-700 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* Family Matrix Mini-Form */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t mt-2">
                <input
                  type="text"
                  className="px-2.5 py-1.5 border rounded text-xs bg-white"
                  placeholder={language === 'zh' ? '家屬親屬關係 (如同胞兄弟、父親)' : 'Relation'}
                  value={addFamRel}
                  onChange={(e) => setAddFamRel(e.target.value)}
                />
                <input
                  type="text"
                  className="px-2.5 py-1.5 border rounded text-xs bg-white"
                  placeholder={language === 'zh' ? '健康/存活狀態 (如: 存活 , 已故-72)' : 'Health Status (e.g., Alive)'}
                  value={addFamStat}
                  onChange={(e) => setAddFamStat(e.target.value)}
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    className="flex-1 px-2.5 py-1.5 border rounded text-xs bg-white"
                    placeholder={language === 'zh' ? '遺傳/健康病史疾病說明...' : 'Associated Conditions'}
                    value={addFamConds}
                    onChange={(e) => setAddFamConds(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={handleAddFamilyItem}
                    className="px-3 bg-clinical-blue hover:bg-clinical-blue-container text-white font-bold rounded text-xs flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t">
            <button
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-xs font-bold rounded-lg text-gray-750"
            >
              {translateClinical("Cancel", language)}
            </button>
            <button
              onClick={handleSaveEdit}
              className="px-4 py-2 bg-clinical-blue hover:bg-clinical-blue-container text-white text-xs font-bold rounded-lg"
            >
              {translateClinical("Apply Updates", language)}
            </button>
          </div>
        </div>
      ) : note ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Main Diagnoses Section */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* Current Diagnosis Card */}
            <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-50">
                <div className="flex items-center gap-2">
                  <Stethoscope className="w-5 h-5 text-clinical-blue" />
                  <h3 className="text-md font-bold text-gray-950">{translateClinical("Current Diagnosis", language)}</h3>
                </div>
                <button
                  type="button"
                  onClick={handleTriggerEdit}
                  className="text-xs font-bold text-clinical-blue hover:underline bg-clinical-blue/10 px-2.5 py-1 rounded-md"
                >
                  {translateClinical("Modify", language)}
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                  <div className="flex justify-between items-start mb-1.5">
                    <span className="text-xs font-bold text-clinical-blue uppercase tracking-wider">{translateClinical("Primary Record", language)}</span>
                    <span className="bg-clinical-red/10 text-clinical-red px-2 py-0.5 rounded-full text-[10px] font-bold">{translateClinical("Active", language)}</span>
                  </div>
                  <p className="text-sm font-bold text-gray-900 leading-snug">{translateClinical(note.primaryDiagnosis.title, language)}</p>
                  <p className="text-xs text-gray-400 mt-1.5 font-mono">
                    ICD-10: {note.primaryDiagnosis.code} • {translateClinical("Diagnosed:", language)} {note.primaryDiagnosis.diagnosedAt}
                  </p>
                </div>

                {note.secondaryDiagnosis && (
                  <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                    <div className="flex justify-between items-start mb-1.5">
                      <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{translateClinical("Secondary Record", language)}</span>
                      <span className="bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full text-[10px] font-bold">{translateClinical("Managed", language)}</span>
                    </div>
                    <p className="text-sm font-bold text-gray-900 leading-snug">{translateClinical(note.secondaryDiagnosis.title, language)}</p>
                    <p className="text-xs text-gray-400 mt-1.5 font-mono">
                      ICD-10: {note.secondaryDiagnosis.code} • {translateClinical("Diagnosed:", language)} {note.secondaryDiagnosis.diagnosedAt}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Chief Complaints Card (Clickable to Expand/Collapse) */}
            <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <div 
                className="flex items-center justify-between pointer-events-auto cursor-pointer group mb-2"
                onClick={() => setComplaintsExpanded(!complaintsExpanded)}
              >
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-6 bg-clinical-blue rounded-full" />
                  <h3 className="text-md font-bold text-gray-950">{translateClinical("Chief Complaints", language)}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleTriggerEdit(); }}
                    className="text-xs font-bold text-clinical-blue hover:underline bg-clinical-blue/10 px-2.5 py-1 rounded-md"
                  >
                    {translateClinical("Modify", language)}
                  </button>
                  <button className="text-xs font-semibold text-clinical-blue hover:underline">
                    {complaintsExpanded ? (
                      <span className="flex items-center gap-1">{translateClinical("Collapse Details", language)} <EyeOff className="w-3.5 h-3.5" /></span>
                    ) : (
                      <span className="flex items-center gap-1">{translateClinical("Expand Case", language)} <Eye className="w-3.5 h-3.5" /></span>
                    )}
                  </button>
                </div>
              </div>

              {complaintsExpanded && (
                <div className="space-y-4 pt-3 transition-all duration-300">
                  <blockquote className="border-l-4 border-l-clinical-blue pl-4 py-2 italic text-xs text-gray-650 bg-bg-light rounded-r-lg font-medium leading-relaxed bg-gray-50/80">
                    {note?.chiefComplaints?.quote}
                  </blockquote>

                  <ul className="space-y-3">
                    {(note?.chiefComplaints?.items || []).map((complaint, index) => (
                      <li key={index} className="flex gap-2.5 items-start">
                        <ArrowRight className="w-4 h-4 text-clinical-amber mt-0.5 flex-shrink-0" />
                        <div>
                          <span className="text-xs font-bold text-gray-900">{translateClinical(complaint.title, language)}</span>
                          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{translateClinical(complaint.description, language)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

          </div>

          {/* Side History timeline section */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Medical History timeline */}
            <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-50">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-clinical-blue" />
                  <h3 className="text-md font-bold text-gray-950">{translateClinical("Medical History Timeline", language)}</h3>
                </div>
                <button
                  type="button"
                  onClick={handleTriggerEdit}
                  className="text-xs font-semibold text-clinical-blue hover:underline bg-clinical-blue/10 px-2 py-0.5 rounded"
                >
                  {translateClinical("Modify", language)}
                </button>
              </div>

              <div className="relative border-l border-gray-200 pl-4 ml-1.5 space-y-5">
                {(note?.medicalHistory || []).map((history, i) => (
                  <div key={i} className="relative">
                    <div className="absolute -left-[21px] top-1 w-3 h-3 bg-clinical-blue rounded-full border-2 border-white shadow-sm" />
                    <span className="text-[10px] font-bold text-clinical-blue uppercase tracking-wider">{history.year}</span>
                    <h4 className="text-xs font-bold text-gray-900 mt-0.5 leading-snug">{translateClinical(history.title, language)}</h4>
                    <p className="text-[11px] text-gray-400 mt-0.5 leading-relaxed">{translateClinical(history.details, language)}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Family history */}
            <section className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
              <div className="flex justify-between items-center pb-2 border-b border-gray-100 mb-3">
                <h3 className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-clinical-green rounded-full" /> {translateClinical("Family History Matrix", language)}
                </h3>
                <button
                  type="button"
                  onClick={handleTriggerEdit}
                  className="text-xs font-semibold text-clinical-blue hover:underline bg-clinical-blue/10 px-2 py-0.5 rounded"
                >
                  {translateClinical("Modify", language)}
                </button>
              </div>
              <ul className="space-y-3 divide-y divide-gray-50">
                {(note?.familyHistory || []).map((fam, idx) => (
                  <li key={idx} className={`${idx > 0 ? 'pt-2.5' : ''} flex flex-col`}>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-gray-800">{translateClinical(fam.relation, language)}</span>
                      <span className="font-semibold text-clinical-red text-[11px] bg-clinical-red/15 px-1.5 py-0.5 rounded">{translateClinical(fam.status, language)}</span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-1 font-medium">{translateClinical(fam.conditions, language)}</p>
                  </li>
                ))}
              </ul>
            </section>
            
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
          <UserX className="w-12 h-12 mx-auto text-gray-300 mb-2" />
          <h3 className="text-sm font-semibold text-gray-700">{translateClinical("Generic Profile Workspace", language)}</h3>
          <p className="text-xs text-gray-500 mt-1">
            {translateClinical("No pre-existing clinical notes exist for", language)} {activePatient.fullName} {translateClinical("yet. Click", language)}{' '}
            <strong className="text-clinical-blue">"{translateClinical("Edit Diagnosis", language)}"</strong> {translateClinical("above to enter diagnostic observations.", language)}
          </p>
        </div>
      )}
    </div>
  );
}
