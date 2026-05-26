import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Pill, CalendarDays, Plus, Clock, Info, ShieldCheck, X, Trash2 } from 'lucide-react';
import { Patient, Medication, Procedure } from '../types';
import { LanguageType } from '../translations';
import { translateClinical } from '../clinicalTranslations';

interface TreatmentPlanTabProps {
  activePatient: Patient | null;
  language?: LanguageType;
}

export default function TreatmentPlanTab({ activePatient, language = 'en' }: TreatmentPlanTabProps) {
  const [meds, setMeds] = useState<Medication[]>([]);
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Script / Add Medicine parameters
  const [showAddRx, setShowAddRx] = useState(false);
  const [newMedName, setNewMedName] = useState('');
  const [newMedDosage, setNewMedDosage] = useState('');
  const [newMedForm, setNewMedForm] = useState('Oral Tablet');
  const [newMedFreq, setNewMedFreq] = useState('1x Daily');
  const [newMedNote, setNewMedNote] = useState('');
  const [isShortTerm, setIsShortTerm] = useState(false);
  const [daysLeft, setDaysLeft] = useState('7');

  // Add Procedure parameters
  const [showAddProc, setShowAddProc] = useState(false);
  const [newProcTitle, setNewProcTitle] = useState('');
  const [newProcDate, setNewProcDate] = useState('');
  const [newProcDetails, setNewProcDetails] = useState('');

  // Editing parameters
  const [editingMed, setEditingMed] = useState<Medication | null>(null);
  const [editMedName, setEditMedName] = useState('');
  const [editMedDosage, setEditMedDosage] = useState('');
  const [editMedForm, setEditMedForm] = useState('Oral Tablet');
  const [editMedFreq, setEditMedFreq] = useState('1x Daily');
  const [editMedNote, setEditMedNote] = useState('');
  const [editMedStatus, setEditMedStatus] = useState<'Ongoing' | 'Short Term'>('Ongoing');
  const [editMedDaysLeft, setEditMedDaysLeft] = useState('7');

  const [editingProc, setEditingProc] = useState<Procedure | null>(null);
  const [editProcTitle, setEditProcTitle] = useState('');
  const [editProcDate, setEditProcDate] = useState('');
  const [editProcDetails, setEditProcDetails] = useState('');

  const loadTreatmentPlan = () => {
    if (!activePatient) return;
    setLoading(true);

    const medsPromise = axios.get(`/api/meds/${activePatient.id}`);
    const procsPromise = axios.get(`/api/procedures/${activePatient.id}`);

    Promise.all([medsPromise, procsPromise])
      .then(([medsRes, procsRes]) => {
        setMeds(Array.isArray(medsRes.data) ? medsRes.data : []);
        setProcedures(Array.isArray(procsRes.data) ? procsRes.data : []);
      })
      .catch((err) => {
        console.error('Error fetching treatment plans:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadTreatmentPlan();
  }, [activePatient]);

  // Submit fresh medicine prescription
  const handleAddMedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient || !newMedName || !newMedDosage) return;

    try {
      await axios.post('/api/meds', {
        patientId: activePatient.id,
        name: newMedName,
        dosage: newMedDosage,
        form: newMedForm,
        status: isShortTerm ? 'Short Term' : 'Ongoing',
        daysLeft: isShortTerm ? Number(daysLeft) : undefined,
        frequency: newMedFreq,
        note: newMedNote
      });

      setNewMedName('');
      setNewMedDosage('');
      setNewMedNote('');
      setShowAddRx(false);
      loadTreatmentPlan();
      alert(language === 'zh' ? `已成功開立 ${newMedName} 的處方。` : `Prescription for ${newMedName} entered successfully.`);
    } catch (err) {
      console.error('Error adding medical prescription:', err);
      alert(language === 'zh' ? '登記藥物處方時失敗。' : 'Failed to register medicine prescription.');
    }
  };

  // Submit fresh clinical procedure
  const handleAddProcSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient || !newProcTitle || !newProcDate) return;

    try {
      await axios.post('/api/procedures', {
        patientId: activePatient.id,
        title: newProcTitle,
        date: newProcDate,
        details: newProcDetails
      });

      setNewProcTitle('');
      setNewProcDate('');
      setNewProcDetails('');
      setShowAddProc(false);
      loadTreatmentPlan();
      alert(language === 'zh' ? `已成功排定臨床檢查/程序「${newProcTitle}」。` : `Scheduled procedure "${newProcTitle}" created successfully.`);
    } catch (err) {
      console.error('Error adding procedure:', err);
      alert(language === 'zh' ? '排定臨床程序時失敗。' : 'Failed to schedule clinical procedure.');
    }
  };

  // Save Edit Med Parameter
  const handleSaveMedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMed) return;

    try {
      await axios.put(`/api/meds/${editingMed.id}`, {
        name: editMedName,
        dosage: editMedDosage,
        form: editMedForm,
        frequency: editMedFreq,
        note: editMedNote,
        status: editMedStatus,
        daysLeft: editMedStatus === 'Short Term' ? Number(editMedDaysLeft) : null
      });

      setEditingMed(null);
      loadTreatmentPlan();
      alert(language === 'zh' ? '用藥處方更新成功！' : 'Prescription coordinates updated successfully.');
    } catch (err) {
      console.error('Error updating medication details:', err);
      alert(language === 'zh' ? '儲存處方更新失敗。' : 'Failed to save prescription updates.');
    }
  };

  // Delete Med Parameter
  const handleDeleteMed = async () => {
    if (!editingMed) return;
    if (!window.confirm(language === 'zh' ? '確認刪除此項處方藥物？' : 'Are you sure you want to stop and delete this prescription medicine?')) return;

    try {
      await axios.delete(`/api/meds/${editingMed.id}`);
      setEditingMed(null);
      loadTreatmentPlan();
      alert(language === 'zh' ? '用藥處方已成功刪除！' : 'Prescription script removed.');
    } catch (err) {
      console.error('Error deleting medication:', err);
      alert(language === 'zh' ? '刪除藥物處方失敗。' : 'Failed to delete medication script.');
    }
  };

  // Save Edit Procedure Parameter
  const handleSaveProcSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProc) return;

    try {
      await axios.put(`/api/procedures/${editingProc.id}`, {
        title: editProcTitle,
        date: editProcDate,
        details: editProcDetails
      });

      setEditingProc(null);
      loadTreatmentPlan();
      alert(language === 'zh' ? '照護計畫/療程流程更新成功！' : 'Procedure schedule updated successfully.');
    } catch (err) {
      console.error('Error updating procedure schedule:', err);
      alert(language === 'zh' ? '儲存程序更新失敗。' : 'Failed to save procedure updates.');
    }
  };

  // Delete Procedure Parameter
  const handleDeleteProc = async () => {
    if (!editingProc) return;
    if (!window.confirm(language === 'zh' ? '確認取消並刪除此項療程計畫？' : 'Are you sure you want to cancel and delete this scheduled procedure?')) return;

    try {
      await axios.delete(`/api/procedures/${editingProc.id}`);
      setEditingProc(null);
      loadTreatmentPlan();
      alert(language === 'zh' ? '療程計畫已成功取消！' : 'Procedure removed from timeline.');
    } catch (err) {
      console.error('Error deleting procedure:', err);
      alert(language === 'zh' ? '取消臨床程序失敗。' : 'Failed to cancel clinical procedure.');
    }
  };

  // Trigger Edit Medication Card clicked
  const handleStartEditMed = (med: Medication) => {
    setEditingMed(med);
    setEditMedName(med.name || '');
    setEditMedDosage(med.dosage || '');
    setEditMedForm(med.form || 'Oral Tablet');
    setEditMedFreq(med.frequency || '1x Daily');
    setEditMedNote(med.note || '');
    setEditMedStatus(med.status as any || 'Ongoing');
    setEditMedDaysLeft(String(med.daysLeft || '7'));
  };

  // Trigger Edit Procedure Timline clicked
  const handleStartEditProc = (proc: Procedure) => {
    setEditingProc(proc);
    setEditProcTitle(proc.title || '');
    setEditProcDate(proc.date || '');
    setEditProcDetails(proc.details || '');
  };

  if (!activePatient) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
        <Pill className="w-12 h-12 mx-auto text-gray-300 mb-2 font-mono" />
        <h3 className="text-sm font-semibold text-gray-700">{translateClinical("No Patient Selected", language)}</h3>
        <p className="text-xs text-gray-400 mt-1">{translateClinical("Please select a patient from Patient List tab to view treatment timelines.", language)}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      
      {/* Patient demographics context */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end pb-5 border-b border-gray-200 gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{translateClinical("Treatment Plan:", language)} {activePatient.fullName}</h2>
          <p className="text-sm text-gray-500 mt-1">
            {translateClinical("MRN-ID:", language)} <span className="font-mono text-xs font-extrabold">{activePatient.mrn}</span> • {translateClinical("Bed Allocation:", language)} {activePatient.bedNumber} • {translateClinical("Biological Sex:", language)} {translateClinical(activePatient.biologicalSex, language)}
          </p>
        </div>

        <div className="flex bg-green-50 border border-green-200 text-clinical-green gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold items-center select-none shadow-sm">
          <ShieldCheck className="w-4 h-4 text-clinical-green" />
          <span>{translateClinical("Active Care Standard", language)}</span>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-sm font-semibold text-gray-500 bg-white rounded-2xl border border-gray-100 shadow-sm animate-pulse w-full">
          {translateClinical("Querying active prescriptions ledger...", language)}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Ongoing Medications Column */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex-1 flex flex-col justify-between">
              
              <div>
                <div className="flex justify-between items-center pb-3 border-b border-gray-100 mb-4">
                  <h3 className="text-md font-bold text-gray-990 flex items-center gap-2">
                    <Pill className="w-5 h-5 text-clinical-blue" />
                    {translateClinical("Current Medications", language)}
                  </h3>
                  <button
                    onClick={() => setShowAddRx(true)}
                    className="text-xs font-bold text-clinical-blue hover:underline flex items-center gap-1 bg-clinical-blue-fixed/25 hover:bg-clinical-blue-fixed/50 px-3 py-1 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> {translateClinical("Prescribe Rx", language)}
                  </button>
                </div>

                {meds.length === 0 ? (
                  <div className="p-6 text-center text-xs font-semibold text-gray-400">
                    {translateClinical("No active medications recorded for", language)} {activePatient.fullName}.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {meds.map((med) => (
                      <div
                        key={med.id}
                        onClick={() => handleStartEditMed(med)}
                        className={`p-4 rounded-xl border border-gray-100 bg-white shadow-sm relative overflow-hidden transition-all hover:border-clinical-blue/20 hover:shadow-md cursor-pointer ${
                          med.status === 'Short Term' ? 'border-l-4 border-l-clinical-amber' : ''
                        }`}
                        title={translateClinical("Click to modify prescription details", language)}
                      >
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <h4 className="text-[15px] font-bold text-gray-900 leading-snug">{translateClinical(med.name, language)}</h4>
                            <p className="text-xs font-mono text-gray-500 font-semibold mt-1">
                              {med.dosage} • {translateClinical(med.form, language)}
                            </p>
                          </div>
                          
                          {med.status === 'Short Term' ? (
                            <span className="bg-clinical-amber-container text-clinical-amber px-2 py-0.5 rounded text-[10px] font-bold">
                              {med.daysLeft || 3} {translateClinical("Days Left", language)}
                            </span>
                          ) : (
                            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px] font-semibold">
                              {translateClinical("Ongoing", language)}
                            </span>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t border-gray-50 flex gap-4 text-xs font-semibold text-gray-500">
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4 text-gray-400" />
                            <span>{translateClinical(med.frequency, language)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Info className="w-4 h-4 text-gray-400" />
                            <span>{translateClinical(med.note, language)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Procedural timeline Column - Span 5 */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm flex-1">
              <div className="flex justify-between items-center pb-3 border-b border-gray-100 mb-5">
                <h3 className="text-md font-bold text-gray-990 flex items-center gap-2">
                  <CalendarDays className="w-5 h-5 text-clinical-blue" />
                  {translateClinical("Scheduled Procedures", language)}
                </h3>
                <button
                  onClick={() => setShowAddProc(true)}
                  className="text-xs font-bold text-clinical-blue hover:underline flex items-center gap-1 bg-clinical-blue-fixed/25 hover:bg-clinical-blue-fixed/50 px-3 py-1 rounded-lg cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> {translateClinical("Add Procedure", language)}
                </button>
              </div>

              {procedures.length === 0 ? (
                <div className="p-6 text-center text-xs font-semibold text-gray-400">
                  {translateClinical("No upcoming clinical procedures mapped.", language)}
                </div>
              ) : (
                <div className="relative pl-2 ml-1">
                  {/* Vertical timeline trunk */}
                  <div className="absolute left-[3px] top-1 bottom-1 w-0.5 bg-gray-200" />

                  <div className="space-y-6">
                    {procedures.map((proc, index) => (
                      <div key={proc.id} className="relative pl-6">
                        {/* Bullet */}
                        <div className={`absolute -left-[1.5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm ${
                          index === 0 ? 'bg-clinical-blue ring-4 ring-clinical-blue-fixed/30' : 'bg-gray-400'
                        }`} />
                        
                        <div className="text-[10px] font-bold text-clinical-blue uppercase tracking-wider mb-1 flex justify-between items-center pr-2">
                          <span>{proc.date}</span>
                          <span className="text-[9px] text-gray-400 bg-gray-50 hover:bg-gray-100 hover:text-clinical-blue px-2 py-0.5 rounded border border-gray-200 cursor-pointer scaleScale transition-all" onClick={() => handleStartEditProc(proc)}>
                            {translateClinical("Edit", language)}
                          </span>
                        </div>
                        
                        <div 
                          onClick={() => handleStartEditProc(proc)}
                          className={`rounded-xl p-3.5 border hover:border-clinical-blue/40 duration-200 transition-all cursor-pointer ${index === 0 ? 'bg-bg-light border-clinical-blue-fixed' : 'bg-white border-gray-100'} shadow-sm`}
                          title={translateClinical("Click to modify clinical procedure schedule", language)}
                        >
                          <h4 className="text-xs font-bold text-gray-900 leading-snug">{translateClinical(proc.title, language)}</h4>
                          <p className="text-[11px] text-gray-500 mt-1 leading-relaxed font-semibold">
                            {translateClinical(proc.details, language)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      )}

      {/* Prescription Add Modal dialog */}
      {showAddRx && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 text-xs font-semibold">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-md w-full shadow-lg relative animate-scaleUp">
            <button
              onClick={() => setShowAddRx(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-md font-bold text-gray-950 mb-4 pb-2 border-b border-gray-100 flex items-center gap-1.5">
              <Pill className="w-5 h-5 text-clinical-blue" /> {translateClinical("Prescribe Treatment Plan Medicine", language)}
            </h3>

            <form onSubmit={handleAddMedSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-500 mb-1">{translateClinical("Medicine Title", language)}</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Metformin HCL, Amoxicillin"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={newMedName}
                  onChange={(e) => setNewMedName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-500 mb-1">{translateClinical("Dosage Format", language)}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 500mg, 1 Tablet"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                    value={newMedDosage}
                    onChange={(e) => setNewMedDosage(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-gray-500 mb-1">{translateClinical("Administration Form", language)}</label>
                  <select
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                    value={newMedForm}
                    onChange={(e) => setNewMedForm(e.target.value)}
                  >
                    <option value="Oral Tablet">{translateClinical("Oral Tablet", language)}</option>
                    <option value="Capsule">{translateClinical("Capsule", language)}</option>
                    <option value="Liquid Suspension">{translateClinical("Liquid Suspension", language)}</option>
                    <option value="Inhalant">{translateClinical("Inhalant", language)}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-500 mb-1">{translateClinical("Intake Frequency", language)}</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2x Daily (AM/PM) / Before Bed"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={newMedFreq}
                  onChange={(e) => setNewMedFreq(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-gray-500 mb-1 font-medium">{translateClinical("Compliance Warnings / Notes", language)}</label>
                <input
                  type="text"
                  placeholder="e.g. With Cold Liquids / Avoid Screen Time"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={newMedNote}
                  onChange={(e) => setNewMedNote(e.target.value)}
                />
              </div>

              <div className="border border-gray-100 p-3 rounded-lg flex flex-col gap-2 bg-gray-50">
                <label className="flex items-center gap-2 cursor-pointer font-bold select-none text-gray-700">
                  <input
                    type="checkbox"
                    checked={isShortTerm}
                    onChange={(e) => setIsShortTerm(e.target.checked)}
                    className="rounded border-gray-300 text-clinical-blue focus:ring-clinical-blue"
                  />
                  <span>{translateClinical("Is Short Term Cycle?", language)}</span>
                </label>

                {isShortTerm && (
                  <div className="flex gap-2 items-center text-xs text-gray-650 animate-fadeIn">
                    <span>{translateClinical("Days Duration Count:", language)}</span>
                    <input
                      type="number"
                      min="1"
                      max="90"
                      className="w-20 px-2 py-1 border border-gray-200 rounded block bg-white"
                      value={daysLeft}
                      onChange={(e) => setDaysLeft(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddRx(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 whitespace-nowrap cursor-pointer"
                >
                  {translateClinical("Cancel", language)}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-clinical-blue hover:bg-clinical-blue shadow-sm text-white rounded-lg font-bold whitespace-nowrap cursor-pointer"
                >
                  {translateClinical("Submit Script Rx", language)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Scheduled Procedure Modal */}
      {showAddProc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 text-xs font-semibold">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-md w-full shadow-lg relative animate-scaleUp">
            <button
              onClick={() => setShowAddProc(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 animate-fadeIn"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-md font-bold text-gray-950 mb-4 pb-2 border-b border-gray-100 flex items-center gap-1.5">
              <CalendarDays className="w-5 h-5 text-clinical-blue" />
              {translateClinical("Schedule Diagnostics Procedure", language)}
            </h3>

            <form onSubmit={handleAddProcSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-500 mb-1">{translateClinical("Procedure Name", language)}</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Chest Radiograph PA, Echocardiogram"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={newProcTitle}
                  onChange={(e) => setNewProcTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-gray-500 mb-1">{translateClinical("Date / Timing", language)}</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Oct 25, 2023 / 10:00 AM"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={newProcDate}
                  onChange={(e) => setNewProcDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-gray-500 mb-1 font-medium">{translateClinical("Target Details / Directives", language)}</label>
                <textarea
                  rows={3}
                  placeholder="Evaluate for acute cardiopulmonary infiltrates..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                  value={newProcDetails}
                  onChange={(e) => setNewProcDetails(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowAddProc(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  {translateClinical("Cancel", language)}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-clinical-blue hover:bg-clinical-blue-container text-white font-bold rounded-lg cursor-pointer"
                >
                  {translateClinical("Schedule", language)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT/MODIFY Medication Modal */}
      {editingMed && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 text-xs font-semibold">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-md w-full shadow-lg relative animate-scaleUp">
            <button
              onClick={() => setEditingMed(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 animate-fadeIn"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-md font-bold text-gray-950 mb-4 pb-2 border-b border-gray-100 flex items-center gap-1.5">
              <Pill className="w-5 h-5 text-clinical-blue" /> {translateClinical("Modify Prescription Medicine", language)}
            </h3>

            <form onSubmit={handleSaveMedSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-500 mb-1">{translateClinical("Medicine Title", language)}</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={editMedName}
                  onChange={(e) => setEditMedName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-500 mb-1">{translateClinical("Dosage Format", language)}</label>
                  <input
                    type="text"
                    required
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                    value={editMedDosage}
                    onChange={(e) => setEditMedDosage(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-gray-500 mb-1">{translateClinical("Administration Form", language)}</label>
                  <select
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                    value={editMedForm}
                    onChange={(e) => setEditMedForm(e.target.value)}
                  >
                    <option value="Oral Tablet">{translateClinical("Oral Tablet", language)}</option>
                    <option value="Capsule">{translateClinical("Capsule", language)}</option>
                    <option value="Liquid Suspension">{translateClinical("Liquid Suspension", language)}</option>
                    <option value="Inhalant">{translateClinical("Inhalant", language)}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-500 mb-1">{translateClinical("Intake Frequency", language)}</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={editMedFreq}
                  onChange={(e) => setEditMedFreq(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-gray-500 mb-1 font-medium">{translateClinical("Warnings / Notes", language)}</label>
                <input
                  type="text"
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={editMedNote}
                  onChange={(e) => setEditMedNote(e.target.value)}
                />
              </div>

              <div className="border border-gray-100 p-3 rounded-lg flex flex-col gap-2 bg-gray-50">
                <label className="flex items-center gap-2 cursor-pointer font-bold select-none text-gray-700">
                  <input
                    type="checkbox"
                    checked={editMedStatus === 'Short Term'}
                    onChange={(e) => setEditMedStatus(e.target.checked ? 'Short Term' : 'Ongoing')}
                    className="rounded border-gray-300 text-clinical-blue focus:ring-clinical-blue"
                  />
                  <span>{translateClinical("Is Short Term Cycle?", language)}</span>
                </label>

                {editMedStatus === 'Short Term' && (
                  <div className="flex gap-2 items-center text-xs text-gray-650 animate-fadeIn">
                    <span>{translateClinical("Days Duration Count:", language)}</span>
                    <input
                      type="number"
                      min="1"
                      max="90"
                      className="w-20 px-2 py-1 border border-gray-200 rounded block bg-white"
                      value={editMedDaysLeft}
                      onChange={(e) => setEditMedDaysLeft(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleDeleteMed}
                  className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-clinical-red rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 animate-pulse" />
                  {translateClinical("Stop Prescription", language)}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingMed(null)}
                    className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    {translateClinical("Cancel", language)}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-clinical-blue text-white font-bold rounded-lg hover:bg-clinical-blue-container cursor-pointer"
                  >
                    {translateClinical("Apply Updates", language)}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT/MODIFY Procedure Modal */}
      {editingProc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 text-xs font-semibold">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 max-w-md w-full shadow-lg relative animate-scaleUp">
            <button
              onClick={() => setEditingProc(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 animate-fadeIn"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-md font-bold text-gray-950 mb-4 pb-2 border-b border-gray-100 flex items-center gap-1.5">
              <CalendarDays className="w-5 h-5 text-clinical-blue" />
              {translateClinical("Modify Scheduled Procedure", language)}
            </h3>

            <form onSubmit={handleSaveProcSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-500 mb-1">{translateClinical("Procedure Name", language)}</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={editProcTitle}
                  onChange={(e) => setEditProcTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-gray-500 mb-1">{translateClinical("Date / Timing", language)}</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2.5 border border-gray-200 rounded-lg text-sm bg-white"
                  value={editProcDate}
                  onChange={(e) => setEditProcDate(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-gray-500 mb-1 font-medium">{translateClinical("Target Details / Directives", language)}</label>
                <textarea
                  rows={3}
                  placeholder="Evaluate for acute cardiopulmonary infiltrates..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white font-medium"
                  value={editProcDetails}
                  onChange={(e) => setEditProcDetails(e.target.value)}
                />
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleDeleteProc}
                  className="px-3.5 py-2 bg-red-50 hover:bg-red-100 text-clinical-red rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {translateClinical("Cancel Procedure", language)}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProc(null)}
                    className="px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                  >
                    {translateClinical("Cancel", language)}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-clinical-blue hover:bg-clinical-blue-container text-white font-bold rounded-lg cursor-pointer"
                  >
                    {translateClinical("Apply Updates", language)}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
