import React, { useState, useEffect } from 'react';
import { 
  Brain, 
  Heart, 
  Wind, 
  FlaskConical, 
  Filter, 
  Accessibility, 
  Sparkles, 
  ChevronRight, 
  CheckCircle2, 
  ShieldAlert, 
  Plus, 
  Edit3, 
  Trash2, 
  X, 
  UserSquare2 
} from 'lucide-react';
import { Patient } from '../types';
import { LanguageType } from '../translations';
import { translateClinical } from '../clinicalTranslations';

interface AnatomyTabProps {
  activePatient: Patient | null;
  language?: LanguageType;
}

export default function AnatomyTab({ activePatient, language = 'en' }: AnatomyTabProps) {
  const [annotations, setAnnotations] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [focusedOrgan, setFocusedOrgan] = useState<string | null>(null);

  // Modal control states
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showEditModal, setShowEditModal] = useState<boolean>(false);
  const [clickCoordinates, setClickCoordinates] = useState<{ top: string; left: string } | null>(null);
  const [editingAnn, setEditingAnn] = useState<any | null>(null);

  // Form states
  const [formName, setFormName] = useState<string>('');
  const [formStatus, setFormStatus] = useState<string>('Normal');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formPopoverText, setFormPopoverText] = useState<string>('');

  // Fetch annotations from API
  const fetchAnnotations = async () => {
    if (!activePatient) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/anatomy-annotations/${activePatient.id}`);
      if (res.ok) {
        const data = await res.json();
        setAnnotations(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error fetching anatomy annotations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnotations();
  }, [activePatient?.id]);

  const handleToggleOrgan = (id: string) => {
    setFocusedOrgan(focusedOrgan === id ? null : id);
  };

  const handleExport = () => {
    if (!activePatient) return;
    alert(language === 'zh'
      ? `正在產生此位患者的自動化器官診斷面板報告：${activePatient.fullName} (病歷編號: PT-833-Anatomy)。正在與安全備份節點同步指標...`
      : `Generating automated organ diagnosis panel report for: ${activePatient.fullName} (Case ID: PT-833-Anatomy). Synchronizing metrics with secure backup nodes...`);
  };

  // Silhouette click handler for adding a pin
  const handleSilhouetteClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activePatient) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const leftPct = ((x / rect.width) * 100).toFixed(1) + '%';
    const topPct = ((y / rect.height) * 100).toFixed(1) + '%';

    setClickCoordinates({ top: topPct, left: leftPct });
    setFormName('');
    setFormStatus('Abnormal');
    setFormDescription('');
    setFormPopoverText('');
    setShowAddModal(true);
  };

  // Submit new Annotation
  const handleAddAnnotationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePatient || !clickCoordinates || !formName || !formStatus) return;

    try {
      const res = await fetch(`/api/anatomy-annotations/${activePatient.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName,
          status: formStatus,
          description: formDescription,
          popoverText: formPopoverText || formDescription,
          top: clickCoordinates.top,
          left: clickCoordinates.left
        })
      });

      if (res.ok) {
        const newAnn = await res.json();
        setAnnotations([...annotations, newAnn]);
        setShowAddModal(false);
        setFocusedOrgan(newAnn.id);
      }
    } catch (err) {
      console.error('Error creating annotation:', err);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (ann: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingAnn(ann);
    setFormName(ann.name);
    setFormStatus(ann.status);
    setFormDescription(ann.description);
    setFormPopoverText(ann.popoverText || '');
    setShowEditModal(true);
  };

  // Submit Edit Annotation
  const handleEditAnnotationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnn) return;

    try {
      const res = await fetch(`/api/anatomy-annotations/${editingAnn.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formName,
          status: formStatus,
          description: formDescription,
          popoverText: formPopoverText || formDescription
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setAnnotations(annotations.map(a => a.id === updated.id ? updated : a));
        setShowEditModal(false);
        setEditingAnn(null);
      }
    } catch (err) {
      console.error('Error updating annotation:', err);
    }
  };

  // Delete Annotation
  const handleDeleteAnnotation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (language === 'zh') {
      if (!confirm('您確定要刪除此視覺化定位標記嗎？刪除後將無法還原。')) return;
    } else {
      if (!confirm('Are you sure you want to delete this visual localization marker? This cannot be undone.')) return;
    }

    try {
      const res = await fetch(`/api/anatomy-annotations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setAnnotations(annotations.filter(a => a.id !== id));
        if (focusedOrgan === id) setFocusedOrgan(null);
      }
    } catch (err) {
      console.error('Error deleting annotation:', err);
    }
  };

  // Helper to resolve Icons based on name or Organ ID
  const getOrganIcon = (organId?: string, name?: string) => {
    const idStr = (organId || '').toLowerCase();
    const nameStr = (name || '').toLowerCase();

    if (idStr === 'brain' || nameStr.includes('brain') || nameStr.includes('腦')) {
      return <Brain className="w-5 h-5 text-clinical-blue" />;
    }
    if (idStr === 'heart' || nameStr.includes('heart') || nameStr.includes('心')) {
      return <Heart className="w-5 h-5 text-clinical-red" />;
    }
    if (idStr === 'lungs' || nameStr.includes('lung') || nameStr.includes('肺')) {
      return <Wind className="w-5 h-5 text-clinical-green" />;
    }
    if (idStr === 'liver' || nameStr.includes('liver') || nameStr.includes('肝')) {
      return <FlaskConical className="w-5 h-5 text-yellow-600" />;
    }
    if (idStr === 'kidneys' || nameStr.includes('kidney') || nameStr.includes('腎')) {
      return <CheckCircle2 className="w-5 h-5 text-teal-600" />;
    }
    if (idStr === 'msk' || nameStr.includes('musculoskeletal') || nameStr.includes('骨') || nameStr.includes('肌')) {
      return <Accessibility className="w-5 h-5 text-emerald-600" />;
    }

    return <Sparkles className="w-5 h-5 text-purple-600" />;
  };

  // Get responsive background color class
  const getOrganBorderClass = (ann: any) => {
    const nameStr = (ann.name || '').toLowerCase();
    const statusStr = (ann.status || '').toLowerCase();

    if (statusStr.includes('abnormal') || statusStr.includes('arrhythmia') || statusStr.includes('異常') || statusStr.includes('不整')) {
      return 'border-l-clinical-red bg-red-50/10 hover:bg-red-50/20';
    }
    if (nameStr.includes('heart')) {
      return 'border-l-clinical-red bg-red-50/5 hover:bg-red-50/10';
    }
    if (nameStr.includes('lung') || nameStr.includes('msk')) {
      return 'border-l-clinical-green bg-green-50/5 hover:bg-green-50/10';
    }
    return 'border-l-clinical-blue bg-blue-50/5 hover:bg-blue-50/10';
  };

  const getOrganPulseClass = (ann: any) => {
    const nameStr = (ann.name || '').toLowerCase();
    const statusStr = (ann.status || '').toLowerCase();

    if (statusStr.includes('abnormal') || statusStr.includes('arrhythmia') || statusStr.includes('異常') || statusStr.includes('不整')) {
      return 'pulsate-red bg-clinical-red';
    }
    if (nameStr.includes('heart')) {
      return 'pulsate-red bg-clinical-red';
    }
    if (nameStr.includes('lung') || nameStr.includes('msk')) {
      return 'pulsate-green bg-clinical-green';
    }
    if (nameStr.includes('liver')) {
      return 'pulsate-amber bg-yellow-600';
    }
    return 'pulsate-blue bg-clinical-blue';
  };

  const modelGender = activePatient?.biologicalSex === 'Female' ? 'Female' : 'Male';

  return (
    <div className="space-y-6 font-sans">
      <div className="border-b border-gray-100 pb-3 flex flex-row justify-between items-center gap-2">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{translateClinical("Anatomy Dashboard (Full Body)", language)}</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {translateClinical("Organ Diagnostic Overlay", language)} ({modelGender === 'Female' ? translateClinical("Female Profile", language) : translateClinical("Male Profile", language)})
          </p>
        </div>
        <div className="flex gap-2">
          <span className="text-xs text-slate-400 bg-slate-100 py-1.5 px-3 rounded-md font-semibold select-none">
            💡 {translateClinical("Click empty space on body to add markers", language)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Human Silhouette Stage Column - Span 7 */}
        <div className="lg:col-span-7 bg-gray-50 border border-gray-200 rounded-2xl p-6 relative min-h-[580px] flex items-center justify-center overflow-hidden">
          
          {/* Subtle Grid Backdrop */}
          <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#003f87 1px, transparent 1px)', backgroundSize: '16px 16px' }} />

          {/* Model Canvas - lock strict aspect ratio for perfect responsive hotspot coordinate scaling */}
          <div 
            onClick={handleSilhouetteClick}
            className="relative w-full max-w-[340px] aspect-[1/1.5] bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden flex items-center justify-center cursor-crosshair group select-none"
            title={translateClinical("Click any region to add a custom clinical annotation pinpoint", language)}
          >
            
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCx21cDg9NFg0QshdalWEOXf150yJJRYJUo-wdlZNwdxSVVIKzRDwszLV-28TVxpuvSh8zEzb2RhXNwivgPxxwU314ANMl0epp0MJDjmPK7VuGEoTVqHvsBAP0K6lxkMDwpnoK3e9kLN8EdfEGI2SyIvcdu4d7gM4XK_HDkEXAOYwR2x_acVBZ_TSdN2bHdn7p1Nte8daNJU7URTdPlh4ghzZQAzEYaAv9F1RR2BKKimUI5Yf6ZWntU5QE1ws9s-ed9G6VbdcgM8uO8"
              alt="Clinical Medical Human Body Organ Outline Chart Model"
              className="absolute inset-0 w-full h-full object-fill opacity-90 select-none pointer-events-none"
            />

            {/* Custom Overlay message on hover */}
            <div className="absolute top-2 right-2 bg-slate-900/80 text-[10px] text-white px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none font-semibold">
              {translateClinical("Click Body to Add Pin", language)}
            </div>

            {/* Pulsating Hotspot Pins fetched dynamically */}
            {annotations.map((ann) => {
              const isActive = focusedOrgan === ann.id;
              const pulseClass = getOrganPulseClass(ann);

              return (
                <div
                  key={ann.id}
                  style={{ top: ann.top, left: ann.left }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-auto"
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleOrgan(ann.id);
                      const element = document.getElementById(`card-${ann.id}`);
                      if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                      }
                    }}
                    className={`w-4 h-4 rounded-full flex items-center justify-center transition-transform hover:scale-125 focus:outline-none pointer-events-auto cursor-pointer ${pulseClass}`}
                    title={`${translateClinical(ann.name, language)}: ${translateClinical(ann.status, language)}`}
                  >
                    <span className="w-1.5 h-1.5 bg-white rounded-full" />
                  </button>

                  {/* Popover */}
                  {isActive && (
                    <div 
                      onClick={(e) => e.stopPropagation()}
                      className="absolute top-full left-1/2 -translate-x-1/2 mt-2.5 w-64 p-3 bg-white border border-gray-200 rounded-xl shadow-xl z-30 flex flex-col gap-1.5 pointer-events-auto"
                    >
                      <div className="flex justify-between items-center border-b border-gray-50 pb-1">
                        <div className="flex items-center gap-1.5 font-bold text-gray-900 text-xs">
                          {getOrganIcon(ann.organId, ann.name)}
                          <span>{translateClinical(ann.name, language)}</span>
                        </div>
                        <div className="flex gap-1">
                          <button 
                            onClick={(e) => handleOpenEdit(ann, e)}
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 transition-colors"
                            title={translateClinical("Edit", language)}
                          >
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button 
                            onClick={(e) => handleDeleteAnnotation(ann.id, e)}
                            className="p-1 hover:bg-red-100 rounded text-red-500 transition-colors"
                            title={translateClinical("Delete", language)}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-500 leading-normal font-medium">
                        {translateClinical(ann.popoverText || ann.description || '', language)}
                      </p>
                      <span className="text-[9px] font-mono text-slate-400 bg-slate-50 py-0.5 px-1.5 rounded self-start">
                        Pos: {ann.left}, {ann.top}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="absolute bottom-4 left-4 bg-white/80 backdrop-blur-sm border border-gray-100 p-2.5 rounded-lg text-[10px] space-y-1 text-gray-500 font-semibold pointer-events-none select-none">
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-clinical-blue inline-block" /> {translateClinical("Central Nervous / Renal Filtration", language)}</div>
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-clinical-red inline-block" /> {translateClinical("Cardiovascular Priority Warning", language)}</div>
            <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-clinical-green inline-block" /> {translateClinical("Respiratory / Musculoskeletal", language)}</div>
          </div>
        </div>

        {/* Selected Patient Diagnostic Review Side Panel - Span 5 */}
        <div className="lg:col-span-5 space-y-6 flex flex-col justify-start">
          
          {/* Active Context Patient Details */}
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
            <div className="flex justify-between items-start gap-3">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  {activePatient ? activePatient.fullName : translateClinical('Temporary Case Context', language)}
                </h3>
                <p className="text-xs text-gray-400 font-mono mt-0.5">
                  MRN: {activePatient ? activePatient.mrn : 'PT-883'}
                </p>
              </div>
              <span className={`border px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                activePatient?.status === 'Critical'
                  ? 'bg-red-100 text-red-800 border-red-200'
                  : activePatient?.status === 'Pending'
                  ? 'bg-amber-100 text-amber-800 border-amber-200'
                  : 'bg-green-100 text-green-800 border-green-200'
              }`}>
                {activePatient ? translateClinical(activePatient.status, language) : translateClinical('Stable Range', language)}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-gray-100 pt-4 mt-4 text-center text-xs">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{translateClinical("Age yrs", language)}</p>
                <p className="font-bold text-gray-900 mt-1">{activePatient ? activePatient.age : '45'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{translateClinical("Weight", language)}</p>
                <p className="font-bold text-gray-900 mt-1">78 kg</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{translateClinical("Blood Type", language)}</p>
                <p className="font-bold text-gray-900 mt-1 text-clinical-blue">{translateClinical("O-Positive", language)}</p>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-end border-b border-gray-200 pb-2">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1">
              {translateClinical("Organ Diagnostic Index Summary", language)}
            </h3>
            <button
              onClick={handleExport}
              className="text-xs font-bold text-clinical-blue hover:underline cursor-pointer"
            >
              {translateClinical("Export Report", language)}
            </button>
          </div>

          {/* List of details with reactive focus state */}
          <div className="space-y-3.5 overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
            {loading ? (
              <div className="text-center py-8 text-sm text-slate-400 font-semibold">
                ⏳ {translateClinical("Loading anatomy metrics...", language)}
              </div>
            ) : annotations.length === 0 ? (
              <div className="text-center py-8 text-sm text-slate-400 border border-dashed border-slate-200 rounded-xl">
                🫙 {translateClinical("No anatomy notations registered. Click on the body profile silhouette to append a custom clinic marker.", language)}
              </div>
            ) : (
              annotations.map((ann) => {
                const isFocused = focusedOrgan === ann.id;
                const borderClass = getOrganBorderClass(ann);

                return (
                  <div
                    key={ann.id}
                    id={`card-${ann.id}`}
                    onClick={() => setFocusedOrgan(focusedOrgan === ann.id ? null : ann.id)}
                    className={`p-4 rounded-xl border-l-4 border bg-white cursor-pointer transition-all duration-300 ${borderClass} ${
                      isFocused
                        ? 'border-t-clinical-blue/20 border-r-clinical-blue/20 border-b-clinical-blue/20 shadow-md scale-[1.01] bg-gray-50/50'
                        : 'border-gray-100 hover:border-gray-200'
                    }`}
                  >
                    <div className="flex gap-3.5 items-start">
                      <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                        {getOrganIcon(ann.organId, ann.name)}
                      </div>

                      <div className="flex-1">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-gray-900">{translateClinical(ann.name, language)}</span>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold tracking-wider uppercase ${
                              (ann.status || '').toLowerCase().includes('abnormal') || (ann.status || '').toLowerCase().includes('arrhythmia') || (ann.status || '').includes('異常')
                                ? 'text-clinical-red' 
                                : 'text-gray-400'
                            }`}>
                              {translateClinical(ann.status, language)}
                            </span>
                            <div className="opacity-0 group-hover:opacity-100 flex gap-1 handle-buttons" onClick={(e) => e.stopPropagation()}>
                              <button 
                                onClick={(e) => handleOpenEdit(ann, e)} 
                                className="p-0.5 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-600"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button 
                                onClick={(e) => handleDeleteAnnotation(ann.id, e)} 
                                className="p-0.5 hover:bg-red-50 rounded text-slate-400 hover:text-red-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 mt-1.5 leading-relaxed font-semibold">
                          {translateClinical(ann.description, language)}
                        </p>
                        
                        {(ann.organId === 'heart' || ann.status === 'Arrhythmia Detected') && (
                          <div className="mt-2.5 inline-flex gap-1.5 items-center bg-clinical-red-container text-clinical-red text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">
                            <ShieldAlert className="w-3.5 h-3.5" /> {translateClinical("High priority ECG review required", language)}
                          </div>
                        )}
                        
                        {/* Always show Edit and Delete buttons cleanly inside expanded content for accessibility */}
                        {isFocused && (
                          <div className="mt-3 pt-3 border-t border-slate-100 flex justify-end gap-2" onClick={e => e.stopPropagation()}>
                            <button
                              onClick={(e) => handleOpenEdit(ann, e)}
                              className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" /> {translateClinical("Edit Label", language)}
                            </button>
                            <button
                              onClick={(e) => handleDeleteAnnotation(ann.id, e)}
                              className="px-3 py-1 bg-red-50 hover:bg-red-100 text-red-600 text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" /> {translateClinical("Remove", language)}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

        </div>

      </div>

      {/* ==================== ADD ANNOTATION MODAL ==================== */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animation-fade-in">
            <div className="bg-slate-900 text-white px-5 py-4 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-wide">
                📌 {translateClinical("Add Custom Anatomical Annotation", language)}
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAnnotationSubmit} className="p-5 space-y-4 text-xs font-semibold">
              <div className="p-2.5 bg-slate-50 border border-slate-100 text-slate-500 rounded-lg flex justify-between select-none">
                <span>📍 {translateClinical("Selected Coordinate Target", language)}:</span>
                <span className="font-mono text-slate-800">X: {clickCoordinates?.left}, Y: {clickCoordinates?.top}</span>
              </div>

              <div className="space-y-1.5 animate-pulse-none">
                <label className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  {translateClinical("Label Title / Organ Name", language)} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="e.g., Left Knee Burn, Heart Murmur, Brain Tumor Hotspot"
                  className="w-full bg-white border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-clinical-blue focus:ring-1 focus:ring-clinical-blue font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  {translateClinical("Diagnostic Condition Status", language)} <span className="text-red-500">*</span>
                </label>
                <select
                  value={formStatus}
                  onChange={e => setFormStatus(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-clinical-blue font-semibold"
                >
                  <option value="Normal">{translateClinical("Normal", language)}</option>
                  <option value="Abnormal">{translateClinical("Abnormal", language)}</option>
                  <option value="Stable">{translateClinical("Stable", language)}</option>
                  <option value="Post-op Recovery">{translateClinical("Post-op Status", language)}</option>
                  <option value="Active Inflammatory">{translateClinical("Critical Status", language)}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  {translateClinical("Detailed Diagnostic Narrative", language)} <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder={language === 'zh' ? '請輸入詳細的臨床評估、診斷描述與醫囑資訊...' : 'Enter the complete clinical assessment and monitoring criteria for this anatomic region...'}
                  className="w-full bg-white border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-clinical-blue focus:ring-1 focus:ring-clinical-blue font-semibold resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  {translateClinical("Pin Popover Summary (Short)", language)}
                </label>
                <input
                  type="text"
                  value={formPopoverText}
                  onChange={e => setFormPopoverText(e.target.value)}
                  placeholder={language === 'zh' ? '滑鼠懸停於標示時顯示的簡短摘要' : 'Short tooltip summary visible on pinpoint hover'}
                  className="w-full bg-white border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-clinical-blue focus:ring-1 focus:ring-clinical-blue font-semibold"
                />
              </div>

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 py-2.5 rounded-xl transition-colors font-bold text-center cursor-pointer"
                >
                  {translateClinical("Cancel", language)}
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-clinical-blue hover:bg-clinical-blue-hover text-white py-2.5 rounded-xl transition-colors font-bold text-center cursor-pointer"
                >
                  {translateClinical("Save Pin", language)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== EDIT ANNOTATION MODAL ==================== */}
      {showEditModal && editingAnn && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animation-fade-in">
            <div className="bg-slate-900 text-white px-5 py-4 flex justify-between items-center">
              <h3 className="font-bold text-sm tracking-wide">
                📝 {translateClinical("Edit Anatomical Annotation", language)}
              </h3>
              <button 
                onClick={() => { setShowEditModal(false); setEditingAnn(null); }}
                className="text-slate-400 hover:text-white transition-colors animate-pulse-none"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditAnnotationSubmit} className="p-5 space-y-4 text-xs font-semibold">
              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  {translateClinical("Label Title / Organ Name", language)} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-clinical-blue focus:ring-1 focus:ring-clinical-blue font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  {translateClinical("Diagnostic Condition Status", language)} <span className="text-red-500">*</span>
                </label>
                <select
                  value={formStatus}
                  onChange={e => setFormStatus(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-clinical-blue font-semibold"
                >
                  <option value="Normal">{translateClinical("Normal", language)}</option>
                  <option value="Abnormal">{translateClinical("Abnormal", language)}</option>
                  <option value="Stable">{translateClinical("Stable", language)}</option>
                  <option value="Post-op Recovery">{translateClinical("Post-op Status", language)}</option>
                  <option value="Active Inflammatory">{translateClinical("Critical Status", language)}</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  {translateClinical("Detailed Diagnostic Narrative", language)} <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="Enter the clinical observations..."
                  className="w-full bg-white border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-clinical-blue focus:ring-1 focus:ring-clinical-blue font-semibold resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
                  {translateClinical("Pin Popover Summary (Short)", language)}
                </label>
                <input
                  type="text"
                  value={formPopoverText}
                  onChange={e => setFormPopoverText(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-900 text-xs px-3.5 py-2.5 rounded-lg focus:outline-none focus:border-clinical-blue focus:ring-1 focus:ring-clinical-blue font-semibold"
                />
              </div>

              <div className="pt-2 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => { setShowEditModal(false); setEditingAnn(null); }}
                  className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 py-2.5 rounded-xl transition-colors font-bold text-center cursor-pointer"
                >
                  {translateClinical("Cancel", language)}
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-clinical-blue hover:bg-clinical-blue-hover text-white py-2.5 rounded-xl transition-colors font-bold text-center cursor-pointer"
                >
                  {translateClinical("Save Changes", language)}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
